import {Raise} from './raise.mjs'
export const lessons=[
 ['站好，肩膀自然放松','双脚站稳，掌心朝内，手臂放在大腿两侧。手肘微弯，手腕保持平直。',1],
 ['呼气，肘部向两侧打开','想象用上臂把两侧的墙推开。感受肩膀外侧用力。抬到舒适高度，最多到肩高附近，别甩动。',4.38],
 ['吸气，慢慢放回','像给手臂踩刹车，慢慢数一、二，控制着回到大腿两侧。身体不要跟着摆动。',5.44]
]
export const responses=[
 ['记住肩膀外侧的感觉','下次先用同样的节奏和重量练习，保持身体稳定，不必急着加重。'],
 ['下次先空手，放松颈部','用更小的幅度，想象手臂向两侧延伸。如果持续不适，停止练习。'],
 ['先减轻重量，试着用肘带动','保持手腕平直和手肘微弯，慢慢放下。没有明显酸感也不能据此判断练错了。'],
 ['今天先停下','把哑铃安全放好，不要带痛继续。如果疼痛持续或反复出现，请咨询专业医护人员。']
]
export const lateral=Object.freeze({
 createEngine:()=>new Raise({strict:true}),id:'lateral-raise',name:'侧平举',version:1,rules:3,view:'front',
 video:'./vendor/raise.mp4',bytes:317798,trialGoal:2,workGoal:6
})
export const stepAt=t=>t<3||t>6.28?0:t<4.8?1:2

export function reviewSpeech(course,finished=false){
 return (finished?course.count+'次，完成。':'练习结束。')+
  (course.weighted?'放好哑铃。':'先放松一下。')+'哪里用力最明显？'
}

// The phase is an engine event. Focus prompts are instructions, never observations.
const guidance={
 'lateral-raise':{
  start:'正对手机，双臂自然垂下',hold:'双肩放松，手肘微弯。',focus:'感受肩膀外侧用力',
  up:'呼气，双肘向两侧抬',back:'放下',down:'吸气，慢慢放回',tip:'最多抬到肩高附近'
 },
 'bent-over-row':{
  start:'侧对手机，俯身垂下双臂',hold:'近侧肩肘腕髋入镜，轮廓只供参考。',focus:'用背部带动手肘',
  up:'呼气，肘向后拉',back:'放下',down:'吸气，手慢慢回到肩下',tip:'上身稳住，肘贴近身体'
 },
 'shoulder-blade-squeezes':{
  start:'正对手机，双臂垂下',hold:'手指放松，双肘靠近身侧。',focus:'肩胛骨轻轻靠近',
  up:'屈肘，双手向两侧分开',back:'放松',down:'吸气，松肩垂下双臂',tip:'轻轻开胸，别用力夹紧'
 },
 'wall-slides':{
  start:'背靠墙正对手机，双臂摆成门框形',hold:'手肘朝两侧，小臂朝上。',focus:'感受肩和上背用力',
  up:'呼气，双肘和手一起上滑',back:'下滑',down:'吸气，滑回门框形',tip:'手背不用硬压墙面'
 },
 'bodyweight-good-mornings':{
  start:'侧对手机站好，双脚踩稳',hold:'膝盖微弯，露出脚尖。',focus:'感受大腿后侧轻轻拉伸',
  up:'吸气，把臀部向后送',back:'站直',down:'呼气，收臀站直',tip:'从髋部折，别往下蹲'
 },
 'wall-push-up':{
  start:'侧对手机，双手在肩高撑墙',hold:'手臂自然伸直，踩稳脚掌。',focus:'用胸和上臂后侧推墙',
  up:'吸气，弯肘让胸口靠近墙',back:'推开',down:'呼气，推墙让身体一起回去',tip:'保持肩和臀一起移动'
 },
 'reverse-fly':{
  start:'正对手机俯身，双臂垂下',hold:'双肘微弯，不用抬头看手机。',focus:'感受肩后侧和上背用力',
  up:'呼气，肘带双臂向两边展开',back:'收回',down:'吸气，缓缓收回肩下',tip:'手肘微弯，别往后拉'
 }
}
export class Cues {
 constructor(view='front',id){
  this.g=guidance[id]??guidance[view==='side'?'bent-over-row':'lateral-raise']
  this.warn=''
  this.lastSetup=this.said=this.lastVoice=-Infinity
  this.block=0
 }
 start(course){
  const {start,hold}=this.g
  return {title:start,note:hold,speech:(course.weighted?'拿稳哑铃。':'')+start+'。'}
 }
 next(frame,course,t){
  const {ignored,error,hold,ready,live,result,done}=frame
  const g=this.g
  if(ignored)return
  if(error){
   if(this.warn!==error){this.warn=error;this.since=t}
   if(frame.correcting){
    const cue={title:error,note:'这次未计入，回到起始位站稳。',warn:true}
    if(frame.reviewHint){
     cue.reviewHint=frame.reviewHint
     if(t-this.said>3000){
      cue.speech=error
      this.said=this.lastVoice=t
     }
    }
    return cue
   }
   if(t-this.since<=280)return
   const cue={title:error,note:frame.guide?.note??'识别暂停 · 已保留次数',warn:true}
   if(t-this.since>950&&t-Math.max(this.lastSetup,this.said)>4800){
    // Row setup speech expires at ready. Only real corrections should
    // queue the start cue or suppress the next correction.
    if(g===guidance['bent-over-row'])this.lastSetup=t
    else this.said=t
    this.lastVoice=t
    cue.speech=error
   }
   return cue
  }
  if(this.warn)this.block=0
  this.warn=''
  if(hold)return {title:'位置合适，站稳一秒',note:frame.guide?.note??g.hold}
  if(ready){
   this.block=t+1800
   this.lastVoice=t
   this.correction=''
   this.phase='准备'
   return {title:g.up,note:g.focus,queue:t-this.said<3200,speech:'开始。'+g.up+'。'+g.focus+'。'}
  }
  if(result){
   const {hint,counted,down,code}=result
   // A partial cycle can emit a specific correction before a generic short result.
   const advice=code==='short'?(live||'这次没计入，按舒服的幅度做。'):hint
   const covered=this.correction&&(code==='short'||this.correction===advice)
   const correction=code&&!covered?advice:''
   this.correction=''
   this.phase='准备'
   if(done){
    const finish=course.stage==='trial'?course.count+'次，试做完成。'+
     (course.bodyweightOnly?'先休息，舒服再空手继续。':'先休息，量力选择。'):reviewSpeech(course,true)
    return {speech:correction+finish,queue:t-this.lastVoice<3200}
   }
   this.block=t+1400
   const cue={title:code?hint:g.focus,note:counted?'第 '+course.count+' 次 · 回程 '+down+' 秒':'按舒适范围练习，无需凑数。',warn:!!code}
   if(correction&&t-this.said>3000){
    cue.speech=correction
    this.said=this.lastVoice=t
   }else if(!code&&t-this.lastVoice>=3200){
    cue.speech=course.count+'次。'+(course.count%2?g.focus:g.tip)+'。'
    this.lastVoice=t
   }
   return cue
  }
  if(live){
   this.block=t+2500
   const cue={title:live,note:'按舒适幅度做，不舒服就停。',warn:true}
   if(!this.correction&&t-this.said>3000){
    cue.speech=this.correction=live
    this.said=this.lastVoice=t
   }
   if(course.phase==='准备')this.correction=''
   return cue
  }
  // Row can return to rest without any result. Reset the per-cycle latch only.
  if(course.phase==='准备')this.correction=''
  const back=course.phase===g.back
  const title=back?g.down:g.up
  const cue={title,note:['站位','准备'].includes(course.phase)?g.hold:g.focus}
  if(course.phase!==this.phase){
   this.phase=course.phase
   if(back&&!this.correction&&t-this.lastVoice>=3200){
    this.lastVoice=t
    cue.speech=title+'。'
   }
  }
  if(t>=this.block)return cue
 }
}

// Aggregate only captured attempts from this visit. Manual totals have no form data.
export function feedback(action,observations){
 const camera=observations.filter(r=>r.peak!=null)
 const hand=observations.filter(r=>r.peak==null&&!r.live).length
 const issues=new Map()
 for(const r of observations){
  // Live-only events are ephemeral. The player removes those repeated by a result.
  const hint=r.live||(r.peak!=null&&(r.code||!r.counted)&&r.hint)
  if(hint)issues.set(hint,(issues.get(hint)||0)+1)
 }
 if(!camera.length&&!issues.size)return hand?'手动确认 '+hand+' 次，未评估动作质量。':'没有可评估的完整动作。'
 const counted=camera.filter(r=>r.counted).length
 const top=[...issues].sort((a,b)=>b[1]-a[1]).slice(0,2)
 const g=guidance[action.id]
 const totals=['镜头计入 '+counted+' 次']
 if(action.id==='bent-over-row'&&camera.length===counted){
  if(issues.size)totals.push('纠错提醒 '+[...issues.values()].reduce((a,b)=>a+b,0)+' 次')
 }else totals.push('未计入 '+(camera.length-counted)+' 次')
 if(hand)totals.push('手动 '+hand+' 次')
 return [totals.join(' · '),
  ...top.map(([hint,n])=>n+' 次提示 · '+hint),
  issues.size?'':'回程约 '+camera.at(-1).down+' 秒（最后一次）。计入只代表识别到往返。',
  '下次留意 · '+g.tip+'。'+g.focus+'。'].filter(Boolean).join('\n')
}
