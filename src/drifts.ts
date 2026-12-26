// Endpoints in the original 1672 x 940 tower image, ordered left to right.
const edges=[
  [0,315,87,224],[87,224,480,30],[480,30,645,302],[645,302,691,341],
  [23,307,123,260],[127,258,228,208],[231,207,331,161],[337,158,466,94],
  [0,404,118,349],[121,348,231,301],[236,298,345,250],[350,248,448,206],
  [0,511,91,475],[98,472,221,421],[230,418,350,371],[356,368,448,330],
  [6,636,120,597],[124,595,224,559],[229,558,328,522],[334,521,441,482],
  [0,802,117,765],[127,761,208,735],[215,731,320,696],[328,694,431,657],
  [135,932,307,883],[317,881,418,855],[1366,873,1570,811]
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
      const u=(x+(end-x)*i/n)/1672,v=(y+(bottom-y)*i/n)/940
      return {u,v,depth:inverseDepth(u,v),x:0,y:0,height:(k<4?2.6:1.5)*(.45+Math.random()*.7)}
    })
    return {points,n,cap:k<4?14:8}
  })
  let scale=1
  function project(el:HTMLElement,x:number,y:number){
    const rect=el.getBoundingClientRect()
    const w=el.clientWidth,h=el.clientHeight
    const s=Math.max(w/16,h/9)
    scale=s*9/940
    const left=rect.left-(s*16-w)*(innerWidth<=800?.23:.32)
    const top=rect.top-(s*9-h)*.06
    for(const {points} of banks)for(const p of points){
      p.x=left+s*16*p.u-x*.092*s*4.5*p.depth
      p.y=top+s*9*p.v-y*.058*s*4.5*p.depth
    }
  }
  function land(x:number,y:number,nx:number,ny:number,size:number){
    for(const {points,n,cap} of banks){
      if(nx<points[0].x || nx>points[n].x)continue
      const f=n*(nx-points[0].x)/(points[n].x-points[0].x)
      const i=Math.max(0,Math.min(n-1,Math.floor(f)))
      const p=points[i],q=points[i+1]
      const slope=(q.y-p.y)/(q.x-p.x)
      const level=p.y+(nx-p.x)*slope-p.height*scale
      if(y>level+(x-nx)*slope || ny<level)continue
      for(let j=Math.max(0,i-3);j<=Math.min(n,i+3);j++){
        const point=points[j]
        point.height+=size*(1-Math.abs(j-i)/4)*(1-point.height/cap)
      }
      return true
    }
    return false
  }
  function paint(ctx:CanvasRenderingContext2D){
    ctx.globalAlpha=.94
    for(const {points} of banks){
      ctx.beginPath()
      for(const p of points)ctx.lineTo(p.x,p.y-p.height*scale)
      for(let i=points.length-1;i>=0;i--)ctx.lineTo(points[i].x,points[i].y+1.2*scale)
      ctx.closePath()
      ctx.fillStyle='#f8e7cf'
      ctx.fill()
      ctx.beginPath()
      for(const p of points)ctx.lineTo(p.x,p.y+scale)
      ctx.lineWidth=scale
      ctx.strokeStyle='#675447aa'
      ctx.stroke()
    }
  }
  return {project,paint,land}
}
