import { $ } from './dom'

const clamp=(n:number,min:number,max:number)=>Math.max(Math.min(min,max),Math.min(n,max))
const frames:HTMLElement[]=[]
type App='about'|'notes'
const appOf=(win:HTMLElement)=>win.dataset.app??win.id
let top=1
function stack(enabled:boolean){
  const main=$('main')
  const shell=$('.shell')
  const atPrompt=shell.clientHeight>0 && shell.scrollHeight-shell.scrollTop-shell.clientHeight<3
  main.classList.toggle('stacked',enabled)
  const open=frames.filter(w=>!w.hidden)
  const width=Math.min(160,(main.clientWidth-12)/Math.max(1,open.length))
  main.classList.toggle('compact',width<115)
  main.style.setProperty('--tab',width+'px')
  for(const win of frames){
    const bar=win.querySelector('header')!
    const label=labelOf(win)
    if(win.id==='music')bar.querySelector('span')!.textContent=enabled?'Music':'iPod Classic'
    if(win.id==='files')bar.querySelector('span')!.textContent='Files'
    if(appOf(win)==='about')bar.querySelector('span')!.textContent=enabled?label:label+' — entropiee@home'
    bar.setAttribute('aria-label',enabled?label+' tab':'Move '+label+' with arrow keys')
    bar.querySelector('.zoom')!.setAttribute('aria-label',(enabled?'Restore ':'Zoom ')+label)
    win.style.setProperty('--tab-left',Math.max(0,open.indexOf(win))*width+'px')
    if(appOf(win)==='notes')bar.querySelector('span')!.textContent=enabled?(win.dataset.app?win.dataset.file!:'Notes'):win.dataset.file+' — Notepad'
    win.classList.toggle('stack',enabled)
  }
  if(atPrompt)shell.scrollTop=shell.scrollHeight
}
function stacked(){return $('main').classList.contains('stacked')}
function activate(win:HTMLElement){
  win.classList.remove('shade')
  focus(win)
  win.querySelector<HTMLElement>(win.id==='files'?'.homeDir':appOf(win)==='about'?'.command':appOf(win)==='notes'?'textarea':stacked()?'.explore button[aria-pressed=true]':'#play')!.focus({preventScroll:true})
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
  syncDock()
}
let space=0
const names=['Desk','Studio','Quiet']
const owner=new Map<HTMLElement,number>()
const minimized=new Set<HTMLElement>()
const zoomed=new Set<number>()
const labelOf=(win:HTMLElement)=>win.getAttribute('aria-label')==='Music player'?'Music':win.getAttribute('aria-label')!
const dockTile=(win:HTMLElement)=>$('nav [data-toggle="'+appOf(win)+'"]')
function syncDock(){
  const icons=$('#icons')
  icons.replaceChildren()
  for(const base of frames.slice(0,4)){
    const tile=dockTile(base)
    const group=frames.filter(w=>appOf(w)===base.id && owner.has(w))
    const visible=group.filter(w=>!w.hidden)
    tile.dataset.state=visible.length?'open':group.some(w=>owner.get(w)===space)?'mini':group.length?'away':'closed'
    tile.dataset.active=String(visible.some(w=>w.classList.contains('focused')))
    tile.setAttribute('aria-pressed',String(!!visible.length))
    tile.title=labelOf(base)+(group.length>1?' · '+group.length+' windows':'')
    for(const win of group){
      if(owner.get(win)!==space || !minimized.has(win))continue
      const icon=document.createElement('button')
      icon.append(tile.querySelector('svg')!.cloneNode(true),win.dataset.file??labelOf(win))
      icon.setAttribute('aria-label','Restore '+labelOf(win)+' window')
      icon.onclick=()=>show(win.id)
      icons.append(icon)
    }
  }
}
function refresh(preferred?:HTMLElement){
  for(const w of frames)w.hidden=owner.get(w)!==space || minimized.has(w)
  const visible=frames.filter(w=>!w.hidden).sort((a,b)=>Number(b.style.zIndex)-Number(a.style.zIndex))
  const active=preferred && !preferred.hidden?preferred:visible[0]
  stack(!!active && zoomed.has(space))
  if(active){
    if(stacked())active.classList.remove('shade')
    focus(active)
  }
  else syncDock()
  $('#space').textContent=(space+1)+' · '+names[space]
}
function switchSpace(n:number){
  space=(n+names.length)%names.length
  $('#spaces').hidden=true
  $('#space').setAttribute('aria-expanded','false')
  refresh()
}
function send(win:HTMLElement,n:number){
  owner.set(win,n)
  win.classList.remove('shade')
  refresh()
}
function minimize(win:HTMLElement){
  minimized.add(win)
  refresh()
}
function shade(win:HTMLElement){
  if(stacked())return
  win.classList.toggle('shade')
  focus(win)
}
function toggleStack(win:HTMLElement){
  if(stacked())zoomed.delete(space)
  else{
    zoomed.add(space)
    frames.filter(w=>!w.hidden).forEach(w=>w.classList.remove('shade'))
  }
  refresh(win)
}
export function show(id:string,open=true){
  const win=$('#'+id)
  minimized.delete(win)
  win.classList.remove('shade')
  if(open){
    space=owner.get(win)??space
    owner.set(win,space)
  }else{
    owner.delete(win)
    win.dispatchEvent(new Event('windowclose'))
    if(win.dataset.app){
      win.dispatchEvent(new Event('dispose'))
      frames.splice(frames.indexOf(win),1)
      win.remove()
    }
  }
  refresh(open?win:undefined)
}
function workspaces(){
  const menu=$('#spaces')
  $('#previousSpace').onclick=()=>switchSpace(space-1)
  $('#nextSpace').onclick=()=>switchSpace(space+1)
  $('#space').onclick=()=>{
    menu.hidden=!menu.hidden
    $('#space').setAttribute('aria-expanded',String(!menu.hidden))
    menu.replaceChildren()
    names.forEach((name,i)=>{
      const button=document.createElement('button')
      const apps=frames.filter(w=>owner.get(w)===i).map(labelOf)
      button.textContent=(i+1)+' · '+name+'  —  '+(apps.join(', ')||'Empty')
      button.setAttribute('aria-current',String(space===i))
      button.onclick=()=>switchSpace(i)
      menu.append(button)
    })
  }
  document.addEventListener('pointerdown',e=>{
    if(!(e.target as Element).closest('#spaces,#space')){
      menu.hidden=true
      $('#space').setAttribute('aria-expanded','false')
    }
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      menu.hidden=$('aside').hidden=true
      $('#space').setAttribute('aria-expanded','false')
      $('#home').setAttribute('aria-expanded','false')
    }
    if(!e.altKey || e.metaKey || e.ctrlKey || !/^Digit[123]$/.test(e.code))return
    e.preventDefault()
    const n=Number(e.code.slice(-1))-1
    const win=frames.find(w=>!w.hidden && w.classList.contains('focused'))
    if(e.shiftKey && win)send(win,n)
    else switchSpace(n)
  })
}
export function desktop(init:(win:HTMLElement)=>void){
  const main=$('main')
  frames.push($('#about'),$('#music'),$('#notes'),$('#files'))
  function place(win:HTMLElement,x:number,y:number,width:number,height:number){
    const pod=win.id==='music', w=main.clientWidth,h=main.clientHeight
    width=clamp(width,pod?196:280,Math.min(w-12,pod?(h-42)/1.6:w))
    height=pod?Math.ceil(width*1.6)+29:clamp(height,160,h-12)
    Object.assign(win.style,{left:clamp(x,6,w-width-6)+'px',top:clamp(y,6,h-height-6)+'px',width:width+'px',height:height+'px'})
  }
  function move(win:HTMLElement,x:number,y:number,w:number,h:number){
    place(win,x,y,w,h)
    win.dispatchEvent(new Event('windowmove'))
  }
  function layout(){
    const w=main.clientWidth,h=main.clientHeight
    // Leave room for snow between the note and the terminal.
    const gap=clamp(h*.048,14,36)
    const bottom=h-clamp(h*.026,8,24)
    const termHeight=clamp(h*.43,Math.min(248,h*.49),324)
    const termY=bottom-termHeight
    const noteY=clamp(h*.012,8,18)
    const pod=clamp(Math.min(w*.24,h*.40),196,300)
    const podX=Math.min(w-pod-12,w*.755-pod/2)
    const noteWidth=Math.min(w*.49,442)
    const narrow=w<700
    place(frames[0],w*.024,termY,Math.min(w*.56,518),termHeight)
    place(frames[1],narrow?(w-pod)/2:podX,(h-pod*1.6-29)*.53,pod,0)
    place(frames[2],narrow?10:Math.max(8,Math.min(w*.225,podX-noteWidth-28)),noteY,
      narrow?w-20:noteWidth,narrow?Math.min(h-40,378):Math.min(378,termY-gap-noteY))
    place(frames[3],w*.23,h*.16,Math.min(484,w-18),Math.min(355,h-20))
    for(const win of frames.slice(4)){
      place(win,parseFloat(win.style.left),parseFloat(win.style.top),parseFloat(win.style.width),parseFloat(win.style.height))
    }
    if(stacked())stack(true)
  }
  function mount(win:HTMLElement){
    const pod=win.id==='music'
    const name=labelOf(win)
    win.insertAdjacentHTML('afterbegin',`<header tabindex="0" aria-label="Move ${name} with arrow keys"><button class="close" aria-label="Close ${name}"></button><span>${pod?'iPod Classic':'Terminal — entropiee@home'}</span><button class="mini" aria-label="Minimize ${name}"></button><button class="zoom" aria-label="Zoom ${name}"></button></header>`)
    win.insertAdjacentHTML('beforeend',`<button class="grip" aria-label="Resize ${name} with arrow keys"></button>`)
    win.onpointerdown=()=>focus(win)
    win.addEventListener('focusin',()=>{if(!win.classList.contains('focused'))focus(win)})
    const bar=win.querySelector('header')!
    bar.title='Right-click or hold for window actions'
    const grip=win.querySelector<HTMLElement>('.grip')!
    let floating:readonly [number,number,number,number]|undefined
    const rect=()=>[win.offsetLeft,win.offsetTop,win.offsetWidth,parseFloat(win.style.height)] as const
    win.querySelector<HTMLElement>('.close')!.onclick=()=>{
      show(win.id,false)
    }
    win.querySelector<HTMLElement>('.mini')!.onclick=()=>minimize(win)
    function zoom(){toggleStack(win)}
    bar.onauxclick=e=>{if(e.button===1)shade(win)}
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
        }else move(win,x+dx,y+dy,w,h)
      }
      handle.onpointerdown=e=>{
        if(e.button!==0 || (handle===bar && (e.target as Element).closest('button')))return
        if(stacked())return
        let initial=rect()
        let dragged=false
        handle.setPointerCapture(e.pointerId)
        const preview=$('#snap')
        let side=0
        handle.onpointermove=ev=>{
          if(!handle.hasPointerCapture(ev.pointerId))return
          const dx=ev.clientX-e.clientX,dy=ev.clientY-e.clientY
          if(!dragged && Math.hypot(dx,dy)<4)return
          if(!dragged && floating){
            if(!resize)initial=[initial[0],initial[1],floating[2],floating[3]]
            floating=undefined
          }
          dragged=true
          adjust(initial,dx,dy)
          if(resize || main.clientWidth<620)return
          side=ev.clientX<24?-1:ev.clientX>main.clientWidth-24?1:0
          preview.hidden=!side
          if(!side)return
          const w=pod?initial[2]:main.clientWidth/2-9
          Object.assign(preview.style,{left:(side<0?6:main.clientWidth-w-6)+'px',width:w+'px',
            top:(main.offsetTop+(pod?win.offsetTop:6))+'px',height:(pod?initial[3]:main.clientHeight-12)+'px'})
        }
        handle.onpointerup=()=>{
          if(side){
            floating=initial
            const w=pod?initial[2]:main.clientWidth/2-9
            place(win,side<0?6:main.clientWidth-w-6,pod?win.offsetTop:6,w,main.clientHeight-12)
          }
        }
        handle.onlostpointercapture=()=>{preview.hidden=true;handle.onpointermove=handle.onpointerup=null}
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
        body.onpointermove=ev=>{if(body.hasPointerCapture(ev.pointerId))move(win,x+ev.clientX-e.clientX,y+ev.clientY-e.clientY,w,h)}
        body.onlostpointercapture=()=>body.onpointermove=null
      })
    }
  }
  frames.forEach(mount)
  const serial={about:1,notes:1}
  function spawn(app:App){
    const win=document.createElement('section')
    win.id=app+'-'+(++serial[app])
    win.dataset.app=app
    win.hidden=true
    win.setAttribute('aria-label',labelOf($('#'+app))+' '+serial[app])
    main.append(win)
    init(win)
    frames.push(win)
    mount(win)
    const offset=((frames.length-5)%7)*26
    const width=Math.min(main.clientWidth-20,app==='notes'?442:518)
    const height=Math.min(main.clientHeight-20,app==='notes'?378:324)
    place(win,(main.clientWidth-width)*.42+offset,(main.clientHeight-height)*.38+offset,width,height)
    win.dispatchEvent(new Event('windowopen',{bubbles:true}))
    show(win.id)
    activate(win)
  }
  layout()
  workspaces()
  function arrange(){
    const keepFiles=owner.has(frames[3])
    zoomed.clear()
    owner.clear()
    minimized.clear()
    if(main.clientWidth<700 || main.clientHeight<400)zoomed.add(space)
    for(const win of frames){
      if(win.id==='files'&&!keepFiles)continue
      owner.set(win,space)
      win.classList.remove('shade')
    }
    refresh(frames[2])
  }
  arrange()
  addEventListener('resize',layout)
  document.addEventListener('click',e=>{
    const el=e.target as Element
    const id=el.closest<HTMLElement>('[data-toggle]')?.dataset.toggle
    if(id){
      const local=frames.filter(w=>appOf(w)===id && owner.get(w)===space)
      const target=local.sort((a,b)=>Number(b.style.zIndex)-Number(a.style.zIndex))[0]??$('#'+id)
      show(target.id)
      if(matchMedia('(pointer:fine)').matches)activate(target)
    }
    $('aside').hidden=!(el.closest('#home') && $('aside').hidden)
    $('#home').setAttribute('aria-expanded',String(!$('aside').hidden))
  })
  $('#clear').onclick=()=>frames.filter(w=>!w.hidden).forEach(minimize)
  $('#reset').onclick=()=>{layout();arrange()}
  $('#newTerminal').onclick=()=>spawn('about')
  $('#newNotepad').onclick=()=>spawn('notes')
  windowMenus(spawn)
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

function windowMenus(spawn:(app:App)=>void){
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
  function open(win:HTMLElement|null,x:number,y:number,dock?:string){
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
    function listWindows(app?:string){
      let first=true
      for(const w of frames){
        const desk=owner.get(w)
        if(desk===undefined || (app && appOf(w)!==app))continue
        item((w.classList.contains('focused') && !w.hidden?'✓ ':'')+(w.dataset.file??labelOf(w)),
          names[desk]+(minimized.has(w)?' · Mini':''),()=>{show(w.id);activate(w)},first)
        first=false
      }
    }
    if(dock){
      if(dock==='notes' || dock==='about')item('New '+labelOf($('#'+dock)),'',()=>spawn(dock))
      if(!owner.has($('#'+dock)))item('Open '+labelOf($('#'+dock)),'',()=>show(dock))
      listWindows(dock)
    }else if(win){
      focus(win)
      const app=appOf(win)
      if(app==='about'||app==='notes')item('New '+labelOf($('#'+app)),'',()=>spawn(app))
      item(stacked()?'Restore':'Maximize','Ctrl ↵',()=>toggleStack(win))
      if(!stacked())item(win.classList.contains('shade')?'Unroll':'Roll up','Middle click',()=>shade(win))
      item('Minimize','',()=>minimize(win))
      names.forEach((name,i)=>{
        if(i!==space)item('Move to '+name,'Alt ⇧ '+(i+1),()=>send(win,i))
      })
      if(frames.some(w=>w!==win && !w.hidden))item('Switch window','F6',()=>cycle())
      item('Close','',()=>win.querySelector<HTMLElement>('.close')!.click(),true)
    }else{
      item('Files','',()=>show('files'))
      item('New Terminal','',()=>spawn('about'))
      item('New Notepad','',()=>spawn('notes'))
      item('iPod Classic','',()=>show('music'))
      if(!owner.has($('#about')))item('Open Terminal','',()=>show('about'))
      if(!owner.has($('#notes')))item('Open Notepad','',()=>show('notes'))
      names.forEach((name,i)=>item((i===space?'✓ ':'')+name,'Alt '+(i+1),()=>switchSpace(i),i===0))
      if(frames.some(w=>owner.get(w)===space && minimized.has(w)))item('Restore minimized','',()=>{
        for(const w of frames)if(owner.get(w)===space)minimized.delete(w)
        refresh()
      })
      item('Arrange windows','',()=>$('#reset').click(),true)
      item('Show wallpaper','',()=>$('#clear').click())
      item($('#weather').getAttribute('aria-pressed')==='true'?'Stop snow':'Start snow','',()=>$('#weather').click(),true)
      listWindows()
    }
    menu.scrollTop=0
    menu.hidden=false
    menu.style.left=clamp(x,4,innerWidth-menu.offsetWidth-4)+'px'
    menu.style.top=clamp(y,4,innerHeight-menu.offsetHeight-4)+'px'
    menu.querySelector('button')!.focus({preventScroll:true})
  }
  // Keep a normal drag responsive. Only a stationary touch opens the menu.
  let hold=0,press:PointerEvent|undefined
  function cancelHold(){clearTimeout(hold);press=undefined}
  document.addEventListener('pointerdown',e=>{
    cancelHold()
    const el=e.target as Element
    const win=el.closest<HTMLElement>('section')
    if(e.pointerType!=='touch' || !win || !el.closest('header') || el.closest('button'))return
    press=e
    hold=window.setTimeout(()=>{
      const bar=win.querySelector('header')!
      if(bar.hasPointerCapture(e.pointerId))bar.releasePointerCapture(e.pointerId)
      open(win,e.clientX,e.clientY+12)
    },480)
  },true)
  document.addEventListener('pointermove',e=>{
    if(press && Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)>=4)cancelHold()
  },true)
  for(const type of ['pointerup','pointercancel','blur'])window.addEventListener(type,cancelHold)
  document.addEventListener('contextmenu',e=>{
    cancelHold()
    const el=e.target as Element
    const dock=el.closest<HTMLElement>('nav [data-toggle]')?.dataset.toggle
    if(dock){e.preventDefault();open(null,e.clientX,e.clientY,dock);return}
    if(el.closest('input,textarea,select,a,nav,aside,#clip,#spaces,#icons') || (el.closest('.shell') && getSelection()?.toString()))return
    e.preventDefault()
    open(el.closest('section'),e.clientX,e.clientY)
  })
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target as Node))dismiss()},true)
  window.addEventListener('blur',()=>dismiss())
  window.addEventListener('resize',()=>dismiss())
  document.addEventListener('keydown',e=>{
    const search=document.querySelector<HTMLElement>('section.focused .searchNote:not([hidden])')
    if(e.key==='Escape' && menu.hidden && search){search.querySelector<HTMLElement>('.endSearch')!.click();return}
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
    }else if(e.key==='Escape' && stacked() && current)toggleStack(current)
    else if(current && e.ctrlKey && e.key==='Enter'){
      e.preventDefault()
      toggleStack(current)
    }else if(e.shiftKey && e.key==='F10'){
      e.preventDefault()
      const rect=current?.getBoundingClientRect()
      open(current??null,rect?.left??10,(rect?.top??0)+29)
    }
  },true)
}
