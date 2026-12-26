import { library } from './library'
import { tracks } from './tracks'
import { $ } from './dom'

function randomOpener(){
  const key='entropiee.lastOpener'
  let previous=-1
  try{previous=Number(localStorage.getItem(key)??-1)}catch{/* storage disabled */}
  const skip=tracks.length>1 && Number.isInteger(previous) && previous>=0 && previous<tracks.length
  const pick=Math.floor(Math.random()*(tracks.length-Number(skip)))
  const index=skip && pick>=previous?pick+1:pick
  try{localStorage.setItem(key,String(index))}catch{/* storage disabled */}
  return index
}

// Choose before requesting audio so the browser never preloads the wrong song.
const audio=$<HTMLAudioElement>('#album')
const opener=randomOpener()
audio.src=tracks[opener].url

export function player(){
  const list=$('#list'), seek=$<HTMLInputElement>('#seek')
  let index=0, selected=0, headingTimer=0
  const wrap=(n:number)=>(n+tracks.length)%tracks.length
  const time=(seconds:number)=>Math.floor(seconds/60)+':'+String(Math.floor(seconds)%60).padStart(2,'0')
  let status='Now Playing', watchdog=0, local='', request:AbortController|undefined
  const sync=library(i=>load(i,true),toggle,seconds=>{audio.currentTime=seconds;update()})
  function update(){
    const length=Number.isFinite(audio.duration)?audio.duration:tracks[index].duration
    seek.max=String(length)
    seek.value=String(audio.currentTime)
    seek.style.setProperty('--progress',100*audio.currentTime/length+'%')
    $('#elapsed').textContent=time(audio.currentTime)
    $('#left').textContent='−'+time(Math.ceil(length-audio.currentTime))
    sync(index,!audio.paused || !!request,length,audio.currentTime,headingTimer?$('#heading').textContent || status:status)
    $('#state').textContent=status==='Loading…' || request?'…':audio.paused?'Ⅱ':'▶'
  }
  const title=()=>$('#heading').textContent=list.hidden?status:'Songs'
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
  function show(message:string){
    status=message
    clearTimeout(headingTimer)
    headingTimer=0
    title()
    update()
  }
  function cancel(){
    clearTimeout(watchdog)
    request?.abort()
    request=undefined
  }
  function fail(){
    cancel()
    audio.pause()
    show('Tap to retry')
  }
  // A failed range request can leave play() pending indefinitely.
  // Only fetch the entire track if streaming fails to make progress.
  async function download(){
    if(request)return
    if(local)return fail()
    clearTimeout(watchdog)
    const controller=request=new AbortController()
    const position=audio.currentTime
    show('Downloading…')
    const timeout=setTimeout(()=>controller.abort(),90000)
    try{
      const response=await fetch(tracks[index].url+'?full=1',{signal:controller.signal})
      if(response.status!==200)throw Error('Incomplete track')
      const data=await response.blob()
      if(request!==controller)return
      local=URL.createObjectURL(data.slice(0,data.size,'audio/mpeg'))
      request=undefined
      audio.src=local
      if(position)audio.currentTime=position
      startPlayback()
    }catch{
      if(request===controller)fail()
    }finally{clearTimeout(timeout)}
  }
  function buffering(){
    if(request)return
    show('Loading…')
    clearTimeout(watchdog)
    const position=audio.currentTime
    watchdog=window.setTimeout(()=>{
      if(!audio.paused && audio.currentTime===position)void download()
    },6500)
  }
  function startPlayback(){
    buffering()
    audio.play().catch(e=>{
      if(e.name==='AbortError')return
      if(e.name==='NotAllowedError'){
        if(audio.paused){clearTimeout(watchdog);show('Tap to play')}
      }
      else void download()
    })
  }
  function toggle(){
    if(request || !audio.paused){
      cancel()
      audio.pause()
      show('Paused')
    }else if(audio.error || status==='Tap to retry')load(index,true)
    else startPlayback()
  }
  function load(n:number,start:boolean,initial=false){
    cancel()
    if(local)URL.revokeObjectURL(local)
    local=''
    status='Now Playing'
    index=wrap(n)
    const track=tracks[index]
    if(!initial || audio.getAttribute('src')!==track.url){
      audio.autoplay=false
      audio.src=track.url
    }
    $('#track').textContent=track.title
    $('#track').title=track.title
    $('#count').textContent=(index+1)+' of '+tracks.length
    $('#duration').textContent=time(track.duration)
    menu(false)
    update()
    if(start){
      if(initial && !audio.paused && audio.readyState>=HTMLMediaElement.HAVE_FUTURE_DATA)started()
      else startPlayback()
    }
  }
  tracks.forEach((t,i)=>{
    const row=document.createElement('button')
    row.textContent=(i+1)+'. '+t.title
    row.title=t.title
    row.onclick=()=>load(i,true)
    list.append(row)
  })
  seek.oninput=()=>{audio.currentTime=seek.valueAsNumber;update()}
  audio.ontimeupdate=audio.onloadedmetadata=audio.onplay=update
  audio.onwaiting=()=>{if(!audio.paused)buffering()}
  function started(){
    audio.autoplay=false
    unlock.abort()
    cancel()
    show('Now Playing')
  }
  audio.onplaying=started
  audio.onpause=()=>{if(audio.paused && !request && !audio.error && !audio.ended){
    clearTimeout(watchdog)
    show('Paused')
  }}
  audio.onerror=()=>{
    if(!audio.error)return
    if(request)return
    if(status==='Loading…' || !audio.paused)void download()
    else fail()
  }
  audio.onended=()=>load(index+1,true)
  const expanded=()=>$('#music').classList.contains('stack')
  $('#menu').onclick=()=>{
    if(expanded()){
      const tabs=document.querySelectorAll<HTMLButtonElement>('.explore button')
      tabs[$('#browser').hidden?1:0].click()
    }else menu(list.hidden)
  }
  $('#select').onclick=$('#play').onclick=()=>expanded() || list.hidden?toggle():load(selected,true)
  function step(dir:number){
    if(expanded() || list.hidden) load(index+dir,!!request || !audio.paused)
    else {selected=wrap(selected+dir);highlight()}
  }
  $('#next').onclick=()=>step(1)
  $('#prev').onclick=()=>step(-1)
  function rotate(dir:number){
    if(!expanded() && !list.hidden) return step(dir)
    audio.volume=Math.max(0,Math.min(1,audio.volume+dir*.05))
    $('#heading').textContent='Volume '+Math.round(audio.volume*100)+'%'
    if(expanded())$('#feedback').textContent=$('#heading').textContent
    clearTimeout(headingTimer)
    headingTimer=window.setTimeout(()=>{headingTimer=0;title();update()},1200)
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
  // Some browsers require a trusted gesture before playing audible media.
  // Give explicit player controls first say so Play doesn't immediately pause.
  const unlock=new AbortController()
  function firstGesture(event:Event){
    if(!event.isTrusted)return
    if(event instanceof KeyboardEvent && (event.ctrlKey || event.metaKey || event.altKey || event.repeat ||
      ['Shift','Alt','Control','Meta','Tab'].includes(event.key)))return
    if(event instanceof PointerEvent){
      // Mouse activation happens on press, touch and pen on release.
      if(event.button!==0 || !event.isPrimary)return
      if(event.type==='pointerdown' && event.pointerType!=='mouse')return
      if(event.type==='pointerup' && event.pointerType==='mouse')return
    }
    const target=event.target
    if(target instanceof Element){
      if(target.closest('#music .close')){
        unlock.abort()
        audio.autoplay=false
        return
      }
      if(target.closest('#play,#select,#listen,#browser button,#list button'))return
    }
    if(audio.paused && !request && !audio.error)startPlayback()
  }
  // Stay armed until playback actually starts, even if a gesture was rejected.
  for(const type of ['pointerdown','pointerup','click','keydown']){
    document.addEventListener(type,firstGesture,{capture:true,signal:unlock.signal})
  }
  $('#music').addEventListener('windowclose',()=>{
    unlock.abort()
    audio.autoplay=false
    cancel()
    audio.pause()
    show('Paused')
  })
  load(opener,true,true)
}
