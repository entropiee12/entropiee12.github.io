import { $ } from './dom'

import { windowSnow } from './windowsnow'
import { wind } from './wind'
import { drifts } from './drifts'

export function scene(){
  const banks=drifts()
  const surfaces=[$('#about'),$('#music')].map(windowSnow)
  const breeze=wind()
  let stamp=-1,pointer=-1,vx=0,vy=0
  let ready=false
  let floor=new Float32Array(0)
  const canvas=$<HTMLCanvasElement>('#flakes'), ctx=canvas.getContext('2d')!
  const world=$('#world'), weather=$('#weather')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let snow=!reduced,x=-500,y=-500,last=0,tx=0,ty=0,px=0,py=0
  let render: ((x:number,y:number)=>void)|undefined
  if(!reduced && 'WebGL2RenderingContext' in window){
    import('./tower').then(({tower})=>{render=tower(world); ready=true}).catch(()=>{/* CSS wallpaper remains available. */})
  }
  const rand=Math.random
  const flakes=Array.from({length:750},()=>({u:rand(),v:rand(),z:rand()**2,dx:0,dy:0}))
  function resize(){
    floor=new Float32Array(Math.ceil(innerWidth/3)+2)
    banks.project(world,world.childElementCount?px:0,world.childElementCount?py:0)
    const dpr=Math.min(devicePixelRatio,2)
    canvas.width=innerWidth*dpr
    canvas.height=innerHeight*dpr
    ctx.setTransform(dpr,0,0,dpr,0,0)
  }
  resize()
  addEventListener('resize',resize)
  function gust(e:PointerEvent){
    const elapsed=e.timeStamp-stamp
    if(snow && pointer===e.pointerId && e.type==='pointermove' && elapsed>=0 && elapsed<180){
      const dx=e.clientX-x,dy=e.clientY-y
      const factor=Math.min(1000/Math.max(4,elapsed),1600/Math.max(1,Math.hypot(dx,dy)))
      vx=dx*factor;vy=dy*factor
      breeze.sweep(x,y,e.clientX,e.clientY,elapsed)
      banks.brush(breeze.lift)
      for(const surface of surfaces)surface.brush(breeze.lift)
      floor.forEach((height,i)=>{floor[i]-=breeze.lift(i*3,innerHeight-height,height)})
    }
    stamp=e.timeStamp;pointer=e.pointerId
    x=e.clientX;y=e.clientY
    if(!reduced){tx=x/innerWidth-.5;ty=y/innerHeight-.5}
  }
  addEventListener('pointermove',gust)
  addEventListener('pointerdown',gust)
  const reset=()=>{x=y=-500;tx=ty=vx=vy=0;pointer=-1}
  document.addEventListener('pointerleave',reset)
  addEventListener('pointercancel',reset)
  addEventListener('blur',reset)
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
    if(moving || ready)render?.(px,py)
    if(moving || ready){
      const enabled=!!world.childElementCount
      banks.project(world,enabled?px:0,enabled?py:0)
      if(enabled)ready=false
    }
    const w=innerWidth,h=innerHeight
    ctx.clearRect(0,0,w,h)
    breeze.paint(dt,snow)
    for(const surface of surfaces){
      surface.update()
      surface.paint(snow)
    }
    if(!snow)return
    vx*=Math.exp(-dt*9);vy*=Math.exp(-dt*9)
    const speed=Math.min(1,Math.hypot(vx,vy)/1250)
    banks.paint(ctx)
    ctx.beginPath()
    ctx.moveTo(0,h)
    floor.forEach((v,i)=>ctx.lineTo(i*3,h-v))
    ctx.lineTo(w,h)
    ctx.fillStyle='#ffedd8'
    ctx.fill()
    ctx.fillStyle='#fff5de'
    for(let i=0;i<Math.min(750,130+w*h/2150);i++){
      const p=flakes[i],z=p.z
      const ax=p.u*w-x,ay=p.v*h-y,d=Math.hypot(ax,ay)
      const push=Math.max(0,1-d/(25+speed*105))*dt*(.5+z)
      p.dx=(p.dx+(ax*(4+speed*16)+vx*3)*push)*Math.exp(-dt*3)
      p.dy=(p.dy+(ay*(4+speed*16)+vy*3)*push)*Math.exp(-dt*3)
      const oldX=p.u*w,oldY=p.v*h
      p.u=(1+p.u+dt*(p.dx+10+z*19+Math.sin(t*.0007+i)*24)/w)%1
      p.v=(1+p.v+dt*(p.dy+16+z*76)/h)%1
      const nx=p.u*w,ny=p.v*h,j=Math.floor(nx/3)
      if(ny>oldY && Math.abs(nx-oldX)<24 && (
        (z>.16 && surfaces.some(surface=>surface.land(nx,oldY,ny,1.8+z*2))) ||
        (z<.82 && banks.land(oldX,oldY,nx,ny,1.1+z*2))
      )){
        p.v=0;p.u=rand();p.dx=p.dy=0
        continue
      }
      if(ny>=h-floor[j]-1 || ny<oldY-h/2){
        for(let k=Math.max(0,j-5);k<=Math.min(floor.length-1,j+5);k++){
          floor[k]+=(1+z)*(1-Math.abs(k-j)/6)*(1-floor[k]/22)
        }
        p.v=0;p.u=rand();p.dx=p.dy=0
        continue
      }
      ctx.globalAlpha=.36+.5*z
      ctx.beginPath()
      ctx.arc(p.u*w,p.v*h,.55+z*1.65,0,2*Math.PI)
      ctx.fill()
    }
  }
  requestAnimationFrame(frame)
}
