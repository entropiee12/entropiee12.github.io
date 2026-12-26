import type { Spill } from './wind'

type Surface=readonly {x:number,y:number}[]

// A layer sticks until the exposed surface exceeds its angle of repose.
// Gravity moves only the unstable part, leaving shallow brush marks intact.
export function relax(h:Float32Array, dt:number, rise=0, surface?:Surface, scale=1){
  const rate=.46*(1-Math.exp(-18*dt))
  let changed=false
  for(let i=1;i<h.length;i++){
    const diff=h[i-1]-h[i]+(surface?(surface[i].y-surface[i-1].y)/scale:rise)
    if(Math.abs(diff)<=1.85)continue
    const transfer=Math.min(h[i-1],Math.max(-h[i],(diff-Math.sign(diff)*1.8)*rate))
    if(!transfer)continue
    h[i-1]-=transfer
    h[i]+=transfer
    changed=true
  }
  return changed
}

export function overflow(h:Float32Array,cap:number,x:number,y:number,step:number,rise:number,scale:number,spill:Spill,surface?:Surface){
  let changed=false
  for(let i=0;i<h.length;i++){
    const distance=Math.min(i,h.length-1-i)*step
    const edge=Math.max(0,1-distance/(cap*scale*1.65))
    const side=i<h.length/2?-edge:edge
    const limit=cap*(1-.69*edge*edge)
    // Uneven break points keep a whole ridge from shedding in one row.
    if(h[i]<limit+.3)continue
    const threshold=.88+.32*Math.sin(i*1.27)+.26*Math.sin(i*3.71)
    if(h[i]<limit+threshold)continue
    const amount=h[i]-limit
    const px=surface?.[i].x??x+i*step,py=(surface?.[i].y??y+rise*i*scale)-limit*scale
    // A full particle pool leaves the overhang in place until space frees up.
    if(spill(px,py,amount*scale,side*40+rise*14)){
      h[i]=limit
      changed=true
    }
  }
  return changed
}
