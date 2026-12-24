// One capture clock per engine (monotonic milliseconds). Adapters provide upright,
// unmirrored pixel coordinates with anatomical sides and confidence in [0, 1].
// Missing joints stay absent. Source is optional and must be stable within a rep.
export const MIN_PEAK_DEG = 65
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const angle=(a,b,c)=>Math.acos(Math.max(-1,Math.min(1,((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))/(dist(a,b)*dist(c,b)))))*180/Math.PI
export function measure({people=[],width:w,height:h,orientation='upright',mirrored=false}={}){
 if(orientation!=='upright'||mirrored!==false)return {error:'请检查相机方向'}
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return {error:'请检查相机画面'}
 if(!Array.isArray(people)||people.length!==1)return {error:people?.length?'请保持一个人入镜':'请正对手机，站到画面中间'}
 const p=people[0]?.joints??{}
 const visible=j=>Number.isFinite(j?.confidence)&&j.confidence>.55&&j.confidence<=1&&Number.isFinite(j.x)&&Number.isFinite(j.y)&&
  j.x>.018*w&&j.x<.982*w&&j.y>.015*h&&j.y<.985*h
 const {leftShoulder:l,rightShoulder:r,leftElbow:a,rightElbow:b,leftWrist:c,rightWrist:d,leftHip:u,rightHip:v}=p
 if(![l,r].every(visible))return {error:'请让两侧肩膀都入镜'}
 const span=dist(l,r),s=mid(l,r)
 if(span/w>.35)return {error:'太近了，后退半步，给双臂留出空间'}
 if(Math.abs(s.x/w-.5)>.13)return {error:'请往画面中央移动'}
 if(![u,v].every(visible))return {error:'请露出腰胯，手机稍微向下对准'}
 if(![a,b,c,d].every(visible))return {error:'手臂看不全，后退一点，露出双手'}
 const hip=mid(u,v),length=dist(s,hip)
 if(length<.145*h)return {error:'太远了，靠近一点'}
 if(hip.y<=s.y||span<.48*length||dist(l,u)===0||dist(r,v)===0)return {error:'请正面对着手机，双肩摆正'}
 // The unsigned shoulder angle alone also accepts arms crossing the chest.
 const direction=Math.sign(l.x-r.x)
 if(!direction||Math.min((a.x-l.x)*direction,(r.x-b.x)*direction)<-length*.16)return {error:'请将双肘向身体两侧打开'}
 // A foreshortened forearm can still leave the upper arm clearly observable.
 const forearm=Math.min(dist(a,c),dist(b,d))
 const shortened=forearm<length*.16
 if(Math.min(dist(l,a),dist(r,b))<length*.16||forearm<length*.08||
    (shortened&&Math.min(a.confidence,b.confidence,c.confidence,d.confidence)<.9)){
  return {error:'手臂被挡住了，请向两侧展开'}
 }
 const ears=[p.leftEar,p.rightEar].every(visible)?mid(p.leftEar,p.rightEar):null
 return {left:angle(a,l,u),right:angle(b,r,v),bend:shortened?null:Math.min(angle(l,a,c),angle(r,b,d)),tilt:(s.x-hip.x)/length,
 neck:ears?(s.y-ears.y)/length:null,span:span/w,extent:Math.min(s.x,w-s.x)/(span/2+Math.max(dist(l,a)+dist(a,c),dist(r,b)+dist(b,d)))}
}
const tips={
 sway:'上身在侧摆。站稳，减小幅度。',
 uneven:'两边高度不一。慢一点，让双肘一起抬。',
 high:'抬得有些高了，到肩高附近就好。',
 shrug:'可能在耸肩。放松脖子，试着减轻重量。',
 curl:'手肘弯得较多。保持微弯，用上臂带动。',
 fast:'放得有点快。下一次慢慢放下。',
 short:'这次幅度较小，未计数。按舒适范围练习。'
}
export class Raise {
 constructor({strict=false}={}){this.strict=strict;this.count=0;this.last=null;this.reset()}
 reset(){
  // Keep completed repetitions and the capture-time watermark across interruptions.
  this.phase='站位';this.base=null;this.capture=null
  this.travel=null
  this.pending=null;this.start=null;this.tip=null;this.peak=0;this.top=0;this.previousLo=0
 }
 step(frame){
  const t=frame?.timeMs
  if(!Number.isFinite(t)||this.strict&&(t<0||this.last!=null&&t<=this.last)){this.reset();return {error:'请检查相机时间'}}
  if(this.last!=null&&t<=this.last)return {ignored:true}
  if(this.capture&&(t-this.last>450||frame.width!==this.capture.width||frame.height!==this.capture.height||frame.source!==this.capture.source))this.reset()
  const elapsed=t-this.last
  this.last=t
  const m=measure(frame)
  if(m.error){this.reset();return m}
  this.capture??={width:frame.width,height:frame.height,source:frame.source}
  const lower=Math.min(m.left,m.right),hi=Math.max(m.left,m.right)
  // A 65° pixel projection can yield 64.99999999999999 after acos.
  const lo=this.strict&&Math.abs(lower-MIN_PEAK_DEG)<1e-9?MIN_PEAK_DEG:lower
  if(!this.base){
   const error=hi>27?'双臂自然垂下，站稳一秒':m.extent<.96?'请后退半步，给双臂留出空间':Math.abs(m.tilt)>.17?'身体回到中间，站稳一秒':''
   if(error){this.start=null;return {...m,error}}
   this.start??=t
   if(t-this.start<900)return {...m,hold:true}
   this.base=m;this.phase='准备';return {...m,ready:true}
  }
  if(this.phase==='准备'&&hi>(this.strict?28:32)){
   if(this.strict)this.travel={low:Infinity}
   this.phase='抬起';this.start=t;this.peak=0;this.top=0;this.previousLo=0;this.tip=this.pending=null
  }
  if(this.phase==='准备')return m
  if(lo>this.peak){this.peak=lo;this.top=t}
  if(this.strict){
   // Both arms must progress through distinct intermediate positions.
   // A pause at the peak supplies neither motion nor lowering time.
   const v=this.travel
   if(t-this.start>12000||lo>v.low+15){
    this.reset()
    return {error:'没有看清连续动作，请回到起始位'}
   }
   if(lo>=this.peak-4)this.top=t
   if(this.peak<MIN_PEAK_DEG&&lo>=26){
    v.up??={left:m.left,right:m.right,t}
    if(t-v.up.t>=60&&Math.min(m.left-v.up.left,m.right-v.up.right)>=7)v.rising=true
   }
   if(lo>(v.high??0)+3||lo>=MIN_PEAK_DEG&&v.high<MIN_PEAK_DEG){
    v.high=lo
    if(lo>=MIN_PEAK_DEG&&v.rising&&t-this.start>=150)v.lift=true
   }
   if(this.peak>=MIN_PEAK_DEG&&lo<this.peak-7&&lo>=24){
    v.low=Math.min(v.low,lo)
    v.down??={left:m.left,right:m.right,t}
    if(t-v.down.t>=60&&Math.min(v.down.left-m.left,v.down.right-m.right)>=7)v.falling=true
   }
  }
  // Require a neighboring observation near the peak. At sparse capture rates
  // the closest sample may already be on the way down.
  const support=elapsed>=150?MIN_PEAK_DEG-10:MIN_PEAK_DEG
  if(Math.max(lo,this.previousLo)>=MIN_PEAK_DEG&&Math.min(lo,this.previousLo)>=support)this.phase='放下'
  this.previousLo=lo
  const shrug=this.base.neck!=null&&m.neck!=null&&this.base.neck-m.neck>.115&&lo>32&&hi<80
  const issue=Math.abs(m.tilt-this.base.tilt)>.14?'sway':hi>105?'high':hi-lo>21&&hi>44?'uneven':shrug?'shrug':m.bend!=null&&m.bend<115&&hi>45?'curl':null
  if(!issue)this.pending=null
  else if(!this.tip){
   if(this.pending?.issue!==issue)this.pending={issue,since:t,n:0}
   if(++this.pending.n>=3&&t-this.pending.since>=210){this.tip=issue;m.live=tips[issue]}
  }
  if(hi<24){
   const confirmed=this.phase==='放下'
   this.phase='准备'
   if(!confirmed&&this.peak>=MIN_PEAK_DEG)return m
   if(this.strict&&confirmed&&(!this.travel.lift||!this.travel.falling||t-this.top<220)){
    m.live='这次没看清完整往返，未计数，请平稳抬起再慢慢放下。'
    return m
   }
   const counted=confirmed&&t-this.start>=650
   if(counted)this.count++
   if(this.peak<40&&hi<24&&!this.tip)return m
   const down=(t-this.top)/1000
   const code=this.tip||(!counted?(this.peak<MIN_PEAK_DEG?'short':'fast'):down<.55?'fast':null)
   m.result={counted,peak:Math.round(this.peak),down:down.toFixed(1),hint:tips[code]||'完成一次，保持平稳。',code,spoken:!!this.tip}
   this.pending=null
  }
  return m
 }
}
