import {home,base,original,watch,write,read,remove,exists,stored,documents,resolve,short,leaf,parent,relocated} from './fs'

export const noteIcon=`<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#493b2c" stroke-width="1.5">
<path d="M8 7h30v37H8z" fill="#ad9372"/><path d="M6 5h30v37H6z" fill="#fff3bc"/>
<path d="M10 5h22M10 15h21M10 20h21M10 25h17M10 30h13M10 35h10" stroke="#977d59"/>
<path d="M12 2v7m6-7v7m6-7v7m6-7v7" stroke-width="3"/>
<path fill="#ffb735" d="m22 38 2-8 16-19 5 4-16 20z"/><path fill="#fff1d4" d="m22 38 2-8 5 5z"/></svg>`

export function notepad(win:HTMLElement){
  const $=<T extends HTMLElement=HTMLElement>(selector:string)=>win.querySelector<T>(selector)!
  win.innerHTML=`<div class="paper">
    <div class="tools">
      <select class="documents" aria-label="Switch document"></select>
      <button class="newNote">New</button><button class="openNote" title="Import a text file from this device">Import</button>
      <input hidden type="file" class="fileNote" accept="text/*,.md,.zov,.json,.ts,.c,.h">
      <button class="downloadNote">Save as…</button><button class="findNote">Find</button>
    </div>
    <div class="editor">
      <div class="searchNote" hidden><input type="search" aria-label="Find in note" placeholder="Find in note">
      <span></span><button class="nextMatch">Next</button><button class="endSearch" aria-label="Close find">×</button></div>
      <div class="sheet"><textarea spellcheck="false" aria-label="Edit zov.txt"></textarea></div>
    </div>
    <div class="noteStatus"><span class="saved"></span>
      <a href="https://github.com/entropiee12/zov" target="_blank" rel="noopener">Source ↗</a>
      <a href="https://zov-lang.pages.dev/" target="_blank" rel="noopener">Docs ↗</a>
      <button class="exportNote">Export</button><button class="resetNote">Reset</button><span class="cursor"></span></div>
  </div>`
  const edit=$<HTMLTextAreaElement>('textarea'),status=$('.saved')
  const docs=$<HTMLSelectElement>('.documents'),file=$<HTMLInputElement>('.fileNote')
  const search=$('.searchNote'),query=$<HTMLInputElement>('.searchNote input')
  let name=base
  function cursor(){
    const before=edit.value.slice(0,edit.selectionStart)
    $('.cursor').textContent='Ln '+before.split('\n').length+', Col '+(before.length-before.lastIndexOf('\n'))
  }
  function save(){
    write(name,edit.value)
    status.textContent=stored?'Saved locally':'Session only'
    cursor()
  }
  function options(){
    docs.replaceChildren(...documents().map(n=>new Option(n.startsWith(home+'/')?n.slice(home.length+1):n,n)))
    docs.value=name
    docs.title=short(name)
  }
  watch(win,change=>{
    const next=relocated(name,change)
    if(!exists(next))return open(base)
    if(next!==name)return open(next)
    if(change.path===name){
      const text=read(name)
      if(edit.value!==text){
        edit.value=text
        fitText()
        cursor()
      }
    }else if(!change.contentOnly)options()
  })
  win.addEventListener('openpath',e=>open((e as CustomEvent<string>).detail))
  // Scroll the entire ruled sheet so the browser moves ink and paper together.
  const sheet=$('.sheet')
  const nativeSizing=CSS.supports('field-sizing','content')
  function fitText(){
    if(nativeSizing || !sheet.clientWidth)return
    const top=sheet.scrollTop
    edit.style.height='auto'
    edit.style.height=edit.scrollHeight+'px'
    sheet.scrollTop=top
  }
  if(!nativeSizing){
    const observer=new ResizeObserver(fitText)
    observer.observe(sheet)
    win.addEventListener('dispose',()=>observer.disconnect())
  }
  edit.oninput=()=>{fitText();save()}
  edit.addEventListener('selectionchange',cursor)
  function open(id:string){
    name=id
    options()
    win.dataset.file=leaf(id)
    const title=win.querySelector('header span')
    if(title)title.textContent=leaf(id)+(win.classList.contains('stack')?'':' — Notepad')
    edit.setAttribute('aria-label','Edit '+leaf(id))
    edit.value=read(id)
    edit.setSelectionRange(0,0)
    search.hidden=true
    fitText()
    sheet.scrollTop=0
    for(const link of win.querySelectorAll<HTMLElement>('.noteStatus a'))link.hidden=id!==base
    $('.resetNote').textContent=id===base?'Reset':'Delete'
    status.textContent=!stored?'Session only':id===base && edit.value===original?'zov.txt':'Saved locally'
    cursor()
  }
  function create(id:string,text:string){
    id=resolve('./'+id,parent(name))
    const dot=id.lastIndexOf('.'),stem=dot>id.lastIndexOf('/')?id.slice(0,dot):id,ext=dot>id.lastIndexOf('/')?id.slice(dot):''
    let next=id
    for(let i=2;exists(next);i++)next=stem+' '+i+ext
    write(next,text)
    open(next)
    save()
    edit.focus()
  }
  docs.onchange=()=>open(docs.value)
  $('.newNote').onclick=()=>create('Untitled.txt','')
  $('.openNote').onclick=()=>file.click()
  file.onchange=async()=>{
    const selected=file.files?.[0]
    file.value=''
    if(!selected)return
    if(selected.size>1024*1024)return alert('Choose a text file up to 1 MB.')
    try{
      const text=await selected.text()
      if(text.includes('\0'))return alert('Choose a plain text file.')
      create(selected.name,text)
    }catch{alert('Could not read this file.')}
  }
  $('.resetNote').onclick=()=>{
    if(name===base){
      if(edit.value!==original && !confirm('Replace your edits with the original Zov note?'))return
      write(base,original)
    }else{
      if(!confirm('Delete the local note “'+name+'”?'))return
      remove(name)
    }
    open(base)
    save()
  }
  $('.downloadNote').onclick=()=>{
    const input=prompt('Save in Files',short(name))?.trim()
    if(!input)return
    try{
      const id=resolve(input,parent(name))
      if(id!==name && exists(id) && !confirm('Replace '+short(id)+'?'))return
      write(id,edit.value)
      open(id)
    }catch(error){alert(String(error))}
  }
  $('.exportNote').onclick=()=>{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([edit.value],{type:'text/plain;charset=utf-8'}))
    link.download=leaf(name)
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  $('.findNote').onclick=()=>{
    search.hidden=false
    $('.searchNote span').textContent=''
    query.focus()
    query.select()
  }
  function find(){
    if(!query.value)return
    const text=edit.value.toLowerCase(),needle=query.value.toLowerCase()
    let i=text.indexOf(needle,edit.selectionEnd)
    if(i<0)i=text.indexOf(needle)
    $('.searchNote span').textContent=i<0?'No match':''
    if(i<0)return
    edit.focus()
    edit.setSelectionRange(i,i+needle.length)
    cursor()
  }
  $('.nextMatch').onclick=find
  query.onkeydown=e=>{if(e.key==='Enter')find()}
  $('.endSearch').onclick=()=>{search.hidden=true;edit.focus()}
  win.onkeydown=e=>{
    if(!(e.ctrlKey || e.metaKey))return
    const button=({s:'.downloadNote',o:'.openNote',f:'.findNote'} as Record<string,string>)[e.key.toLowerCase()]
    if(button){e.preventDefault();$(button).click()}
  }
  if(win.dataset.app)create('Untitled.txt','')
  else open(base)
}
