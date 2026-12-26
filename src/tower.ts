import { Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, TextureLoader, WebGLRenderer } from 'three'

import { inverseDepth } from './drifts'

export function tower(el:HTMLElement){
  const renderer=new WebGLRenderer({alpha:false,antialias:false,depth:false,stencil:false,powerPreference:"low-power"})
  const camera=new PerspectiveCamera(90,16/9,.1,10)
  const scene=new Scene()
  const geometry=new PlaneGeometry(2*16/9,2,96,54)
  const {position,uv}=geometry.attributes
  for(let i=0;i<position.count;i++){
    const z=1/inverseDepth(uv.getX(i),1-uv.getY(i))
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
    camera.setViewOffset(scale*16,scale*9,(scale*16-w)*(innerWidth<=800?.23:.32),(scale*9-h)*.06,w,h)
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.25,Math.sqrt(1650000/(w*h))))
    renderer.setSize(w,h)
    renderer.render(scene,camera)
  }
  addEventListener('resize',resize)
  return (x:number,y:number)=>{
    camera.position.set(x*.092,-y*.058,0)
    renderer.render(scene,camera)
  }
}
