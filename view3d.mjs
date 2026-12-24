import * as T from './vendor/three.module.min.js'
import {createTrainer} from './trainer.mjs'
import {pose} from './pose3d.mjs'

const angles={
 'bent-over-row':[75,8],'reverse-fly':[23,18],'lateral-raise':[12,6],
 'front-raise':[63,8],'hammer-curl':[43,8],'biceps-curl':[24,8],
 'goblet-squat':[54,6],'sumo-squat':[20,8],'calf-raise':[109,7],
 'dumbbell-shrug':[20,4],'shoulder-blade-squeezes':[149,11],
 'bodyweight-good-mornings':[71,9],'wall-slides':[43,7],
 'wall-push-up':[80,6],'arm-crossovers':[19,13],'wall-tibialis-raise':[69,7],
 'dumbbell-romanian-deadlift':[63,7],'prone-w-raise':[12,27],
 'cat-cow':[76,12],'knee-push-up':[73,14],'glute-bridge':[77,12],
 'crunches':[70,17],'dumbbell-floor-press':[180,25]
}
const floor=new Set(['prone-w-raise','cat-cow','knee-push-up','glute-bridge','crunches','dumbbell-floor-press'])
const walls={'wall-slides':-.135,'wall-push-up':.735,'calf-raise':.506,'wall-tibialis-raise':-.32}
const v=(...a)=>new T.Vector3(...a)

// Fit the whole movement once. A moving hand must never cause the camera
// to zoom or pan. Joint envelopes include shoes, bun and dumbbell ends.
export function frame(trainer,id,variant,yaw) {
 const [bearing,elevation]=variant==='back'?[154,24]:angles[id]
 const eye=v().setFromSphericalCoords(1,(90-elevation)*Math.PI/180,(bearing+yaw)*Math.PI/180)
 const right=v().crossVectors(v(0,1,0),eye).normalize()
 const up=v().crossVectors(eye,right)
 let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity
 function include(joint,radius,y=0,z=0) {
  const p=v(0,y,z).applyMatrix4(joint.matrixWorld)
  const x=p.dot(right),h=p.dot(up)
  l=Math.min(l,x-radius)
  r=Math.max(r,x+radius)
  b=Math.min(b,h-radius)
  t=Math.max(t,h+radius)
 }
 for(let i=0;i<=8;i++){
  pose(trainer,id,i/16,variant)
  trainer.bones.hips.updateMatrixWorld(true)
  const joints=trainer.bones
  include(joints.head,.111,.09)
  include(joints.head,.05,.196,-.072)
  include(joints.hips,.152)
  for(const s of ['left','right']){
   include(joints[s+'Arm'],.085)
   include(joints[s+'ForeArm'],.052)
   include(joints[s+'Hand'],.108,-.08)
   include(joints[s+'Shin'],.07)
   include(joints[s+'Foot'],.052,-.03,.137)
   include(joints[s+'Foot'],.053,-.03,-.023)
  }
 }
 const center=right.multiplyScalar((l+r)*.5).addScaledVector(up,(b+t)*.5)
 return {center,eye,width:(r-l)*1.145,height:(t-b)*1.145}
}

function texture(stops,radial=false){
 const canvas=document.createElement('canvas')
 canvas.width=radial?128:4
 canvas.height=256
 const ctx=canvas.getContext('2d')
 const gradient=radial?ctx.createRadialGradient(64,128,0,64,128,64):ctx.createLinearGradient(0,0,0,256)
 for(const [at,color] of stops)gradient.addColorStop(at,color)
 ctx.fillStyle=gradient
 ctx.fillRect(0,0,128,256)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return map
}

function studio(){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false})
 const scene=new T.Scene(),trainer=createTrainer()
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,12)
 scene.background=texture([[0,'#bfcec7'],[.54,'#e5ebe2'],[.8,'#cdd9cf'],[1,'#a9bbb3']])
 scene.add(trainer.root,new T.HemisphereLight(0xfff8ef,0xb5c5cf,1.42))
 function light(color,power,x,y,z){
  const lamp=new T.DirectionalLight(color,power)
  lamp.position.set(x,y,z)
  scene.add(lamp)
  return lamp
 }
 light(0xfff4e4,1.95,3,5,4)
 light(0xd4eeff,.74,-4,2,1)
 light(0xfff9d9,2.05,-1,4,-5)
 const plane=new T.PlaneGeometry(1,1)
 function flat(props,x,y,z,w,h){
  const mesh=new T.Mesh(plane,new T.MeshBasicMaterial(props))
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,1)
  mesh.rotation.x=-Math.PI/2
  scene.add(mesh)
  return mesh
 }
 const mat=flat({color:0x8ca9a1},0,-.003,0,.78,2.02)
 const wall=flat({color:0x799a91,opacity:.31,transparent:true,side:T.DoubleSide,depthWrite:false},0,1.08,0,1.44,2.16)
 wall.rotation.x=0
 const shade=texture([[0,'#162921cc'],[.48,'#16292167'],[1,'#16292100']],true)
 function shadow(w,h,opacity){
  return flat({map:shade,transparent:true,opacity,depthWrite:false},0,0,0,w,h)
 }
 const pool=shadow(1,2,.23)
 const contacts=Array.from({length:10},()=>shadow(.30,1,.48))
 const frames=new Map()
 // Draw again if a face texture arrives after a still or paused frame.
 let pending=new Map()
 Promise.resolve(trainer.ready).then(()=>{
  const queued=pending
  pending=null
  for(const [canvas,args] of queued)if(canvas.isConnected)draw(canvas,...args)
 },()=>{pending=null})
 function draw(canvas,id,u,variant,yaw){
  if(renderer.getContext().isContextLost())return false
  const w=canvas.width,h=canvas.height
  if(!w||!h||!Object.hasOwn(angles,id))return false
  pending?.set(canvas,[id,u,variant,yaw])
  if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
  const key=id+':'+variant+':'+yaw
  if(!frames.has(key)){
   if(frames.size>=128)frames.clear()
   frames.set(key,frame(trainer,id,variant,yaw))
  }
  const fit=frames.get(key)
  camera.position.copy(fit.center).addScaledVector(fit.eye,5)
  camera.lookAt(fit.center)
  const extent=Math.max(fit.height,fit.width*h/w)*.5
  camera.top=extent
  camera.bottom=-extent
  camera.right=extent*w/h
  camera.left=-camera.right
  camera.updateProjectionMatrix()
  pose(trainer,id,u,variant)
  mat.visible=floor.has(id)
  mat.position.z=id==='knee-push-up'?.27:0
  wall.visible=Object.hasOwn(walls,id)
  wall.position.z=walls[id]??0
  wall.material.opacity=fit.eye.z*wall.position.z>0?.16:.34
  pool.scale.set(mat.visible?.88:1.25,mat.visible?4.4:1.85,1)
  pool.position.z=mat.position.z
  const b=trainer.bones
  let i=0
  function contact(joint,offset,size,opacity){
   const p=joint.localToWorld(offset)
   const shadow=contacts[i++]
   shadow.position.set(p.x,.001,p.z)
   shadow.scale.set(size,size*2.3,1)
   shadow.material.opacity=opacity*Math.max(0,1-Math.max(0,p.y)/.32)
  }
  for(const s of ['left','right']){
   contact(b[s+'Foot'],v(0,-.06,.05),.29,.69)
   contact(b[s+'Hand'],v(0,-.055,0),.28,.5)
   contact(b[s+'Shin'],v(0,0,0),.33,.49)
   contact(b[s+'Arm'],v(),.38,.49)
  }
  contact(b.hips,v(),.62,.65)
  contact(b.head,v(0,.08,0),.43,.65)
  renderer.render(scene,camera)
  canvas.getContext('2d').drawImage(renderer.domElement,0,0)
  return true
 }
 return {draw,trainer}
}

let shared
function getStudio(){
 if(shared===undefined){
  try{shared=studio()}
  catch(error){console.warn('3D 示范不可用',error);shared=null}
 }
 return shared
}
export function render3D(canvas,id,u,variant='normal',yaw=0){
 return getStudio()?.draw(canvas,id,u,variant,yaw)??false
}
export async function ready3D(){
 const active=getStudio()
 if(!active)throw Error('WebGL unavailable')
 await active.trainer.ready
}
