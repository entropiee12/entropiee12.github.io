import { $ } from './dom'

const clamp=(n:number,min:number,max:number)=>Math.max(Math.min(min,max),Math.min(n,max))
const frames:HTMLElement[]=[]
let top=1
function focus(win:HTMLElement){
  frames.forEach(w=>w.classList.toggle('focused',w===win))
  win.style.zIndex=String(++top)
}
export function show(id:string,open=true){
  const win=$('#'+id)
  win.hidden=!open
  document.querySelectorAll('[data-toggle="'+id+'"]').forEach(b=>b.setAttribute('aria-pressed',String(open)))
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
    frames.forEach(win=>delete win.dataset.zoom)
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
      if(win.dataset.zoom){
        place(win,...JSON.parse(win.dataset.zoom) as [number,number,number,number])
        delete win.dataset.zoom
      }else{
        win.dataset.zoom=JSON.stringify(rect())
        const size=Math.min(main.clientWidth-14,(main.clientHeight-50)/1.6,410)
        place(win,pod?(main.clientWidth-size)/2:6,pod?(main.clientHeight-size*1.6-30)/2:6,pod?size:main.clientWidth-12,main.clientHeight-12)
      }
    }
    win.querySelector<HTMLElement>('.zoom')!.onclick=zoom
    bar.ondblclick=e=>{if(!(e.target as Element).closest('button'))zoom()}
    function start(handle:HTMLElement,resize:boolean){
      function adjust([x,y,w,h]:readonly number[],dx:number,dy:number){
        delete win.dataset.zoom
        if(resize){
          const dw=pod && Math.abs(dy)>Math.abs(dx)*1.6?dy/1.6:dx
          place(win,x,y,Math.min(w+dw,main.clientWidth-x-6,pod?(main.clientHeight-y-36)/1.6:Infinity),Math.min(h+dy,main.clientHeight-y-6))
        }else place(win,x+dx,y+dy,w,h)
      }
      handle.onpointerdown=e=>{
        if(e.button!==0 || (handle===bar && (e.target as Element).closest('button')))return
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
        if((e.target as Element).closest('.wheel,.lcd,button,input,a'))return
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
  $('#reset').onclick=()=>{layout();show('music');show('about')}
  const clock=()=> $('time').textContent=new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})
  clock()
  setInterval(clock,10000)
}
