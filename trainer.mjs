// MOVE · original parametric character. Distances in metres, neutral pose facing +Z.
import * as T from './vendor/three.module.min.js'

const {sin, cos, exp, PI, sqrt, abs, max, min} = Math
const clamp = t => max(0, min(1, t))
const mix = (a,b,t) => a + (b-a)*t
const smooth = (a,b,x) => { const u = clamp((x-a)/(b-a)); return u*u*(3-2*u) }
const bell = (x,y=0) => exp(-x*x-y*y)
const v = (x,y,z) => new T.Vector3(x,y,z)
const color = c => new T.Color(c)
const surface = (c, props) => new T.MeshStandardMaterial({color:c, roughness:.69, ...props})

function mesh(parent, name, geometry, material, skinned=false) {
  const object = skinned ? new T.SkinnedMesh(geometry,material) : new T.Mesh(geometry,material)
  object.name = name
  object.castShadow = object.receiveShadow = true
  parent.add(object)
  return object
}

function oval(parent,name,mat,x,y,z,w,h,d,segments=20) {
  const o = mesh(parent,name,new T.SphereGeometry(1,segments,Math.ceil(segments*.7)),mat)
  o.position.set(x,y,z)
  o.scale.set(w,h,d)
  return o
}

// Cubic interpolation through hand-drawn transverse sections.
function sections(rows,steps) {
  const out = []
  for(let i=0;i<rows.length-1;i++) {
    const a=rows[max(0,i-1)], b=rows[i], c=rows[i+1], d=rows[min(i+2,rows.length-1)]
    for(let j=0;j<steps;j++) {
      const t=j/steps
      out.push(b.map((x,k)=> x+.5*t*(c[k]-a[k]+t*(2*a[k]-5*x+4*c[k]-d[k]+t*(3*x-3*c[k]+d[k]-a[k])))))
    }
  }
  out.push(rows.at(-1))
  return out
}

// Vertices share a closed seam. Each row is [height,halfWidth,halfDepth,centreZ,centreX].
function loft(parent,name,mat,rows,{sides=32,steps=3,shape,weights}={}) {
  const pos=[], idx=[], rgb=[], joints=[], blend=[]
  const rings=sections(rows,steps)
  for(const [y,w,d,z=0,x=0] of rings) {
    for(let i=0;i<sides;i++) {
      const t=i*2*PI/sides, a=sin(t), b=cos(t)
      const p=v(x+w*a,y,z+d*b)
      const tint=shape?.(p,a,b,t,w,d,z,x)
      if(tint) rgb.push(tint.r,tint.g,tint.b)
      if(weights) {
        const [j,k=j,f=0] = weights(p,a,b)
        joints.push(f===1?0:j,f===0?0:k,0,0)
        blend.push(1-f,f,0,0)
      }
      pos.push(p.x,p.y,p.z)
    }
  }
  for(let r=0;r<rings.length-1;r++) for(let i=0;i<sides;i++) {
    const a=r*sides+i, b=r*sides+(i+1)%sides
    idx.push(a,b,a+sides,b,b+sides,a+sides)
  }
  const g=new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  if(rgb.length) g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  if(weights) {
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(blend,4))
  }
  g.computeVertexNormals()
  return mesh(parent,name,g,mat,!!weights)
}

// Tapered locks, trim, eyelids, and individual digits.
function sweep(parent,name,mat,points,radius,steps=20,sides=8) {
  const curve=new T.CatmullRomCurve3(points.map(p=>v(...p)))
  const geom=new T.TubeGeometry(curve,steps,1,sides)
  const pos=geom.attributes.position
  for(let i=0;i<=steps;i++) {
    const c=curve.getPointAt(i/steps)
    const r=typeof radius==='function'?radius(i/steps):radius
    for(let k=0;k<=sides;k++) {
      const j=i*(sides+1)+k
      pos.setXYZ(j,mix(c.x,pos.getX(j),r),mix(c.y,pos.getY(j),r),mix(c.z,pos.getZ(j),r))
    }
  }
  return mesh(parent,name,geom,mat)
}

function skeleton(root) {
  const bones={}, ids={}, list=[]
  function add(name,parent,x,y,z=0) {
    const bone=new T.Bone()
    bone.name=name
    parent.add(bone)
    bone.position.set(x,y,z)
    ids[name]=list.length
    list.push(bone)
    return bones[name]=bone
  }
  const hips=add('hips',root,0,.9)
  const spine=add('spine',hips,0,.12)
  const chest=add('chest',spine,0,.20)
  const neck=add('neck',chest,0,.20)
  add('head',neck,0,.06)
  for(const sign of [-1,1]) {
    const side=sign>0?'left':'right'
    const arm=add(side+'Arm',chest,.177*sign,.145)
    const fore=add(side+'ForeArm',arm,0,-.285)
    add(side+'Hand',fore,0,-.245)
    const thigh=add(side+'Thigh',hips,.092*sign,0)
    const shin=add(side+'Shin',thigh,0,-.41)
    add(side+'Foot',shin,0,-.41)
  }
  root.updateMatrixWorld(true)
  return {bones,ids,rig:new T.Skeleton(list)}
}

function torso(root,ids,m) {
  const base=[], glow=[], uv=[]
  // A one-dimensional distance palette keeps narrow piping crisp across triangles.
  const pixels=new Uint8Array(256*4)
  for(let i=0;i<256;i++) {
    const tint=(i<128?m.skin:i<137?m.trim:m.green).color.clone().convertLinearToSRGB()
    pixels.set([tint.r*255,tint.g*255,tint.b*255,255],4*i)
  }
  const map=new T.DataTexture(pixels,256,1)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  const weights=({x,y})=>{
    if(y>1.36 && abs(x)>.08) return [ids.chest,x>0?ids.leftArm:ids.rightArm,.36*smooth(.08,.184,abs(x))]
    if(y>1.34) return [ids.chest,ids.neck,smooth(1.39,1.46,y)]
    if(y>1.1) return [ids.spine,ids.chest,smooth(1.12,1.26,y)]
    return [ids.hips,ids.spine,smooth(.965,1.10,y)]
  }
  const body=loft(root,'Torso',surface(0xffffff,{vertexColors:true,map}),[
    [.958,.119,.076],[.97,.126,.084],[1.014,.116,.081],[1.065,.102,.076],
    [1.114,.103,.079],[1.146,.108,.084],[1.15,.11,.086],[1.17,.113,.089],
    [1.175,.114,.091],[1.2,.122,.103,.007],[1.228,.129,.111,.012],
    [1.247,.131,.113,.013],[1.265,.129,.109,.011],[1.283,.128,.102,.006],
    [1.302,.132,.093,.001],[1.32,.146,.087,-.003],[1.34,.164,.081,-.005],
    [1.36,.179,.073,-.006],[1.38,.173,.063,-.007],[1.396,.151,.053,-.008],
    [1.405,.123,.049,-.008],[1.41,.098,.046,-.007],[1.419,.073,.045,-.005],
    [1.434,.054,.044,-.001],[1.46,.047,.043,.004],[1.51,.048,.048,.009],
    [1.54,.052,.052,.007]
  ].map(([y,w,d,z=0])=>[y,w,d,z]),{weights,sides:112,steps:6,shape(p,a,b){
    const {x,y}=p, u=abs(x)
    const front=b>0
    const navel=front?bell(x/.006,(y-1.032)/.009):0
    if(front) {
      p.z-=.006*navel+.003*bell(x/.01,(y-1.08)/.071)
      p.z+=.004*bell((u-.037)/.029,(y-1.09)/.074)
      p.z-=.008*bell(x/.025,(y-1.252)/.057)
      p.z+=.004*bell((u-.066)/.053,(y-1.374-u*.09)/.009)
    } else {
      p.z+=.008*bell(x/.013,(y-1.22)/.24)
      p.z-=.009*bell((u-.075)/.033,(y-1.315)/.059)
    }
    // Neckline and asymmetric racerback profile, with a narrow contrasting binding.
    const high=smooth(1.202,1.406,y)
    const outside=front ? .096+.064*(1-high)-.011*bell((y-1.343)/.053)
                        : .017+.077*smooth(1.305,1.402,y)+.117*(1-smooth(1.184,1.268,y))
    const inside=front ? max(u-.068,(1.292+.068*(u/.068)**3.6-y)/sqrt(1+13*(u/.068)**5.2))
                       : max(u-.066,(1.373+.027*(u/.066)**2-y)*.9)
    const under=1.224+.044*max(0,b)
    const gap=min(max(under-y,outside-u),inside,1.426-y)
    const col=color(0xffffff).multiplyScalar(1-.48*navel)
    if(y>=1.146 && y<1.174) col.multiplyScalar(.78)
    if(abs(y-1.172)<.002) col.multiplyScalar(1.24)
    uv.push(y<1.146?0:clamp(.5+gap*7),.5)
    base.push(col)
    glow.push(front?0:smooth(-.015,-.057,p.z)*bell((u-.071)/.047,(y-1.303)/.077)*smooth(0,.038,u))
    return col
  }})
  body.geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2))
  const attr=body.geometry.attributes.color
  const target=new T.Color(2.3,.48,.16)
  let previous
  return amount=>{
    if(previous===amount) return
    previous=amount
    for(let i=0;i<base.length;i++) if(glow[i]>0) {
      const c=base[i], f=glow[i]*clamp(amount)
      attr.setXYZ(i,mix(c.r,target.r,f),mix(c.g,target.g,f),mix(c.b,target.b,f))
    }
    attr.needsUpdate=true
  }
}

function limbs(root,ids,m,side,s) {
  const arm=ids[side+'Arm'], fore=ids[side+'ForeArm'], hand=ids[side+'Hand']
  const thigh=ids[side+'Thigh'], shin=ids[side+'Shin'], foot=ids[side+'Foot']
  loft(root,side+' sleeve-free arm',m.skin,[
    [.815,.016,.025],[.835,.018,.025],[.867,.019,.025],[.922,.025,.032],
    [.992,.031,.04],[1.03,.032,.041],[1.069,.029,.034],[1.085,.03,.034],
    [1.118,.032,.037],[1.175,.035,.042],[1.225,.037,.048],[1.277,.038,.048],
    [1.311,.042,.051],[1.349,.044,.056],[1.373,.042,.052],[1.39,.037,.041],[1.397,.021,.024],[1.398,0,0]
  ].map(([y,w,d])=>[y,w,d,-.006*bell((y-1.08)/.026),s*(.177-.009*smooth(1.25,1.363,y)-.026*smooth(1.363,1.4,y))]),{
    weights:({x,y})=> y<.93?[hand,fore,smooth(.812,.865,y)]:y<1.24?[fore,arm,smooth(1.025,1.135,y)]:[arm,ids.chest,smooth(1.274,1.397,y)*smooth(.204,.129,abs(x))]})
  const legWeight=({x,y})=>y<.23?[foot,shin,smooth(.08,.131,y)]:y<.7?[shin,thigh,smooth(.439,.544,y)]:[thigh,ids.hips,smooth(.774,.869+.074*smooth(.003,.055,abs(x)),y)]
  loft(root,side+' leg',m.skin,[
    [.043,.03,.032,0],[.08,.029,.033,0],[.101,.026,.032,0],[.147,.025,.031,-.005],
    [.215,.032,.039,-.011],[.318,.046,.055,-.018],[.366,.047,.055,-.018],
    [.412,.044,.05,-.012],[.461,.042,.043,-.003],[.488,.046,.047,.005],
    [.51,.047,.049,.005],[.55,.05,.054,.003],[.618,.059,.069,.005],
    [.687,.067,.078,.004],[.728,.072,.083,.003]
  ].map(r=>[...r,s*(r[0]===.728?.086:.092-.011*bell((r[0]-.493)/.188)-.005*smooth(.63,.756,r[0]))]),{weights:legWeight,sides:60})
  // Below the seat each loop follows its leg. Above it the two outer arcs
  // meet on the centreline, with an inward return that closes the crotch.
  loft(root,side+' shorts',m.green,[
    [.728,.072,.083,.003,.086],[.728,.075,.086,.003,.086],[.73,.076,.087,.003,.086],
    [.744,.078,.089,.002,.086],[.747,.077,.088,.002,.086],[.77,.081,.093,0,.086],[.808,.084,.099,-.003,.085],
    [.836,.086,.104,-.006,.084],[.865,.085,.112,-.009,.083],
    [.893,.08,.114,-.009,.08],[.914,.076,.109,-.008,.076],[.937,.072,.101,-.005,.072],
    [.948,.069,.097,-.003,.069],[.952,.07,.098,-.003,.07],[.956,.069,.096,-.002,.069],
    [.98,.0645,.089,0,.0645],[.984,.0615,.084,0,.0615]
  ].map(([y,w,d,z,x])=>[y,w,d,z,x*s]),{weights:legWeight,sides:60,shape(p,a,b,angle,w,d,z,x){
    const f=smooth(.806,.89,p.y)
    const t=Math.acos(s*a)
    const phi=max(0,PI/2-t*.625)
    const centre=t>PI*.8
    const depth=centre ? b/sin(.2*PI) : Math.sign(b)*cos(phi)
    p.x=mix(p.x,s*(2*w*sin(phi)-.0004),f)
    p.z=mix(p.z,z+d*depth,f)
    if(b<0&&p.y>.78) p.z+=.006*bell(p.x/.013,(p.y-.875)/.056)

  }})
}

function shoes(foot,m) {
  loft(foot,'Trainer',m.white,[
    [-.079,.046,.12,.055],[-.074,.049,.125,.055],[-.061,.05,.125,.055],
    [-.056,.048,.123,.055],[-.042,.047,.119,.054],[-.031,.045,.112,.05],
    [-.026,.043,.097,.039],[-.018,.041,.075,.019],[.003,.041,.061,.001],
    [.014,.038,.055,.001],[.017,.032,.051,0],[.01,.03,.043,0]
  ],{shape(p,a,b){p.x*=1+.1*b; p.y+=.016*max(0,b)**6}})
  loft(foot,'Sole',m.trim,[[-.08,0,0,.055],[-.08,.045,.119,.055],[-.077,.048,.123,.055],[-.072,.049,.125,.055]],{
    shape(p,a,b){p.x*=1+.1*b;p.y+=.016*max(0,b)**6}})
  for(let i=0;i<5;i++){
    const y=.016-.009*i,z=.048+i*.013
    sweep(foot,'Lace',m.lace,[[-.028,y-.005,z],[0,y+.003,z+.005],[.028,y-.005,z]],.0026,8)
  }
}

function hands(hand,m,s) {
  const fist=new T.Group(), open=new T.Group(), gear=new T.Group()
  hand.add(fist,open,gear)
  loft(hand,'Palm',m.skin,[[-.087,.005,.019],[-.082,.016,.032],[-.077,.021,.04],[-.051,.02,.038],[-.026,.016,.03],[.005,.017,.024],[.014,.012,.02]]
    .map(([y,w,d])=>[y,w,d,0,s*.009*smooth(-.02,-.08,y)]))
  for(let i=0;i<4;i++) {
    const z=.027-i*.018, r=.0096-i*.0004, y=-.148+[.006,0,.006,.018][i]
    sweep(open,'Finger',m.skin,[[s*.01,-.07,z],[s*.006,-.104,z*1.05],[-s*.006,y,z*1.08]],t=>r*(1-.27*t),10)
    oval(open,'Tip',m.skin,-s*.006,y,z*1.08,r*.73,r*.86,r*.73,10)
    sweep(fist,'Finger',m.skin,[[s*.017,-.069,z],[s*.018,-.095,z],[0,-.104,z],[-s*.02,-.094,z],[-s*.021,-.077,z]],t=>r*(1.12-.25*t),14)
    oval(fist,'Tip',m.skin,-s*.021,-.077,z,r*.83,r,r*.83,10)
  }
  for(const group of [fist,open]) {
    const end=group===open?[-s*.006,-.098,.053]:[-s*.028,-.085,.012]
    sweep(group,'Thumb',m.skin,[[0,-.03,.014],[group===open?-s*.004:-s*.012,-.052,.03],end],t=>.018-.008*t,12)
    oval(group,'Tip',m.skin,...end,.01,.011,.01,12)
  }
  gear.name='Dumbbell'
  gear.rotation.x=PI/2
  const grip=mesh(gear,'Grip',new T.CylinderGeometry(.013,.013,.16,24),m.rubber)
  for(const dir of [-1,1]) {
    const w=loft(gear,'Weight',m.rubber,[[-.023,0,0],[-.023,.032,.032],[-.019,.04,.04],[-.012,.043,.043],[.012,.043,.043],[.02,.04,.04],[.023,.032,.032],[.023,0,0]])
    w.position.y=dir*.078
    const rim=mesh(gear,'Ring',new T.TorusGeometry(.03,.0014,8,28),m.metal)
    rim.rotation.x=PI/2
    rim.position.y=dir*.101
  }
  return type=>{
    fist.visible=type!=='none'
    open.visible=!fist.visible
    gear.visible=type==='pair'||(type==='single'&&s<0)
    const single=type==='single'
    gear.position.set(0,-.08,single?.037:0)
    for(const w of gear.children) if(w!==grip) w.position.y=Math.sign(w.position.y)*((w.name==='Ring'?.101:.078)+(single?.025:0))
  }
}

function face(head,m) {
  const faceMesh=loft(head,'Face',m.skin.clone(),[
    [-.013,0,0,.059],[-.009,.022,.031,.047],[.002,.037,.049,.033],[.017,.05,.064,.02],
    [.036,.061,.075,.01],[.055,.069,.082,.004],[.071,.072,.086,.002],[.087,.073,.087,0],
    [.103,.074,.091,-.002],[.123,.075,.09,-.005],[.145,.071,.079,-.007],
    [.163,.061,.069,-.009],[.18,.04,.049,-.008],[.19,0,0,-.009]
  ],{steps:6,sides:96,shape(p,a,b){
    if(b<=0) return
    const {x,y}=p
    p.z+=.014*bell(x/.011,(y-.051)/.011)+.009*bell(x/.01,(y-.069)/.026)
      +.005*bell(x/.023,(y-.033)/.016)+.005*bell((abs(x)-.036)/.022,(y-.059)/.015)
      -.004*bell((abs(x)-.028)/.017,(y-.081)/.01)+.006*bell((abs(x)-.037)/.022,(y-.082)/.05)
  }})
  const detail=new T.Group()
  head.add(detail)
  for(const s of [-1,1]) {
    oval(head,'Ear',m.skin,.072*s,.063,.002,.012,.022,.012)
    oval(head,'Concha',m.rose,.079*s,.065,.008,.005,.013,.006)
    oval(detail,'Eye',m.white,s*.029,.081,.081,.014,.005,.004).rotation.y=.39*s
    oval(detail,'Iris',m.hair,s*.029,.081,.084,.005,.005,.002)
    oval(detail,'Glint',m.white,s*.029+.001,.083,.086,.0012,.0012,.0012,8)
    sweep(detail,'Upper lash',m.hair,[[s*.014,.079,.088],[s*.028,.086,.086],[s*.045,.083,.076]],t=>.0014*sin(PI*t)**.4)
    sweep(detail,'Brow',m.brow,[[s*.014,.096,.089],[s*.034,.1,.084],[s*.051,.096,.071]],t=>.0025*sin(PI*t)**.5)
  }
  sweep(detail,'Smile',m.rose,[[-.023,.035,.085],[0,.029,.09],[.023,.035,.085]],t=>.0036*sin(PI*t))
  sweep(detail,'Lips',m.brow,[[-.023,.035,.085],[0,.031,.094],[.023,.035,.085]],t=>.0007*sin(PI*t)**.3)
  loft(head,'Hair',m.hair,[
    [.012,.029,.023,-.033],[.017,.043,.041,-.032],[.036,.065,.063,-.027],[.069,.08,.085,-.017],
    [.122,.084,.093,-.01],[.155,.076,.088,-.009],[.181,.056,.065,-.01],[.195,.032,.039,-.012],[.199,0,0,-.012]
  ],{sides:56,shape(p,a,b){
    if(b>0) p.y+=.127*b**1.7*(1-smooth(.012,.159,p.y))
  }})
  oval(head,'Bun',m.hair,0,.196,-.072,.043,.039,.042,32)
  for(let i=0;i<16;i++) {
    const a=i*PI/8
    const roll=oval(head,'Bun twist',i%4?m.hair:m.lock,.023*sin(a),.196,-.072+.023*cos(a),.017,.041,.023)
    roll.rotation.order='YXZ'
    roll.rotation.y=a
    roll.rotation.z=.28
  }
  const tie=oval(head,'Scrunchie',m.trim,0,.174,-.052,.052,.011,.053)
  tie.rotation.x=-.84
  for(const s of [-1,1]) for(let i=0;i<5;i++) {
    sweep(head,'Fringe',i===2?m.brow:m.hair,[[-s*.007,.14+i*.004,.072],[s*.032,.15+i*.004,.074-i*.002],[s*(.063+i*.002),.108,.052],[s*.068,.066,.041],[s*(.063+i*.001),.036,.043],[s*(.068+i*.001),.012,.032]],t=>(.006+i*.001)*(1-t)**1.75)
  }
  if(typeof document==='undefined') return Promise.resolve()
  const uv=[], pos=faceMesh.geometry.attributes.position
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i)
    const side=smooth(.047,.066,abs(x))
    const u=x*(4.66-.38*side)
    const height=.558+(y-.081)*5.18
    const fade=smooth(.008,.047,z)
    uv.push(.5+mix(.25*Math.sign(x),u,fade),mix(.45,clamp(height),fade))
  }
  faceMesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return new T.TextureLoader().loadAsync(new URL('./avatar/face.webp',import.meta.url).href).then(texture=>{
    texture.colorSpace=T.SRGBColorSpace
    faceMesh.material.map=texture
    faceMesh.material.color.set(0xffffff)
    faceMesh.material.emissiveMap=texture
    faceMesh.material.emissive.setRGB(.19,.08,.01)
    faceMesh.material.needsUpdate=true
    detail.visible=false
  })
}

export function createTrainer() {
  const root=new T.Group()
  root.name='MOVE'
  const {bones,rig,ids}=skeleton(root)
  const m={
    skin:surface(0xeab08b), green:surface(0x3d5046), trim:surface(0xd5e495),
    lock:surface(0x2f2628),hair:surface(0x251e20,{roughness:.51}),brow:surface(0x473333),rose:surface(0xb86058),
    white:surface(0xf4f1ef),lace:surface(0xe1dfdc),
    rubber:surface(0x313135),metal:surface(0x747576,{metalness:.3})
  }
  const highlight=torso(root,ids,m)
  const gear=[]
  for(const s of [-1,1]) {
    const side=s>0?'left':'right'
    limbs(root,ids,m,side,s)
    shoes(bones[side+'Foot'],m)
    gear.push(hands(bones[side+'Hand'],m,s))
  }
  const ready=face(bones.head,m)
  root.traverse(o=>{
    if(o.isMesh && !o.material.map && o.name!=='Face') o.geometry.deleteAttribute('uv')
    if(o.isSkinnedMesh) {
      o.bind(rig,new T.Matrix4())
      o.frustumCulled=false
    }
  })
  const setGear=type=>gear.forEach(set=>set(type))
  setGear('none')
  return {root,bones,setGear,highlight,ready}
}
