import {create} from './scene.js?v=3'
const palette=[[.39,.81,1],[.72,.53,1],[.19,1,.79],[.47,.8,1],[1,.52,.77],[.64,.61,1]]
export function start(canvas,paths,state,ready){
 const view=create(canvas,paths,state.mobile)
 let last=0,frame=0,phase=state.phase,initial=true,lastSize=0
 function draw(now){
  frame=0
  if(state.hidden)return
  const dt=last?Math.min(125,now-last):16
  last=now
  // Time-based damping follows large jumps without queuing old sections.
  if(state.reduced||Math.abs(state.phase-phase)<.0005)phase=state.phase
  else phase+=(state.phase-phase)*(1-Math.exp(-dt/62))
  let i=Math.floor(phase),p=phase-i
  p=Math.max(0,Math.min(1,(p-.15)/.70))
  p=p*p*(3-2*p)
  const f=state.reduced?Math.round(phase):i+p
  const tint=palette[i].map((n,k)=>n+(palette[Math.min(i+1,5)][k]-n)*p)
  if(state.size!==lastSize){lastSize=state.size;view.layout(lastSize)}
  if(!state.reduced)view.adapt(dt)
  view.draw(f,state.tool,state.reduced,now,dt*.001,tint)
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
