const get=id=>document.getElementById(id)

export function projectMenu(projects){
 const dialog=get('projects'), trigger=get('index-link')
 if(!dialog.showModal)return
 trigger.setAttribute('aria-haspopup','dialog')
 trigger.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  dialog.showModal()
 })
 dialog.addEventListener('click',e=>{
  if(e.target===dialog)dialog.close()
 })
 for(const project of projects){
  const a=document.createElement('a'), img=new Image(), label=document.createElement('span')
  a.href='#'+project.id
  img.src='assets/forms/'+project.dataset.form+'.webp'
  img.loading='lazy';img.alt=''
  label.textContent=project.querySelector('h2').textContent.replace(/\s+/g,' ').trim()
  a.append(img,label)
  a.addEventListener('click',()=>{
   dialog.close()
   project.tabIndex=-1
   project.focus({preventScroll:true})
  })
  get('entries').append(a)
 }
}

// These six annual amounts are the Poisson × Gamma predictions for the
// dashboard's guided example. Only the bonus–malus score changes.
export function experiment(){
 const examples=[[50,97.915313],[62,191.676555],[70,244.113344],[90,251.312106],[100,925.605230],[120,730.294552]]
 const maxCost=Math.max(...examples.map(([,cost])=>cost))
 const scores=get('scores'), result=get('result'), reveal=get('reveal')
 const euro=n=>'€'+n.toFixed(2)
 const original=examples[1][1]
 function select(score,amount){
  const recorded=score===62
  get('loss').textContent=euro(amount)
  for(const b of scores.children)b.setAttribute('aria-pressed',Number(b.textContent)===score)
  result.textContent=recorded?'':euro(Math.abs(amount-original))+(amount>original?' more':' less')+' than the original estimate.'
  reveal.hidden=!recorded
 }
 reveal.onclick=()=>{
  result.textContent='The insurer paid €9,742 on this policy.'
  reveal.hidden=true
  scores.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
 for(const [score,amount] of examples){
  const button=document.createElement('button')
  button.textContent=score
  button.setAttribute('aria-label','Insurance score '+score)
  button.style.setProperty('--cost',amount/maxCost)
  button.onclick=()=>select(score,amount)
  scores.append(button)
 }
 select(62,original)
 get('experiment').hidden=false
}

export function sculptureControls(onTurn,onPause){
 const drag=get('turn'), reset=get('center'), pause=get('pause')
 let start,angle=0
 function rotate(value){
  angle=Math.max(-180,Math.min(180,Math.round(value)))
  drag.setAttribute('aria-valuenow',angle)
  drag.setAttribute('aria-valuetext',angle+' degrees')
  reset.hidden=!angle
  get('turn-help').hidden=!!angle
  onTurn(angle*Math.PI/180)
 }
 drag.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  start={x:e.clientX,angle,id:e.pointerId}
  drag.setPointerCapture(e.pointerId)
 }
 drag.onpointermove=e=>{
  if(start?.id===e.pointerId)rotate(start.angle+320*(e.clientX-start.x)/drag.clientWidth)
 }
 drag.onlostpointercapture=()=>{start=null}
 drag.onkeydown=e=>{
  const keys={ArrowRight:angle+10,ArrowUp:angle+10,ArrowLeft:angle-10,ArrowDown:angle-10,Home:-180,End:180,'0':0}
  if(!Object.hasOwn(keys,e.key))return
  e.preventDefault()
  rotate(keys[e.key])
 }
 reset.onclick=()=>{rotate(0);drag.focus({preventScroll:true})}
 pause.onclick=()=>onPause(pause.getAttribute('aria-pressed')!=='true')
 return {
  reset(){if(angle)rotate(0)},
  motion(off){
   pause.setAttribute('aria-pressed',off)
   pause.title=off?'Resume motion':'Pause motion'
   pause.setAttribute('aria-label',pause.title)
   document.documentElement.classList.toggle('paused',off)
  }
 }
}
