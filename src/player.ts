import { tracks } from './tracks'
import { $ } from './dom'

export function player(){
  const audio=new Audio()
  document.body.append(audio)
  audio.preload='none'
  const list=$('#list'), seek=$<HTMLInputElement>('#seek')
  let index=0, selected=0, headingTimer=0
  const wrap=(n:number)=>(n+tracks.length)%tracks.length
  const time=(seconds:number)=>Math.floor(seconds/60)+':'+String(Math.floor(seconds)%60).padStart(2,'0')
  function update(){
    const length=Number.isFinite(audio.duration)?audio.duration:tracks[index].duration
    seek.max=String(length)
    seek.value=String(audio.currentTime)
    seek.style.setProperty('--progress',100*audio.currentTime/length+'%')
    $('#elapsed').textContent=time(audio.currentTime)
    $('#left').textContent='−'+time(Math.ceil(length-audio.currentTime))
    $('#state').textContent=audio.paused?'Ⅱ':'▶'
  }
  const title=()=>$('#heading').textContent=list.hidden?'Now Playing':'Songs'
  function highlight(){
    Array.from(list.children).forEach((row,n)=>row.classList.toggle('active',n===selected))
    const row=list.children[selected] as HTMLElement
    list.scrollTop=row.offsetTop-list.clientHeight/2+row.offsetHeight/2
  }
  function menu(open:boolean){
    list.hidden=!open
    $('#now').hidden=open
    selected=index
    if(open) highlight()
    title()
  }
  function error(){ $('#heading').textContent='Track unavailable' }
  function toggle(){
    if(audio.paused) {
      title()
      audio.play().catch(e=>{if(e.name!=='AbortError')error()})
    } else audio.pause()
  }
  function load(n:number,start:boolean){
    index=wrap(n)
    const track=tracks[index]
    audio.src=track.url
    audio.load()
    $('#track').textContent=track.title
    $('#track').title=track.title
    $('#count').textContent=(index+1)+' of '+tracks.length
    $('#duration').textContent=time(track.duration)
    menu(false)
    update()
    if(start) toggle()
  }
  tracks.forEach((t,i)=>{
    const row=document.createElement('button')
    row.textContent=(i+1)+'. '+t.title
    row.title=t.title
    row.onclick=()=>load(i,true)
    list.append(row)
  })
  seek.oninput=()=>{audio.currentTime=seek.valueAsNumber;update()}
  audio.ontimeupdate=audio.onloadedmetadata=audio.onplay=audio.onpause=update
  audio.onerror=error
  audio.onended=()=>load(index+1,true)
  $('#menu').onclick=()=>menu(list.hidden)
  $('#select').onclick=$('#play').onclick=()=>list.hidden?toggle():load(selected,true)
  function step(dir:number){
    if(list.hidden) load(index+dir,!audio.paused)
    else {selected=wrap(selected+dir);highlight()}
  }
  $('#next').onclick=()=>step(1)
  $('#prev').onclick=()=>step(-1)
  function rotate(dir:number){
    if(!list.hidden) return step(dir)
    audio.volume=Math.max(0,Math.min(1,audio.volume+dir*.05))
    $('#heading').textContent='Volume '+Math.round(audio.volume*100)+'%'
    clearTimeout(headingTimer)
    headingTimer=window.setTimeout(title,1200)
  }
  const wheel=$('.wheel')
  let angle=0, delta=0, moved=false
  const bearing=(e:PointerEvent)=>{
    const r=wheel.getBoundingClientRect()
    return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)
  }
  wheel.onpointerdown=e=>{
    moved=false
    if(e.target===$('#select'))return
    angle=bearing(e);delta=0
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }
  wheel.onpointermove=e=>{
    if(!e.buttons || e.target===$('#select') || !(e.target as HTMLElement).hasPointerCapture(e.pointerId))return
    const next=bearing(e), diff=next-angle
    angle=next
    delta+=Math.atan2(Math.sin(diff),Math.cos(diff))
    if(Math.abs(delta)>.36){moved=true;rotate(Math.sign(delta));delta=0}
  }
  wheel.addEventListener('click',e=>{if(moved && e.detail)e.stopPropagation()},true)
  wheel.onwheel=e=>{e.preventDefault();rotate(Math.sign(e.deltaY))}
  load(0,false)
}
