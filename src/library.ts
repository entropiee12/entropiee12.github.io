import { $ } from './dom'
import { tracks } from './tracks'
const cover=new URL('./cover.jpg',import.meta.url).href

const svg=(d:string)=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="${d}"/></svg>`
const play=svg('M6 3v18l15-9z')
const pause=svg('M5 3h5v18H5zm9 0h5v18h-5z')
const skip=svg('M3 4v16l13-8zm14 0h4v16h-4z')
const heart=svg('M12 21 3 12C-3 5 7-2 12 5c5-7 15 0 9 7Z')
const songs=svg('M9 5v11a4 3 0 1 0 2 3V9l9-2v7a4 3 0 1 0 2 3V2Z')
const album=tracks[0].title
const views=['Now Playing','Songs','Favorites']
const key='entropiee.favorites'
export function library(select:(i:number)=>void,toggle:()=>void,seek:(seconds:number)=>void){
  const stage=$('.stage')
  stage.insertAdjacentHTML('beforeend',`
    <div class="explore" role="group" aria-label="Explore music">
      <strong>Explore</strong>
      ${views.map((name,i)=>`<button>${[play,songs,heart][i]}${name}</button>`).join('')}
    </div>
    <div class="listening">
      <div class="musicBar"><span id="viewTitle"></span><span id="position"></span></div>
      <div id="playing">
        <div class="sleeve"><img src="${cover}" alt="Flatsound album artwork"><button id="favorite" aria-label="Favorite song">${heart}</button></div>
        <div class="metadata"><h2 id="songName"></h2><strong>Flatsound</strong><div>${album}</div></div>
        <div class="transport">
          <input type="range" aria-label="Seek song" min="0" value="0" step=".1" id="timeline">
          <div class="readout"><span id="passed"></span><span id="feedback" role="status"></span><span id="remaining"></span></div>
          <div class="buttons"><button id="backSong" aria-label="Previous song">${skip}</button><button id="listen" aria-label="Play or pause song"></button><button id="forwardSong" aria-label="Next song">${skip}</button></div>
        </div>
      </div>
      <div id="browser" hidden></div>
    </div>`)
  const tabs=Array.from(stage.querySelectorAll<HTMLButtonElement>('.explore button'))
  const browser=$('#browser'), slider=$<HTMLInputElement>('#timeline')
  let view=0,index=-1,playing=false
  let favorites=new Set<number>()
  try{favorites=new Set(JSON.parse(localStorage.getItem(key)??'[]'))}catch{/* session only */}
  const mark=()=>$('#favorite').setAttribute('aria-pressed',String(favorites.has(index)))
  function render(){
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===view)))
    $('#playing').hidden=!!view
    browser.hidden=!view
    $('#viewTitle').textContent=views[view]
    const count=view===1?tracks.length:favorites.size
    $('#position').textContent=view?count+(count===1?' song':' songs'):(index+1)+' of '+tracks.length
    if(!view)return
    browser.replaceChildren()
    tracks.forEach((track,i)=>{
      if(view===2 && !favorites.has(i))return
      const row=document.createElement('button')
      row.setAttribute('aria-current',String(i===index))
      row.innerHTML=`<span>${i===index && playing?play:i+1}</span><span></span><small>${Math.floor(track.duration/60)}:${String(Math.floor(track.duration)%60).padStart(2,'0')}</small>`
      row.children[1].textContent=track.title
      row.onclick=()=>{view=0;select(i);render()}
      browser.append(row)
    })
    if(!browser.childElementCount)browser.textContent='Tap the heart on the artwork to save a song here.'
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>{view=i;render()})
  $('#favorite').onclick=()=>{
    if(favorites.has(index))favorites.delete(index)
    else favorites.add(index)
    try{localStorage.setItem(key,JSON.stringify([...favorites]))}catch{/* session only */}
    mark()
  }
  $('#listen').onclick=toggle
  $('#backSong').onclick=()=>$('#prev').click()
  $('#forwardSong').onclick=()=>$('#next').click()
  slider.oninput=()=>seek(slider.valueAsNumber)
  return (current:number,running:boolean,length:number,position:number,status:string)=>{
    if(current!==index || running!==playing){
      index=current
      playing=running
      $('#songName').textContent=tracks[index].title
      $('#listen').innerHTML=running?pause:play
      mark()
      render()
    }
    slider.max=String(length)
    slider.value=String(position)
    slider.style.setProperty('--progress',100*position/length+'%')
    $('#passed').textContent=$('#elapsed').textContent
    $('#remaining').textContent=$('#left').textContent
    const message=status==='Now Playing'?'':status
    if($('#feedback').textContent!==message)$('#feedback').textContent=message
  }
}
