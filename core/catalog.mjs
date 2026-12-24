import {illustrated} from './illustrated.mjs'
import {Motion} from './motion.mjs'
import {Row} from './row.mjs'
import {lateral,lessons,responses,stepAt} from './lesson.mjs'

const hinge=['屈髋，像往后坐在凳子上','双脚站稳，膝盖微弯，臀部向后送。背部自然伸展，双手垂在肩膀下方。']
const base={
 trialGoal:2,workGoal:6,version:1,dumbbells:2,
 choice:'先慢慢站直，放松双臂。如果能稳住身体、全程没有不适，可以继续空手，或选能轻松控制的轻哑铃。'
}
const stopUnweighted=['今天先停下','先休息，不要带痛继续。如果疼痛持续或反复出现，请咨询专业医护人员。']
const manualLesson={
 ...base,view:null,capability:'节奏跟练 · 手动计数',
 limit:'不开相机，不判断动作。跟随语音或字幕，结束后自己确认次数。',
 choice:'先放松双臂。身体站得稳、全程没有不适，可以继续空手，或选能慢慢放下的轻哑铃。'
}
const camera=(id,view)=>({
 view,rules:2,createEngine:()=>new Motion(id),
 capability:'节奏跟练 · '+(view==='front'?'正面':'侧面')+'相机试验'
})
const illustratedCamera={
 'shoulder-blade-squeezes':{
  view:'front',position:'图示从斜后方看。相机练习把手机放在胸口高度，正对手机，双肩、双肘、双手和髋部都入镜。',
  limit:'只用屈肘开胸和还原估计次数，看不到肩胛骨是否收拢，也测不出用力大小。只想轻收肩胛时可选手动跟练。',
  up:'呼气，屈肘轻轻打开',down:'吸气，手臂垂下'
 },
 'wall-slides':{
  view:'front',position:'图示从侧面看。相机练习背靠墙，正对手机。手机放在胸口高度，调远到上滑时能拍全双肩、肘、腕和髋部。',
  limit:'只看双臂上滑和回落，不能判断是否贴墙、腰有没有拱起或肌肉发力。'
 },
 'bodyweight-good-mornings':{
  view:'side',position:'手机放在髋部高度，从正侧面拍摄。退到肩、髋、膝和脚尖都入镜，前倾时也要拍全。',
  limit:'用侧面躯干前倾和回正估计次数。看不出脊柱弯曲细节和臀腿用力大小。'
 },
 'wall-push-up':{
  view:'side',position:'手机放在髋部高度，从正侧面拍摄。调远到近侧肩、肘、手腕和髋部到脚尖都入镜。',
  limit:'只用近侧屈伸肘估计次数，不能确认手掌是否撑稳或两边发力是否均匀。'
 }
}
function withCamera(action){
 const {id}=action
 if(!Object.hasOwn(illustratedCamera,id))return action
 const {view,position,limit,...instructions}=illustratedCamera[id]
 const item={...action,...camera(id,view),...instructions,setup:action.setup+position,
  limit:'AI 插画只示意姿势。'+limit}
 if(id==='shoulder-blade-squeezes'){
  item.lessons=[action.lessons[0],
   ['呼气，屈肘轻轻打开','肘靠近身体两侧，小臂弯起，双手轻轻向两侧分开。肩胛骨轻轻靠近，不要用力夹紧、拉肘或挺腰。',1],
   action.lessons[2]]
 }
 return item
}
export const catalog=[
 {
  ...base,id:'bent-over-row',name:'俯身哑铃划船',target:'背部',view:'side',createEngine:()=>new Row(),
  video:'./vendor/row.mp4',bytes:353855,poster:'./vendor/row.jpg',
  capability:'节奏跟练 · 侧面相机试验',
  setup:'视频从斜前方拍。跟练请侧对手机，镜头与髋同高，俯身时近侧肩、肘、腕、髋都入镜。',
  limit:'只看近侧手臂拉起和放回。无法比较双臂，也看不出肌肉发力或腰背是否安全。遮挡时会暂停计数。',
  labels:['俯身','拉起','还原'],up:'呼气，肘往后拉',down:'吸气，慢慢放回',
  lessons:[
   [...hinge,.55],
   ['手像钩子，双肘往后拉','沿着身体两侧把肘拉向下肋，感受背部中间向内靠拢。停稳，别借起身的力。',2.95],
   ['慢慢松开，手回到肩下','保持身体不动，像慢慢放长两根绳子。肩膀别往前掉，手臂自然垂下再开始下一次。',4.25]
  ],
  stepAt:t=>t<1||t>5.2?0:t<3.1?1:2,
  feels:['背部中间在用力','主要是手臂累','腰背很难稳住'],
  responses:[
   ['记住双肘向后走的路线','下次保持同样的幅度，慢慢放回，不急着加重。'],
   ['下次先空手，试试用肘带动','手像两个钩子，把肘沿身体两侧向后拉。不必追求酸胀感。'],
   ['先放下哑铃，休息一下','下次先空手练习屈髋，能稳住身体再拉。如果仍不舒服，停止练习。'],responses[3]
  ]
 },
 {
  ...base,id:'reverse-fly',name:'俯身反向飞鸟',target:'肩后侧',...camera('reverse-fly','front'),
  video:'./vendor/fly.mp4',bytes:326201,poster:'./vendor/fly.jpg',
  setup:'视频从斜前方看。相机练习把手机放在髋部高度，正对手机俯身，调远到展开时双肩、肘、腕和髋部都入镜。两侧留空，不用抬头看屏幕。',
  limit:'只用正面双臂展开和收回估计次数。无法确认俯身角度、腰背姿势或肩后侧发力。',
  labels:['俯身','展开','还原'],up:'呼气，向两侧打开',down:'吸气，慢慢收回',
  lessons:[
   [...hinge,.55],
   ['像展开一对翅膀','手肘微弯，弯曲角度基本不变。用肘带着双臂向两侧打开，感受肩后侧用力，别向后划。',2.85],
   ['稳住上身，缓缓收回','像慢慢把翅膀合起来，双手回到肩膀下方。别借甩动开始下一次。',3.85]
  ],
  stepAt:t=>t<1||t>4.3?0:t<3.1?1:2,
  feels:['肩膀后侧在用力','脖子紧，肩膀往上跑','像在用手拉哑铃'],
  responses:[
   ['记住肩后侧的感觉','下次也让肘带着手向两侧展开，保持相同节奏。'],
   ['先放松颈部','下次空手试试小一点的幅度，让肩膀远离耳朵。'],
   ['把双臂想成翅膀','肘微弯，保持这个角度向两侧展开。下次先空手感受。'],responses[3]
  ]
 },
 {
  ...lateral,dumbbells:2,name:'哑铃侧平举',target:'肩外侧',poster:'./vendor/raise.jpg',
  capability:'正面计数 · 动作提示',
  setup:'手机固定在胸口高度，正对身体，相距约两米。双臂展开时双手和腰胯都要入镜。',
  limit:'正面估计两臂高低、侧摆、疑似耸肩、屈肘、抬起过高和放下速度。无法判断肌肉发力、哑铃重量或前后晃动。',
  labels:['站好','抬起','放下'],up:'呼气，双肘外抬',down:'吸气，慢慢放回',
  lessons,stepAt,responses,feels:['肩膀外侧在用力','脖子或肩膀上方更累','主要是手臂累，肩膀没感觉'],
  choice:'先放松双臂。如果肩膀外侧有用力感，动作也能控制，可以继续空手，或选择能轻松控制的轻哑铃。'
 },
 {
  ...manualLesson,id:'front-raise',name:'哑铃前平举',target:'肩前侧',
  video:'./vendor/front-raise.mp4',bytes:226708,poster:'./vendor/front-raise.jpg',
  setup:'站好，向前伸直双臂，确认碰不到手机或家具。示范里双手举得略高，练习时到肩高附近就够了。',
  labels:['站好','前举','放下'],up:'呼气，双臂向前抬',down:'吸气，慢慢放下',
  lessons:[
   ['站稳，双手放在大腿前','双脚约与肩同宽，膝盖放松。掌心朝向大腿，手肘微弯，手腕和小臂保持一条直线。',.5],
   ['肩膀前侧用力，双臂一起向前抬','呼气，保持手肘微弯，慢慢抬到舒服的高度，最多到肩高附近。别耸肩，也别往后仰。',2],
   ['吸气，沿原路慢慢放下','稳住腰腹，慢慢数一、二，双手回到大腿前。停稳再抬，别借着惯性往上甩。',3.5]
  ],
  stepAt:t=>t<.8||t>=4.2?0:t<2.5?1:2,
  feels:['肩膀前侧在用力','脖子紧，肩膀往上跑','抬手时身体往后仰'],
  responses:[
   ['记住向前抬的路线','下次保持这个幅度，放下时也让肩膀前侧控制住速度。'],
   ['先放松双肩','下次空手试试，只抬到肩膀不会往上缩的位置。'],
   ['先减轻重量','下次空手站稳，轻轻收紧腹部。手臂抬低一些，腰背能稳住就好。'],responses[3]
  ]
 },
 {
  ...manualLesson,id:'hammer-curl',name:'锤式弯举',target:'上臂前侧',
  video:'./vendor/hammer-curl.mp4',bytes:268462,poster:'./vendor/hammer-curl.jpg',
  setup:'站稳，双手各留出向上弯举的空间。可以先空手握拳，像一手握一把锤子，双手一起练。',
  labels:['站好','弯举','放下'],up:'呼气，弯起双肘',down:'吸气，慢慢放下',
  lessons:[
   ['双手垂在身侧，掌心相对','肩膀放松，上臂靠近身体两侧，拇指朝前。手腕摆正，和小臂保持一条直线。',.5],
   ['上臂前侧用力，双手朝肩膀弯起','呼气，双肘留在身侧，带动小臂向上弯。掌心始终相对，不用把肘往前送去够肩膀。',2.5],
   ['吸气，慢慢伸开手肘','保持上臂不动，双手慢慢回到大腿两侧。别让哑铃往下坠，也别晃动身体借力。',3.875]
  ],
  stepAt:t=>t<.7||t>=4.6?0:t<3?1:2,
  feels:['上臂前侧在用力','小臂比上臂更累','弯举时手肘往前跑'],
  responses:[
   ['记住手肘的位置','下次继续让上臂留在身侧，放下时也慢慢控制住。'],
   ['小臂也会参与发力','下次先减轻重量，握稳就好。手腕跟小臂保持一条直线，别往里卷。'],
   ['试试把弯举幅度缩小','先空手，让双肘留在身侧。弯到手肘快要往前移时就往回放。'],responses[3]
  ]
 },
 {
  ...manualLesson,id:'goblet-squat',name:'杯式深蹲',target:'大腿前侧和臀部',dumbbells:1,
  video:'./vendor/goblet-squat.mp4',bytes:306857,poster:'./vendor/goblet-squat.jpg',
  setup:'先空手，双手合在胸前，试着浅蹲。身后留出空间，不用跟示范蹲得一样深。',
  choice:'空手能稳稳蹲起、没有不适，再考虑双手捧一只轻哑铃靠近胸前。握不稳就继续空手。',
  labels:['站稳','下蹲','起身'],up:'吸气，向后坐',down:'呼气，踩地站起',
  lessons:[
   ['双脚站稳，双手靠近胸前','双脚约与肩同宽，脚尖自然朝外。空手合掌，或双手稳稳托住一只竖放的轻哑铃上端，肘靠近身体。',.5],
   ['吸气，像要坐到身后的椅子上','屈髋屈膝，膝盖顺着脚尖方向。脚跟贴地，背部自然伸展，只蹲到能稳稳站起的深度。',2.25],
   ['呼气，双脚踩地站起','感受大腿前侧和臀部发力，胸口和臀部一起升起。站直就好，别把腰往前顶。',3.875]
  ],
  stepAt:t=>t<1?0:t<2.95?1:2,
  feels:['大腿和臀部在用力','脚跟容易抬起来','膝盖容易往里靠'],
  responses:[
   ['记住脚掌踩稳的感觉','下次保持同样的深度和节奏，不着急加重。'],
   ['先空手，蹲浅一些','臀部向后坐一点，脚跟快离地时就站起。'],
   ['先空手练习膝盖朝向','浅蹲时让膝盖跟着脚尖方向走，能稳住再慢慢增加幅度。'],responses[3]
  ]
 },
 {
  ...manualLesson,id:'glute-bridge',name:'徒手臀桥',target:'臀部',dumbbells:0,bodyweightOnly:true,floor:true,
  video:'./vendor/glute-bridge.mp4',bytes:430006,poster:'./vendor/glute-bridge.jpg',
  setup:'找一块能躺平的防滑地面，可以铺垫子。先看完示范，仰卧后听口令，头朝上，不用扭头看手机。',
  choice:'臀部慢慢落地，休息一下。能稳住腰背、没有不适，再继续徒手练。',
  labels:['躺好','抬臀','落下'],up:'呼气，收臀抬起',down:'吸气，慢慢落下',
  lessons:[
   ['仰卧屈膝，双脚踩平','双脚分开约与髋同宽，脚跟靠近臀部。双臂放在身侧，让头和肩膀自然贴地。',.5],
   ['呼气，收紧臀部抬起髋部','轻收腹，双脚踩稳。肩到膝大致成一条线就够了，也可以抬低一些。别靠挺腰抬高。',3],
   ['吸气，慢慢放下臀部','膝盖朝向脚尖，保持两侧髋部一样高。让臀部轻轻落地，停稳再开始下一次。',5.875]
  ],
  stepAt:t=>t<1.35||t>=6.4?0:t<5.1?1:2,
  feels:['臀部在用力','腰容易拱起来','大腿后侧更累'],
  responses:[
   ['记住臀部收紧的感觉','下次保持这个高度，放下时也慢慢控制。'],
   ['下次先轻轻收腹','把抬起的幅度减小，腰背快要拱起来就慢慢放下。'],
   ['大腿后侧也会参与','下次先踩稳脚掌，收紧臀部，再试着把臀部抬离地面一点。'],stopUnweighted
  ]
 },
 {
  ...manualLesson,id:'calf-raise',name:'站姿提踵',target:'小腿后侧',dumbbells:0,bodyweightOnly:true,
  video:'./vendor/calf-raise.mp4',bytes:213477,poster:'./vendor/calf-raise.jpg',
  setup:'扶墙，站平地，不用垫高。示范从踮脚开始，只看脚跟怎么起落。在家先让双脚踩平。',
  ready:'扶墙，站平地，不用垫高。五秒后开始。',
  choice:'双脚踩平，扶稳休息。没有不适，再继续徒手练习。',
  labels:['踩平','踮起','放下'],up:'呼气，抬脚跟',down:'吸气，脚跟慢慢落地',
  lessons:[
   ['扶墙，站平地，不用垫高','双脚分开约与髋同宽，脚尖朝前。双脚掌踩平，膝盖放松，用手扶墙保持平衡。',2.375],
   ['呼气，两个脚跟一起抬','前脚掌均匀踩地，感受小腿后侧收紧。身体向上，别向前扑，也别靠手把自己推起来。',.5],
   ['吸气，慢慢放低脚跟','两脚均匀用力，脚踝别往外倒。脚跟轻轻落地，停稳再踮起，别弹跳。',2]
  ],
  stepAt:t=>t<1.45||t>=2.65?1:t<2.25?2:0,
  feels:['小腿后侧在用力','身体前后晃','脚踝容易往外倒'],
  responses:[
   ['保持这个幅度','下次也让脚跟慢慢落地，不用踮得更高。'],
   ['先双手扶墙站稳','下次脚跟只离地一点，仍然站不稳就先停下。'],
   ['下次试试踮低一点','前脚掌内外两边都踩稳，保持脚跟向上走。'],stopUnweighted
  ]
 },
 {
  ...manualLesson,id:'dumbbell-shrug',name:'哑铃耸肩',target:'肩膀上方',
  video:'./vendor/dumbbell-shrug.mp4',bytes:395334,poster:'./vendor/dumbbell-shrug.jpg',
  setup:'先空手垂下双臂。侧平举是把手臂向两侧打开，这里只把肩膀向上提，双臂一直垂在身侧。',
  choice:'先放松肩颈。空手能稳稳提肩、没有不适，再考虑两手各握一只同样轻的哑铃。',
  labels:['站稳','提肩','放松'],up:'呼气，双肩上提',down:'吸气，双肩慢慢放下',
  lessons:[
   ['站稳，手臂自然垂下','双脚踩实，目视前方，下巴微收。掌心朝向大腿，肩膀放松，双手靠近身侧。',.5],
   ['呼气，双肩一起向上提','感受肩膀上方用力。手臂跟着肩膀走，不弯肘拉，也不向两侧抬。头留在原位。',3.5],
   ['吸气，沿原路放下双肩','像坐电梯一样直上直下，别转肩画圈。慢慢回到自然放松的位置，不要用力往下压。',4.75]
  ],
  stepAt:t=>t<1.65||t>=5.75?0:t<4.35?1:2,
  feels:['肩膀上方在用力','手肘跟着弯起来','头往前伸'],
  responses:[
   ['记住肩膀上下移动的感觉','下次保持同样的幅度，轻轻提肩再慢慢放下。'],
   ['下次先空手练','双手自然垂着，想象只动肩膀，手臂被轻轻带起。'],
   ['先放松肩颈','下次空手，眼睛平视前方，双肩只提一点，让头保持不动。'],responses[3]
  ]
 },
 ...illustrated.map(withCamera)
]

// Only an explicit confirmation advances the Course. Rhythm ticks never call step.
export class Manual {
 count=0
 reset(){}
 step({confirmed}){
  if(confirmed!==true)return {ignored:true}
  this.count++
  return {result:{counted:true}}
 }
}
