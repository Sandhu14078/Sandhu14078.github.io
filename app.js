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
function choose(i){
 active=i
 document.querySelectorAll('#icons button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 $('#detail').textContent=tools[i][2]
 update()
}
tools.forEach(([file,title],i)=>{
 const b=document.createElement('button')
 b.innerHTML='<img alt="" src="assets/icons/'+file+'.svg">'+title
 b.onclick=()=>choose(i);$('#icons').append(b)
})
const sections=[...document.querySelectorAll('section')]
function update(){
 let y=scrollY+innerHeight*.5
 let pos=sections.map(el=>el.offsetTop+el.offsetHeight*.5)
 let j=pos.findIndex(x=>x>y)
 phase=j===-1?5:j===0?0:j-1+(y-pos[j-1])/(pos[j]-pos[j-1])
 index=Math.round(phase)
 $('#figure').textContent='0'+(index+1)+' / 06  ·  '+(index===4?tools[active][1]:labels[index])
 $('#meter div').style.width=((phase+1)/6*100)+'%'
 document.querySelectorAll('nav a').forEach((a,k)=>a.classList.toggle('active',k===0?index>0&&index<4:index===k+3))
 $('#stage').classList.toggle('staticIcon',!scene&&index===4)
 if(scene)scene.update(phase,active,paused)
 else $('#stage').style.backgroundImage='url("'+(index===4?'assets/icons/'+tools[active][0]+'.svg':'assets/still.png')+'")'
}
choose(0);addEventListener('scroll',update,{passive:true});addEventListener('resize',update)
function motion(){
 $('#motion').textContent=paused?'▷  Play motion':'Ⅱ  Pause motion'
 document.documentElement.style.scrollBehavior=paused?'auto':'smooth'
 update()
}
$('#motion').onclick=()=>{paused=!paused;motion()}
try{
 scene=await (await import('./scene.js')).create(tools)
 $('#stage').style.backgroundImage='none';$('#motion').hidden=false;motion()
}catch(e){console.warn('Static mode',e);$('canvas').hidden=true;update()}
