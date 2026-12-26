import { $ } from './dom'

// A low electric-piano chord followed by a pair of glassy bell tones.
function play(ctx:AudioContext){
  const start=ctx.currentTime+.025
  function tone(hz:number,delay:number,level:number,attack:number,length:number){
    const osc=ctx.createOscillator(),env=ctx.createGain()
    const t=start+delay
    osc.frequency.value=hz
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(level,t+attack)
    env.gain.exponentialRampToValueAtTime(.00001,t+length)
    osc.connect(env).connect(ctx.destination)
    osc.start(t)
    osc.stop(t+length)
    return osc
  }
  tone(146.83,0,.065,.065,2.1)
  tone(220,.04,.048,.09,2)
  tone(369.99,.11,.044,.055,1.8)
  for(const [hz,delay] of [[554.37,.24],[659.25,.46]]){
    tone(hz,delay,.042,.014,1.65)
    tone(hz*2.01,delay,.009,.006,.56)
    tone(hz,delay+.18,.011,.04,1.7)
  }
  tone(440,.65,.027,.08,1.9).onended=()=>void ctx.close()
}

export function bootSound(){
  const toggle=$('#chime'),key='entropiee.bootSound'
  let enabled=true
  try{enabled=localStorage.getItem(key)!=='off'}catch{/* session only */}
  const label=()=>{toggle.textContent='Boot sound · '+(enabled?'On':'Off')}
  label()
  if(!window.AudioContext){toggle.hidden=true;return}
  let context:AudioContext|undefined
  const pending=new AbortController()
  function attempt(){
    if(!enabled || document.hidden)return
    try{
      const ctx=context??=new AudioContext()
      const ready=()=>{
        if(ctx!==context || ctx.state!=='running' || document.hidden)return
        ctx.onstatechange=null
        context=undefined
        pending.abort()
        play(ctx)
      }
      ctx.onstatechange=ready
      if(ctx.state==='running')ready()
      else void ctx.resume().then(ready,()=>{})
    }catch{/* The album can still play if Web Audio is unavailable. */}
  }
  toggle.onclick=()=>{
    enabled=!enabled
    try{localStorage.setItem(key,enabled?'on':'off')}catch{/* session only */}
    label()
    if(enabled)attempt()
    else{
      pending.abort()
      if(context)void context.close()
      context=undefined
    }
  }
  if(!enabled)return
  // Autoplay may be suspended until the first trusted interaction.
  for(const event of ['pointerdown','pointerup','keydown','click','visibilitychange']){
    document.addEventListener(event,attempt,{capture:true,signal:pending.signal})
  }
  attempt()
}
