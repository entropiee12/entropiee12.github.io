type Puff={x:number,y:number,vx:number,vy:number,r:number,mass:number}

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
    const direction=Math.abs(dx)>.25*length?Math.sign(dx):(ax<0?-1:1)
    const loft=Math.max(0,(power-.16)/.84)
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
      const speed=24+power*132
      for(let i=0;i<count;i++){
        dust.push({x:px,y:py,
          vx:speed*(dx/length*.76+Math.random()-.5),
          vy:speed*(dy/length*.32-.52-Math.random()*.65),
          r:Math.min(2.3,.65+Math.sqrt(air/count)),mass:air/count})
      }
      removed+=air
    }
    return removed
  }
  function paint(dt:number,enabled:boolean,land?:(x:number,y:number,nx:number,ny:number,mass:number)=>boolean){
    if(!dust.length)return
    ctx.clearRect(0,0,innerWidth,innerHeight)
    if(!enabled)return
    ctx.fillStyle='#fff8e8'
    for(let i=dust.length-1;i>=0;i--){
      const p=dust[i]
      const ox=p.x,oy=p.y
      p.x+=p.vx*dt;p.y+=p.vy*dt
      if(p.x<0 || p.x>=innerWidth){
        p.x=Math.min(innerWidth-1,Math.max(0,p.x))
        p.vx*=-.45
      }
      p.vx*=Math.exp(-2.4*dt)
      p.vy+=dt*(520-p.vy*2.2)
      if(p.y>=oy && land?.(ox,oy,p.x,p.y,p.mass)){
        dust.splice(i,1)
        continue
      }
      ctx.beginPath()
      ctx.arc(p.x,p.y,p.r,0,Math.PI*2)
      ctx.fill()
    }
  }
  return {sweep,lift,paint}
}
export type Lift=ReturnType<typeof wind>['lift']
