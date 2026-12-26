import { snowline } from './snowline'
import { relax, overflow } from './gravity'
import type { Lift, Spill } from './wind'
// Endpoints in the original 1671 x 941 tower image, ordered left to right.
const edges=[
  [1,342,94,215],[94,215,183,170],[184,170,377,82],[378,82,478,31],
  // Main balcony rails, including the alternating recessed floors.
  [369,117,466,75],[352,152,457,110],[343,173,457,127],
  [334,209,449,166],[317,247,443,196],[306,292,439,239],
  [296,325,433,276],[287,357,429,302],[276,390,423,336],
  [257,457,414,405],[246,492,408,438],[228,549,402,495],
  [217,590,398,533],[198,658,390,605],[172,786,376,737],[133,927,362,885],
  // Left stacks and their returns.
  [170,216,239,185],[150,247,218,217],[138,272,207,243],
  [119,290,194,259],[98,318,174,286],[72,362,146,335],
  [42,415,122,382],[0,513,68,488],[0,570,42,554],
  [0,382,74,354],[0,457,32,441],[0,323,98,289],
  [174,286,185,298],[146,335,157,347],[122,382,136,397],[68,488,83,503],
  // Near corner and long rails on the receding right face.
  [514,117,528,113],[513,153,528,149],[512,184,527,180],
  [511,214,527,210],[510,247,527,243],[509,287,527,282],
  [508,316,527,310],[507,366,527,362],[506,428,526,422],
  [504,496,525,490],[503,572,526,567],[501,671,526,665],
  [500,774,528,769],[501,898,530,891],
  [528,149,561,205],[527,180,562,240],[527,210,563,270],
  [527,243,566,304],[527,282,569,341],[527,310,570,371],
  [527,362,575,428],[526,422,580,489],[525,490,584,559],
  [526,567,589,636],[526,665,595,736],[528,769,601,842],[530,891,581,938],
  // Far corner balconies.
  [646,438,659,435],[653,478,665,475],[661,524,673,520],
  [668,574,683,570],[676,622,693,618],[684,682,703,678],
  [695,751,714,746],[705,828,726,823],[718,910,740,905],
  [659,435,694,510],[665,475,704,553],[673,520,715,604],
  [683,570,726,653],[693,618,740,704],[703,678,754,769],
  [714,746,773,844],[726,823,796,925],
  // Roofline across the courtyard.
  [1365,866,1453,846],[1454,833,1503,821],[1504,834,1669,792],
  // Narrow exposed sills on the front and side walls.
  [293,181,320,170],[283,218,309,207],[270,260,299,248],
  [259,311,289,299],[244,361,274,349],
  [238,204,267,192],[226,239,254,227],[214,282,245,270],
  [198,325,227,313],[181,373,214,360],
  [242,408,275,396],[219,466,258,452],[198,528,238,515],
  [171,606,213,592],[147,694,189,681],[116,799,161,788],[78,924,130,914],
  [99,504,134,491],[70,571,109,557],[44,647,81,635],[10,736,52,724],
  [185,428,216,417],[158,487,191,474],[131,550,165,538],[103,625,141,612],
  [589,424,604,447],[598,493,612,515],[609,565,625,586],
  [617,633,636,658],[628,715,648,741],[642,806,665,833],
  [577,505,592,526],[584,576,600,596],[593,650,612,673],
  [601,736,623,760],[611,836,635,862],[620,895,648,923]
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
      const u=(x+(end-x)*i/n)/1671,v=(y+(bottom-y)*i/n)/941
      return {u,v,depth:inverseDepth(u,v),x:0,y:0}
    })
    const cap=k<4?12:end-x<46?3:bottom>y?5:7
    const heights=Float32Array.from(points,()=>cap*.22*(.45+Math.random()*.7))
    return {points,heights,n,minY:0,maxY:0,cap}
  })
  // The four roof segments meet. Draw one crest across their joints.
  const sections=banks.map(({points,heights})=>
    points.map((point,i)=>({point,depth:()=>heights[i]*scale})))
  const contours=[sections.slice(0,4).flat(),...sections.slice(4)]
  let outline:Path2D|undefined
  let scale=1
  // Index projected spans by screen row so flakes only test nearby ledges.
  const rows:(typeof banks)[]=[]
  const row=(y:number)=>Math.max(0,Math.floor(y/32))
  function project(el:HTMLElement,x:number,y:number){
    outline=undefined
    const rect=el.getBoundingClientRect()
    const w=el.clientWidth,h=el.clientHeight
    const s=Math.max(w/16,h/9)
    scale=s*9/941
    const left=rect.left-(s*16-w)*(innerWidth<=800?.23:.32)
    const top=rect.top-(s*9-h)*.06
    for(const bucket of rows)if(bucket)bucket.length=0
    for(const bank of banks){
      const {points,n}=bank
      for(const p of points){
        p.x=left+s*16*p.u-x*.092*s*4.5*p.depth
        p.y=top+s*9*p.v-y*.058*s*4.5*p.depth
      }
      bank.minY=Math.min(points[0].y,points[n].y)-(bank.cap+5)*scale-2
      bank.maxY=Math.max(points[0].y,points[n].y)+2
      if(points[n].x<0 || points[0].x>=innerWidth || bank.maxY<0 || bank.minY>innerHeight)continue
      for(let i=row(bank.minY);i<=row(bank.maxY);i++){
        (rows[i]??=[]).push(bank)
      }
    }
  }
  function land(x:number,y:number,nx:number,ny:number,size:number,settling=false){
    const start=row(y),end=row(ny)
    const candidates=start===end?rows[start]:banks
    if(!candidates)return false
    for(const {points,heights,n,cap,minY,maxY} of candidates){
      if(ny<minY || y>maxY)continue
      if(nx<points[0].x || nx>points[n].x)continue
      const f=n*(nx-points[0].x)/(points[n].x-points[0].x)
      let i=Math.max(0,Math.min(n-1,Math.floor(f)))
      // Camera parallax changes the spacing between projected samples.
      while(i>0 && nx<points[i].x)i--
      while(i<n-1 && nx>=points[i+1].x)i++
      const p=points[i],q=points[i+1]
      const slope=(q.y-p.y+(heights[i]-heights[i+1])*scale)/(q.x-p.x)
      const level=p.y+(nx-p.x)*slope-heights[i]*scale
      if(y>level+(x-nx)*slope || ny<level)continue
      // Airborne flakes occupy different depths. Let some cross in front of
      // upper ledges. Dislodged piles always settle on the next support.
      if(!settling && Math.random()>(cap===12?.28:.42))continue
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
      // Perspective makes horizontal side rails look steep on screen.
      // Keep their snow from pouring permanently off the lower endpoint.
      if(relax(heights,dt,Math.max(-1.4,Math.min(1.4,rise))))outline=undefined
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
