// One lesson. Feelings and optional camera hints exist only for the current practice.
export const steps=[
 {clip:'find',label:'找感觉',title:'先站着，空手试一次',text:'双臂放松垂下，肘尖轻轻往后带一点。留意橙色位置，两块肩胛骨靠近，再松开。',next:'空手摆好姿势'},
 {clip:'hinge',label:'摆好姿势',title:'屁股向后，双手垂下',text:'脚踩稳，膝盖微弯。像要坐到身后的椅子上，背自然伸直。找到舒服的角度，保持俯身。',next:'看看怎么拉'},
 {clip:'drawer',label:'学着拉',title:'用肘尖轻碰一下抽屉',text:'想象身后有个半开的抽屉。肘尖沿身侧向后，轻碰一下，让抽屉自己滑回去。',tip:'只做想象，身后留空，不用真的靠着家具。',next:'看正误对比'},
 {clip:'pair-curl',label:'看区别',title:'看手肘有没有向后走',text:'看左边，肘尖向后，手自然跟上。右边的肘几乎没动，只把手向上卷。',next:'再看上身',good:'肘向后',bad:'只抬手'},
 {clip:'pair-sway',label:'看区别',title:'别靠起身带动手臂',text:'对照虚线。左边上身角度基本不变，右边每拉一次，胸口也跟着抬起来。',next:'换我试试',good:'上身稳',bad:'起身借力'},
 {clip:'bare',label:'跟着练',title:'空手试两次',text:'呼气拉两拍，吸气放回两拍。先看再做，俯身时不用看屏幕。做完站直。',next:'开始空手练'}
]
export const feelings=[
 ['back','背中间有收紧的感觉'],
 ['arms','手臂先累了'],
 ['unstable','腰背稳不住'],
 ['unsure','不确定哪里在用力'],
 ['pain','有疼痛或夹痛']
]
export const drills={
 arms:{clip:'drawer',title:'这次，让手跟着肘走',text:'空手，松开手指。想象用肘尖轻碰身后的抽屉，手自然跟上。手臂也会出力。',cue:'肘尖先往后，手指放松',next:'空手再试两次'},
 swing:{clip:'bare',title:'手腕留在肘的下方',text:'空手把手臂垂下。肘往后拉，手腕自然跟着走，别甩向身后。',cue:'手腕留在肘下',next:'空手再试两次'},
 unsure:{clip:'back',title:'慢一点，找背部的变化',text:'空手慢慢拉，顶端稍停，留意两块肩胛骨靠近又松开。感觉不明显也没关系。',cue:'轻轻靠近，再慢慢松开',slow:true,next:'慢慢做两次'},
 hinge:{clip:'hinge',title:'先站直休息，暂时不拉',text:'没有疼痛、休息好再试。放下哑铃，双手垂下，只把屁股稍稍向后送，再站直。',cue:'只练小幅俯身，不拉手臂',next:'休息好了，练两次俯身'},
 return:{clip:'bare',title:'保持这个角度，再加上手臂',text:'继续空手，俯身幅度小一点。手肘慢慢往后拉，上身保持不动，不稳就停。',cue:'稳住上身，小幅拉回',next:'空手再试两次'}
}
export const cameraNotes={
 sway:'镜头里上身角度有变化。',
 curl:'镜头里手抬起来了，肘向后走得较少。',
 swing:'镜头里小臂有向后摆动。'
}
// There is no success score. Safety precedes self-report and camera suggestions.
export function suggest(feel,issue,round){
 if(feel==='pain')return 'pain'
 if(feel==='unstable'||issue==='sway')return round?'rest':'hinge'
 if(issue==='curl'||issue==='swing')return round?'rest':issue==='curl'?'arms':'swing'
 if(feel==='back')return 'ready'
 if(round)return 'rest'
 return feel==='arms'?'arms':'unsure'
}
