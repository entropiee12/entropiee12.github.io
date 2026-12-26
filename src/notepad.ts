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
  $('#notes').innerHTML=`<div class="paper">
    <div class="tools"><a href="https://github.com/entropiee12/zov" target="_blank" rel="noopener">Source ↗</a>
    <a href="https://zov-lang.pages.dev/" target="_blank" rel="noopener">Docs ↗</a>
    <button id="downloadNote">Save as…</button><button id="resetNote">Reset</button></div>
    <textarea spellcheck="false" aria-label="Edit zov.txt"></textarea>
    <div class="noteStatus"><span id="saved"></span><span id="cursor"></span></div>
  </div>`
  const edit=$<HTMLTextAreaElement>('#notes textarea'),status=$('#saved'),key='entropiee.zov.txt'
  edit.value=original
  status.textContent='zov.txt'
  try{
    const draft=localStorage.getItem(key)
    if(draft!==null){edit.value=draft;status.textContent='Saved locally'}
  }catch{status.textContent='Session only'}
  edit.setSelectionRange(0,0)
  function cursor(){
    const before=edit.value.slice(0,edit.selectionStart)
    $('#cursor').textContent='Ln '+before.split('\n').length+', Col '+(before.length-before.lastIndexOf('\n'))
  }
  function save(){
    try{localStorage.setItem(key,edit.value);status.textContent='Saved locally'}
    catch{status.textContent='Session only'}
    cursor()
  }
  edit.oninput=save
  edit.addEventListener('selectionchange',cursor)
  cursor()
  $('#resetNote').onclick=()=>{
    if(edit.value!==original && !confirm('Replace your edits with the original Zov note?'))return
    edit.value=original
    edit.setSelectionRange(0,0)
    edit.scrollTop=0
    save()
  }
  $('#downloadNote').onclick=()=>{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([edit.value],{type:'text/plain;charset=utf-8'}))
    link.download='zov.txt'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  edit.onkeydown=e=>{
    if((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='s'){
      e.preventDefault()
      $('#downloadNote').click()
    }
  }
}
