import { snowline } from './snowline'
import { relax, overflow } from './gravity'
import type { Lift, Spill } from './wind'
// Endpoints in the original 1672 x 940 tower image, ordered left to right.
const edges=[
  [1,342,94,215],[94,215,183,171],[184,172,377,84],[378,82,478,35],
  [355,152,459,110],[335,209,451,166],[322,246,444,196],
  [298,325,433,277],[279,390,423,335],[246,489,405,434],
  [220,588,396,533],[199,660,386,606],[175,786,375,737],[140,929,359,880],
  [99,316,174,285],[72,362,146,334],[42,414,122,381],[0,515,68,488],
  [510,366,528,362],[509,428,527,422],[506,495,525,490],
  [504,571,527,566],[501,671,526,665],[502,770,527,765],[528,766,601,841],
  [1365,866,1453,846],[1454,833,1503,821]
]
export function inverseDepth(u:number,v:number){
  const corner=.287-.044*v
  const roof=.032+Math.max((.287-u)*.88,(u-.287)*2.94,(u-.42)*5.8+.38)
  const edge=Math.min(v-roof,.36+.132*v-u,u+.52*v-.17)
  const a=Math.min(1,Math.max(0,(edge+.025)/.06))
  const wall=.49+.5*v-Math.max((corner-u)*.94,(u-corner)*2.6)
  return .14+Math.max(0,wall-.14)*a
}
export function drifts(){
  const banks=edges.map(([x,y,end,bottom],k)=>{
    const n=Math.ceil((end-x)/3)
    const points=Array.from({length:n+1},(_,i)=>{
      const u=(x+(end-x)*i/n)/1672,v=(y+(bottom-y)*i/n)/941
      return {u,v,depth:inverseDepth(u,v),x:0,y:0}
    })
    const heights=Float32Array.from(points,()=>(k<4?2.6:1.5)*(.45+Math.random()*.7))
    return {points,heights,n,minY:0,maxY:0,cap:k<4?12:7}
  })
  // The four roof segments meet. Draw one crest across their joints.
  const sections=banks.map(({points,heights})=>
    points.map((point,i)=>({point,depth:()=>heights[i]*scale})))
  const contours=[sections.slice(0,4).flat(),...sections.slice(4)]
  let outline:Path2D|undefined
  let scale=1
  function project(el:HTMLElement,x:number,y:number){
    outline=undefined
    const rect=el.getBoundingClientRect()
    const w=el.clientWidth,h=el.clientHeight
    const s=Math.max(w/16,h/9)
    scale=s*9/941
    const left=rect.left-(s*16-w)*(innerWidth<=800?.23:.32)
    const top=rect.top-(s*9-h)*.06
    for(const bank of banks){
      const {points,n}=bank
      for(const p of points){
      p.x=left+s*16*p.u-x*.092*s*4.5*p.depth
      p.y=top+s*9*p.v-y*.058*s*4.5*p.depth
      }
      bank.minY=Math.min(points[0].y,points[n].y)-(bank.cap+5)*scale-2
      bank.maxY=Math.max(points[0].y,points[n].y)+2
    }
  }
  function land(x:number,y:number,nx:number,ny:number,size:number,settling=false){
    for(const {points,heights,n,cap,minY,maxY} of banks){
      if(ny<minY || y>maxY)continue
      if(nx<points[0].x || nx>points[n].x)continue
      const f=n*(nx-points[0].x)/(points[n].x-points[0].x)
      const i=Math.max(0,Math.min(n-1,Math.floor(f)))
      const p=points[i],q=points[i+1]
      const slope=(q.y-p.y)/(q.x-p.x)
      const level=p.y+(nx-p.x)*slope-heights[i]*scale
      if(y>level+(x-nx)*slope || ny<level)continue
      if(heights[i]>=cap+5)continue
      if(settling){
        if(heights[i]+size/scale>cap+5)continue
        outline=undefined
        heights[i]+=size/scale
        return true
      }
      outline=undefined
      for(let j=Math.max(0,i-3);j<=Math.min(n,i+3);j++){
        heights[j]+=size*(1-Math.abs(j-i)/4)*Math.max(.22,1-heights[j]/(cap+3))
      }
      return true
    }
    return false
  }
  function brush(lift:Lift,rightward:boolean){
    for(const {points,heights,cap} of banks)for(let k=0;k<points.length;k++){
      const i=rightward?points.length-1-k:k
      const p=points[i]
      const depth=heights[i]*scale
      const removed=lift(p.x,p.y-depth,depth,(offset,amount)=>{
        const target=points[i+offset]
        if(!target)return 0
        const accepted=Math.min(amount,Math.max(0,cap+5-heights[i+offset])*scale)
        heights[i+offset]+=accepted/scale
        return accepted
      })/scale
      if(removed){heights[i]-=removed;outline=undefined}
    }
  }
  function gravity(dt:number,spill:Spill){
    for(const {points,heights,n,cap} of banks){
      const step=(points[n].x-points[0].x)/n
      const rise=(points[n].y-points[0].y)/(n*scale)
      if(relax(heights,dt,rise))outline=undefined
      if(overflow(heights,cap,points[0].x,points[0].y,step,rise,scale,spill))outline=undefined
    }
  }
  function paint(ctx:CanvasRenderingContext2D){
    if(!outline){
      outline=new Path2D()
      for(const points of contours){
        snowline(outline,points.length,i=>points[i].depth(),i=>points[i].point.x,i=>points[i].point.y)
      }
    }
    ctx.globalAlpha=.88
    ctx.fillStyle='#f5dfc7'
    ctx.fill(outline)
  }
  return {gravity,project,paint,land,brush}
}
