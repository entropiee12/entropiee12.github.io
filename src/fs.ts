import { tracks } from './tracks'
export const original=`Zov — a systems programming language

I’m building Zov to work close to the machine. The compiler checks ownership and borrowing before it generates code.

By default, Zov emits ISO C99. The experimental native backend generates machine code directly for a limited subset of the language.

Try it after installing Zov

  zov init hello
  cd hello
  zov run

The toolchain also handles packages. I keep formatting, linting and documentation in separate tools — zovfmt, zovlint and zovdoc.`

export const home='/home/entropiee'
export const base=home+'/zov.txt'
export const bio='I’m Everett. I work on programming languages, low-level systems and interface design.'
export const music=new Map(tracks.map((t,i)=>[home+'/Music/'+String(i+1).padStart(2,'0')+' '+t.title+'.mp3',i]))
const storageKey='entropiee.fs.v1'
export const leaf=(p:string)=>p.slice(p.lastIndexOf('/')+1)
export const parent=(p:string)=>p.slice(0,p.lastIndexOf('/'))||'/'
export const short=(p:string)=>p===home?'~':p.startsWith(home+'/')?'~'+p.slice(home.length):p
export function resolve(path:string,cwd=home){
  if(path.includes('\0'))throw Error('Invalid filename')
  if(path==='~'||path.startsWith('~/'))path=home+path.slice(1)
  const parts:string[]=[]
  for(const part of (path.startsWith('/')?path:cwd+'/'+path).split('/')){
    if(part==='..')parts.pop()
    else if(part && part!=='.')parts.push(part)
  }
  return '/'+parts.join('/')
}
export type Change={path:string,from?:string,contentOnly:boolean}
export function relocated(p:string,{path,from}:Change){
  return from && (p===from||p.startsWith(from+'/'))?path+p.slice(from.length):p
}
const tree=new Map<string,string|null>([['/',null],['/home',null],[home,null],[home+'/Music',null],[base,original]])
const fixed=new Set(tree.keys())
for(const path of music.keys())fixed.add(path)
export let stored=true
let saved:string|null=null
try{saved=localStorage.getItem(storageKey)}catch{stored=false}
if(saved===null){
  tree.set(home+'/Documents',null)
  tree.set(home+'/Desktop',null)
  tree.set(home+'/about.txt',bio)
  tree.set(home+'/tracks.txt',tracks.map((t,i)=>i+1+'  '+t.title).join('\n'))
}
try{
  if(saved!==null){
    for(const [p,text] of JSON.parse(saved)){
      if(typeof p==='string' && (typeof text==='string'||text===null))tree.set(p,text)
    }
  }else{
    const old=localStorage.getItem('entropiee.zov.txt')
    if(old!==null)tree.set(base,old)
    for(const [id,text] of JSON.parse(localStorage.getItem('entropiee.notes.v1')??'[]')){
      if(typeof id!=='string'||typeof text!=='string')continue
      const name=id.replaceAll('/','∕')||'Untitled.txt'
      let p=home+'/'+name
      if(name==='.'||name==='..')p+=' 1'
      if(p!==base)for(let i=2;tree.has(p);i++)p=home+'/'+name+' '+i
      tree.set(p,text)
    }
  }
}catch{stored=false}
const watchers=new Set<(change:Change)=>void>()
export function watch(win:HTMLElement,fn:(change:Change)=>void){
  watchers.add(fn)
  win.addEventListener('dispose',()=>watchers.delete(fn),{once:true})
}
function commit(path:string,from?:string,contentOnly=false){
  try{localStorage.setItem(storageKey,JSON.stringify([...tree]));stored=true}
  catch{stored=false}
  for(const fn of watchers)fn({path,from,contentOnly})
}
export const exists=(p:string)=>tree.has(p)||music.has(p)
export const directory=(p:string)=>tree.get(p)===null
export const documents=()=>[...tree.keys()].filter(p=>!directory(p))
export function list(p:string){
  if(!directory(p))throw Error(short(p)+' is not a directory')
  return [...tree.keys(),...music.keys()].filter(k=>k!=='/'&&parent(k)===p)
    .sort((a,b)=>Number(directory(b))-Number(directory(a))||a.localeCompare(b))
}
export function read(p:string){
  if(music.has(p))throw Error('Use open to play an audio track')
  const text=tree.get(p)
  if(typeof text!=='string')throw Error(short(p)+(text===null?' is a directory':' not found'))
  return text
}
function target(p:string){
  if(!directory(parent(p)))throw Error('Missing folder '+short(parent(p)))
  if(exists(p))throw Error(short(p)+' already exists')
}
export function write(p:string,text:string){
  if(!exists(p))target(p)
  else if(directory(p)||music.has(p))throw Error('Not a writable text file')
  if(tree.get(p)===text)return
  const contentOnly=tree.has(p)
  tree.set(p,text)
  commit(p,undefined,contentOnly)
}
export function mkdir(p:string){
  target(p)
  tree.set(p,null)
  commit(p)
}
export function remove(p:string){
  if(!exists(p))throw Error('Path not found')
  if(fixed.has(p))throw Error('Built-in path')
  if(directory(p)&&list(p).length)throw Error('Directory is not empty')
  tree.delete(p)
  commit(p)
}
export function transfer(src:string,dest:string,copy=false){
  if(!exists(src))throw Error('Source not found')
  if(directory(dest))dest=resolve('./'+leaf(src),dest)
  if(music.has(src)||(!copy&&fixed.has(src))||src==='/')throw Error('Built-in path')
  if(dest.startsWith(src+'/'))throw Error('Cannot put a folder inside itself')
  target(dest)
  for(const [p,data] of [...tree]){
    if(p!==src&&!p.startsWith(src+'/'))continue
    tree.set(dest+p.slice(src.length),data)
    if(!copy)tree.delete(p)
  }
  commit(dest,copy?undefined:src)
}
