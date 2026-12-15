import {create} from './scene.js?v=7'
const palette={coupe:[.35,.9,1],launch:[.7,.45,1],knot:[.39,.81,1],maze:[.72,.53,1],dispatch:[.19,1,.79],search:[.47,.8,1],
 glacier:[.44,.94,1],music:[1,.4,.83],network:[.1,.83,.9],atm:[.22,1,.55],
 blocks:[1,.63,.23],board:[.93,.42,.55],browser:[.56,.56,1],snake:[.48,1,.63],
 branch:[1,.49,.25],tools:[1,.52,.77],wave:[.64,.61,1]}
export function start(canvas,paths,state,ready){
 const view=create(canvas,paths,state.mobile,state.forms)
 const colors=state.forms.map(name=>palette[name])
 let last=0,frame=0,phase=state.phase,initial=true,lastSize=0
 function draw(now){
  frame=0
  if(state.hidden&&!initial)return
  const dt=last?Math.min(125,now-last):16
  last=now
  // Time-based damping follows large jumps without queuing old sections.
  if(state.reduced||Math.abs(state.phase-phase)<.0005)phase=state.phase
  else phase+=(state.phase-phase)*(1-Math.exp(-dt/62))
  let i=Math.floor(phase),p=phase-i
  p=Math.max(0,Math.min(1,(p-.15)/.70))
  p=p*p*(3-2*p)
  if(state.mix!=null){
   i=state.forms.indexOf('browser')
   p=state.mix
   phase=i+p
  }
  const f=state.mix!=null ? i+p : state.reduced?Math.round(phase):i+p
  const tint=colors[i].map((n,k)=>n+(colors[Math.min(i+1,colors.length-1)][k]-n)*p)
  if(state.size!==lastSize){lastSize=state.size;view.layout(lastSize)}
  if(!state.reduced)view.adapt(dt)
  view.draw(f,state.tool,state.reduced,now,dt*.001,tint,state.turn || 0)
  if(initial){ready();initial=false}
  if(!state.reduced)frame=requestAnimationFrame(draw)
 }
 frame=requestAnimationFrame(draw)
 return next=>{
  if(next.xy){if(!state.reduced)view.move(...next.xy);return}
  state={...next}
  if(!frame&&!state.hidden)frame=requestAnimationFrame(draw)
 }
}
if(typeof document==='undefined'){
 let receive
 self.onmessage=({data})=>{
  if(data.canvas)receive=start(data.canvas,data.paths,data.state,()=>self.postMessage('ready'))
  else receive(data)
 }
}
