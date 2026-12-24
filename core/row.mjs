import {framing,placement} from './row-guide.mjs'

// Experimental side-view proxy. Coordinates are upright, unmirrored pixels.
// Angles are degrees. No inference about the other arm or the muscles involved.
const degrees = radians => radians * 180 / Math.PI
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)

function measure(frame) {
  const {width:w,height:h,people,orientation='upright',mirrored=false} = frame
  if (orientation !== 'upright' || mirrored !== false) return {error:'请检查相机方向'}
  if (![w,h].every(n => Number.isFinite(n) && n > 0)) return {error:'请检查相机画面'}
  if (!Array.isArray(people) || people.length !== 1) return placement('enter')
  const p = people[0]?.joints ?? {}
  const visible = j => Number.isFinite(j?.confidence) && j.confidence > .55 && j.confidence <= 1 &&
    Number.isFinite(j.x) && Number.isFinite(j.y) &&
    j.x > .018*w && j.x < .982*w && j.y > .015*h && j.y < .985*h

  // In profile the forward lean identifies the camera-facing anatomical side.
  // Never replace an occluded near arm with a clearer far arm.
  const candidates = ['left','right'].filter(side =>
    visible(p[side+'Shoulder']) && visible(p[side+'Hip']))
  if (!candidates.length) return placement('visible')
  const directions = candidates.map(side => Math.sign(p[side+'Shoulder'].x-p[side+'Hip'].x))
  const dir = directions[0]
  const side = dir > 0 ? 'right' : 'left'
  // A vertical torso gives no reliable anatomical side. A narrow profile
  // can be prompted to hinge, but cannot be used to start the timer.
  if (candidates.length===2 && candidates.every(k=>{
    const s=p[k+'Shoulder'],h=p[k+'Hip']
    return h.y-s.y>0 && Math.abs(s.x-h.x)<.3*(h.y-s.y)
  })) {
    const length=Math.min(...candidates.map(k=>distance(p[k+'Shoulder'],p[k+'Hip'])))
    if (['Shoulder','Hip'].every(k=>distance(p['left'+k],p['right'+k])<=.38*length))
      return placement('lean')
  }
  if (!dir || !directions.every(d => d === dir) || !candidates.includes(side))
    return placement('side')
  const s=p[side+'Shoulder'], hip=p[side+'Hip'], e=p[side+'Elbow'], wrist=p[side+'Wrist']
  const length = distance(s,hip)
  const torsoAngle = degrees(Math.atan2(Math.abs(s.x-hip.x),hip.y-s.y))
  if (length < .145*h) return placement('closer',dir)
  for (const part of ['Shoulder','Hip']) {
    const a=p['left'+part], b=p['right'+part]
    if (visible(a) && visible(b) && distance(a,b) > .38*length)
      return placement('side')
  }
  if (Number.isFinite(wrist?.y) && wrist.y >= .985*h)
    return placement('farther',dir)
  if (!visible(e) || !visible(wrist)) return placement('visible',dir)
  const upper=distance(s,e), lower=distance(e,wrist)
  if (![upper,lower].every(n => n > .24*length && n < .95*length))
    return placement('visible',dir)
  const arm = degrees(Math.atan2(dir*(s.x-e.x),e.y-s.y))
  const forearm = degrees(Math.atan2(dir*(e.x-wrist.x),wrist.y-e.y))
  const bend = Math.abs(arm-forearm)
  const elbowAngle = Math.abs(180-bend)
  return {side,dir,torsoAngle,elbowAngle,s,hip,e,wrist,length,upper,lower,arm,forearm,
    wristDrop:wrist.y-s.y, relative:arm-torsoAngle}
}

function stable(m,base) {
  return m.side === base.side && Math.abs(m.torsoAngle-base.torsoAngle) <= 12 &&
    distance(m.hip,base.hip) <= .18*base.length && distance(m.s,base.s) <= .24*base.length &&
    Math.abs(m.length/base.length-1) <= .18 &&
    Math.abs(m.upper/base.upper-1) <= .3 && Math.abs(m.lower/base.lower-1) <= .32
}

const advice={
  sway:'上身在晃，先收紧腹部，稳住俯身角度。',
  swing:'小臂向后摆了，手腕自然垂在肘下。',
  curl:'只有小臂在弯，试着让手肘贴身向后拉。'
}

function deviation(m,base) {
  if(m.side!==base.side)return null
  const flex=180-m.elbowAngle
  if(Math.abs(m.torsoAngle-base.torsoAngle)>7)return 'sway'
  if(flex>=32 && m.arm<14 && m.forearm< -24)return 'curl'
  if(m.arm>=56 && m.forearm>32 && m.arm-m.forearm<50)return 'swing'
  return null
}

// Carry the observation window across a forced reset, never motion evidence.
function warning(state,t,issue) {
  if (!issue) state.pending=null
  else if (!state.warned) {
    if (state.pending?.issue!==issue) state.pending={issue,t,n:0}
    if (++state.pending.n>=3 && t-state.pending.t>=200) {
      state.warned=issue
      return advice[issue]
    }
  }
}

function correction(m,event,r,t) {
  const {issue}=r
  return {...event,...placement(issue==='sway'?'lean':'arm',m.dir),
    error:advice[issue],correcting:true,reviewHint:warning(r,t,issue)}
}

export class Row {
  constructor() { this.count=0; this.last=null; this.reset() }

  reset() {
    this.phase='站位'
    this.base=this.capture=this.recovery=null
    this.clearMotion()
  }

  clearMotion() {
    this.start=this.top=this.highSince=null
    this.firstUp=this.firstDown=null
    this.lowest=Infinity
    this.rising=this.falling=false
    this.peak=0
    this.pending=this.warned=null
  }

  reposition(m,event,t,issue) {
    const {capture,base,pending,warned}=this
    this.reset()
    if (!issue) return {...event,error:'暂时无法确认动作，请重新站位'}
    this.capture=capture
    this.recovery={issue,t,pending,warned,side:m.side,torsoAngle:base.torsoAngle}
    return correction(m,event,this.recovery,t)
  }

  step(frame) {
    const t=frame?.timeMs
    if (!Number.isFinite(t) || t < 0 || (this.last != null && t <= this.last)) {
      this.reset()
      return {error:'相机时间异常，请重新站位'}
    }
    const c=this.capture
    if (c && (t-this.last > 450 || c.width !== frame.width || c.height !== frame.height ||
        c.source !== frame.source)) this.reset()
    this.last=t
    const m=measure(frame)
    if (m.error) { this.reset(); return m }
    const {side,elbowAngle,torsoAngle}=m
    const event={side,elbowAngle,torsoAngle}
    this.capture ??= {width:frame.width,height:frame.height,source:frame.source}
    const bottom = Math.abs(m.arm) <= 19 && Math.abs(m.forearm) <= 24 && elbowAngle >= 150
    const outside=torsoAngle < 35 || torsoAngle > 92
    if (this.phase === '站位') {
      // A discarded motion can still explain why the user needs to reposition.
      // Never use the old angle for calibration or to complete the rep.
      const r=this.recovery
      if (r && t-r.t<=1800 && deviation(m,r)===r.issue && (!bottom || r.issue==='sway')) {
        return correction(m,event,r,t)
      }
      this.recovery=null
      const adjust=outside?'lean':framing(m,frame.width,frame.height)
      if (adjust) {
        this.reset()
        return {...event,...placement(adjust,m.dir)}
      }
      if (!bottom) {
        this.reset()
        return {...event,...placement('arm',m.dir)}
      }
      if (!this.base || !stable(m,this.base) || distance(m.s,this.base.s) > .09*m.length ||
          distance(m.hip,this.base.hip) > .09*m.length || Math.abs(m.arm-this.base.arm) > 10) {
        this.base=m
        this.start=t
      }
      if (t-this.start < 900) return {...event,...placement('hold',m.dir,(t-this.start)/900)}
      this.phase='准备'
      return {...event,ready:true}
    }
    const issue=deviation(m,this.base)
    if (outside || !stable(m,this.base) || Math.abs(m.forearm) > 55 || m.arm < -30 || m.arm > 135 ||
        (this.phase !== '准备' && t-this.start > 12000)) {
      return this.reposition(m,event,t,issue)
    }

    const travel=m.relative-this.base.relative
    const lift=(this.base.wristDrop-m.wristDrop)/this.base.length
    const flex=180-elbowAngle
    if (bottom && Math.abs(travel) <= 18 && Math.abs(lift) <= .16) {
      if (this.phase === '放下' && this.falling && t-this.start >= 650 && t-this.top >= 200) {
        this.count++
        event.result={counted:true,peak:Math.round(this.peak),down:((t-this.top)/1000).toFixed(1),
          hint:'完成一次，回到起始位。',code:null,side}
      }
      this.phase='准备'
      this.clearMotion()
      return event
    }
    if (this.phase === '准备') {
      this.phase='拉起'
      this.start=t
    }
    // Feedback has no effect on acceptance or on the row v1 record.
    const live=warning(this,t,issue)
    if (live) event.live=live
    const high = travel >= 35 && m.relative >= -16 && flex >= 55 &&
      m.arm-m.forearm >= 55 && lift >= .30 && Math.abs(m.forearm) <= 40
    const middle = travel >= 14 && flex >= 20 && lift >= .05
    // Require distinct observations progressing through each half. Waiting at
    // the top cannot replace missing movement or extend the descent clock.
    if (this.phase === '拉起') {
      if (!high) {
        this.highSince=this.top=null
        this.peak=0
        if (middle) {
          this.firstUp ??= {t,travel}
          if (t-this.firstUp.t >= 60 && travel-this.firstUp.travel >= 8) this.rising=true
        }
        return event
      }
      if (!this.rising || t-this.start < 150) {
        this.reset()
        return {...event,error:'没有看清拉起过程，请回到起始位'}
      }
      this.highSince ??= t
      if (t-this.highSince >= 60) this.phase='放下'
    }
    if (this.firstDown && travel-this.lowest >= 16) {
      this.reset()
      return {...event,error:'没有看清放下过程，请回到起始位'}
    }
    if (high && flex >= this.peak-5) {
      this.peak=Math.max(this.peak,flex)
      this.top=t
      this.firstDown=null
      this.lowest=Infinity
      this.falling=false
    } else if (this.phase === '放下' && middle && flex <= this.peak-12) {
      this.firstDown ??= {t,travel}
      this.lowest=Math.min(this.lowest,travel)
      if (t-this.firstDown.t >= 60 && this.firstDown.travel-travel >= 8) this.falling=true
    }
    return event
  }
}
