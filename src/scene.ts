import { $ } from './dom'

export function scene(){
  const canvas=$<HTMLCanvasElement>('#flakes'), ctx=canvas.getContext('2d')!
  const world=$('#world'), weather=$('#weather')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let snow=!reduced,x=-500,y=-500,last=0,tx=0,ty=0,px=0,py=0
  let render: ((x:number,y:number)=>void)|undefined
  if(!reduced && 'WebGL2RenderingContext' in window){
    import('./tower').then(({tower})=>{render=tower(world)}).catch(()=>{/* CSS wallpaper remains available. */})
  }
  const rand=Math.random
  const flakes=Array.from({length:750},()=>({u:rand(),v:rand(),z:rand()**2,dx:0,dy:0}))
  function resize(){
    const dpr=Math.min(devicePixelRatio,2)
    canvas.width=innerWidth*dpr
    canvas.height=innerHeight*dpr
    ctx.setTransform(dpr,0,0,dpr,0,0)
  }
  resize()
  addEventListener('resize',resize)
  function gust(e:PointerEvent){
    x=e.clientX;y=e.clientY
    if(!reduced){tx=x/innerWidth-.5;ty=y/innerHeight-.5}
  }
  addEventListener('pointermove',gust)
  addEventListener('pointerdown',gust)
  const reset=()=>{x=y=-500;tx=ty=0}
  document.addEventListener('pointerleave',reset)
  addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')reset()})
  weather.setAttribute('aria-pressed',String(snow))
  weather.onclick=()=>{snow=!snow;weather.setAttribute('aria-pressed',String(snow))}
  function frame(t:number){
    requestAnimationFrame(frame)
    if(t-last<16)return
    const dt=Math.min(.045,(t-last)/1000)
    last=t
    const moving=Math.abs(tx-px)+Math.abs(ty-py)>.0001
    px+=(tx-px)*dt*3
    py+=(ty-py)*dt*3
    if(moving) render?.(px,py)
    const w=innerWidth,h=innerHeight
    ctx.clearRect(0,0,w,h)
    if(!snow)return
    ctx.fillStyle='#fff5de'
    for(let i=0;i<Math.min(750,130+w*h/2150);i++){
      const p=flakes[i],z=p.z
      const ax=p.u*w-x,ay=p.v*h-y,d=Math.hypot(ax,ay)
      const push=Math.max(0,1-d/125)*dt*20*(.5+z)
      p.dx=(p.dx+ax*push)*Math.exp(-dt*3)
      p.dy=(p.dy+ay*push)*Math.exp(-dt*3)
      p.u=(1+p.u+dt*(p.dx+10+z*19+Math.sin(t*.0007+i)*24)/w)%1
      p.v=(1+p.v+dt*(p.dy+16+z*76)/h)%1
      ctx.globalAlpha=.36+.5*z
      ctx.beginPath()
      ctx.arc(p.u*w,p.v*h,.55+z*1.65,0,2*Math.PI)
      ctx.fill()
    }
  }
  requestAnimationFrame(frame)
}
