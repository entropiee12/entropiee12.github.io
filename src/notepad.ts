import { $ } from './dom'

const original=`Zov — a systems programming language

I’m building Zov to work close to the machine. The compiler checks ownership and borrowing before it generates code.

By default, Zov emits ISO C99. The experimental native backend generates machine code directly for a limited subset of the language.

Try it after installing Zov

  zov init hello
  cd hello
  zov run

The toolchain also handles packages. I keep formatting, linting and documentation in separate tools — zovfmt, zovlint and zovdoc.`

export const noteIcon=`<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#493b2c" stroke-width="1.5">
<path d="M8 7h30v37H8z" fill="#ad9372"/><path d="M6 5h30v37H6z" fill="#fff3bc"/>
<path d="M10 5h22M10 15h21M10 20h21M10 25h17M10 30h13M10 35h10" stroke="#977d59"/>
<path d="M12 2v7m6-7v7m6-7v7m6-7v7" stroke-width="3"/>
<path fill="#ffb735" d="m22 38 2-8 16-19 5 4-16 20z"/><path fill="#fff1d4" d="m22 38 2-8 5 5z"/></svg>`

export function notepad(){
  const win=$('#notes')
  win.innerHTML=`<div class="paper">
    <div class="tools">
      <select id="documents" aria-label="Switch document"></select>
      <button id="newNote">New</button><button id="openNote">Open…</button>
      <input hidden type="file" id="fileNote" accept="text/*,.md,.zov,.json,.ts,.c,.h">
      <button id="downloadNote">Save as…</button><button id="findNote">Find</button>
    </div>
    <div class="editor">
      <div id="searchNote" hidden><input type="search" aria-label="Find in note" placeholder="Find in note">
      <span></span><button id="nextMatch">Next</button><button id="endSearch" aria-label="Close find">×</button></div>
      <textarea spellcheck="false" aria-label="Edit zov.txt"></textarea>
    </div>
    <div class="noteStatus"><span id="saved"></span>
      <a href="https://github.com/entropiee12/zov" target="_blank" rel="noopener">Source ↗</a>
      <a href="https://zov-lang.pages.dev/" target="_blank" rel="noopener">Docs ↗</a>
      <button id="resetNote">Reset</button><span id="cursor"></span></div>
  </div>`
  const edit=$<HTMLTextAreaElement>('#notes textarea'),status=$('#saved')
  const docs=$<HTMLSelectElement>('#documents'),file=$<HTMLInputElement>('#fileNote')
  const search=$('#searchNote'),query=$<HTMLInputElement>('#searchNote input')
  const base='zov.txt',key='entropiee.notes.v1'
  const notes=new Map<string,string>([[base,original]])
  let name=base,stored=true
  try{
    const old=localStorage.getItem('entropiee.zov.txt')
    if(old!==null)notes.set(base,old)
    for(const [id,text] of JSON.parse(localStorage.getItem(key)??'[]')){
      if(typeof id==='string' && typeof text==='string')notes.set(id,text)
    }
  }catch{stored=false}
  function cursor(){
    const before=edit.value.slice(0,edit.selectionStart)
    $('#cursor').textContent='Ln '+before.split('\n').length+', Col '+(before.length-before.lastIndexOf('\n'))
  }
  function save(){
    notes.set(name,edit.value)
    try{localStorage.setItem(key,JSON.stringify([...notes]));stored=true}
    catch{stored=false}
    status.textContent=stored?'Saved locally':'Session only'
    cursor()
  }
  function lines(){
    edit.style.backgroundPositionY=(9-edit.scrollTop%22)+'px'
  }
  edit.onscroll=lines
  edit.oninput=save
  edit.addEventListener('selectionchange',cursor)
  function open(id:string){
    name=id
    docs.replaceChildren(...Array.from(notes.keys(),n=>new Option(n,n)))
    docs.value=id
    win.dataset.file=id
    const title=win.querySelector('header span')
    if(title && !win.classList.contains('stack'))title.textContent=id+' — Notepad'
    edit.setAttribute('aria-label','Edit '+id)
    edit.value=notes.get(id)!
    edit.setSelectionRange(0,0)
    edit.scrollTop=0
    lines()
    search.hidden=true
    for(const link of win.querySelectorAll<HTMLElement>('.noteStatus a'))link.hidden=id!==base
    $('#resetNote').textContent=id===base?'Reset':'Delete'
    status.textContent=!stored?'Session only':id===base && edit.value===original?'zov.txt':'Saved locally'
    cursor()
  }
  function create(id:string,text:string){
    const dot=id.lastIndexOf('.'),stem=dot>0?id.slice(0,dot):id,ext=dot>0?id.slice(dot):''
    let next=id
    for(let i=2;notes.has(next);i++)next=stem+' '+i+ext
    notes.set(next,text)
    open(next)
    save()
    edit.focus()
  }
  docs.onchange=()=>open(docs.value)
  $('#newNote').onclick=()=>create('Untitled.txt','')
  $('#openNote').onclick=()=>file.click()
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
  $('#resetNote').onclick=()=>{
    if(name===base){
      if(edit.value!==original && !confirm('Replace your edits with the original Zov note?'))return
      notes.set(base,original)
    }else{
      if(!confirm('Delete the local note “'+name+'”?'))return
      notes.delete(name)
    }
    open(base)
    save()
  }
  $('#downloadNote').onclick=()=>{
    const id=prompt('Save a copy as',name)?.trim()
    if(!id)return
    if(id!==name && !notes.has(id)){
      if(name!==base)notes.delete(name)
      notes.set(id,edit.value)
      open(id)
      save()
    }
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([edit.value],{type:'text/plain;charset=utf-8'}))
    link.download=id
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  $('#findNote').onclick=()=>{
    search.hidden=false
    $('#searchNote span').textContent=''
    query.focus()
    query.select()
  }
  function find(){
    if(!query.value)return
    const text=edit.value.toLowerCase(),needle=query.value.toLowerCase()
    let i=text.indexOf(needle,edit.selectionEnd)
    if(i<0)i=text.indexOf(needle)
    $('#searchNote span').textContent=i<0?'No match':''
    if(i<0)return
    edit.focus()
    edit.setSelectionRange(i,i+needle.length)
    cursor()
  }
  $('#nextMatch').onclick=find
  query.onkeydown=e=>{if(e.key==='Enter')find()}
  $('#endSearch').onclick=()=>{search.hidden=true;edit.focus()}
  win.onkeydown=e=>{
    if(!(e.ctrlKey || e.metaKey))return
    const button=({s:'#downloadNote',o:'#openNote',f:'#findNote'} as Record<string,string>)[e.key.toLowerCase()]
    if(button){e.preventDefault();$(button).click()}
  }
  open(base)
}
