import {projectMenu,experiment,sculptureControls} from './explore.js?v=7'
import {install} from './demos/lab.js?v=1'
const $=s=>document.querySelector(s)
const tools=[
 ['cplusplus','C++','In Grove, we wrote the search structures ourselves in C++. The heap behind the results is the same one you see on screen.'],
 ['python','Python','I used Python to compare six models in DriveLens and to implement four search algorithms in Hollowlight.'],
 ['sfml','SFML','SFML draws the roads in Dispatch Route and the falling blocks in Tetris.'],
 ['git','Git','When I changed the way the glass moves on this site, Git let me compare it with the old version.'],
 ['cmake','CMake','I set up CMake so building Grove also copies the fonts and study cards where the app expects them.'],
 ['cisco','Cisco','In Packet Tracer, I can watch a packet cross the mall one router at a time.']]

const sections=[...document.querySelectorAll('section')]
const forms=sections.map(section=>section.dataset.form)
const toolsIndex=forms.indexOf('tools')
const nav=[...document.querySelectorAll('nav a')]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const stage=$('#stage')
const state={forms,phase:0,size:0,tool:0,hidden:document.hidden,reduced:reduced.matches,mobile:false}
projectMenu(sections.slice(1,toolsIndex))
experiment()
const blend=$('#mix-value'),browserIndex=forms.indexOf('browser')
let blendStart
blend.addEventListener('input',()=>{
 blendStart=scrollY
 scroll()
})
const icons=tools.map(t=>'assets/icons/'+t[0]+'.svg')
let send=()=>{},anchors=[],selected=-1,scrollFrame=0
const clock=()=> $('time').textContent=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Karachi',hour:'2-digit',minute:'2-digit'})+' PKT'
clock();setInterval(clock,15000)

function setMotion(off){
 state.reduced=off
 controls.motion(off)
 clearText()
 send(state)
}
const controls=sculptureControls(angle=>{state.turn=angle;send(state)},setMotion)
controls.motion(state.reduced)

function choose(i){
 controls.reset()
 state.tool=i
 document.querySelectorAll('#icons button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 $('#detail').textContent=tools[i][2]
 send(state)
}
tools.forEach(([,title],i)=>{
 const b=document.createElement('button'),icon=new Image()
 icon.loading="lazy";icon.alt='';icon.src=icons[i]
 b.append(icon,title)
 b.onclick=()=>choose(i)
 $('#icons').append(b)
})
choose(0)

// Keep the original letter in the layout. Only its paint changes, briefly,
// as each title enters. No fullscreen character layer or moving text nodes.
const chars='@#%&*+<>?/{}[]^~='
const headings=sections.map(section=>{
 const h=section.querySelector('h1,h2')
 h.setAttribute('aria-label',h.innerText.replace(/\s+/g,' '))
 function wrap(node){
  for(let child of [...node.childNodes]){
   if(child.nodeType===1){wrap(child);continue}
   const fragment=document.createDocumentFragment()
   for(let c of child.textContent){
    if(!c.trim()){fragment.append(c);continue}
    const span=document.createElement('span')
    span.className='glyph';span.textContent=c;span.setAttribute('aria-hidden','true')
    fragment.append(span)
   }
   child.replaceWith(fragment)
  }
 }
 wrap(h)
 return [...h.querySelectorAll('.glyph')]
})
let timer,animated=[],lastDecoded=0
function clearText(){
 clearTimeout(timer)
 for(let span of animated)span.removeAttribute('data-mark')
 animated=[]
}
function decode(i,reverse){
 clearText()
 if(state.reduced)return
 animated=headings[i].slice()
 if(reverse)animated.reverse()
 const start=performance.now()
 function step(){
  const age=performance.now()-start
  animated.forEach((span,k)=>{
   const t=age-180*k/animated.length
   if(t<0||t>155)span.removeAttribute('data-mark')
   else span.dataset.mark=chars[Math.floor(Math.random()*chars.length)]
  })
  if(age<350)timer=setTimeout(step,48)
  else clearText()
 }
 step()
}
function scroll(){
 scrollFrame=0
 let y=Math.max(0,scrollY),k=anchors.findIndex(n=>n>y)
 state.phase=k<0?sections.length-1:k===0?0:k-1+(y-anchors[k-1])/(anchors[k]-anchors[k-1])
 const index=Math.round(state.phase)
 if(blendStart!=null&&Math.abs(y-blendStart)>10)blendStart=null
 if(blendStart==null)blend.value=0
 state.mix=blendStart!=null?Number(blend.value)/100:null
 const next=state.mobile?Math.floor(state.phase+.28):index
 if(lastDecoded!==next){
  decode(next,next<lastDecoded)
  lastDecoded=next
 }
 if(index!==selected){

  if(selected>=0)controls.reset()
  selected=index
  nav.forEach((link,j)=>link.classList.toggle('active',j===0?index>=1&&index<toolsIndex:index===toolsIndex+j-1))
 }
 send(state)
}
function measure(){
 const w=stage.offsetWidth
 state.mobile=matchMedia('(max-width:760px) and (orientation:portrait), (max-width:580px)').matches
 state.size=Math.round(Math.min(w*devicePixelRatio,state.mobile?700:1000))
 anchors=sections.map(s=>s.offsetTop)
 scroll()
}
addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(scroll)},{passive:true})
new ResizeObserver(measure).observe(document.querySelector('main'))
new ResizeObserver(measure).observe(stage)
function visibility(){
 state.hidden=document.hidden||$('#lab').open||$('#projects').open
 send(state)
}
document.addEventListener('visibilitychange',visibility)
for(const d of document.querySelectorAll('dialog'))new MutationObserver(visibility).observe(d,{attributes:true,attributeFilter:['open']})
install(sections.slice(1,toolsIndex))
reduced.addEventListener('change',()=>setMotion(reduced.matches))
measure()
let pointFrame=0,xy
addEventListener('pointermove',e=>{
 if(pointFrame||state.reduced)return
 pointFrame=requestAnimationFrame(()=>{
  pointFrame=0
  const rect=stage.getBoundingClientRect()
  xy=[(e.clientX-rect.x)/rect.width,(e.clientY-rect.y)/rect.height]
  if(xy.every(n=>n>=0&&n<=1))send({xy})
 })
},{passive:true})
function ready(){stage.classList.add('ready');$('#controls').hidden=false;$('#mix').hidden=false}
async function setup(){
 const readPaths=()=>Promise.all(icons.map(async src=>{
  const svg=new DOMParser().parseFromString(await (await fetch(src)).text(),'image/svg+xml')
  return Array.from(svg.querySelectorAll('path'),p=>p.getAttribute('d'))
 }))
 let canvas=stage.querySelector('canvas')
 if(canvas.transferControlToOffscreen&&typeof Worker!=='undefined'){
  let worker
  try{
   worker=window.portfolioWorker || new Worker('assets/renderer.js?v=8')
   const offscreen=canvas.transferControlToOffscreen()
   await new Promise((resolve,reject)=>{
    worker.onerror=e=>reject(e.message)
    worker.onmessage=resolve
    worker.postMessage({canvas:offscreen,state},[offscreen])
   })
   send=data=>worker.postMessage(data)
   send(state);ready();return
  }catch(error){
   worker?.terminate()
   console.warn('Worker unavailable, rendering on page',error)
   const fresh=document.createElement('canvas')
   canvas.replaceWith(fresh);canvas=fresh
  }
 }
 const [paths,{start}]=await Promise.all([readPaths(),import('./engine.js?v=8')])
 send=start(canvas,paths,{...state},ready)
}
setup().catch(error=>{
 stage.classList.add('fallback')
 $('#mix').hidden=false
 console.warn('Using static artwork',error)
 const still=stage.querySelector('.still')
 const alternate=still.cloneNode()
 alternate.style.backgroundImage='url("assets/forms/snake.webp")'
 alternate.style.transition='none'
 alternate.hidden=true
 still.after(alternate)
 let previous
 send=data=>{
  if(data.xy)return
  alternate.hidden=data.mix==null
  if(data.mix!=null){
   still.style.backgroundImage='url("assets/forms/browser.webp")'
   still.style.backgroundSize='cover';still.style.filter='none'
   alternate.style.opacity=data.mix
   previous=null
   return
  }
  const name=forms[Math.round(data.phase)]
  const src=name==='tools'?icons[data.tool]:'assets/forms/'+name+'.webp'
  if(src===previous)return
  previous=src
  still.style.backgroundImage='url("'+src+'")'
  still.style.backgroundSize=name==='tools'?'52%':'cover'
  still.style.filter=name==='tools'?'invert(1)':'none'
 }
 send(state)
})
