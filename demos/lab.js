const demos={
 work:['Preview a listing','LaunchVoid','studio','Search preview'],
 maze:['Run a search','Hollowlight','paths','Maze lab'],
 dispatch:['Route an ambulance','Dispatch Route','paths','Road simulator'],
 search:['Search 100 cards','Grove','data','Study browser'],
 glacier:['Explore the data','Glacial lakes','data','Survey explorer'],
 music:['Try the player','Smart Playlist','studio','Circular list'],
 network:['Send a packet','SmartMall','paths','Network simulation'],
 atm:['Try the ATM','8086 ATM','studio','Practice account'],
 blocks:['Play a puzzle','Lightfall','games','Block puzzle'],
 board:['Play against AI','Ultimate Tic-tac-toe','games','Nine-board game'],
 snake:['Replay activity','GitHub snake','data','Calendar replay'],
 branch:['Try a pull request','GitHub Skills','studio','Local Git simulation']
}
const load={
 paths:()=>import('./paths.js?v=1'), data:()=>import('./data.js?v=1'),
 games:()=>import('./games.js?v=1'), studio:()=>import('./studio.js?v=1')
}

export function install(projects){
 const get=id=>document.getElementById(id)
 const dialog=get('lab'), menu=get('projects'), body=get('lab-body')
 if(!dialog.showModal)return
 const ids=projects.map(p=>p.id)
 let active,life,returnTo
 function stop(){
  life?.abort()
  body.replaceChildren()
 }
 function close(){
  if(!dialog.open)return
  stop()
  dialog.close()
  if(location.hash.startsWith('#try-'))history.replaceState(null,'','#'+active)
  if(returnTo?.isConnected&&returnTo.getClientRects().length)returnTo.focus({preventScroll:true})
  else get(active)?.querySelector('.launch-demo')?.focus({preventScroll:true})
 }
 function jump(id,fromHash=false){
  const section=get(id)
  if(!section||!ids.includes(id))return
  if(menu.open)menu.close()
  if(!fromHash){
   const hash=(demos[id]?'#try-':'#')+id
   if(dialog.open)history.replaceState(null,'',hash)
   else history.pushState(null,'',hash)
  }
  if(!demos[id]){
   close()
   section.scrollIntoView({behavior:'instant'})
   const target=section.querySelector('#mix-value,#scores button[aria-pressed=true],a.project')
   target?.focus({preventScroll:true})
   return
  }
  const [,name,kind,tag]=demos[id]
  stop()
  active=id
  get('lab-kicker').textContent=tag
  get('lab-icon').src='assets/forms/'+section.dataset.form+'.webp'
  get('lab-title').textContent=name
  if(!dialog.open)dialog.showModal()
  section.scrollIntoView({behavior:'instant'})
  get('lab-close').focus({preventScroll:true})
  get('lab-source').href=section.querySelector('a.project').href
  get('lab-source').textContent=id==='work'?'Visit LaunchVoid ↗':id==='blocks'?'Earlier C++ game ↗':'GitHub ↗'
  const next=ids[(ids.indexOf(active)+1)%ids.length]
  get('lab-next').textContent='Next demo →'
  get('lab-next').onclick=()=>{returnTo=null;jump(next)}
  dialog.scrollTop=0
  body.textContent='Loading…'
  life=new AbortController()
  const signal=life.signal
  load[kind]().then(module=>{
   if(signal.aborted)return
   return module[id](body,signal)
  }).catch(error=>{
   if(signal.aborted)return
   body.textContent='Could not load this example. Select Reset to retry.'
   console.error(error)
  })
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
 dialog.addEventListener('click',e=>{if(e.target===dialog)close()})
 get('lab-close').onclick=close
 get('lab-reset').onclick=()=>jump(active)
 function showMenu(){
  if(dialog.open)close()
  if(!menu.open)menu.showModal()
  menu.scrollTop=0
 }
 const trigger=document.querySelector('.hero-links .cta')
 trigger.href='#projects'
 trigger.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  showMenu()
 }
 menu.addEventListener('close',()=>{
  if(location.hash==='#projects')history.replaceState(null,'','#home')
 })
 for(const section of projects){
  const id=section.id, link=section.querySelector('a.project')
  const preview=menu.querySelector('a[href="#'+id+'"]')
  const row=document.createElement('div')
  preview.before(row);row.append(preview)
  const action=document.createElement('button')
  action.className='quick-try'
  action.textContent='Try'
  if(demos[id])action.setAttribute('aria-haspopup','dialog')
  action.setAttribute('aria-label','Try '+preview.textContent)
  action.onclick=()=>{returnTo=null;jump(id)}
  row.append(action)
  if(!demos[id])continue
  const button=document.createElement('button')
  button.className='launch-demo'
  button.setAttribute('aria-haspopup','dialog')
  button.textContent=demos[id][0]
  button.onclick=()=>{returnTo=button;jump(id)}
  const group=document.createElement('div')
  group.className='launch-row'
  link.before(group)
  link.firstChild.textContent=id==='work'?'Visit site ':id==='blocks'?'Earlier C++ game ':'GitHub '
  group.append(button,link)
 }
 function route(){
  if(location.hash==='#projects')return showMenu()
  if(menu.open)menu.close()
  const id=location.hash.slice(5)
  if(location.hash.startsWith('#try-')&&Object.hasOwn(demos,id)){
   returnTo=null
   jump(id,true)
  }else if(dialog.open)close()
 }
 window.addEventListener('hashchange',route)
 route()
}
