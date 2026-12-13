const $=s=>document.querySelector(s)
const labels=['Liquid knot','Orbit','Waypoint','Infinity','Toolkit','Wave']
const tools=[
 ['cplusplus','C++','I use C++ for data structures and simulations in Grove and Dispatch Route.'],
 ['python','Python','I used Python to compare search strategies in Hollowlight.'],
 ['sfml','SFML','I draw interactive maps and study cards with SFML.'],
 ['git','Git','I use Git to version my projects and publish this site.'],
 ['cmake','CMake','CMake builds the Grove desktop app and bundles its assets.'],
 ['cisco','Cisco','I model retail networks in Cisco Packet Tracer.']]
let active=0,scene,index=0,phase=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
const clock=()=> $('time').textContent=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Karachi',hour:'2-digit',minute:'2-digit'})+' PKT'
clock();setInterval(clock,15000)

const sections=[...document.querySelectorAll('section')]
const panels=sections.map(s=>s.firstElementChild)
const canvas=document.createElement('canvas')
canvas.id='stream';canvas.setAttribute('aria-hidden','true')
document.body.append(canvas)
const ctx=canvas.getContext('2d',{willReadFrequently:true})
const bounds=[],rows=[]
function revealed(k,dist){
 const [,,top,height]=bounds[k],y=top+height*(1-sweep(dist))
 const lines=rows[k]
 const next=lines.findIndex(n=>n>y)
 if(next<0)return 1
 if(next===0)return 0
 return clamp(((lines[next]+lines[next-1])*.5-top)/height)
}
const sweep=d=>ease((d-.012)/.208)
const palette=[[.39,.81,1],[.72,.53,1],[.19,1,.79],[.47,.8,1],[1,.52,.77],[.64,.61,1]]
const glyphs='!@#$%&*+-/<>?{}[]^~=;:|'
const clamp=v=>Math.max(0,Math.min(1,v))
const ease=v=>clamp(v)**2*(3-2*clamp(v))
const {sin,cos,PI}=Math
let positions=[],letters=[],target=0,raf=0,last=0,w,h,clicked=-5000,start=true
function choose(i){
 if(i!==active)clicked=performance.now()
 active=i
 document.querySelectorAll('#icons button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 $('#detail').textContent=tools[i][2]
 if(positions.length)measure()
}
tools.forEach(([file,title],i)=>{
 const b=document.createElement('button')
 b.innerHTML='<img alt="" src="assets/icons/'+file+'.svg">'+title
 b.onclick=()=>choose(i);$('#icons').append(b)
})
choose(0)
// Keep real text, links and hit targets intact. Capture glyph coordinates on
// layout changes only. The transition canvas then draws from these positions.
function measure(){
 w=innerWidth;h=innerHeight
 const d=Math.min(devicePixelRatio,1.5)
 canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)
 ctx.textAlign='center';ctx.textBaseline='middle'
 panels.forEach(el=>el.style.transform='')
 positions=sections.map(el=>el.offsetTop)
 letters=panels.map((el,k)=>{
  const box=el.getBoundingClientRect()
  bounds[k]=[box.left,box.width,box.top+scrollY-positions[k],box.height]
  const result=[],r=new Range(),walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
  const add=(box,size,icon=false,detail=false)=>{
   const seed=Math.random()
   result.push({x:box.left+box.width/2,y:box.top+scrollY-positions[k]+box.height/2,size,seed,icon,detail})
  }
  while(walk.nextNode()){
   const node=walk.currentNode,element=node.parentElement
   const size=parseFloat(getComputedStyle(element).fontSize)
   for(let i=0;i<node.length;i++){
    if(!node.data[i].trim())continue
    r.setStart(node,i);r.setEnd(node,i+1)
    add(r.getBoundingClientRect(),size,false,element.id==='detail')
   }
  }
  el.querySelectorAll('img').forEach(img=>add(img.getBoundingClientRect(),25,true))
  rows[k]=[...new Set(result.map(q=>q.y))].sort((a,b)=>a-b).filter((n,i,list)=>!i||n-list[i-1]>6)
  return result
 })
 update()
 if(start){phase=target;start=false}
}
function update(){
 let y=Math.max(0,scrollY),k=positions.findIndex(x=>x>y)
 if(k===-1)target=5
 else if(!k)target=0
 else{
  const top=positions[k-1]+Math.max(0,sections[k-1].offsetHeight-h)
  target=k-1+clamp((y-top)/(positions[k]-top))
 }
 if(!raf)raf=requestAnimationFrame(frame)
}
function symbols(k,direction,local,now,color,iconOnly=false){
 const list=letters[k],[left,width,top,height]=bounds[k],edge=1-revealed(k,local)
 if(local<=.006||local>=.86)return
 const mobile=w<=760,midX=w*(mobile?.5:.65),midY=h*(mobile?.34:.50)
 const pulse=1-ease((local-.46)/.39)
 for(const q of list){
  if(iconOnly&&!q.icon&&!q.detail)continue
  const s=q.seed,large=q.size>34
  if(!iconOnly&&q.y-top < height*(1-edge))continue
  const f=ease((local-.2-s*.13)/.54),arc=sin(f*PI)
  const spin=s*26+direction*f*3+now*.00085
  const radius=Math.min(w,h)*(.085+.2*s)
  const x=q.x*(1-f)+(midX+cos(spin)*radius)*f+arc*sin(s*18)*w*.075
  const y=q.y*(1-f)+(midY+sin(spin)*radius)*f+arc*direction*h*(.08+s*.18)
  const size=Math.round(q.size*(large?.85:.94)*(1-f)+(9+7*s)*f)
  ctx.font=(large?'bold ':'')+(size<=20?2*Math.round(size/2):size)+'px Consolas,monospace'
  ctx.globalAlpha=clamp(pulse*(.66+.42*s)*(iconOnly?Math.min(1,local*8):1))
  ctx.fillStyle=s>.73?'#edfbff':color
  const n=Math.floor(now/87+s*91+local*18)
  ctx.fillText(glyphs[n%glyphs.length],x,y)
 }
 ctx.globalAlpha=1
}
// Continuous lines of flow pass behind the text and cross the sculpture.
function current(f,t,pulse,color){
 const mobile=w<=760
 ctx.strokeStyle=color
 for(let i=0;i<21;i++){
  const r=i/20
  ctx.beginPath()
  for(let j=0;j<=84;j++){
   const u=j/84
   const bend=(sin(6*u+f*4+t*.31+r*.95)+.43*cos(11*u-t*.4+r*1.4))*pulse
   let x=w*u,y=h*((mobile?.36:.78)-pulse*.25+(r-.5)*.15+.042*sin(u*7+r*1.8+t*.28)+.15*bend)
   if(mobile)y+=h*.12*pulse
   if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y)
  }
  ctx.globalAlpha=(.025+.128*pulse)*(.7+.3*sin(r*PI))
  ctx.stroke()
 }
 ctx.globalAlpha=1
}
function frame(now){
 raf=0
 const dt=Math.min(.165,(now-last)/1000);last=now
 const off=paused||!scene
 if(off)phase=target
 else phase+=Math.sign(target-phase)*Math.min(Math.abs(target-phase)*(1-Math.exp(-dt*13)),dt*1.22)
 if(Math.abs(target-phase)<.0008)phase=target
 index=Math.round(phase)
 const a=Math.floor(phase),b=Math.min(5,a+1)
 const frac=phase-a,progress=ease((frac-.055)/.89)
 const f=off?index:a+progress
 const tint=palette[a].map((v,j)=>v+(palette[b][j]-v)*progress)
 const color='rgb('+tint.map(v=>Math.round(v*255)).join(',')+')'
 const burst=off||now-clicked>980||index!==4?0:sin(PI*(now-clicked)/980)
 const pulse=off?0:Math.max(burst,sin(progress*PI))
 const style=document.documentElement.style
 style.setProperty('--a',color)
 style.setProperty('--turn',(f*59)+'deg')
 style.setProperty('--energy',pulse)
 ctx.clearRect(0,0,w,h)
 if(!off)current(f,now*.001,pulse,color)
 for(let k=0;k<panels.length;k++){
  const el=panels[k],dir=k>f?1:-1,dist=Math.abs(f-k)
  const dy=scrollY-positions[k]
  const overflow=Math.max(0,sections[k].offsetHeight-h)
  const pin=dy-Math.max(0,Math.min(overflow,dy))
  const appear=off?1:revealed(k,dist)
  el.style.opacity=appear===0?0:1
  el.style.clipPath=appear>0&&appear<1?'inset(0 0 '+(100-appear*100)+'% 0)':''
  el.style.pointerEvents=off||appear>.32?'auto':'none'
  el.style.transform=off||!appear?'':'translate3d(0,'+pin+'px,0)'
  if(!off&&dist<.86)symbols(k,dir,dist,now,color)
 }
 if(burst>0)symbols(4,-1,burst*.39,now,color,true)
 $('#icons').style.setProperty('--swap',burst)
 const fig='0'+(index+1)+' / 06  ·  '+(index===4?tools[active][1]:labels[index])
 if($('#figure').textContent!==fig)$('#figure').textContent=fig
 $('#meter div').style.width=((phase+1)/6*100)+'%'
 document.querySelectorAll('nav a').forEach((el,k)=>el.classList.toggle('active',k===0?index>0&&index<4:index===k+3))
 if(scene)scene.draw(f,active,paused,now,dt,tint)
 else{
  $('#stage').classList.toggle('staticIcon',index===4)
  $('#stage').style.backgroundImage='url("'+(index===4?'assets/icons/'+tools[active][0]+'.svg':'assets/still.png')+'")'
 }
 if(!off&&!raf)raf=requestAnimationFrame(frame)
}
function motion(){
 $('#motion').textContent=paused?'▷  Play motion':'Ⅱ  Pause motion'
 document.documentElement.style.scrollBehavior=paused?'auto':'smooth'
 document.documentElement.classList.toggle('flow',!paused&&!!scene)
 measure()
}
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{paused=e.matches;motion()})
$('#motion').onclick=()=>{paused=!paused;motion()}
addEventListener('scroll',update,{passive:true});addEventListener('resize',measure)
document.fonts.ready.then(measure)
measure()
try{
 scene=await (await import('./scene.js?v=2')).create(tools)
 $('#stage').style.backgroundImage='none';$('#stage').classList.remove('staticIcon')
 $('#motion').hidden=false;motion()
}catch(e){console.warn('Static mode',e);$('#stage canvas').hidden=true;update()}
