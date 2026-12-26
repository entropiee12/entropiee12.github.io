type Puff={x:number,y:number,vx:number,vy:number,r:number,life:number}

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
    radius=5+power*21
  }
  function lift(px:number,py:number,depth:number){
    if(depth<.05 || !length || Math.abs(px-x)>Math.abs(dx)+radius || Math.abs(py-y)>Math.abs(dy)+radius)return 0
    const t=Math.min(1,Math.max(0,((px-x)*dx+(py-y)*dy)/(length*length)))
    const distance=Math.hypot(px-x-t*dx,py-y-t*dy)
    if(distance>=radius)return 0
    const strength=(1-distance/radius)*(.04+power*power*1.25)*Math.min(1,length/radius)
    const removed=depth*Math.min(1,strength)
    const count=Math.min(6,Math.floor(removed*(.34+power*.6)+Math.random()))
    for(let i=0;i<count && dust.length<185;i++){
      const speed=22+power*138
      dust.push({x:px,y:py+Math.random()*removed,
        vx:speed*(dx/length*.76+Math.random()-.5),
        vy:speed*(dy/length*.38-.35-Math.random()*.8),
        r:.65+Math.random()*1.65,life:.45+Math.random()*.52})
    }
    return removed
  }
  function paint(dt:number,enabled:boolean){
    if(!dust.length)return
    ctx.clearRect(0,0,innerWidth,innerHeight)
    if(!enabled){dust.length=0;return}
    ctx.fillStyle='#fff8e8'
    for(let i=dust.length-1;i>=0;i--){
      const p=dust[i]
      p.life-=dt
      if(p.life<=0){dust.splice(i,1);continue}
      p.x+=p.vx*dt;p.y+=p.vy*dt
      p.vx*=Math.exp(-2.4*dt)
      p.vy+=dt*(520-p.vy*2.2)
      ctx.globalAlpha=Math.min(1,p.life*3)
      ctx.beginPath()
      ctx.arc(p.x,p.y,p.r,0,Math.PI*2)
      ctx.fill()
    }
  }
  return {sweep,lift,paint}
}
export type Lift=ReturnType<typeof wind>['lift']
