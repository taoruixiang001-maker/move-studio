// Original, upright pixel coordinates. Directions below are anatomical.
const squeeze='shoulder-blade-squeezes', slide='wall-slides', fly='reverse-fly'
const hinge='bodyweight-good-mornings', push='wall-push-up'
const phases=new Map([[squeeze,['打开','放松']],[slide,['上滑','下滑']],[fly,['展开','收回']],
  [hinge,['屈髋','站直']],[push,['靠近','推开']]])
const sides=['left','right']
const deg=r=>r*180/Math.PI
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
// Turn between consecutive segments, zero at full extension.
function flex(a,b,c) {
  const x=b.x-a.x,y=b.y-a.y,u=c.x-b.x,v=c.y-b.y
  return deg(Math.atan2(Math.abs(x*v-y*u),x*u+y*v))
}
const tips={
  sway:'上身在晃，减小幅度，稳住身体。',
  uneven:'两边不同步，放慢一点，让双肘一起动。',
  curl:'肘弯得较多，减轻负担，保持微弯。',
  high:'手肘抬得偏高，放松肩膀，让肘靠近身侧。',
  range:'手腕跑到肘内侧了，前臂尽量朝上。',
  knees:'膝盖弯得较多，减少下蹲，臀部轻轻后移。',
  body:'髋和肩没有一起动，站近墙些，身体一起移动。',
  fast:'回得有些快，下一次慢慢回位。',
  short:'这次没有看清完整往返，未计数。按舒适范围练习。'
}
const startCue={
  [squeeze]:'正对手机，放松双肩，双臂自然垂下',
  [slide]:'背靠墙，双肘向两侧打开，前臂朝上',
  [fly]:'正对手机，保持舒适俯身，双臂自然下垂',
  [hinge]:'侧身站直，脚掌踩稳，膝盖微弯',
  [push]:'侧身入镜，双手在肩高处撑墙，手臂自然伸直'
}

function front(id,p,visible,h,base) {
  if (!sides.every(side=>['Shoulder','Hip','Elbow','Wrist'].every(k=>visible(p[side+k]))))
    return {error:'请让两侧肩、肘、手腕和髋都入镜'}
  const s=mid(p.leftShoulder,p.rightShoulder),hip=mid(p.leftHip,p.rightHip)
  const size=p.leftShoulder.x-p.rightShoulder.x
  const height=(hip.y-s.y)/size, tilt=(s.x-hip.x)/size
  if (size<h*.105 || p.leftHip.x-p.rightHip.x<size*.25 ||
      Math.abs(p.leftShoulder.y-p.rightShoulder.y)>size*.38 ||
      (id===fly ? height<-.15 || height>1.12 : height<.88 || height>2.55))
    return {error:id===fly?'请让手机从正面拍到俯身姿势':'请正对手机，露出双肩和腰胯'}
  if (base && (Math.abs(size/base.size-1)>.24 || dist(base.hip,hip)>.42*base.size ||
      Math.abs(tilt-base.tilt)>.45 || Math.abs(height-base.height)>.5))
    return {error:'位置变化较大，请回到起始位'}
  const arms=[]
  for (const side of sides) {
    const a=p[side+'Shoulder'],b=p[side+'Elbow'],c=p[side+'Wrist']
    const d=side==='left'?1:-1
    const out=d*(b.x-a.x)/size,wide=d*(c.x-a.x)/size
    const drop=(b.y-a.y)/size,hand=(c.y-a.y)/size
    const angle=deg(Math.atan2(Math.abs(out),drop)),bend=flex(a,b,c)
    if (out<-.24 || wide<-.47 || dist(a,b)<size*.24 || dist(b,c)<size*.12 ||
        dist(a,b)>size*1.45 || dist(b,c)>size*1.35)
      return {error:'请露出完整双臂，保持正对手机'}
    arms.push({out,wide,drop,hand,angle,bend,value:id===squeeze?bend:angle})
  }
  const [a,b]=arms
  const rest=arms.every(m=>id===slide ?
    m.angle>=50 && m.angle<=107 && m.hand<m.drop-.3 && m.bend>=55 && m.bend<=140 :
    m.angle<=27 && m.bend<=35 && m.hand>m.drop+.15)
  const m={s,hip,size,height,tilt,arms,rest,left:a.value,right:b.value,
    value:(a.value+b.value)/2}
  if (!base) return m
  const travel=arms.map((arm,i)=>{
    const initial=base.arms[i]
    if (id===slide) return Math.min(initial.drop-arm.drop,initial.hand-arm.hand)/.27
    if (id===fly) return (arm.angle-initial.angle)/48
    return (arm.bend-initial.bend)/43
  })
  const sway=Math.abs(tilt-base.tilt)>.15 || Math.abs(height-base.height)>.22
  const uneven=Math.abs(a.value-b.value)>22 || Math.abs(travel[0]-travel[1])>.64
  m.issue=sway?'sway':uneven?'uneven':null
  m.progress=Math.min(...travel)
  m.active=Math.max(...travel)
  m.home=rest && travel.every(x=>Math.abs(x)<.39)
  if (id===slide) {
    if (arms.some(x=>x.wide<x.out-.34)) m.issue??='range'
    if (!m.issue && arms.some((x,i)=>base.arms[i].hand-x.hand>.27 && base.arms[i].drop-x.drop<.09)) {
      m.issue='range'
      m.cue='只有手腕在抬，试着让手肘和手腕一起上滑。'
    }
    m.valid=arms.every(x=>x.hand<x.drop-.18 && x.out>.15)
    m.home=rest && arms.every((x,i)=>Math.abs(x.drop-base.arms[i].drop)<.14 &&
      Math.abs(x.hand-base.arms[i].hand)<.16)
  } else if (id===fly) {
    if (Math.max(a.bend,b.bend)>45) m.issue??='curl'
    m.valid=arms.every(x=>x.angle>=60 && x.bend<65 && x.wide>x.out+.12)
  } else {
    if (Math.max(a.angle,b.angle)>49) m.issue??='high'
    if (!m.issue && m.progress>.9 && arms.every(x=>x.wide<.18)) {
      m.issue='range'
      m.cue='双手还在身前，放松肩膀，双手轻轻向两侧打开。'
    }
    m.valid=arms.every((x,i)=>x.bend>=50 && x.angle<65 && x.out>.085 &&
      x.wide>.23 && x.wide-base.arms[i].wide>.11)
  }
  return m
}

function profile(id,p,visible,h,base) {
  // Use foot direction (hinge) or supporting arm (wall) to choose the
  // near side. Missing near joints must never promote the opposite side.
  const candidates=sides.filter(side=>{
    const d=side==='right'?1:-1
    const from=part=>p[side+part]
    if (id===push) return visible(from('Shoulder')) && visible(from('Wrist')) &&
      d*(from('Wrist').x-from('Shoulder').x)>h*.018
    const ankle=from('Ankle'),toe=from('Toe'),heel=from('Heel')
    if (!visible(ankle)) return false
    if (visible(toe)) return d*(toe.x-ankle.x)>h*.018
    return visible(heel) && d*(ankle.x-heel.x)>h*.014
  })
  if (candidates.length!==1) return {error:id===hinge?'请侧身入镜，让手机看清脚尖和脚踝':'请侧身撑墙，露出近侧肩和手腕'}
  const side=candidates[0],d=side==='right'?1:-1
  const [s,hip,ankle]=['Shoulder','Hip','Ankle'].map(k=>p[side+k])
  if (![s,hip,ankle].every(visible)) return {error:'请露出近侧的肩、髋和脚踝'}
  const size=dist(s,hip)
  if (size<.13*h || hip.y<=s.y || ankle.y-hip.y<.62*size ||
      ['Shoulder','Hip'].some(k=>visible(p['left'+k]) && visible(p['right'+k]) &&
        dist(p['left'+k],p['right'+k])>.38*size))
    return {error:'请让手机从正侧面拍到肩膀到脚踝'}
  if (base && (side!==base.side || dist(ankle,base.ankle)>.16*base.size ||
      Math.abs(size/base.size-1)>.2)) return {error:'站位变化较大，请重新站稳'}
  const tilt=deg(Math.atan2(d*(s.x-hip.x),hip.y-s.y))
  const m={s,hip,ankle,size,side,tilt}
  if (id===hinge) {
    const knee=p[side+'Knee']
    if (!visible(knee) || knee.y<=hip.y || knee.y>=ankle.y)
      return {error:'请让近侧膝盖完整入镜'}
    const bend=flex(hip,knee,ankle)
    m.value=m[side]=Math.abs(tilt)
    m.rest=Math.abs(tilt)<14 && bend<30
    if (!base) return m
    const back=d*(base.hip.x-hip.x)/base.size,drop=(hip.y-base.hip.y)/base.size
    m.progress=m.active=(tilt-base.tilt)/28
    m.home=m.rest && Math.abs(m.progress)<.38 && Math.abs(back)<.13 && Math.abs(drop)<.12
    m.valid=tilt>=32 && back>.085 && drop<.23 && bend<49
    m.issue=bend>36 || drop>.17?'knees':tilt>26 && back<.07?'sway':null
    if (m.issue==='sway') m.cue='臀部几乎没后移，减小前倾，试着轻轻向后坐。'
  } else {
    const e=p[side+'Elbow'],w=p[side+'Wrist']
    if (!visible(e) || ![dist(s,e),dist(e,w)].every(v=>v>.16*size && v<.98*size))
      return {error:'请让近侧肩、肘和手腕完整入镜'}
    const line=flex(s,hip,ankle)
    m.value=m[side]=flex(s,e,w)
    m.w=w
    m.rest=m.value<=43 && line<=20 && Math.abs(w.y-s.y)<size*.36 &&
      d*(w.x-s.x)>.58*size && tilt>=-5 && tilt<40
    if (!base) return m
    if (dist(base.w,w)>.23*base.size) return {error:'手的位置变了，请回到撑墙起点'}
    const shoulder=d*(s.x-base.s.x)/base.size,pelvis=d*(hip.x-base.hip.x)/base.size
    m.progress=m.active=(m.value-base.value)/42
    m.home=m.rest && Math.abs(m.progress)<.4 && dist(s,base.s)<.12*base.size &&
      dist(hip,base.hip)<.11*base.size
    m.valid=m.value>=48 && shoulder>.085 && d*(w.x-s.x)<d*(base.w.x-base.s.x)-.07*base.size && pelvis>.035 && line<27 && e.y>s.y+.025*size
    m.issue=line>18 || (shoulder>.1 && pelvis<shoulder*.24)?'body':
      m.value>36 && e.y<s.y+.08*size?'high':null
    if (!m.issue && m.value>42 && shoulder<.05) {
      m.issue='body'
      m.cue='只有手臂在动，站近墙些，身体一起移动。'
    }
    if (m.issue==='high') m.cue='手肘位置偏高，减小幅度，肘尖斜向后下方。'
  }
  return m
}

function observe(id,{people,width:w,height:h,orientation='upright',mirrored=false},base) {
  if (orientation!=='upright' || mirrored!==false || ![w,h].every(n=>Number.isFinite(n)&&n>0))
    return {error:'请检查相机画面和方向'}
  if (!Array.isArray(people) || people.length!==1) return {error:'请保持一个人入镜'}
  const p=people[0]?.joints??{}
  const visible=j=>Number.isFinite(j?.confidence) && j.confidence>.55 && j.confidence<=1 &&
    Number.isFinite(j.x) && Number.isFinite(j.y) && j.x>w*.018 && j.x<w*.982 && j.y>h*.015 && j.y<h*.985
  return id===hinge || id===push ? profile(id,p,visible,h,base) : front(id,p,visible,h,base)
}

export class Motion {
  constructor(id) {
    if (!phases.has(id)) throw new RangeError('未支持的相机动作')
    this.id=id
    this.count=0
    this.last=null
    this.reset()
  }
  reset() {
    this.phase='站位'
    this.base=this.capture=this.anchor=this.rep=null
    this.smoothed=0
  }
  reject(error) {
    this.reset()
    return {error}
  }
  step(frame) {
    const t=frame?.timeMs
    if (!Number.isFinite(t) || t<0 || this.last!==null && t<=this.last)
      return this.reject('相机时间异常，请重新站位')
    const dt=t-this.last,c=this.capture
    this.last=t
    if (c && (dt>450 || c.width!==frame.width || c.height!==frame.height || c.source!==frame.source))
      return this.reject('画面中断，请重新站位')
    const m=observe(this.id,frame,this.base)
    if (m.error) return this.reject(m.error)
    const event=m.side?{side:m.side,[m.side]:m.value}:{left:m.left,right:m.right}
    this.capture??={width:frame.width,height:frame.height,source:frame.source}
    if (!this.base) {
      if (!m.rest) return this.reject(startCue[this.id])
      const a=this.anchor
      if (!a || m.side!==a.side || dist(m.hip,a.hip)>.085*a.size ||
          dist(m.s,a.s)>.085*a.size || sides.some(side=>side in m && Math.abs(m[side]-a[side])>10) ||
          m.arms?.some((arm,i)=>Math.abs(arm.hand-a.arms[i].hand)>.12) ||
          m.ankle && dist(m.ankle,a.ankle)>.08*a.size)
        this.anchor={...m,t}
      if (t-this.anchor.t<900) return {...event,hold:true}
      this.base=m
      this.phase='准备'
      return {...event,ready:true}
    }
    const [out,back]=phases.get(this.id)
    // Smooth transitions, but use raw observations for motion evidence.
    const p=m.progress
    this.smoothed+=(p-this.smoothed)*(1-Math.exp(-dt/65))
    if (!this.rep) {
      if (m.home || m.active<.24 && !m.issue) return event
      this.phase=out
      this.rep={start:t,peak:m.value,max:0,top:t,low:Infinity,tip:null}
    }
    const r=this.rep
    if (t-r.start>12000 || p<-.7) return this.reject('请回到起始位，重新站稳')
    if (!m.issue || m.home) r.pending=null
    else if (!r.tip) {
      if (r.pending?.issue!==m.issue) r.pending={issue:m.issue,since:t,n:0}
      if (++r.pending.n>=3 && t-r.pending.since>=200) {
        r.tip=m.issue
        event.live=r.cue=m.cue??tips[m.issue]
      }
    }
    if (m.home) {
      this.rep=null
      this.phase='准备'
      this.smoothed=0
      if (r.max<.5) return event
      const down=t-r.top
      const counted=!!r.confirmed && !!r.falling && down>=230 && t-r.start>=680
      if (counted) this.count++
      const code=counted ? r.tip || (down<500?'fast':null) : 'short'
      event.result={counted,peak:Math.round(r.peak),down:(down/1000).toFixed(1),
        code,spoken:counted && !!r.tip,hint:counted && r.cue || tips[code] || '完成一次，保持平稳。'}
      return event
    }
    if (r.down && p-r.low>.32)
      return this.reject('中途再次发力，请回到起始位')
    r.peak=Math.max(r.peak,m.value)
    // A static hold must not lengthen the outward movement. Require
    // valid geometry near the actual peak, even after crossing the gate.
    if (p>(r.lastRise??0)+.07) {
      r.lastRise=p
      r.outTime=t
      if (!m.valid && p>1) {
        r.confirmed=false
        r.since=null
      }
    }
    if (p>=r.max-.07) {
      r.max=Math.max(p,r.max)
      r.top=t
    }
    const high=p>=1 && m.valid
    if (this.phase===out) {
      if (p>=.2) {
        r.up??={p,t}
        if (t-r.up.t>=60 && p-r.up.p>=.14) r.middle??=p
      }
      if (high && r.middle!==undefined && p>=r.middle+.08 && r.outTime-r.start>=180 && this.smoothed>=.88) {
        r.since??=t
        if (t-r.since>=60) r.confirmed=true
      } else if (!r.confirmed) r.since=null
    }
    if (p<r.max-.16 && p>=.16 && t>r.top) {
      this.phase=back
      r.down??={p,t}
      r.low=Math.min(r.low,p)
      if (t-r.down.t>=60 && r.down.p-p>=.14) r.falling=true
    }
    return event
  }
}
