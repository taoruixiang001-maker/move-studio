// Camera-space x grows rightward. The preview alone mirrors it.
const prompts={
 enter:['请一个人侧身入镜','轮廓只供参考，朝左朝右都可以。'],
 side:['把身体侧面对准手机','让两肩在画面里尽量重叠。'],
 lean:['臀部后移，上身自然前倾','镜头放到髋部高度，保持舒服的幅度。'],
 closer:['靠近手机一点','画面里要看清近侧肩、肘、腕和髋。'],
 farther:['离手机远一点','给手腕和手肘留出活动空间。'],
 left:['往画面左边移一点','让肩和髋靠近画面中间。'],
 right:['往画面右边移一点','让肩和髋靠近画面中间。'],
 up:['把镜头稍微朝上调','让肩和手腕都留在画面内。'],
 down:['把镜头稍微朝下调','让肩和手腕都留在画面内。'],
 visible:['露出近侧肩、肘、腕和髋','检查遮挡，手机从正侧面拍。'],
 arm:['手臂自然垂到肩下','松肩，先放下手，再开始拉。'],
 hold:['位置合适，站稳一秒','两脚踩稳，保持俯身，手臂放松。']
}
export function placement(kind,dir=1,progress=0) {
 const [title,note]=prompts[kind]
 const guide={kind,dir,progress,note}
 return kind==='hold'?{hold:true,guide}:{error:title,guide}
}

// Only the initial pose is framed. A moving elbow must never shift the target.
export function framing(m,w,h) {
 const {s,hip,wrist,e,length}=m
 const xs=[s.x,hip.x,e.x,wrist.x],ys=[s.y,hip.y,e.y,wrist.y]
 const x=(s.x+hip.x)/(2*w),y=(Math.min(...ys)+Math.max(...ys))/(2*h)
 if(length>.53*h || Math.max(...xs)-Math.min(...xs)>.86*w ||
    Math.max(...ys)-Math.min(...ys)>.85*h)return 'farther'
 if(x<.29 || Math.min(...xs)<.05*w)return 'left'
 if(x>.71 || Math.max(...xs)>.95*w)return 'right'
 if(y<.28 || Math.min(...ys)<.05*h)return 'up'
 if(y>.72 || Math.max(...ys)>.95*h)return 'down'
}
