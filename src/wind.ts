type Puff={x:number,y:number,vx:number,vy:number,r:number,mass:number,originX:number,originY:number}

// Measure a sweep in CSS pixels per second. Sample the entire segment so a
// fast pass between two pointer events still touches the snow in between.
export function wind(){
  const spray=document.createElement('canvas')
  spray.setAttribute('aria-hidden','true')
  spray.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2'
  document.body.append(spray)
  const ctx=spray.getContext('2d')!
  function resize(){
    const dpr=Math.min(1.25,devicePixelRatio,Math.sqrt(1500000/(innerWidth*innerHeight)))
    spray.width=innerWidth*dpr
    spray.height=innerHeight*dpr
    ctx.setTransform(dpr,0,0,dpr,0,0)
  }
  resize()
  addEventListener('resize',resize)
  const dust:Puff[]=[]
  let x=0,y=0,dx=0,dy=0,length=0,power=0,radius=0
  function sweep(ax:number,ay:number,bx:number,by:number,ms:number){
    x=ax;y=ay;dx=bx-ax;dy=by-ay
    length=Math.hypot(dx,dy)
    power=Math.min(1,length*1000/(Math.max(4,ms)*1650))
    radius=10+power*15
    if(!length)return
    // Carry loose snow through changes of direction while the pointer is near.
    for(const p of dust){
      const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.y-y)*dy)/(length*length)))
      const d=Math.hypot(p.x-x-dx*t,p.y-y-dy*t)
      const pull=Math.max(0,1-d/(radius+10))*Math.min(.88,length/9)
      if(!pull)continue
      const speed=65+power*360
      p.vx+=(speed*dx/length-p.vx)*pull
      p.vy+=(speed*dy/length-p.vy)*pull
    }
  }
  // Transfer the slow part of a stroke to nearby cells. Only remove the
  // amount they accept, or the amount carried by actual airborne particles.
  function lift(px:number,py:number,depth:number,deposit:(offset:number,amount:number)=>number){
    if(depth<.05 || !length || Math.abs(px-x)>Math.abs(dx)+radius || Math.abs(py-y)>Math.abs(dy)+radius+depth)return 0
    const t=Math.min(1,Math.max(0,((px-x)*dx+(py-y)*dy)/(length*length)))
    const ax=px-x-t*dx,ay=py-y-t*dy
    const distance=Math.hypot(ax,Math.min(0,ay+depth)+Math.max(0,ay))
    if(distance>=radius)return 0
    const weight=(1-distance/radius)*Math.min(1,length/radius)
    const moved=depth*(1-Math.exp(-weight*(.68+power*1.55)))
    const direction=Math.sign(dx)
    const loft=Math.max((dy/length)**2,(power-.16)/.84)
    let ridge=moved*(1-loft)
    let removed=0
    for(let j=4;j<=9 && ridge>.001;j++){
      const accepted=deposit(direction*j,ridge/(10-j))
      ridge-=accepted
      removed+=accepted
    }
    const air=moved*loft+ridge
    if(air>.04 && dust.length<185){
      const count=Math.min(185-dust.length,Math.ceil(air/1.8))
      const speed=78+power*320
      for(let i=0;i<count;i++){
        const travel=speed*(.88+Math.random()*.24)
        dust.push({x:px,y:py,originX:px,originY:py,
          vx:travel*dx/length,
          vy:travel*dy/length-Math.abs(dx/length)*(10+power*34),
          r:Math.min(2.3,.65+Math.sqrt(air/count)),mass:air/count})
      }
      removed+=air
    }
    return removed
  }
  function spill(x:number,y:number,mass:number,vx:number){
    if(x<0 || x>=innerWidth || y>=innerHeight)return true
    if(dust.length>=130)return false
    dust.push({x,y,originX:x,originY:y,vx,vy:0,mass,r:Math.min(3.6,.8+Math.sqrt(mass))})
    return true
  }
  function paint(dt:number,enabled:boolean,land?:(x:number,y:number,nx:number,ny:number,mass:number,skipLedges:boolean)=>boolean){
    if(!dust.length)return
    ctx.clearRect(0,0,innerWidth,innerHeight)
    if(!enabled)return
    ctx.fillStyle='#fff8e8'
    for(let i=dust.length-1;i>=0;i--){
      const p=dust[i]
      const ox=p.x,oy=p.y
      // Integrate constant gravity and linear air resistance in screen space.
      const terminal=520/2.2
      const drag=Math.exp(-2.2*dt)
      p.x+=p.vx*dt
      p.y+=terminal*dt+(p.vy-terminal)*(1-drag)/2.2
      p.vy=terminal+(p.vy-terminal)*drag
      if(p.x<0 || p.x>=innerWidth){
        p.x=Math.min(innerWidth-1,Math.max(0,p.x))
        p.vx*=-.45
      }
      p.vx*=Math.exp(-2.4*dt)
      // Let a vertical flick drop past its starting ledge. The ground still
      // catches it, and a sideways stroke can settle farther along the ledge.
      const skipLedges=Math.abs(p.x-p.originX)<22 && p.y<p.originY+18
      if(p.y>=oy && land?.(ox,oy,p.x,p.y,p.mass,skipLedges)){
        dust.splice(i,1)
        continue
      }
      ctx.beginPath()
      ctx.arc(p.x,p.y,p.r,0,Math.PI*2)
      ctx.fill()
    }
  }
  return {sweep,lift,spill,paint,get rightward(){return dx>0}}
}
export type Lift=ReturnType<typeof wind>['lift']
export type Spill=ReturnType<typeof wind>['spill']
