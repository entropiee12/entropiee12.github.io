import { snowline } from './snowline'
import { relax, overflow } from './gravity'
import type { Lift, Spill } from './wind'
// Endpoints in the original 1671 x 941 tower image, ordered left to right.
const edges=[
  [1,342,94,215],[94,215,183,170],[184,170,377,82],[378,82,478,31],
  // Balcony lips and the lower frames of recessed windows.
  [373.5,94.5,465.5,55.5],[360,131.5,459,92],[353,152,457,109],
  [336,206.5,451,157.5],[326.5,245.5,443,198.5],[318,264,438.5,215.5],
  [305.5,294.5,436.5,245],[296,328.5,431,276],[288,349,425.5,300],
  [277,390.5,422,336.5],[271,416.5,420.5,361],[257,460.5,413,405.5],
  [245,493,406,436.5],[228,550,403,493.5],[215.5,590.5,396,532],
  [198,658.5,389.5,603.5],[172.5,785,377,738],[138.5,927.5,360.5,884],
  [174.5,199,232,174],[159.5,223.5,220,198.5],[147,246,209,219],
  [135.5,262.5,200,237.5],[120.5,287.5,192,251],[105.5,312.5,181.5,282.5],
  [87,343.5,156.5,320],[67.5,380,141,356],[45.5,410,124.5,381],
  [20.5,460,99,430.5],[1,513,68,489],[1,566,36.5,554.5],
  [0.5,384.5,56.5,368.5],[0.5,422.5,30.5,413],[1,342.5,80.5,320],
  [192,251,200.5,261],[156.5,320,167.5,331.5],[124.5,381,136,393],[68,489,80.5,500.5],
  // The top and outer return of each corner balcony share an endpoint.
  [514.5,118,527,114],[513.5,139,528,135],[513,162.5,527.5,158.5],
  [512,185,527.5,180.5],[511,213,527,210],[510,244.5,527.5,241],
  [508.5,285.5,527,281],[507,343.5,527,340],
  [528,135,556,184],[527.5,158.5,559,211],[527.5,180.5,560,237],
  [527,210,563,269.5],[527.5,241,565.5,302],[527,281,570,346.5],[527,340,575.5,405],
  [504.7,428.7,525.7,422.3],[503.7,497,526.7,490.7],[502.7,573,526.7,567.3],
  [501.3,671.3,528.3,664.7],[500.7,776,529.3,769.3],[500.7,897.7,532,891.7],
  [525.7,422.3,582,505.7],[526.7,490.7,587,576.7],[526.7,567.3,591.3,652],
  [528.3,664.7,597.7,744.3],[529.3,769.3,604.3,846],[532,891.7,593,939],
  [646.3,438.3,659.7,435],[653.3,476.3,665.3,472.7],[659.3,522.3,673.7,519],
  [667,569,683.3,564.7],[674.3,623,693.3,618.3],[683.3,682.3,701.7,678.3],
  [694,749.3,713,745],[705.7,827,726.7,822.7],[717.7,908.7,737.3,903.7],
  [659.7,435,693,497],[665.3,472.7,701.7,536.3],[673.7,519,711.3,584.7],
  [683.3,564.7,722.3,628.7],[693.3,618.3,734.7,686.7],[701.7,678.3,746.3,744.7],
  [713,745,765.3,813.7],[726.7,822.7,786.7,897.3],
  [1365,866,1453,846],[1454,833,1503,821],[1504,834,1669,792],
  // Sills, measured at the bottom of the window glass.
  [324.5,168.5,352,158.5],[311,196.5,336.5,187.5],[299,232,328.5,220.5],
  [286.5,274,319,261],[272,314.5,303.5,303.5],[256.5,360.5,288,348],
  [239,408.5,270,397.5],[219.5,464,257,452],[196.5,527.5,233,517],
  [172.5,605.5,210.5,595.5],[147.5,694,189,682.5],[116,799,162.5,787.5],[80.5,920,131.5,910.5],
  [240,205.5,264,195.5],[226,235,253,224.5],[207,314.5,235,303.5],
  [181.5,427,216,416],[157.5,484.5,193,473],[131,548.5,170,536.5],[101,625.5,140.5,614.5],
  [125.5,446.5,157.5,435],[98,504,132.5,492],[67.5,568,105,555.5],[33.5,645.5,72.5,635],
  [584,445,603.3,473.7],[589.7,499,609,528],[594.3,559,616,590],
  [600.3,629.7,623.3,658],[606,705.7,632,737.3],[614.3,795.3,641.3,823.7],[624,896,652.7,924],
  [608,445.3,623.3,467.3],[614.7,493.3,629.7,515.3],[622.3,548.3,636,569.7],
  [628.7,606.7,644,629.7],[638.3,679.3,653.3,699.3],[646.7,758,663.3,777],
  [657.3,843.7,674,862],[669.7,943.3,687.7,960.7],
  [631.3,445.7,645.7,467.7],[638,490.7,651.7,511.3],[643.7,537,658,558.3],
  [650.3,589.7,665.7,613.3],[659.7,652,675.3,674.3],[668,720.7,686,742.3],
  [680.7,799,697,818],[690.7,880,709.7,900.7]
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
