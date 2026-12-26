import { $ } from './dom'

const clamp=(n:number,min:number,max:number)=>Math.max(Math.min(min,max),Math.min(n,max))
const frames:HTMLElement[]=[]
let top=1
function stack(enabled:boolean){
  const main=$('main')
  const shell=$('.shell')
  const atPrompt=shell.clientHeight>0 && shell.scrollHeight-shell.scrollTop-shell.clientHeight<3
  main.classList.toggle('stacked',enabled)
  const open=frames.filter(w=>!w.hidden)
  const width=Math.min(160,(main.clientWidth-12)/2)
  main.style.setProperty('--tab',width+'px')
  for(const win of frames){
    const bar=win.querySelector('header')!
    const label=win.id==='music'?'Music':'Terminal'
    if(win.id==='music')bar.querySelector('span')!.textContent=enabled?'Music':'iPod Classic'
    if(win.id==='about')bar.querySelector('span')!.textContent=enabled?'Terminal':'Terminal — entropiee@home'
    bar.setAttribute('aria-label',enabled?label+' tab':'Move '+label+' with arrow keys')
    bar.querySelector('.zoom')!.setAttribute('aria-label',(enabled?'Restore ':'Zoom ')+label)
    win.classList.toggle('second',enabled && open.indexOf(win)===1)
    win.classList.toggle('stack',enabled)
  }
  if(atPrompt)shell.scrollTop=shell.scrollHeight
}
function stacked(){return $('main').classList.contains('stacked')}
function activate(win:HTMLElement){
  focus(win)
  win.querySelector<HTMLElement>(win.id==='about'?'#command':stacked()?'.explore button[aria-pressed=true]':'#play')!.focus({preventScroll:true})
}
function cycle(reverse=false){
  const open=frames.filter(w=>!w.hidden)
  if(!open.length)return
  const i=open.findIndex(w=>w.classList.contains('focused'))
  activate(open[(i+(reverse?-1:1)+open.length)%open.length])
}
function focus(win:HTMLElement){
  frames.forEach(w=>w.classList.toggle('focused',w===win))
  win.style.zIndex=String(++top)
}
export function show(id:string,open=true){
  const win=$('#'+id)
  win.hidden=!open
  document.querySelectorAll('[data-toggle="'+id+'"]').forEach(b=>b.setAttribute('aria-pressed',String(open)))
  if(stacked())stack(frames.some(w=>!w.hidden))
  if(open) focus(win)
  else if(win.classList.contains('focused')){
    const next=frames.find(w=>!w.hidden)
    if(next) focus(next)
  }
}

export function desktop(){
  const main=$('main')
  frames.push($('#about'),$('#music'))
  function place(win:HTMLElement,x:number,y:number,width:number,height:number){
    const pod=win.id==='music', w=main.clientWidth,h=main.clientHeight
    width=clamp(width,pod?196:280,Math.min(w-12,pod?(h-42)/1.6:w))
    height=pod?Math.ceil(width*1.6)+29:clamp(height,160,h-12)
    Object.assign(win.style,{left:clamp(x,6,w-width-6)+'px',top:clamp(y,6,h-height-6)+'px',width:width+'px',height:height+'px'})
  }
  function layout(){
    const w=main.clientWidth,h=main.clientHeight
    const narrow=w<770, size=Math.min(315,w*.24,h*.48)
    const phone=Math.min(260,(h-265)/1.6)
    const termHeight=narrow?clamp(h*.31,187,245):clamp(h*.41,254,345)
    const width=narrow?Math.min(w-26,452):Math.min(w*.47,518)
    const pod=narrow?Math.max(196,phone):Math.max(215,size)
    const y=narrow?Math.max(8,(h-termHeight-pod*1.6-48)/2):(h-termHeight)*.57
    place(frames[0],narrow?(w-width)/2:w*.08,y,width,termHeight)
    place(frames[1],narrow?(w-pod)/2:w*.75-pod/2,narrow?y+termHeight+15:(h-pod*1.6-29)*.46,pod,0)
    if(stacked())stack(true)
  }
  for(const win of frames){
    const pod=win.id==='music'
    const name=pod?'Music':'Terminal'
    win.insertAdjacentHTML('afterbegin',`<header tabindex="0" aria-label="Move ${name} with arrow keys"><button class="close" aria-label="Close ${name}"></button><span>${pod?'iPod Classic':'Terminal — entropiee@home'}</span><button class="zoom" aria-label="Zoom ${name}"></button></header>`)
    win.insertAdjacentHTML('beforeend',`<button class="grip" aria-label="Resize ${name} with arrow keys"></button>`)
    win.onpointerdown=()=>focus(win)
    win.addEventListener('focusin',()=>{if(!win.classList.contains('focused'))focus(win)})
    const bar=win.querySelector('header')!
    const grip=win.querySelector<HTMLElement>('.grip')!
    const rect=()=>[win.offsetLeft,win.offsetTop,win.offsetWidth,win.offsetHeight] as const
    win.querySelector<HTMLElement>('.close')!.onclick=()=>{
      if(pod) document.querySelector('audio')?.pause()
      show(win.id,false)
    }
    function zoom(){
      focus(win)
      stack(!stacked())
    }
    bar.onclick=e=>{
      if(!(e.target as Element).closest('button'))focus(win)
    }
    win.querySelector<HTMLElement>('.zoom')!.onclick=zoom
    bar.ondblclick=e=>{if(!(e.target as Element).closest('button'))zoom()}
    function start(handle:HTMLElement,resize:boolean){
      function adjust([x,y,w,h]:readonly number[],dx:number,dy:number){
        if(stacked())return
        if(resize){
          const dw=pod && Math.abs(dy)>Math.abs(dx)*1.6?dy/1.6:dx
          place(win,x,y,Math.min(w+dw,main.clientWidth-x-6,pod?(main.clientHeight-y-36)/1.6:Infinity),Math.min(h+dy,main.clientHeight-y-6))
        }else place(win,x+dx,y+dy,w,h)
      }
      handle.onpointerdown=e=>{
        if(e.button!==0 || (handle===bar && (e.target as Element).closest('button')))return
        if(stacked())return
        const initial=rect()
        handle.setPointerCapture(e.pointerId)
        handle.onpointermove=ev=>{if(handle.hasPointerCapture(ev.pointerId))adjust(initial,ev.clientX-e.clientX,ev.clientY-e.clientY)}
        handle.onlostpointercapture=()=>{handle.onpointermove=null}
      }
      handle.onkeydown=e=>{
        if(e.target!==handle || !e.key.startsWith('Arrow'))return
        e.preventDefault()
        const step=e.shiftKey?24:6
        adjust(rect(),e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0,e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0)
      }
    }
    start(bar,false)
    start(grip,true)
    if(pod){
      const body=win.querySelector<HTMLElement>('.pod')!
      body.addEventListener('pointerdown',e=>{
        if(stacked() || (e.target as Element).closest('.wheel,.lcd,button,input,a'))return
        const [x,y,w,h]=rect()
        body.setPointerCapture(e.pointerId)
        body.onpointermove=ev=>{if(body.hasPointerCapture(ev.pointerId))place(win,x+ev.clientX-e.clientX,y+ev.clientY-e.clientY,w,h)}
        body.onlostpointercapture=()=>body.onpointermove=null
      })
    }
  }
  layout()
  show('music');show('about')
  addEventListener('resize',layout)
  document.addEventListener('click',e=>{
    const el=e.target as Element
    const id=el.closest<HTMLElement>('[data-toggle]')?.dataset.toggle
    if(id)show(id,$('#'+id).hidden || !!el.closest('aside'))
    $('aside').hidden=!(el.closest('#home') && $('aside').hidden)
    $('#home').setAttribute('aria-expanded',String(!$('aside').hidden))
  })
  $('#clear').onclick=()=>frames.forEach(w=>show(w.id,false))
  $('#reset').onclick=()=>{stack(false);layout();show('music');show('about')}
  windowMenus()
  const clock=$<HTMLTimeElement>('time')
  let timer=0
  let format=new Intl.DateTimeFormat(undefined,{timeStyle:'medium'})
  let offset=new Date().getTimezoneOffset()
  function tick(){
    clearTimeout(timer)
    if(document.hidden)return
    const now=new Date()
    if(now.getTimezoneOffset()!==offset){
      offset=now.getTimezoneOffset()
      format=new Intl.DateTimeFormat(undefined,{timeStyle:'medium'})
    }
    clock.textContent=format.format(now)
    clock.dateTime=now.toISOString()
    timer=window.setTimeout(tick,1000-now.getMilliseconds())
  }
  tick()
  document.addEventListener('visibilitychange',tick)
  window.addEventListener('pageshow',tick)
  window.addEventListener('focus',tick)
}

function windowMenus(){
  const menu=document.createElement('div')
  menu.id='context'
  menu.hidden=true
  menu.setAttribute('role','menu')
  document.body.append(menu)
  let previous:HTMLElement|null=null
  function dismiss(restore=false){
    menu.hidden=true
    if(restore)previous?.focus({preventScroll:true})
  }
  function open(win:HTMLElement|null,x:number,y:number){
    previous=document.activeElement as HTMLElement|null
    $('aside').hidden=true
    $('#home').setAttribute('aria-expanded','false')
    menu.replaceChildren()
    menu.setAttribute('aria-label',win?'Window actions':'Desktop actions')
    function item(label:string,key:string,action:()=>void,divider=false){
      const button=document.createElement('button')
      button.setAttribute('role','menuitem')
      if(divider)button.className='divider'
      const shortcut=document.createElement('kbd')
      shortcut.textContent=key
      button.append(label,shortcut)
      button.onclick=()=>{dismiss();action()}
      menu.append(button)
    }
    if(win){
      focus(win)
      item(stacked()?'Restore':'Maximize','Ctrl ↵',()=>stack(!stacked()))
      item('Minimize','',()=>show(win.id,false))
      if(frames.some(w=>w!==win && !w.hidden))item('Switch window','F6',()=>cycle())
      item('Close','',()=>win.querySelector<HTMLElement>('.close')!.click(),true)
    }else{
      item('Terminal','',()=>show('about'))
      item('iPod Classic','',()=>show('music'))
      item('Arrange windows','',()=>$('#reset').click(),true)
      item('Show wallpaper','',()=>$('#clear').click())
      item($('#weather').getAttribute('aria-pressed')==='true'?'Stop snow':'Start snow','',()=>$('#weather').click(),true)
    }
    menu.hidden=false
    menu.style.left=clamp(x,4,innerWidth-menu.offsetWidth-4)+'px'
    menu.style.top=clamp(y,4,innerHeight-menu.offsetHeight-4)+'px'
    menu.querySelector('button')!.focus({preventScroll:true})
  }
  document.addEventListener('contextmenu',e=>{
    const el=e.target as Element
    if(el.closest('input,a,nav,aside') || (el.closest('.shell') && getSelection()?.toString()))return
    e.preventDefault()
    open(el.closest('section'),e.clientX,e.clientY)
  })
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target as Node))dismiss()},true)
  window.addEventListener('blur',()=>dismiss())
  window.addEventListener('resize',()=>dismiss())
  document.addEventListener('keydown',e=>{
    if(!menu.hidden){
      if(e.key==='Escape'){e.preventDefault();dismiss(true);return}
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        const items=Array.from(menu.querySelectorAll('button'))
        const i=items.indexOf(document.activeElement as HTMLButtonElement)
        items[(i+(e.key==='ArrowUp'?-1:1)+items.length)%items.length].focus()
        return
      }
      if(e.key==='Tab')dismiss(true)
    }
    const current=frames.find(w=>!w.hidden && w.classList.contains('focused'))
    if(e.key==='F6'||(e.ctrlKey && e.key==='Tab')){
      e.preventDefault()
      dismiss()
      cycle(e.shiftKey)
    }else if(e.key==='Escape' && stacked())stack(false)
    else if(current && e.ctrlKey && e.key==='Enter'){
      e.preventDefault()
      stack(!stacked())
    }else if(e.shiftKey && e.key==='F10'){
      e.preventDefault()
      const rect=current?.getBoundingClientRect()
      open(current??null,rect?.left??10,(rect?.top??0)+29)
    }
  },true)
}
