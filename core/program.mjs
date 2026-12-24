import {Routine,routines} from './routine.mjs'

const units=[
 {name:'找到肩胛和髋',lessons:[
  {id:'shoulder-1',goal:'让肩胛骨轻轻靠近再松开，抬臂时还能自然呼吸。',
   warmup:'找一面牢固的空墙。轻松走动 5 至 10 分钟，双臂随步子摆动。',
   cooldown:'放下双臂，离墙慢走，双手自然摆动，等呼吸平稳。',
   easier:'肩胛只轻收一点。手臂向上滑一小段就回来，不必紧贴墙面。',
   check:'最后两次滑臂，我能不挺腰、不屏气地把手放回原位吗？',
   next:'能就下次学屈髋。拿不准就重练本课，在腰要拱起之前停住。'},
  {id:'shoulder-2',goal:'分清哪里在动。屈髋时臀部后移，推墙时肩和髋一起移动。',
   warmup:'找稳固墙面，脚下防滑。轻松走动 5 至 10 分钟，再用手摸到大腿根的折痕。',
   cooldown:'向墙迈近一步，站稳再松手。慢走几步，放松手腕。',
   easier:'臀部少往后送一点。推墙时把脚移近墙面，手肘少弯一些。',
   check:'我能让臀部先向后移，又能在推墙时让肩和髋同时离墙吗？',
   next:'两点都能做到就学划船。若屈髋变成下蹲或推墙时塌腰，缩小幅度重练本课。'}
 ]},
 {name:'学会两种俯身动作',lessons:[
  {id:'shoulder-3',goal:'先屈髋停稳，再单独移动手肘，学会俯身划船。',
   warmup:'身后留出臀部后移的空间。轻松走动 5 至 10 分钟，放松双膝，双手自然垂下。',
   cooldown:'双手放下，脚掌踩稳，髋向前回到站姿，慢走放松。',
   easier:'少俯身一点，肘只向后拉一小段。站不稳就先回到第 2 课。',
   check:'最后两次拉肘时，我的上身能保持同一个倾斜角度吗？',
   next:'能稳住就学飞鸟。若每拉一次都要起身借力，下次空手重练本课。'},
  {id:'shoulder-4',goal:'让手臂向两侧打开。与划船相比，这次肘弯的角度几乎不变。',
   warmup:'左右各留出一臂宽。轻松走动 5 至 10 分钟，再空手比一下后拉和外展。',
   cooldown:'先放低双手，站稳并放好哑铃，慢走至呼吸平稳。',
   easier:'放下哑铃，手臂只打开一小段。保持不住俯身就站直休息。',
   check:'最后两次打开手臂时，我的肘仍然微弯，双手没有拉回肋旁吗？',
   next:'能分清两条路线就学侧平举。若仍做成划船，下次空手重练本课。'}
 ]},
 {name:'站直抬臂，再串起来',lessons:[
  {id:'shoulder-5',goal:'离开墙面后，站直也能把双臂向两侧抬起，再慢慢放下。',
   warmup:'准备牢固的墙面和能张开双臂的空地。轻松走动 5 至 10 分钟，双臂自然摆动。',
   cooldown:'放好哑铃，双手垂在身侧，慢走几步，放松肩颈。',
   easier:'先空手，抬到一半就慢慢放下。快要借力时再降低高度。',
   check:'最后两次侧平举，我能不摆身体，数足两拍放下手臂吗？',
   next:'能就下次做综合练习。若手臂一下就掉下来，空手降低高度重练本课。'},
  {id:'shoulder-6',goal:'自己选对姿势和手肘路线，连贯完成划船、飞鸟和侧平举。',
   warmup:'身后和两侧留空。轻松走动 5 至 10 分钟，空手比划后拉、打开和站直侧举。',
   cooldown:'放好哑铃，慢走至呼吸平稳。回想哪一次换动作最需要停下来想一想。',
   easier:'全程空手。每步之间站直多休息一会儿，准备好再换姿势。',
   check:'我能说出哪一步弯肘后拉、哪一步俯身打开、哪一步站直侧举吗？',
   next:'三步都能分清且做得稳，就按需复练。若有混淆，划船回第 3 课，飞鸟回第 4 课，侧举回第 5 课。'}
 ]}
].map(unit=>Object.freeze({...unit,lessons:Object.freeze(unit.lessons.map(Object.freeze))}))

export const program=Object.freeze({
 id:'shoulder-foundations',version:1,name:'肩背零基础',
 brief:'按自己的节奏练。前三课全程空手，后三课也可空手。完成次数后再自查，没把握就重练。疼痛时立即停止。',
 units:Object.freeze(units),lessons:Object.freeze(units.flatMap(unit=>unit.lessons))
})

const plans=program.lessons.map(lesson=>routines.find(plan=>plan.id===lesson.id))
if(plans.includes(undefined)||new Set(plans).size!==plans.length)throw new RangeError('路径课程缺失或重复')

// Store only an ordered prefix. Individual actions and partial lessons never grant credit.
export function readProgram(data){
 const {id,version}=program
 const completed=[]
 if(data===null)return {id,version,completed}
 if(data?.id!==id||data.version!==version||!Array.isArray(data.completed)||data.completed.length>plans.length)return null
 for(const entry of data.completed){
  const plan=plans[completed.length]
  if(entry?.id!==plan.id||entry.planVersion!==plan.version)return null
  completed.push({id:plan.id,planVersion:plan.version})
 }
 return {id,version,completed}
}

export function completeLesson(data,routine,pain=false){
 const progress=readProgram(data)
 if(!progress||pain!==false)return null
 const next=plans[progress.completed.length]
 if(!next||Routine.completedPlan(routine)!==next)return null
 progress.completed.push({id:next.id,planVersion:next.version})
 return progress
}
