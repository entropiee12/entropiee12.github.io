import * as fs from './fs'
import { show } from './desktop'

export const folderIcon=`<svg viewBox="0 0 40 36" fill="none" stroke="#503820" stroke-linejoin="round" aria-hidden="true">
<path fill="#cb8934" d="M3 31V6h13l4 4h16v21z"/><path fill="#fff8df" d="M6 12h27v12H6z"/>
<path fill="#ffce6b" d="M3 31 6 15h32l-3 16z"/><path stroke="#fff2c1" d="M5 29 7 16h29"/></svg>`
const page=`<svg viewBox="0 0 28 32" aria-hidden="true" stroke="#634526"><path fill="#fff6d8" d="M4 2h13l7 7v21H4z"/><path d="M17 2v8h7M8 14h12M8 18h12M8 22h8" fill="none"/></svg>`
export function openPath(p:string){
  if(!fs.exists(p))throw Error(fs.short(p)+' not found')
  const track=fs.music.get(p)
  if(track!==undefined){
    show('music')
    document.querySelectorAll<HTMLElement>('#list > *')[track].click()
    return
  }
  const app=fs.directory(p)?'files':'notes'
  show(app)
  document.getElementById(app)!.dispatchEvent(new CustomEvent('openpath',{detail:p}))
}
export function files(win:HTMLElement){
  win.innerHTML=`<div class="browser">
    <form><button type="button" class="up" aria-label="Parent folder">↑</button>
    <button type="button" class="homeDir">Home</button>
    <input aria-label="Location" spellcheck="false"><button>Go</button></form>
    <div class="fileTools"><button>New folder</button><button>New file</button><button>Move</button><button>Copy</button><button>Delete</button></div>
    <div class="entries"></div><div class="fileStatus" role="status"></div></div>`
  const location=win.querySelector('input')!,rows=win.querySelector<HTMLElement>('.entries')!
  const status=win.querySelector<HTMLElement>('.fileStatus')!
  const tools=win.querySelectorAll<HTMLButtonElement>('.fileTools button')
  let cwd=fs.home,selected=''
  function act(fn:()=>void){
    try{fn()}catch(e){status.textContent=e instanceof Error?e.message:String(e)}
  }
  function render(){
    location.value=fs.short(cwd)
    const paths=fs.list(cwd)
    if(!paths.includes(selected))selected=''
    rows.replaceChildren()
    for(const p of paths){
      const row=document.createElement('div')
      const name=document.createElement('button'),go=document.createElement('button')
      name.innerHTML=fs.directory(p)?folderIcon:fs.music.has(p)?'<b>♫</b>':page
      name.append(fs.leaf(p))
      name.title=fs.leaf(p)
      go.textContent=fs.music.has(p)?'Play':'Open'
      go.setAttribute('aria-label',go.textContent+' '+fs.leaf(p))
      name.setAttribute('aria-pressed',String(p===selected))
      name.onclick=()=>{
        selected=p
        for(const button of rows.querySelectorAll('[aria-pressed]'))button.setAttribute('aria-pressed',String(button===name))
        update()
      }
      name.ondblclick=go.onclick=()=>act(()=>openPath(p))
      name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();openPath(p)}}
      row.append(name,go)
      rows.append(row)
    }
    if(!paths.length)rows.textContent='This folder is empty.'
    update()
  }
  function update(){
    tools.forEach((b,i)=>b.disabled=i>=2&&(!selected||fs.music.has(selected)))
    const count=rows.childElementCount
    status.textContent=(selected?fs.leaf(selected):count+' item'+(count===1?'':'s'))+' · '+(fs.stored?'Local disk':'Session only')
  }
  function visit(p:string){
    cwd=p
    selected=''
    render()
    rows.scrollTop=0
  }
  win.addEventListener('openpath',e=>visit((e as CustomEvent<string>).detail))
  win.querySelector('form')!.onsubmit=e=>{e.preventDefault();act(()=>openPath(fs.resolve(location.value,cwd)))}
  win.querySelector<HTMLButtonElement>('.up')!.onclick=()=>visit(fs.parent(cwd))
  win.querySelector<HTMLButtonElement>('.homeDir')!.onclick=()=>visit(fs.home)
  tools.forEach((button,i)=>button.onclick=()=>act(()=>{
    if(i===4){
      if(confirm('Delete '+fs.short(selected)+' from Files?'))fs.remove(selected)
      return
    }
    const input=prompt(['Folder name','File name','Move or rename to','Copy to'][i],i<2?'':fs.short(selected))?.trim()
    if(!input)return
    const p=fs.resolve(input,cwd)
    if(i===0)fs.mkdir(p)
    else if(i===1){
      if(fs.exists(p))throw Error('That name is taken')
      fs.write(p,'')
      openPath(p)
    }else fs.transfer(selected,p,i===3)
  }))
  fs.watch(win,c=>{
    if(c.contentOnly){update();return}
    cwd=fs.relocated(cwd,c)
    selected=fs.relocated(selected,c)
    if(!fs.directory(cwd))cwd=fs.home
    if(c.from||!fs.exists(c.path)||fs.parent(c.path)===cwd)render()
  })
  render()
}
