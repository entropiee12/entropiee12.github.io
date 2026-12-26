import './style.css'
import { scene } from './scene'
import { player } from './player'

import { $ } from './dom'
const icon = (paths: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${paths}</svg>`
const cat = `<svg viewBox="0 0 32 28" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
<path d="M3 3h3v2h3v2h3v2h8V7h3V5h3V3h3v10h2v10h-3v2h-4v1H8v-1H4v-2H1V13h2z"/>
<path fill="#261d17" d="M5 7h2v2h2v2H5zm22 0h-2v2h-2v2h4zM8 15h3v4H8zm13 0h3v4h-3zm-7 3h4v2h-1v1h3v1h-4v-1h-1v1h-3v-1h3v-1h-1z"/></svg>`
const snow = icon('<path d="M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3 7l18 10M3 17 21 7M3 11l4-2-1-4m12 14-1-4 4-2M3 13l4 2-1 4M18 5l-1 4 4 2"/>')
const terminal = icon('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m6 9 3 3-3 3m6 0h5"/>')
const music = icon('<path d="M9 17V5l11-2v12M9 9l11-2"/><ellipse cx="6" cy="17" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>')
const github = 'https://github.com/entropiee12'
const album = 'https://music.youtube.com/browse/MPREb_PJmZSyRDlhg'
document.querySelector('#app')!.innerHTML = `
<div id="world"></div><canvas id="flakes" aria-hidden="true"></canvas>
<main>
<section id="about" aria-label="About Everett">
<header><span>${terminal} foggy@home: ~</span><button aria-label="Minimize terminal" data-toggle="about">−</button><button aria-label="Close terminal" data-toggle="about">×</button></header>
<div class="shell">
<div><b>foggy@home</b> <i>~</i> $ whoami</div>
<div class="profile"><div class="portrait">${cat}</div><div><h1>Everett Kamulda</h1><span>Developer &amp; designer</span><br><span>Portland, OR</span></div></div>
<div id="history" aria-live="polite"></div>
<form><label for="command"><b>foggy@home</b> <i>~</i> $</label><input id="command" autocomplete="off" spellcheck="false" aria-label="Terminal command" placeholder="type help" autocapitalize="off"></form>
</div></section>
<section id="music" aria-label="Music player">
<div class="pod">
<div class="glass"><div class="lcd">
<div class="strip"><span id="state">Ⅱ</span><strong id="heading">Now Playing</strong><span class="battery"></span></div>
<div id="now"><div class="record"><img src="${new URL('./cover.jpg',import.meta.url)}" alt="Flatsound album cover" draggable="false"><div><small id="count"></small><strong id="track"></strong><span>Flatsound</span></div></div>
<input type="range" aria-label="Seek preview" id="seek" min="0" max="30" value="0" step=".1">
<div class="times"><span id="elapsed">0:00</span><a id="preview" target="_blank" rel="noreferrer">iTunes preview ↗</a><span id="left">−0:30</span></div></div>
<div id="list" hidden></div></div></div>
<div class="wheel">
<button id="menu" aria-label="Track menu">MENU</button>
<button id="prev" aria-label="Previous track">▮◀◀</button>
<button id="next" aria-label="Next track">▶▶▮</button>
<button id="play" aria-label="Play or pause">▶ Ⅱ</button>
<button id="select" aria-label="Select track or play"></button>
</div></div>
<a class="album" target="_blank" rel="noreferrer" href="${album}">${music} Full album on YouTube Music ↗</a>
</section>
</main>
<nav aria-label="Desktop"><button id="home" aria-label="Desktop menu" aria-expanded="false">${cat} foggy</button>
<button aria-label="Toggle about" data-toggle="about">${terminal}<span>About</span></button>
<button aria-label="Toggle music" data-toggle="music">${music}<span>Music</span></button>
<a aria-label="GitHub" href="${github}" target="_blank" rel="noreferrer">${icon('<path d="M9 21v-3c-4 1-4-2-6-2m12 5v-4c0-1-.3-1.4-1-2 4-.4 7-2 7-7 0-1-.5-2-1.5-3 .4-1 .4-2 0-3-2 0-3 1-4 1.6a14 14 0 0 0-7 0C7.5 3 6 2 4.5 2c-.4 1-.4 2 0 3C3.5 6 3 7 3 8c0 5 3 6.6 7 7-.7.6-1 1-1 2v4"/>')}<span>GitHub ↗</span></a>
<button id="weather" aria-label="Toggle snow">${snow}</button><time></time></nav>
<aside hidden><button data-toggle="about">About me</button><button data-toggle="music">Music player</button><button id="clear">Show wallpaper</button></aside>`
const windows = ['about','music']
function show(id:string,open:boolean){
  $('#'+id).hidden=!open
  document.querySelectorAll('[data-toggle="'+id+'"]').forEach(b=>b.setAttribute('aria-pressed',String(open)))
}
windows.forEach(id=>show(id,true))
document.addEventListener('click',e=>{
  const target=e.target as Element
  const id=target.closest<HTMLElement>('[data-toggle]')?.dataset.toggle
  if(id) show(id,$('#'+id).hidden)
  $('aside').hidden=!(target.closest('#home') && $('aside').hidden)
  $('#home').setAttribute('aria-expanded',String(!$('aside').hidden))
})
$('#clear').onclick=()=>windows.forEach(id=>show(id,false))
const clock=()=> $('time').textContent=new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})
clock()
setInterval(clock,10000)
$('form').onsubmit=e=>{
  e.preventDefault()
  const input=$<HTMLInputElement>('#command')
  const cmd=input.value.trim().toLowerCase()
  input.value=''
  const out=$('#history')
  if(cmd==='music') show('music',true)
  if(cmd==='snow') $('#weather').click()
  out.textContent=cmd==='clear'?'':cmd==='whoami'?'Everett Kamulda · foggy':cmd==='music'?'Player opened.':cmd==='snow'?'Snow toggled.':cmd==='date'?new Date().toLocaleString():'Commands: whoami, music, snow, date, clear'
}
player()
scene()

