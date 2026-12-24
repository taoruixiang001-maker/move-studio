// Metres, +Y up, +Z forward. Angles below are absolute (world), in degrees.
import {Vector3, Quaternion} from './vendor/three.module.min.js'

const v = (x,y,z) => new Vector3(x,y,z)
const rad = Math.PI/180
const turn = axis => degrees => new Quaternion().setFromAxisAngle(axis,degrees*rad)
const X=turn(v(1,0,0)), Y=turn(v(0,1,0)), Z=turn(v(0,0,1))
const down=v(0,-1,0)
const relative=(parent,q)=>parent.clone().invert().multiply(q)
const direction=(from,to)=>new Quaternion().setFromUnitVectors(down,to.clone().sub(from).normalize())
const paired=new Set(['bent-over-row','lateral-raise','reverse-fly','front-raise',
 'dumbbell-shrug','hammer-curl','biceps-curl','dumbbell-floor-press','dumbbell-romanian-deadlift'])

// Two-link inverse kinematics. Project the preferred bend onto the plane
// perpendicular to the target. Contact points stay fixed as the body moves.
function bend(a,b,pole,upper,lower) {
 const axis=b.clone().sub(a), length=axis.length()
 axis.normalize()
 const along=(length*length+upper*upper-lower*lower)/(2*length)
 const height=Math.sqrt(Math.max(0,upper*upper-along*along))
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 return a.clone().addScaledVector(axis,along).addScaledVector(pole,height)
}

export function pose(trainer,id,u,variant='normal') {
 const {bones:b}=trainer
 const t=(1-Math.cos(2*Math.PI*u))*.5
 const row=id==='bent-over-row', fly=id==='reverse-fly', hinge=id==='bodyweight-good-mornings'
 const sumo=id==='sumo-squat', goblet=id==='goblet-squat', squat=sumo||goblet
 const bridge=id==='glute-bridge', crunch=id==='crunches', press=id==='dumbbell-floor-press'
 const cat=id==='cat-cow', push=id==='knee-push-up', prone=id==='prone-w-raise'
 const gear=paired.has(id)?'pair':squat?'single':'none'
 trainer.setGear(variant==='empty'&&gear!=='none'?'fist':gear)
 trainer.highlight(row&&variant==='back'?t:0)

 let wide=.124, toe=4, ankleY=.08, ankleZ=0, foot=0
 let y=.898,z=0,pitch=0,spine,chest,neck,head
 if(row||fly||hinge||id==='dumbbell-romanian-deadlift') {
  const depth=row||fly?1:t
  pitch=depth*(fly?66:row?56-(variant==='lean'?31*t:0):54)
  z=-.195*depth
  y-=.091*depth
 } else if(squat) {
  wide=sumo?.354:.20
  toe=sumo?34:16
  y=(sumo?.853:.888)-(sumo?.175:.315)*t
  z=-.19*t
  pitch=(sumo?16:26)*t
  head=pitch*.52
 } else if(id==='wall-push-up') {
  pitch=9+14*t
  y=.08+.817*Math.cos(pitch*rad)
  z=.817*Math.sin(pitch*rad)
  toe=0
 } else if(id==='wall-tibialis-raise'||id==='calf-raise') {
  const calf=id==='calf-raise'
  toe=0
  foot=(calf?27:-20)*t
  // Rotate the shoe about a point on its sole, not about the ankle.
  const pivot=v(0,-.08,calf?.154:-.072)
  const ankle=pivot.clone().sub(pivot.clone().applyQuaternion(X(foot)))
  ankleY+=ankle.y-(calf?.006*Math.sin(t*Math.PI):0)
  ankleZ=ankle.z
  y+=ankle.y-(calf?0:.027)
  z=calf?ankleZ:-.192
 } else if(bridge||crunch||press) {
  pitch=-90-(bridge?24*t:0)
  y=.121-.465*Math.cos(pitch*rad)
  z=-.465-.465*Math.sin(pitch*rad)
  ankleZ=bridge?.36:.45
  if(crunch){spine=-90+10*t;chest=-90+32*t}
  head=-90+(crunch?42*t:0)
  neck=bridge?-90+22*t:head
 } else if(prone) {
  pitch=90
  y=.122
  head=86
 } else if(cat||push) {
  y=.467
  pitch=cat?98-50*t:Math.acos((.477-.30*t)/.875)/rad
  if(cat){
   spine=82-4*t
   chest=65+43*t
   neck=70+62*t
   head=73+72*t
  } else {
   y=.057+.41*Math.cos(pitch*rad)
   z=.41*Math.sin(pitch*rad)
  }
 }
 spine??=pitch
 chest??=spine
 neck??=chest
 head??=neck
 b.hips.position.set(0,y,z)
 b.hips.quaternion.copy(X(pitch))
 b.spine.quaternion.copy(X(spine-pitch))
 b.chest.quaternion.copy(X(chest-spine))
 b.neck.quaternion.copy(X(neck-chest))
 b.head.quaternion.copy(X(head-neck))

 for(const s of [-1,1]){
  const side=s>0?'left':'right'
  const thigh=b[side+'Thigh'],shin=b[side+'Shin'],shoe=b[side+'Foot']
  const hip=v(s*.092,y,z)
  const ankle=v(s*wide,ankleY,ankleZ)
  let knee=bend(hip,ankle,v(s*Math.tan(toe*rad),0,1),.41,.41)
  if(prone){
   knee=v(s*.092,.073,-.407)
   ankle.set(s*.092,.085,-.817)
   foot=144
  } else if(push||cat) {
   knee.set(s*.092,.057,0)
   ankle.set(s*.092,.085,-.409)
   foot=144
  }
  const upperLeg=direction(hip,knee).multiply(Y(s*toe))
  const lowerLeg=direction(knee,ankle).multiply(Y(s*toe))
  thigh.quaternion.copy(relative(X(pitch),upperLeg))
  shin.quaternion.copy(relative(upperLeg,lowerLeg))
  shoe.quaternion.copy(relative(lowerLeg,Y(s*toe).multiply(X(foot))))

  const arm=b[side+'Arm'],fore=b[side+'ForeArm'],hand=b[side+'Hand']
  arm.position.y=.145+(id==='dumbbell-shrug'?.046*t:0)
  arm.position.z=id==='shoulder-blade-squeezes'?-.023*t:0
  const shoulder=arm.getWorldPosition(v())
  let a=Z(s*9), f=Z(s*7).multiply(X(-5)), h
  const reach=(target,pole)=>{
   const elbow=bend(shoulder,target,pole,.285,.245)
   a=direction(shoulder,elbow)
   f=direction(elbow,target)
  }
  if(row){
   const curl=variant==='curl'
   a=Z(s*11).multiply(X(3+(curl?0:variant==='lean'?38:78)*t))
   f=Z(s*4).multiply(X(-3-(curl?106:8)*t))
  } else if(fly||id==='lateral-raise') {
   const sweep=fly?19:10
   a=Y(-s*sweep).multiply(Z(s*(8+82*t))).multiply(Y(s*sweep))
   f=a.clone().multiply(X(-13))
  } else if(id==='front-raise'){
   a=Z(s*8).multiply(X(-77*t))
   f=Z(s*8).multiply(X(-11-77*t))
  } else if(id==='hammer-curl'||id==='biceps-curl') {
   const grip=id==='biceps-curl'?90:0
   f=Z(s*7).multiply(X(-7-121*t)).multiply(Y(s*grip))
  } else if(id==='dumbbell-romanian-deadlift'){
   a=Z(s*4).multiply(X(-14+26*t))
   f=Z(s*2).multiply(X(-18+23*t)).multiply(Y(-s*54))
  } else if(squat){
   const grip=v(0,y+(goblet?.379:.011)+s*.037,z+.465*Math.sin(pitch*rad)+(goblet?.216:.169))
   // The handle runs vertically through both hands.
   h=X(-90).multiply(Z(-s*90))
   reach(grip.clone().sub(v(0,-.08,0).applyQuaternion(h)),v(s*.68,-1,-.22))
  } else if(id==='shoulder-blade-squeezes') {
   a=Z(s*10).multiply(X(7*t))
   f=Y(s*44*t).multiply(X(-6-88*t))
  } else if(hinge||crunch) {
   const ear=b.head.getWorldPosition(v()).add(v(s*.173,.008,.101).applyQuaternion(X(head)))
   reach(ear,v(s,-1,.87).applyQuaternion(X(chest)))
   h=X(head).multiply(direction(v(),v(-s*.08,.075,-.085)))
  } else if(id==='wall-slides') {
   a=Y(s*13).multiply(Z(s*(62+71*t)))
   f=Y(s*21).multiply(Z(s*(172-18*t))).multiply(Y(s*90))
  } else if(id==='wall-push-up'||id==='calf-raise') {
   const wall=id==='wall-push-up'
   reach(v(s*.245,wall?1.326:1.255,wall?.716:.487),v(s*.6,-1,-.3))
   h=Y(s*90).multiply(X(180))
  } else if(prone) {
   reach(v(s*.584,.06+.115*t,.542),v(s*.45,-.21+.46*t,-1))
  } else if(cat||push) {
   reach(v(s*(push?.256:.182),.019,push?.718:.453),v(s*.46,.1,-1))
   h=Z(s*90).multiply(X(-90))
  } else if(bridge){
   a=Z(s*16).multiply(X(-79))
   f=Z(s*16).multiply(X(-78.8)).multiply(Y(-s*90))
   h=X(-86).multiply(Y(-s*90))
  } else if(press) {
   // Upper arm moves from the mat to vertical, forearm stays over the elbow.
   a=Y(-s*47).multiply(Z(s*(82+89*t)))
   f=Z(s*(180+4*t)).multiply(Y(s*58))
  } else if(id==='arm-crossovers'){
   const sweep=119*t
   a=Y(-s*sweep).multiply(Z(s*(84+s*8*t)))
   f=Y(-s*(sweep+11)).multiply(Z(s*(84+s*9*t)))
  }
  arm.quaternion.copy(relative(X(chest),a))
  fore.quaternion.copy(relative(a,f))
  hand.quaternion.copy(h?relative(f,h):X(0))
 }
 return trainer
}
