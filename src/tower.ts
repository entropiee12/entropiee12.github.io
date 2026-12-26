import { Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, TextureLoader, WebGLRenderer } from 'three'

// Reconstruct the visible walls from the photographed corner. Inverse depth
// varies linearly over each plane. Keep a narrow transition at the silhouette
// because the single view contains no information behind the building.
function depth(u:number,v:number){
  const corner=.287-.045*v
  const roof=.032+Math.max((.287-u)*.93,(u-.287)*4.15)
  const edge=Math.min(v-roof,.402+.09*v-u, u+.56*v-.17)
  const amount=Math.min(1,Math.max(0,edge/.056))
  const wall=.45+.49*v-Math.max((corner-u)*.94,(u-corner)*2.65)
  return 1/(.17+Math.max(0,wall-.17)*amount)
}

export function tower(el:HTMLElement){
  const renderer=new WebGLRenderer({alpha:true,antialias:true})
  const camera=new PerspectiveCamera(90,16/9,.1,10)
  const scene=new Scene()
  const geometry=new PlaneGeometry(2*16/9,2,192,108)
  const {position,uv}=geometry.attributes
  for(let i=0;i<position.count;i++){
    const z=depth(uv.getX(i),1-uv.getY(i))
    position.setXYZ(i,position.getX(i)*z,position.getY(i)*z,-z)
  }
  const map=new TextureLoader().load(new URL('./winter.jpg',import.meta.url).href,()=>{
    map.colorSpace=SRGBColorSpace
    resize()
    el.append(renderer.domElement)
  })
  scene.add(new Mesh(geometry,new MeshBasicMaterial({map})))
  function resize(){
    const w=el.clientWidth,h=el.clientHeight
    const scale=Math.max(w/16,h/9)
    camera.setViewOffset(scale*16,scale*9,(scale*16-w)*(innerWidth<=800?.23:.32),(scale*9-h)/2,w,h)
    renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
    renderer.setSize(w,h)
    renderer.render(scene,camera)
  }
  addEventListener('resize',resize)
  return (x:number,y:number)=>{
    camera.position.set(x*.055,-y*.038,0)
    renderer.render(scene,camera)
  }
}
