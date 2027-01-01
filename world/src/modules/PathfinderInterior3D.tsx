import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/** Stylized, explorable-looking 3D room preview for the fictional Pathfinder decks. */
export function PathfinderInterior3D({ deck }: { deck: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let renderer: THREE.WebGLRenderer
    let alive = true
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x030b18)
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 500)
    camera.position.set(0, 6.5, 15)
    camera.lookAt(0, 2, 0)
    scene.add(new THREE.HemisphereLight(0x9bcfff, 0x101b2b, 1.8))
    const key = new THREE.DirectionalLight(0xd9efff, 2.2)
    key.position.set(-5, 12, 8)
    scene.add(key)
    const blue = new THREE.PointLight(0x168fff, 90, 28)
    blue.position.set(0, 4, 0)
    scene.add(blue)
    const metal = new THREE.MeshStandardMaterial({color:0x526b83,metalness:.72,roughness:.34})
    const dark = new THREE.MeshStandardMaterial({color:0x101f31,metalness:.45,roughness:.5})
    const glow = new THREE.MeshStandardMaterial({color:0x147fbd,emissive:0x075080,emissiveIntensity:1.4,metalness:.3,roughness:.25})
    const glass = new THREE.MeshStandardMaterial({color:0x123d61,emissive:0x061d36,metalness:.25,roughness:.15})
    const room = new THREE.Group()
    scene.add(room)
    const addBox=(w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material)=>{
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);room.add(mesh);return mesh
    }
    addBox(18,.5,16,0,0,0,metal)
    addBox(18,.35,16,0,8,0,dark)
    addBox(18,8,.5,0,4,-8,metal)
    addBox(.5,8,16,-9,4,0,metal)
    addBox(.5,8,16,9,4,0,metal)
    // Panoramic forward windows, framed in illuminated structural ribs.
    addBox(13,5,.22,0,4.7,-7.68,glass)
    for(let x=-6;x<=6;x+=3) addBox(.12,5.3,.4,x,4.7,-7.5,glow)
    addBox(13,.12,.4,0,2.05,-7.5,glow)
    addBox(13,.12,.4,0,7.35,-7.5,glow)
    // Deck-specific workstations and a central holographic display.
    const stationCount=deck==='Bridge'?5:deck==='Engineering'?4:deck==='Science Lab'?4:3
    for(let i=0;i<stationCount;i++){
      const angle=(i/stationCount)*Math.PI*2
      const x=Math.cos(angle)*5.2,z=Math.sin(angle)*4.4
      addBox(2.2,1.15,1.5,x,1,z,dark)
      addBox(1.8,.08,1.1,x,1.62,z,glow)
      const screen=new THREE.Mesh(new THREE.PlaneGeometry(1.35,.72),new THREE.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:.72,side:THREE.DoubleSide}))
      screen.position.set(x,2.05,z);screen.rotation.x=-.22;room.add(screen)
      const seat=new THREE.Mesh(new THREE.CylinderGeometry(.45,.55,.9,16),metal)
      seat.position.set(x, .75, z+(z>0?1.25:-1.25));room.add(seat)
    }
    const holo=new THREE.Mesh(new THREE.SphereGeometry(1.25,32,24),new THREE.MeshPhysicalMaterial({color:0x4cc9ff,emissive:0x075a9c,emissiveIntensity:1.8,transparent:true,opacity:.62,roughness:.18}))
    holo.position.set(0,3.3,0);room.add(holo)
    const ring=new THREE.Mesh(new THREE.TorusGeometry(2,.045,8,80),glow);ring.position.copy(holo.position);ring.rotation.x=Math.PI/2;room.add(ring)
    for(let i=0;i<5;i++){
      const avatar=new THREE.Group()
      const body=new THREE.Mesh(new THREE.CapsuleGeometry(.32,1.05,4,8),new THREE.MeshStandardMaterial({color:[0x6bbcff,0x9fb7ce,0x66d9ce,0xc4a7ff,0xf0c98a][i],metalness:.25,roughness:.55}))
      body.position.y=1.1;avatar.add(body)
      const head=new THREE.Mesh(new THREE.SphereGeometry(.3,12,10),metal);head.position.y=1.9;avatar.add(head)
      const angle=i/5*Math.PI*2;avatar.position.set(Math.cos(angle)*3.4,0,Math.sin(angle)*2.7);room.add(avatar)
    }
    const stars:number[]=[]
    for(let i=0;i<500;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(80+Math.random()*180);stars.push(v.x,v.y,v.z)}
    const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.Float32BufferAttribute(stars,3))
    scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xcce8ff,size:1.1})))
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})}
    catch{host.textContent='3D interior preview is unavailable on this device.';return}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5))
    renderer.outputColorSpace=THREE.SRGBColorSpace
    renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';renderer.domElement.style.display='block'
    host.appendChild(renderer.domElement)
    let yaw=0,drag=false,lastX=0
    const resize=()=>{if(!alive||!host.clientWidth||!host.clientHeight)return;renderer.setSize(host.clientWidth,host.clientHeight,false);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix()}
    const observer=new ResizeObserver(resize);observer.observe(host);resize()
    const down=(e:PointerEvent)=>{drag=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)}
    const move=(e:PointerEvent)=>{if(!drag)return;yaw+=(e.clientX-lastX)*.006;lastX=e.clientX;room.rotation.y=yaw}
    const up=()=>{drag=false}
    renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',up)
    const clock=new THREE.Clock()
    renderer.setAnimationLoop(()=>{if(!alive)return;holo.rotation.y=clock.getElapsedTime()*.28;ring.rotation.z=-clock.getElapsedTime()*.18;renderer.render(scene,camera)})
    return()=>{alive=false;observer.disconnect();renderer.setAnimationLoop(null);renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('pointermove',move);renderer.domElement.removeEventListener('pointerup',up);renderer.domElement.removeEventListener('pointercancel',up);renderer.dispose();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose())}});if(renderer.domElement.parentElement===host)host.removeChild(renderer.domElement)}
  },[deck])
  return <div ref={hostRef} role="img" aria-label={`Interactive 3D preview of the Pathfinder ${deck}`} style={{width:'100%',height:'min(38vh,290px)',minHeight:190,borderRadius:12,overflow:'hidden',border:'1px solid #2d78a8',background:'#030b18',touchAction:'pan-y'}} />
}
