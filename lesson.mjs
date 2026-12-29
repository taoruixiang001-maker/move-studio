import {catalog} from './core/catalog.mjs'
import {plan} from './lesson-plan.mjs'
import {book} from './lesson-book.mjs'
import {visuals} from './lesson-figures.mjs'
import {createScene as upper} from './life-a.mjs'
import {createScene as lower} from './life-b.mjs'
import {runLesson} from './lesson-session.mjs'

const id=new URLSearchParams(location.search).get('move')
const item=catalog.find(x=>x.id===id)
if(!item||!Object.hasOwn(book,id)){
 location.replace(id==='bent-over-row'?'./row.html':'./videos.html')
}else{
 const lesson=book[id],course=plan(item,lesson)
 document.title=item.name+' · 发力小课 | MOVE'
 document.querySelector('.name').textContent=item.name
 document.getElementById('lesson').setAttribute('aria-label',item.name+'发力小课')
 const scene=lesson.part==='a'?upper:lower
 course.media=(clip,info)=>visuals(id,lesson,scene,clip,info)
 runLesson(course)
}
