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
 createEngine:()=>new Raise(),id:'lateral-raise',name:'侧平举',version:1,rules:2,view:'front',
 video:'./vendor/raise.mp4',bytes:317798,trialGoal:2,workGoal:6
})
export const stepAt=t=>t<3||t>6.28?0:t<4.8?1:2

export function reviewSpeech(course,finished=false){
 return (finished?course.count+'次，完成。':'练习结束。')+
  (course.weighted?'放好哑铃。':'放松双臂。')+'哪里用力最明显？'
}

// One cue per frame. A new camera run gets a fresh warning timer.
export class Cues {
 constructor(view='front'){this.row=view==='side';this.warn='';this.said=-Infinity;this.block=0}
 start(course){
  if(this.row)return {title:'侧对手机，双臂自然垂下',note:'只看近侧的肩、肘、腕和髋。',speech:'侧对手机，屈髋俯身，手臂自然垂下。'}
  return {title:'正对手机，双臂自然垂下',note:'肩膀、腰胯和双手都要入镜。',
   speech:course.weighted?'拿好轻哑铃，正对手机，双臂自然垂下。':'正对手机，双臂自然垂下，站稳后再开始。'}
 }
 next(frame,course,t){
  const {ignored,error,hold,ready,live,result,done}=frame
  if(ignored)return
  if(error){
   if(this.warn!==error){this.warn=error;this.since=t}
   if(t-this.since<=280)return
   const cue={title:error,note:'识别暂停 · 已保留次数',warn:true}
   if(t-this.since>950&&t-this.said>4800){this.said=t;cue.speech=error}
   return cue
  }
  if(this.warn)this.block=0
  this.warn=''
  if(hold)return {title:'位置合适，站稳一秒',note:this.row?'保持俯身，等待开始。':'正对手机，等语音提示。'}
  if(ready){
   this.block=t+1800
   if(this.row)return {title:'可以开始，肘向后拉',note:'只计靠近镜头的一侧。',speech:'可以开始，双肘向后拉。'}
   return {title:'可以开始，两肘向外抬',note:'呼气抬起，吸气慢慢放。',speech:'位置合适，可以开始。肘部向外抬。'}
  }
  if(result){
   const {hint,counted,down,code,spoken}=result
   if(done){
    const finish=course.stage==='trial'?course.count+'次，试做完成。先放松，选择继续空手或用轻哑铃。':reviewSpeech(course,true)
    return {speech:(code&&(!spoken||live)?hint:'')+finish}
   }
   this.block=t+2100
   const number=counted?course.count+'次。':''
   const queue=spoken&&!live
   return {title:hint,note:counted?'第 '+course.count+' 次 · 放下 '+down+' 秒':'按舒适范围练习，无需凑数。',
    warn:!!code,speech:queue?number:(code?hint:'')+number,queue}
  }
  if(live){
   this.block=t+3000
   return {title:live,note:'正面估计 · 按舒适幅度做',warn:true,speech:live}
  }
  if(this.row&&t>=this.block)return {title:course.phase==='放下'?'吸气，慢慢放回':'呼气，肘向后拉',note:'近侧计数试验 · 按舒适幅度做'}
  if(t>=this.block)return {title:course.phase==='放下'?'吸气，慢慢放回':'呼气，上臂向两侧打开',note:'肩膀放松，手肘微弯，身体保持稳定。'}
 }
}
