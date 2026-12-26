import { relax } from './gravity'
import { snowline } from './snowline'
import { $ } from './dom'

import { windowSnow } from './windowsnow'
import { wind } from './wind'
import { drifts } from './drifts'

export function scene(){
  const banks=drifts()
  const surfaces=Array.from(document.querySelectorAll<HTMLElement>('main section'),windowSnow)
  $('main').addEventListener('windowopen',event=>{
    const win=event.target as HTMLElement
    const surface=windowSnow(win)
    surfaces.push(surface)
    win.addEventListener('dispose',()=>surfaces.splice(surfaces.indexOf(surface),1),{once:true})
  })
  function hitWindow(x:number,y:number,ny:number,mass:number,settling=false){
    for(const s of surfaces)if(s.land(x,y,ny,mass,settling))return true
    return false
  }
  const breeze=wind()
  let stamp=-1,pointer=-1,vx=0,vy=0
  let ready=false,lastCamera=0,slow=0,light=false
  let pending:PointerEvent|undefined
  let ground:Path2D|undefined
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
  // Some flakes drift toward the facade lower in their fall, passing
  // in front of the upper floors before they can settle on a balcony.
  const approach=()=>rand()<.5?0:rand()
  const flakes=Array.from({length:560},()=>({u:rand(),v:rand(),z:rand()**2,approach:approach(),dx:0,dy:0,active:false}))
  function resize(){
    ground=undefined
    const previous=floor
    floor=Float32Array.from({length:Math.ceil(innerWidth/3)+2},(_,i)=>previous[Math.floor(i*previous.length/(Math.ceil(innerWidth/3)+2))]??0)
    banks.project(world,world.childElementCount?px:0,world.childElementCount?py:0)
    const dpr=Math.min(devicePixelRatio,1.35,Math.sqrt(1700000/(innerWidth*innerHeight)))
    canvas.width=innerWidth*dpr
    canvas.height=innerHeight*dpr
    ctx.setTransform(dpr,0,0,dpr,0,0)
  }
  resize()
  addEventListener('resize',resize)
  function gust(e:PointerEvent){
    const elapsed=e.timeStamp-stamp
    if(snow && pointer===e.pointerId && e.type==='pointermove' && elapsed>=0 && (elapsed<180 || Math.hypot(e.clientX-x,e.clientY-y)<24)){
      const dx=e.clientX-x,dy=e.clientY-y
      const factor=Math.min(1000/Math.max(4,elapsed),1600/Math.max(1,Math.hypot(dx,dy)))
      vx=dx*factor;vy=dy*factor
      breeze.sweep(x,y,e.clientX,e.clientY,elapsed)
      banks.brush(breeze.lift,breeze.rightward)
      for(const surface of surfaces)surface.brush(breeze.lift,breeze.rightward)
      if(Math.max(y,e.clientY)>innerHeight-90){
        for(let k=0;k<floor.length;k++){
          const i=breeze.rightward?floor.length-1-k:k
          const height=floor[i]
          const removed=breeze.lift(i*3,innerHeight-height,height,(offset,amount)=>{
            const j=i+offset
            if(j<0 || j>=floor.length-1)return 0
            const accepted=Math.min(amount,Math.max(0,32-floor[j]))
            floor[j]+=accepted
            return accepted
          })
          if(removed){floor[i]-=removed;ground=undefined}
        }
      }
    }
    stamp=e.timeStamp;pointer=e.pointerId
    x=e.clientX;y=e.clientY
    if(!reduced){tx=x/innerWidth-.5;ty=y/innerHeight-.5}
  }
  // Mouse polling may outpace the display by an order of magnitude.
  addEventListener('pointermove',e=>{pending=e},{passive:true})
  addEventListener('pointerdown',gust)
  const reset=()=>{pending=undefined;x=y=-500;tx=ty=vx=vy=0;pointer=-1}
  document.addEventListener('pointerleave',reset)
  addEventListener('pointercancel',reset)
  addEventListener('blur',reset)
  addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')reset()})
  weather.setAttribute('aria-pressed',String(snow))
  weather.onclick=()=>{
    snow=!snow
    weather.setAttribute('aria-pressed',String(snow))
    if(!snow){
      ctx.clearRect(0,0,innerWidth,innerHeight)
      for(const surface of surfaces)surface.paint(false)
    }
  }
  function settle(ox:number,oy:number,nx:number,ny:number,mass:number,skipLedges:boolean){
    if(!skipLedges && (hitWindow(nx,oy,ny,mass,true)
      || banks.land(ox,oy,nx,ny,mass,true)))return true
    const j=Math.floor(nx/3)
    if(ny<innerHeight-floor[j])return false
    // Let returning snow slide down the sides of a mound.
    let low=j
    for(let k=Math.max(0,j-3);k<=Math.min(floor.length-2,j+3);k++){
      if(floor[k]<floor[low])low=k
    }
    ground=undefined
    floor[low]=Math.min(32,floor[low]+mass)
    return true
  }
  function frame(t:number){
    requestAnimationFrame(frame)
    if(document.hidden || t-last<(light?32:15))return
    if(pending){gust(pending);pending=undefined}
    const elapsed=t-last
    if(!light && last && elapsed<200){
      slow=Math.max(0,slow+(elapsed>26?2:-1))
      if(slow>25)light=true
    }
    const dt=Math.min(.06,elapsed/1000)
    last=t
    const moving=Math.abs(tx-px)+Math.abs(ty-py)>.008
    if(render && world.childElementCount && (ready || (moving && t-lastCamera>=(light?62:32)))){
      const ease=1-Math.exp(-Math.min(80,t-lastCamera)*.005)
      lastCamera=t
      px+=(tx-px)*ease
      py+=(ty-py)*ease
      render(px,py)
      banks.project(world,px,py)
      ready=false
    }
    if(!snow)return
    const w=innerWidth,h=innerHeight
    ctx.clearRect(0,0,w,h)
    banks.gravity(dt,breeze.spill)
    if(relax(floor,dt))ground=undefined
    for(const surface of surfaces){
      surface.update(dt)
      surface.gravity(dt,breeze.spill)
      surface.paint(snow)
    }
    vx*=Math.exp(-dt*13);vy*=Math.exp(-dt*9)
    const speed=Math.min(1,Math.hypot(vx,vy)/1700)
    banks.paint(ctx)
    if(!ground){
      ground=new Path2D()
      snowline(ground,floor.length,i=>floor[i],i=>i*3,()=>h,false)
    }
    ctx.fillStyle='#ffedd8'
    ctx.fill(ground)
    // Loose snow shares the background canvas, below the desktop windows.
    breeze.paint(ctx,dt,settle)
    ctx.fillStyle='#fff5de'
    const damping=Math.exp(-dt*3)
    const count=Math.min(560,100+w*h/2500)*(light?.55:1)
    ctx.beginPath()
    for(let i=0;i<flakes.length;i++){
      const p=flakes[i],z=p.z
      // Retire surplus flakes only on landing when the frame budget drops.
      if(i<count)p.active=true
      if(!p.active)continue
      const ax=p.u*w-x,ay=p.v*h-y,d=Math.abs(ax)>52 || Math.abs(ay)>52?131:Math.sqrt(ax*ax+ay*ay)
      const push=Math.max(0,1-d/(19+speed*33))*Math.min(.55,dt*4)*(.5+z)
      p.dx=(p.dx+(vx*.28-p.dx)*push)*damping
      p.dy=(p.dy+(vy*.28-p.dy)*push)*damping
      const oldX=p.u*w,oldY=p.v*h
      p.u=(1+p.u+dt*(p.dx+10+z*19+Math.sin(t*.0007+i)*24)/w)%1
      p.v=(1+p.v+dt*(p.dy+16+z*76)/h)%1
      const nx=p.u*w,ny=p.v*h,j=Math.floor(nx/3)
      if(ny>oldY && Math.abs(nx-oldX)<24 && (
        (z>.16 && hitWindow(nx,oldY,ny,1.8+z*2)) ||
        (z<.82 && p.v>=p.approach && banks.land(oldX,oldY,nx,ny,1.1+z*2))
      )){
        p.active=i<count;p.approach=approach();p.v=0;p.u=rand();p.dx=p.dy=0
        continue
      }
      if(ny>=h-floor[j]-1 || ny<oldY-h/2){
        ground=undefined
        for(let k=Math.max(0,j-5);k<=Math.min(floor.length-1,j+5);k++){
          floor[k]+=(1+z)*(1-Math.abs(k-j)/6)*Math.max(0,1-floor[k]/22)
        }
        p.active=i<count;p.approach=approach();p.v=0;p.u=rand();p.dx=p.dy=0
        continue
      }
      const r=.48+z*1.85
      ctx.moveTo(nx+r,ny)
      ctx.arc(nx,ny,r,0,2*Math.PI)
    }
    ctx.globalAlpha=.71
    ctx.fill()
  }
  requestAnimationFrame(frame)
}
