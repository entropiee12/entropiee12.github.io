import { files, folderIcon } from './files'
import './files.css'
import { bootSound } from './boot'
import './style.css'
import './dock.css'
import { notepad,noteIcon } from './notepad'
import { scene } from './scene'
import { player } from './player'

const icon = (paths: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${paths}</svg>`
import { desktop } from './desktop'
import { shell } from './shell'
const snow = icon('<path d="M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3 7l18 10M3 17 21 7M3 11l4-2-1-4m12 14-1-4 4-2M3 13l4 2-1 4M18 5l-1 4 4 2"/>')
const terminal = `<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#3b3026" stroke-width="1.5">
<path fill="#897d6e" d="M7 10 12 5h32v29l-6 6H7z"/>
<rect x="4" y="9" width="36" height="31" rx="2" fill="#ebe0cc"/>
<rect x="8" y="13" width="28" height="20" rx="2" fill="#252019"/>
<path d="m12 17 5 5-5 5m8 0h9" fill="none" stroke="#ffd071" stroke-width="2.5"/>
<path d="M29 36h6" stroke="#92846c" stroke-width="2"/><path d="M10 36h3" stroke="#b46924" stroke-width="2"/></svg>`
const music = `<svg viewBox="0 0 48 48" aria-hidden="true">
<rect x="11" y="3" width="28" height="43" rx="5" fill="#86796b" stroke="#443931"/>
<rect x="9" y="2" width="28" height="42" rx="4" fill="#fff9ed" stroke="#544b42"/>
<rect x="12" y="5" width="22" height="15" rx="2" fill="#282522"/>
<path fill="#fac367" d="M14 7h18v11H14z"/><path stroke="#6b4623" d="M16 10h14m-14 3h9m-9 3h11"/>
<circle cx="23" cy="32" r="9" fill="#36312f"/><circle cx="23" cy="32" r="3.8" fill="#eee6da"/></svg>`
const github = 'https://github.com/entropiee12'
document.querySelector('#app')!.innerHTML = `
<div id="world"></div><canvas id="flakes" aria-hidden="true"></canvas>
<main>
<section id="about" aria-label="Terminal">
<div class="shell"><div class="history" aria-live="polite"></div>
<form><label for="command"></label><input class="command" id="command" placeholder=" " autocomplete="off" spellcheck="false" aria-label="Terminal command" autocapitalize="off"></form>
</div></section>
<section id="music" aria-label="Music player">
<div class="stage"><div class="pod">
<div class="glass"><div class="lcd">
<div class="strip"><span id="state">Ⅱ</span><strong id="heading">Now Playing</strong><span class="battery"></span></div>
<div id="now"><div class="record"><img src="${new URL('./cover.jpg',import.meta.url)}" alt="Flatsound album cover" draggable="false"><div><small id="count"></small><strong id="track"></strong><span>Flatsound</span></div></div>
<input type="range" aria-label="Seek song" id="seek" min="0" max="0" value="0" step=".1">
<div class="times"><span id="elapsed">0:00</span><span id="duration"></span><span id="left">−0:00</span></div></div>
<div id="list" hidden></div></div></div>
<div class="wheel">
<button id="menu" aria-label="Track menu">MENU</button>
<button id="prev" aria-label="Previous track">▮◀◀</button>
<button id="next" aria-label="Next track">▶▶▮</button>
<button id="play" aria-label="Play or pause">▶ Ⅱ</button>
<button id="select" aria-label="Select track or play"></button>
</div></div></div>
</section>
<section id="notes" aria-label="Notepad" hidden></section>
<section id="files" aria-label="Files" hidden></section>
</main>
<div id="snap" hidden></div>
<div id="icons" role="group" aria-label="Minimized windows"></div>
<div id="clip" role="group" aria-label="Workspaces">
<button id="previousSpace" aria-label="Previous workspace">◀</button>
<button id="space" aria-label="Workspace menu" aria-expanded="false"></button>
<button id="nextSpace" aria-label="Next workspace">▶</button>
<time></time></div>
<div id="spaces" hidden></div>
<nav aria-label="Desktop"><button id="home" aria-label="Desktop menu" aria-expanded="false"><span>entropiee</span><span>Menu</span></button>
<button aria-label="Terminal" data-toggle="about">${terminal}<span>Terminal</span></button>
<button aria-label="Music player" data-toggle="music">${music}<span>Music</span></button>
<button aria-label="Notepad" data-toggle="notes">${noteIcon}<span>Notepad</span></button>
<button aria-label="Files" data-toggle="files">${folderIcon}<span>Files</span></button>
<a aria-label="GitHub" href="${github}" target="_blank" rel="noreferrer">${icon('<path d="M9 21v-3c-4 1-4-2-6-2m12 5v-4c0-1-.3-1.4-1-2 4-.4 7-2 7-7 0-1-.5-2-1.5-3 .4-1 .4-2 0-3-2 0-3 1-4 1.6a14 14 0 0 0-7 0C7.5 3 6 2 4.5 2c-.4 1-.4 2 0 3C3.5 6 3 7 3 8c0 5 3 6.6 7 7-.7.6-1 1-1 2v4"/>')}<span>GitHub ↗</span></a>
<button id="weather" aria-label="Toggle snow">${snow}</button></nav>
<aside hidden><button data-toggle="about">Terminal</button><button data-toggle="music">Music player</button><button data-toggle="notes">Notepad</button><button data-toggle="files">Files</button><button id="newTerminal">New Terminal</button><button id="newNotepad">New Notepad</button><button id="chime">Boot sound</button><button id="reset">Arrange windows</button><button id="clear">Show wallpaper</button></aside>`
const terminalBody=document.querySelector('#about')!.innerHTML
notepad(document.querySelector('#notes')!)
files(document.querySelector('#files')!)
bootSound()
player()
desktop(win=>{
  if(win.dataset.app==='notes')return notepad(win)
  win.innerHTML=terminalBody
  win.querySelector('input')!.id=win.querySelector('label')!.htmlFor=win.id+'-command'
  shell(win)
})
shell(document.querySelector('#about')!)
scene()
