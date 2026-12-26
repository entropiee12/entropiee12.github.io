import * as fs from './fs'
import { openPath } from './files'
import { $ } from './dom'
import { show } from './desktop'
import { tracks } from './tracks'

// Static, back-facing silhouette in the terminal's current ink color.
export const freedomMark=`<svg viewBox="0 0 128 92" aria-hidden="true" fill="currentColor">
<path d="M56 31l1-5-4 1 1-5-4 2 2-6-3 1 3-6-3 1 5-7-2-1 8-2-1-3 8 2 6-2-2 3 7 2-3 2 5 4-3 1 3 7-4-3 1 7-3-2-1 5-3-2 1 6-7 4z"/>
<path d="M54 28l10 3 10-4 4 4 9-3 11-5 2 1 13-7 4 7-11 9-3 1-3 3-16 8-2 12 2 5-2 4 4 13 4 8-13-2-4 3-12-2-9 4-13-3 5-12 2-10-2-5 2-11-2-6-13-6-3-4-4-1-13-9 4-7 13 6 3-1 10 6 9 2z"/>
<path d="M14 18l-5-5-1-4-2 1 1 5-6-3 1 3 5 4-6-1 1 2 10 4zm99 1 5-5 2-5 2 1-2 6 7-3-1 3-5 4 6-1-1 2-10 4z"/>
<path fill="var(--ink,#211b16)" d="M49 32q14 9 29-1-12 13-29 1m-8 4 10 6 1 13-4-11zm46 1-10 7-2 10 5-9zM48 73l17-7-12 7zm34 8-17-6 13 2z"/>
</svg>`

const guide=[
  ['Profile','fetch whoami about'],
  ['Music','music tracks play pause next prev'],
  ['Desktop','notes snow reset exit'],
  ['Files','files ls cd pwd cat open mkdir touch cp mv rm rmdir'],
  ['Shell','date echo history clear help'],
]
const usage:Record<string,string>={
  fetch:'Show profile',whoami:'Print username',about:'Read bio',music:'Open the iPod',tracks:'List the album',
  play:'play [1–11] · Resume or choose a song',pause:'Pause the song',next:'Next track',prev:'Previous track',
  files:'files [folder] · Browse a folder',cd:'cd [folder] · Change directory',open:'open path · Open a folder, text file or song',
  mkdir:'mkdir folder · Create a directory',touch:'touch file · Create an empty file',cp:'cp source destination · Copy a file or folder',
  mv:'mv source destination · Move or rename',rm:'rm file · Delete a text file',rmdir:'rmdir folder · Delete an empty folder',
  notes:'notes [file] · Edit or create a text file',snow:'Toggle snowfall',reset:'Arrange windows',exit:'Close Terminal',ls:'ls [folder] · List entries',cat:'cat file · Read text',
  pwd:'Print folder',date:'Show local time',echo:'echo text > file · Use >> to append',history:'List previous commands',clear:'Clear the screen',
  help:'help [command] · Show usage'
}

export function shell(win:HTMLElement){
  const input=win.querySelector('input')!,log=win.querySelector<HTMLElement>('.history')!,box=win.querySelector<HTMLElement>('.shell')!
  const history:string[]=[]
  let cursor=0,draft=''
  let cwd=fs.home
  const prompt='<b>entropiee</b>@home <i>~</i> $ '
  const info=()=>`<div class="profile">${freedomMark}<div><h1>Everett Kamulda</h1><div>Developer &amp; designer</div><div>Portland, OR</div></div></div>`
  log.innerHTML='<div>'+prompt+'fetch</div>'+info()+'<div class="hint">Type <b>help</b> for commands.</div>'
  const welcome=log.innerHTML
  win.addEventListener('windowclose',()=>{
    history.length=cursor=0
    draft=input.value=''
    log.innerHTML=welcome
  })
  const label=win.querySelector('label')!
  label.innerHTML=prompt
  function pathPrompt(){
    const dir=label.querySelector('i')!
    dir.textContent=fs.short(cwd)
    dir.title=dir.textContent
  }
  fs.watch(win,change=>{
    cwd=fs.relocated(cwd,change)
    if(!fs.directory(cwd))cwd=fs.home
    pathPrompt()
  })
  box.addEventListener('click',()=>{if(!getSelection()?.toString())input.focus({preventScroll:true})})
  const output=(text:string)=>{
    const line=document.createElement('div')
    line.textContent=text
    log.append(line)
  }
  const commands=Object.keys(usage)
  function help(arg:string){
    if(arg)return output(Object.hasOwn(usage,arg)?usage[arg]:'No help for '+arg+'. Try help.')
    const panel=document.createElement('div')
    panel.className='guide'
    for(const [group,names] of guide){
      const label=document.createElement('b'),row=document.createElement('div')
      label.textContent=group
      for(const name of names.split(' ')){
        const button=document.createElement('button')
        button.textContent=name
        button.title=usage[name]
        button.onclick=()=>{input.value=name+' ';input.focus();box.scrollTop=box.scrollHeight}
        row.append(button)
      }
      panel.append(label,row)
    }
    const hint=document.createElement('div')
    hint.className='keys'
    hint.textContent='help play · ↑↓ history · Tab complete · Ctrl+L clear\nF6 / Ctrl+Tab switch · Ctrl+Enter zoom · Esc restore\nAlt+1–3 workspace · Alt+Shift+1–3 move window'
    panel.append(hint)
    log.append(panel)
  }
  function run(line:string){
    try{execute(line)}catch(e){output(e instanceof Error?e.message:String(e))}
  }
  function execute(line:string){
    const tokens=line.match(/(?:[^\s"'>]+|"[^"]*"|'[^']*')+|>>?/g)??[]
    const redirect=tokens.findIndex(t=>t==='>'||t==='>>')
    const [name='',...args]=tokens.map(t=>t.replace(/"([^"]*)"|'([^']*)'/g,'$1$2'))
    const arg=args.join(' ')
    const path=(i=0)=>{
      if(!args[i])throw Error(usage[name]??'Missing path')
      return fs.resolve(args[i],cwd)
    }
    if(redirect>=0){
      if(name!=='echo'||tokens.length!==redirect+2)throw Error('Try echo text > file')
      const p=path(redirect)
      const before=tokens[redirect]==='>>'&&fs.exists(p)?fs.read(p):''
      fs.write(p,before+args.slice(0,redirect-1).join(' ')+'\n')
      if(!fs.stored)output('Session only · browser storage unavailable or full')
      return
    }
    if(['cd','ls','cat','mkdir','touch','rm','rmdir','open','files','notes'].includes(name)&&args.length>1)
      throw Error('Use one path. Quote names containing spaces.')
    if((name==='cp'||name==='mv')&&args.length!==2)throw Error(usage[name])
    const audio=$<HTMLAudioElement>('audio')
    switch(name){
      case 'help':return help(arg)
      case 'whoami':return output('entropiee')
      case 'fetch':return log.insertAdjacentHTML('beforeend',info())
      case 'about':return output(fs.bio)
      case 'ls':return output(fs.list(arg?path():cwd).map(p=>fs.leaf(p)+(fs.directory(p)?'/':'')).join('  '))
      case 'cat':return output(fs.read(path()).replace(/\n$/,''))
      case 'pwd':return output(cwd)
      case 'cd':{
        const p=arg?path():fs.home
        if(!fs.directory(p))throw Error('No such directory')
        cwd=p
        return pathPrompt()
      }
      case 'files':case 'open':return openPath(arg?path():cwd)
      case 'mkdir':return fs.mkdir(path())
      case 'touch':if(!fs.exists(path()))fs.write(path(),'')
        return
      case 'mv':case 'cp':return fs.transfer(path(),path(1),name==='cp')
      case 'rm':case 'rmdir':
        if(fs.directory(path())!==(name==='rmdir'))throw Error('Use rm for files and rmdir for empty folders')
        return fs.remove(path())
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
      case 'notes':{
        if(!arg)return show('notes')
        if(!fs.exists(path()))fs.write(path(),'')
        return openPath(path())
      }
      case 'snow':$('#weather').click();return output('Snow '+($('#weather').getAttribute('aria-pressed')==='true'?'on':'off'))
      case 'reset':return $('#reset').click()
      case 'exit':return show(win.id,false)
      case '':return
      default:return output(name+': command not found. Type help.')
    }
  }
  win.querySelector('form')!.onsubmit=e=>{
    e.preventDefault()
    const line=input.value.trim()
    const entry=document.createElement('div')
    entry.append(...Array.from(label.childNodes,node=>node.cloneNode(true)))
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
    if(e.key==='Tab' && !e.ctrlKey && input.value && !e.shiftKey){
      const split=input.value.lastIndexOf(' ')+1
      const prefix=input.value.slice(0,split),fragment=input.value.slice(split).replace(/^"/,'')
      const dir=fragment.slice(0,fragment.lastIndexOf('/')+1)
      const folder=fs.resolve(dir,cwd)
      const matches=!split?commands.filter(c=>c.startsWith(input.value)):!fs.directory(folder)?[]:
        fs.list(folder).map(p=>dir+fs.leaf(p)+(fs.directory(p)?'/':'')).filter(p=>p.startsWith(fragment))
          .map(p=>prefix+(p.includes(' ')?'"'+p+'"':p))
      if(matches.length){
        e.preventDefault()
        if(matches.length===1)input.value=matches[0]+' '
        else output(matches.join('  '))
        box.scrollTop=box.scrollHeight
      }
    }
  }
}
