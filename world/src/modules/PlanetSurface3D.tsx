import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const palettes:Record<string,{ground:number;ridge:number;sky:number;accent:number}> = {
  europa:{ground:0x9aaebd,ridge:0xd9e7f0,sky:0x071a34,accent:0x65d8ff},
  titan:{ground:0x9a6338,ridge:0xd89a55,sky:0x2b160e,accent:0xffc36b},
  enceladus:{ground:0xb8c8d4,ridge:0xf0f6fa,sky:0x071b32,accent:0x73e4ff},
  io:{ground:0x9e6c38,ridge:0xd9b15b,sky:0x211309,accent:0xff9b42},
  ganymede:{ground:0x687b8c,ridge:0xb7c5d0,sky:0x08172b,accent:0x8bc8ff},
  callisto:{ground:0x5e5960,ridge:0x9b9295,sky:0x10111c,accent:0xc2b8bd},
  triton:{ground:0x9db6c4,ridge:0xe5f0f5,sky:0x071a31,accent:0x77d7f5},
  phobos:{ground:0x695b50,ridge:0x9b8877,sky:0x080d19,accent:0xe5a56c},
  deimos:{ground:0x776a60,ridge:0xa99b8e,sky:0x080d19,accent:0xe5b58a},
}
export function PlanetSurface3D({destinationId,site}:{destinationId:string;site:string}) {
 const hostRef=useRef<HTMLDivElement|null>(null)
 useEffect(()=>{
  const host=hostRef.current;if(!host)return
  let renderer:THREE.WebGLRenderer
  let alive=true
  const palette=palettes[destinationId]??palettes.europa
  const scene=new THREE.Scene();scene.background=new THREE.Color(palette.sky);scene.fog=new THREE.Fog(palette.sky,22,90)
  const camera=new THREE.PerspectiveCamera(54,1,.1,150);camera.position.set(0,8,18);camera.lookAt(0,1,0)
  scene.add(new THREE.HemisphereLight(0xc8e5ff,0x302638,1.6))
  const sun=new THREE.DirectionalLight(0xffffff,2.5);sun.position.set(-8,14,6);scene.add(sun)
  const groundGeo=new THREE.PlaneGeometry(90,90,100,100);groundGeo.rotateX(-Math.PI/2)
  const pos=groundGeo.attributes.position as THREE.BufferAttribute
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);const h=Math.sin(x*.22)*1.1+Math.cos(z*.18)*.9+Math.sin((x+z)*.12)*.65;pos.setY(i,h)}
  groundGeo.computeVertexNormals()
  const ground=new THREE.Mesh(groundGeo,new THREE.MeshStandardMaterial({color:palette.ground,roughness:.98,metalness:.02}));ground.position.y=-.7;scene.add(ground)
  const ridgeMat=new THREE.MeshStandardMaterial({color:palette.ridge,roughness:1})
  for(let i=0;i<24;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.45+(i%4)*.22,0),ridgeMat);rock.position.set(Math.sin(i*12.4)*(5+i%5*1.8),-.15+(i%3)*.2,-4-(i%6)*3);rock.scale.y=.45+(i%3)*.3;rock.rotation.set(i*.4,i*.7,i*.2);scene.add(rock)}
  // A clearly fictional GANTRY survey beacon anchors the playable landing zone.
  const beacon=new THREE.Group();beacon.position.set(0,.2,0);scene.add(beacon)
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,3.4,10),new THREE.MeshStandardMaterial({color:0xc4d3df,metalness:.75,roughness:.25}));mast.position.y=1.7;beacon.add(mast)
  const orb=new THREE.Mesh(new THREE.SphereGeometry(.42,20,16),new THREE.MeshBasicMaterial({color:palette.accent}));orb.position.y=3.5;beacon.add(orb)
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.85,.045,8,40),new THREE.MeshBasicMaterial({color:palette.accent}));ring.position.y=2.7;ring.rotation.x=Math.PI/2;beacon.add(ring)
  const rover=new THREE.Group();rover.position.set(3,0,2);scene.add(rover)
  const chassis=new THREE.Mesh(new THREE.BoxGeometry(1.6,.45,1.15),new THREE.MeshStandardMaterial({color:0x899baa,metalness:.65,roughness:.35}));chassis.position.y=.55;rover.add(chassis)
  const mastCam=new THREE.Mesh(new THREE.BoxGeometry(.25,.25,.25),new THREE.MeshStandardMaterial({color:0x42caff,emissive:0x075080}));mastCam.position.set(0,1,0);rover.add(mastCam)
  for(const x of [-.62,.62])for(const z of [-.55,.55]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.18,16),new THREE.MeshStandardMaterial({color:0x202b37,roughness:.9}));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.3,z);rover.add(wheel)}
  const stars:number[]=[];for(let i=0;i<600;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(65+Math.random()*35);stars.push(v.x,v.y,v.z)}
  const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xdcecff,size:.7})))
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})}catch{host.textContent='Surface preview is unavailable on this device.';return}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';renderer.domElement.style.display='block';renderer.domElement.style.touchAction='pan-y';host.appendChild(renderer.domElement)
  let yaw=0,pitch=.18,dist=19,drag=false,lastX=0,lastY=0
  const place=()=>{camera.position.set(Math.sin(yaw)*Math.cos(pitch)*dist,5+Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist);camera.lookAt(0,1,0)}
  const down=(e:PointerEvent)=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)}
  const move=(e:PointerEvent)=>{if(!drag)return;yaw-=(e.clientX-lastX)*.006;pitch=Math.max(-.15,Math.min(.8,pitch+(e.clientY-lastY)*.004));lastX=e.clientX;lastY=e.clientY;place()}
  const up=()=>{drag=false};const wheel=(e:WheelEvent)=>{dist=Math.max(11,Math.min(32,dist+e.deltaY*.025));place()}
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',up);renderer.domElement.addEventListener('wheel',wheel,{passive:true})
  const observer=new ResizeObserver(()=>{if(!host.clientWidth||!host.clientHeight)return;renderer.setSize(host.clientWidth,host.clientHeight,false);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix()});observer.observe(host);place()
  const clock=new THREE.Clock();renderer.setAnimationLoop(()=>{if(!alive)return;const t=clock.getElapsedTime();orb.scale.setScalar(1+Math.sin(t*2)*.09);ring.rotation.y=t*.4;rover.position.x=3+Math.sin(t*.18)*.35;renderer.render(scene,camera)})
  return()=>{alive=false;observer.disconnect();renderer.setAnimationLoop(null);for(const [name,fn] of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['wheel',wheel]] as const)renderer.domElement.removeEventListener(name,fn as EventListener);renderer.dispose();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose())}});if(renderer.domElement.parentElement===host)host.removeChild(renderer.domElement)}
 },[destinationId,site])
 return <div ref={hostRef} role="img" aria-label={`Illustrative 3D surface landing zone on ${destinationId}, survey site ${site}`} style={{width:'100%',height:'min(42vh,320px)',minHeight:210,borderRadius:12,overflow:'hidden',border:'1px solid #328bc4',background:'#071323',touchAction:'pan-y'}}/>
}
