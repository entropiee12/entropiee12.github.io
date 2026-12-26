// Smooth only the visible contour. The simulation keeps all the snow and
// the original shape of a swipe, even after many frames without movement.
let samples = new Float32Array(0)

export function snowline(
  path: Path2D, count: number, depth: (i:number)=>number,
  x: (i:number)=>number, base: (i:number)=>number, taper=true,
){
  if(count<2)return
  if(samples.length<count)samples=new Float32Array(count)
  const last=count-1
  for(let i=0;i<count;i++)samples[i]=depth(i)

  // Symmetric weighted averages with reflecting ends. Carry the old value
  // forward so updates never bias the result toward one side.
  for(let pass=0;pass<6;pass++){
    let left=samples[0]
    for(let i=0;i<count;i++){
      const here=samples[i]
      const right=i===last?here:samples[i+1]
      samples[i]=(left+2*here+right)*.25
      left=here
    }
  }

  // Roll the crest down to the support over roughly two snow depths.
  // A single endpoint curve otherwise leaves a nearly vertical cut face.
  if(taper){
    const left=x(0),right=x(last)
    const radius=Math.min((right-left)*.5,Math.max(9,2.1*Math.max(samples[0],samples[last])))
    if(radius>0)for(let i=0;i<count;i++){
      const d=Math.min(x(i)-left,right-x(i))
      const t=Math.min(1,Math.max(0,d/radius))
      samples[i]*=Math.sqrt(t*(2-t))
    }
  }

  // Join quadratic segments at their midpoints for continuous tangents.
  // Rounding the ends keeps the snow tucked into the width of the ledge.
  let px=x(0),py=base(0)-samples[0]
  path.moveTo(px,taper?base(0):py)
  for(let i=1;i<count;i++){
    const nx=x(i),ny=base(i)-samples[i]
    path.quadraticCurveTo(px,py,(px+nx)*.5,(py+ny)*.5)
    px=nx
    py=ny
  }
  path.quadraticCurveTo(px,py,px,taper?base(last):py)
  path.lineTo(px,base(last))
  for(let i=last-1;i>=0;i--)path.lineTo(x(i),base(i))
  path.closePath()
}
