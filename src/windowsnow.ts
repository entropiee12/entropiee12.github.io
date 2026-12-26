import { snowline } from './snowline'
import { relax, overflow } from './gravity'
import type { Lift, Spill } from './wind'

// Each window owns its own snow layer, so the desktop's stacking order,
// dragging, minimizing and resizing also apply to the snow.
export function windowSnow(win:HTMLElement){
  const tab=win.querySelector('header')!
  const pod=win.id==='music'
  const layer=document.createElement('canvas')
  layer.setAttribute('aria-hidden','true')
  layer.style.cssText='position:absolute;left:0;top:-18px;width:100%;height:54px;pointer-events:none;z-index:3'
  win.append(layer)
  const ctx=layer.getContext('2d')!
  const strips=[0,1,2].map(()=>({start:0,end:0,base:0,heights:new Float32Array(0)}))
  let x=0,y=0,lastWidth=0,lastTab=0,lastDpr=0,dirty=true
  let changed=true,moving=false,dx=0,dy=0,speed=0,vertical=0
  win.addEventListener('windowmove',()=>{moving=true;changed=true})
  const invalidate=()=>{changed=true}
  const mutations=new MutationObserver(invalidate)
  mutations.observe(win,{attributes:true,attributeFilter:['style','hidden','class']})
  const observer=new ResizeObserver(invalidate)
  observer.observe(tab)
  observer.observe(win)
  addEventListener('resize',invalidate)
  win.addEventListener('dispose',()=>{
    mutations.disconnect()
    observer.disconnect()
    removeEventListener('resize',invalidate)
  })
  function update(dt:number){
    dx=dy=0
    if(win.hidden || !dt){moving=false;speed=vertical=0}
    if(!changed || win.hidden)return
    changed=false
    const rect=win.getBoundingClientRect(),bar=tab.getBoundingClientRect()
    if(moving && lastWidth && !win.classList.contains('stack')){
      dx=rect.left-x
      dy=rect.top-y
    }else if(!moving && (rect.left!==x || rect.top!==y))speed=vertical=0
    moving=false
    x=rect.left;y=rect.top
    const w=rect.width,dpr=Math.min(devicePixelRatio,2)
    const stacked=win.classList.contains('stack')
    const left=bar.left-x,right=bar.right-x
    const lip=stacked?0:pod?w*.09:0
    const active=!win.classList.contains('shade') && (!stacked || win.classList.contains('focused'))
    const split=stacked?Math.max(...Array.from(document.querySelectorAll<HTMLElement>('section:not([hidden]) header'),h=>h.getBoundingClientRect().right-x)):right
    const start=active?split:w
    if(lastWidth===w && lastTab===bar.width && lastDpr===dpr && strips[0].start===left+4 && strips[2].start===start)return
    lastWidth=w;lastTab=bar.width;lastDpr=dpr
    layer.width=Math.round(w*dpr)
    layer.height=54*dpr
    ctx.setTransform(dpr,0,0,dpr,0,18*dpr)
    function fit(index:number,start:number,end:number,base:number){
      const s=strips[index],old=s.heights
      const n=Math.max(0,Math.ceil((end-start)/3))
      s.start=start;s.end=end;s.base=base
      s.heights=Float32Array.from({length:n},(_,i)=>old[Math.round(i*(old.length-1)/Math.max(1,n-1))]??(1.5+Math.random()*1.7))
    }
    fit(0,left+4,right-4,1)
    fit(1,lip,stacked || !active?0:left,bar.height+1)
    fit(2,start,w-(lip||1),bar.height+1)
    dirty=true
  }
  function land(px:number,py:number,ny:number,size:number,settling=false){
    if(win.hidden || px<x || px>x+lastWidth || py>y+31 || ny<y-16)return false
    for(const {start,end,base,heights} of strips){
      if(px<x+start || px>=x+end || !heights.length)continue
      const i=Math.floor((px-x-start)/(end-start)*heights.length)
      const top=y+base-heights[i]
      if(py>top || ny<top)continue
      if(heights[i]>=16)continue
      if(settling){
        if(heights[i]+size>16)continue
        heights[i]+=size
        dirty=true
        return true
      }
      for(let j=Math.max(0,i-4);j<=Math.min(heights.length-1,i+4);j++){
        heights[j]+=size*(1-Math.abs(i-j)/5)*Math.max(.22,1-heights[j]/16)
      }
      dirty=true
      return true
    }
    return false
  }
  function brush(lift:Lift,rightward:boolean){
    if(win.hidden || moving)return
    for(const {start,end,base,heights} of strips){
      for(let k=0;k<heights.length;k++){
        const i=rightward?heights.length-1-k:k,h=heights[i]
        const removed=lift(x+start+(end-start)*i/Math.max(1,heights.length-1),y+base-h,h,(offset,amount)=>{
          const j=i+offset
          if(j<0 || j>=heights.length)return 0
          const accepted=Math.min(amount,Math.max(0,16-heights[j]))
          heights[j]+=accepted
          return accepted
        })
        if(removed){heights[i]-=removed;dirty=true}
      }
    }
  }
  function gravity(dt:number,spill:Spill){
    if(win.hidden || !dt)return
    // Snow trails a moving support and carries on briefly after braking.
    const vx=Math.max(-1500,Math.min(1500,dx/dt))
    const vy=Math.max(-1500,Math.min(1500,dy/dt))
    const friction=1-Math.exp(-dt*12)
    const slip=(speed-vx)*.32-vx*.045
    const lift=Math.max(0,vy-vertical-150)
    speed+=(vx-speed)*friction
    vertical+=(vy-vertical)*friction
    for(const {start,end,base,heights} of strips){
      if(!heights.length)continue
      const step=(end-start)/Math.max(1,heights.length-1)
      if(Math.abs(slip)>1 || lift>0){
        const dir=Math.sign(slip)
        const fraction=1-Math.exp(-Math.abs(slip)*dt/step)
        // Visit the leading edge first so each cell moves only once per frame.
        for(let k=0;k<heights.length;k++){
          const i=dir>0?heights.length-1-k:k
          const h=heights[i],px=x+start+i*step,py=y+base-h
          if(h<.08)continue
          if(lift && Math.random()<Math.min(.18,lift*dt*.012)){
            const amount=h*Math.min(.45,lift/2400)
            if(spill(px,py,amount,speed*.24,Math.max(-165,vertical*.12-lift*.14)))heights[i]-=amount
          }
          if(!dir)continue
          const amount=heights[i]*fraction
          const j=i+dir
          if(j>=0 && j<heights.length){
            const accepted=Math.min(amount,Math.max(0,16-heights[j]))
            heights[j]+=accepted
            heights[i]-=accepted
          }else if(amount>.04 && spill(px,py,amount,speed*.16+slip*.52,-18)){
            heights[i]-=amount
          }
        }
        dirty=true
      }
      if(relax(heights,dt))dirty=true
      if(overflow(heights,13,x+start,y+base,step,0,1,spill))dirty=true
    }
  }
  function paint(enabled:boolean){
    if(layer.hidden===enabled)layer.hidden=!enabled
    if(!enabled || win.hidden || !dirty)return
    dirty=false
    ctx.clearRect(0,-18,lastWidth,54)
    for(const {start,end,base,heights} of strips){
      if(heights.length<2)continue
      const step=(end-start)/(heights.length-1)
      const fill=ctx.createLinearGradient(0,base-6,0,base)
      fill.addColorStop(0,'#fff9ee')
      fill.addColorStop(1,'#e0ceba')
      const outline=new Path2D()
      snowline(outline,heights.length,i=>heights[i],i=>start+i*step,()=>base)
      ctx.fillStyle=fill
      ctx.fill(outline)
    }
  }
  return {gravity,update,land,brush,paint}
}
