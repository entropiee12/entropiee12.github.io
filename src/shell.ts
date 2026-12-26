import { $ } from './dom'
import { show } from './desktop'
import { tracks } from './tracks'

export const towerMark=`<svg viewBox="0 0 48 56" aria-hidden="true" shape-rendering="crispEdges">
<defs><pattern id="lit" width="6" height="7" patternUnits="userSpaceOnUse"><rect width="3" height="4" fill="#ffc46c"/></pattern></defs>
<path d="M1 54h46M5 52V20l24-12 13 10v34M25 10V5h5v3M27 4V0" stroke="currentColor" stroke-width="2" fill="none"/>
<path fill="url(#lit)" d="M8 22l19-10v40H8z"/><path fill="currentColor" opacity=".55" d="M30 12l10 8v32H30z"/>
<path stroke="#31241a" stroke-width="2" stroke-dasharray="4 3" d="M34 20v32m4-28v28"/></svg>`

export function shell(){
  const input=$<HTMLInputElement>('#command'), log=$('#history'), box=$('.shell')
  const history:string[]=[]
  let cursor=0,draft=''
  const prompt='<b>entropiee</b>@home <i>~</i> $ '
  const info=()=>`<div class="profile">${towerMark}<div><h1>Everett Kamulda</h1><div>Developer &amp; designer</div><div>Portland, OR</div></div></div>`
  log.innerHTML='<div>'+prompt+'fetch</div>'+info()+'<div class="hint">Type <b>help</b> for commands.</div>'
  $('label').innerHTML=prompt
  box.addEventListener('click',()=>{if(!getSelection()?.toString())input.focus({preventScroll:true})})
  const output=(text:string)=>{
    const line=document.createElement('div')
    line.textContent=text
    log.append(line)
  }
  const commands=['help','fetch','whoami','about','ls','cat','pwd','date','echo','history','clear','music','play','pause','next','prev','tracks','snow','reset','exit']
  const about='I’m Everett. I work on programming languages, low-level systems and interface design.'
  function run(line:string){
    const [name,...args]=line.split(/\s+/)
    const arg=args.join(' ')
    const audio=$<HTMLAudioElement>('audio')
    switch(name){
      case 'help':return output('Desktop  fetch  about  whoami  snow  reset\nMusic    music  tracks  play [1-11]  pause  next  prev\nShell    ls  cat  pwd  date  echo  history  clear  exit\n↑↓ history   Tab complete   Ctrl+L clear')
      case 'whoami':return output('entropiee')
      case 'fetch':return log.insertAdjacentHTML('beforeend',info())
      case 'about':return output(about)
      case 'ls':return output('about.txt   tracks.txt')
      case 'cat':
        if(arg==='about.txt')return output(about)
        if(arg!=='tracks.txt')return output('Try cat about.txt or cat tracks.txt')
        return run('tracks')
      case 'pwd':return output('/home/entropiee')
      case 'echo':return output(arg)
      case 'date':return output(new Date().toLocaleString())
      case 'clear':return log.replaceChildren()
      case 'history':return output(history.map((s,i)=>i+1+'  '+s).join('\n'))
      case 'music':show('music');return output('Flatsound · '+$('#track').textContent)
      case 'tracks':return output(tracks.map((t,i)=>i+1+'  '+t.title).join('\n'))
      case 'play':{
        if(arg){
          const row=$('#list').children[Number(arg)-1] as HTMLElement
          if(!row)return output('Use play 1 through play 11')
          row.click()
        }else if(audio.paused){
          if(!$('#list').hidden)$('#menu').click()
          $('#play').click()
        }
        return output('Playing · '+$('#track').textContent)
      }
      case 'pause':audio.pause();return output('Paused')
      case 'next':case 'prev':
        if(!$('#list').hidden)$('#menu').click()
        $('#'+name).click();return output($('#track').textContent!)
      case 'snow':$('#weather').click();return output('Snow '+($('#weather').getAttribute('aria-pressed')==='true'?'on':'off'))
      case 'reset':return $('#reset').click()
      case 'exit':return show('about',false)
      case '':return
      default:return output(name+': command not found. Type help.')
    }
  }
  $('form').onsubmit=e=>{
    e.preventDefault()
    const line=input.value.trim()
    const entry=document.createElement('div')
    entry.innerHTML=prompt
    entry.append(line)
    log.append(entry)
    input.value=draft=''
    if(line)history.push(line)
    cursor=history.length
    run(line)
    box.scrollTop=box.scrollHeight
  }
  input.onkeydown=e=>{
    if(e.ctrlKey && e.key==='l'){e.preventDefault();log.replaceChildren()}
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault()
      if(cursor===history.length)draft=input.value
      cursor=Math.max(0,Math.min(history.length,cursor+(e.key==='ArrowUp'?-1:1)))
      input.value=history[cursor]??draft
    }
    if(e.key==='Tab' && input.value && !e.shiftKey){
      const matches=[...commands,'cat about.txt','cat tracks.txt'].filter(c=>c.startsWith(input.value))
      if(matches.length){
        e.preventDefault()
        if(matches.length===1)input.value=matches[0]+' '
        else output(matches.join('  '))
        box.scrollTop=box.scrollHeight
      }
    }
  }
}
