const mazes=['Clear','Swamp','Blocked']
export function search(grid,method){
 const start=86,goal=100,weighted=['UCS','A*'].includes(method)
 const parent=new Map([[start,null]]), costs=new Map([[start,0]]),frontier=[{id:start,p:0,h:0}]
 const explored=[],path=[]
 while(frontier.length){
  if(weighted)frontier.sort((a,b)=>a.p-b.p||a.h-b.h||a.id%17-b.id%17||a.id-b.id)
  const {id}=frontier.shift()
  if(explored.includes(id))continue
  explored.push(id)
  if(id===goal){
   for(let i=id;i!==null;i=parent.get(i))path.unshift(i)
   break
  }
  for(const step of method==='DFS'?[-17,-1,17,1]:[1,17,-1,-17]){
   const j=id+step
   if(grid[j]==='#')continue
   const cost=costs.get(id)+(grid[j]==='~'?5:1)
   if(parent.has(j)&&(!weighted||costs.get(j)<=cost))continue
   parent.set(j,id);costs.set(j,cost)
   const h=method==='A*'?Math.abs(j%17-15)+Math.abs(Math.floor(j/17)-5):0
   const entry={id:j,p:cost+h,h}
   if(method==='DFS')frontier.unshift(entry)
   else frontier.push(entry)
  }
 }
 return {path,explored,cost:costs.get(goal)??null}
}
export function dungeon(level){
 const rows=['#################','#...............#','#.###.###.#####.#','#.....#...#.....#','#.###.###.#.###.#','#...............#','#.###.#####.###.#','#...#.......#...#','#################']
 if(level)rows[5]='#...~~~~~~......#'
 return rows.join('').split('').map((v,i)=>level===2&&i%17===8?'#':v)
}
const xy=id=>[(id%17)*30+15,Math.floor(id/17)*30+15]
export function maze(root,signal){
 root.innerHTML=`<p>Get from S to G. Each step costs 1, but the amber swamp costs 5 per tile. Compare the shortest path with the cheapest one.</p>
 <div class="tabs" id="methods">${['DFS','BFS','UCS','A*'].map(k=>'<button>'+k+'</button>').join('')}</div>
 <div class="scene map"><svg class="diagram" viewBox="0 0 510 270" role="img" aria-label="Maze with explored cells in blue and route in mint"></svg></div>
 <div class="reading" aria-live="polite"></div>
 <div class="row"><select aria-label="Maze terrain">${mazes.map((k,i)=>'<option value="'+i+'" '+(i===1?'selected':'')+'>'+k+'</option>').join('')}</select><button class="prime">Replay search</button></div>
 <div class="note">Blue tiles were explored. The mint line is the final route.</div>`
 const svg=root.querySelector('svg'), terrain=root.querySelector('select'), replay=root.querySelector('.prime')
 let method='BFS',timer
 function run(play=false){
  clearInterval(timer)
  const grid=dungeon(+terrain.value), {explored,cost,path}=search(grid,method)
  root.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-pressed',method===b.textContent))
  let step=play?0:explored.length
  function draw(){
   const done=step>=explored.length, seen=new Set(explored.slice(0,step))
   const cells=grid.map((t,id)=>{
    const [x,y]=xy(id)
    const fill=t==='#'?'#263653':t==='~'?'#855327':seen.has(id)?'#245679':'#0c192b'
    return '<rect x="'+(x-14)+'" y="'+(y-14)+'" rx="4" width="28" height="28" fill="'+fill+'"/>'+(seen.has(id)?'<circle cx="'+x+'" cy="'+y+'" r="3" fill="#89c8f8"/>':'')
   }).join('')
   svg.innerHTML=cells+(done&&path.length?'<polyline points="'+path.map(xy).join(' ')+'" fill="none" stroke="#75f3c9" stroke-linecap="round" stroke-linejoin="round" stroke-width="6"/>':'')+
    [86,100].map((id,i)=>'<rect x="'+(xy(id)[0]-13)+'" y="152" width="26" height="26" rx="5" fill="#c8faed"/><text x="'+xy(id)[0]+'" y="172" text-anchor="middle" font-weight="800" font-size="19">'+(i?'G':'S')+'</text>').join('')
   if(done){clearInterval(timer);replay.textContent='Replay search'}
   root.querySelector('.reading').innerHTML='<span>Explored<strong>'+step+'</strong></span><span>Steps<strong>'+(done?(path.length?path.length-1:'No route'):'…')+'</strong></span><span>Cost<strong>'+(done?(cost??'—'):'…')+'</strong></span>'
  }
  draw()
  if(play){
   replay.textContent='Skip replay'
   timer=setInterval(()=>{step=Math.min(step+2,explored.length);draw()},65)
  }
 }
 root.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{method=b.textContent;run()})
 terrain.onchange=()=>run()
 replay.onclick=()=>run(replay.textContent==='Replay search')
 signal.addEventListener('abort',()=>clearInterval(timer))
 run()
}

// Nonnegative road weights, undirected edges and a stable tie order.
export function routes(nodes,edges,start){
 const distance={},paths={},open=new Set(Object.keys(nodes))
 for(const x of open)distance[x]=Infinity
 distance[start]=0;paths[start]=[start]
 while(open.size){
  const u=[...open].sort((a,b)=>distance[a]-distance[b])[0]
  open.delete(u)
  for(const [a,b,w] of edges){
   const v=a===u?b:b===u?a:null
   if(v&&distance[v]>distance[u]+w){
    distance[v]=distance[u]+w
    paths[v]=[...paths[u],v]
   }
  }
 }
 return {distance,paths}
}
export async function dispatch(root,signal){
 const {nodes,edges,hospitals,cars}=await (await fetch(new URL('city.json',import.meta.url),{signal})).json()
 if(signal.aborted)return
 root.innerHTML=`<p>Pick an incident and service. Dijkstra’s algorithm routes the nearest free ambulance to the scene, then to a matching hospital.</p>
 <div class="pair"><label>Incident<select>${Object.keys(nodes).map(id=>'<option value="'+id+'" '+(id==='C'?'selected':'')+'>'+nodes[id][0]+'</option>').join('')}</select></label>
 <label>Service<select><option value="1">General</option><option value="2">Cardiology</option><option value="4">Trauma</option><option value="8">Neurology</option></select></label></div>
 <div class="scene map"><svg viewBox="0 0 558 418" class="diagram" role="img" aria-label="Two-leg route on a fictional seven-node road map"></svg></div>
 <div class="tabs">${cars.map(([id])=>'<button aria-pressed="true">'+id+' idle</button>').join('')}</div>
 <div class="status" role="status"></div><div class="note">Tap a vehicle to mark it busy. Times are simulated.</div>`
 const [incident,service]=root.querySelectorAll('select'), svg=root.querySelector('svg')
 const buttons=[...root.querySelectorAll('.tabs button')]
 const pos=id=>[nodes[id][1]-25,nodes[id][2]-46]
 function draw(){
  const from=incident.value,{distance,paths}=routes(nodes,edges,from)
  const car=cars.filter((_,i)=>buttons[i].getAttribute('aria-pressed')==='true').sort((a,b)=>distance[a[1]]-distance[b[1]])[0]
  const hospital=hospitals.filter(h=>h[3]&Number(service.value)).sort((a,b)=>distance[a[2]]-distance[b[2]])[0]
  const dest=hospital[2],first=car?[...paths[car[1]]].reverse():[],second=car?paths[dest]:[]
  const line=(ids,color,dash)=>ids.length?'<polyline points="'+ids.map(pos).join(' ')+'" stroke="'+color+'" stroke-width="7" fill="none" stroke-dasharray="'+dash+'" stroke-linecap="round" stroke-linejoin="round"/>':''
  svg.innerHTML=edges.map(([a,b])=>line([a,b],'#2c3e58','none')).join('')+line(first,'#75ead4','none')+line(second,'#ffc797','9 9')+
   edges.map(([a,b,w])=>{
    const [x,y]=pos(a),[u,v]=pos(b)
    return '<g transform="translate('+[(x+u)/2,(y+v)/2]+')"><circle r="14" fill="#122138" stroke="#526c87"/><text y="6" fill="white" font-size="17" text-anchor="middle">'+w+'</text></g>'
   }).join('')+
   Object.keys(nodes).map(id=>{
    const label=[cars.find(c=>c[1]===id)?.[0],hospitals.find(h=>h[2]===id)?.[0]].filter(Boolean).join(' · ')
    const tint=from===id?'#f4f8ff':car&&id===dest?'#ffc797':car&&car[1]===id?'#75ead4':'#9fb4ce'
    return '<g transform="translate('+pos(id)+')"><circle r="19" fill="'+tint+'"/><text font-size="20" font-weight="750" text-anchor="middle" y="7">'+id+'</text><text y="'+(id==='G'||id==='F'||id==='E'?43:-27)+'" fill="'+tint+'" font-size="18" text-anchor="middle">'+label+'</text></g>'
   }).join('')
  const result=root.querySelector('.status')
  if(!car){result.textContent='All vehicles are busy. Mark one idle to dispatch it.';return}
  const pick=distance[car[1]],drop=distance[dest]
  result.innerHTML='<b>'+car[0]+' → '+hospital[1]+' · '+(pick+drop)+' min</b><br><span class="good">Pickup '+first.join(' → ')+' · '+pick+' min</span><br><span class="warm">Transfer '+second.join(' → ')+' · '+drop+' min</span>'
 }
 buttons.forEach((b,i)=>b.onclick=()=>{
  const idle=b.getAttribute('aria-pressed')!=='true'
  b.setAttribute('aria-pressed',idle)
  b.textContent=cars[i][0]+(idle?' idle':' busy')
  draw()
 })
 incident.onchange=service.onchange=draw
 draw()
}

export function network(root,signal){
 const groups=['Data centre','Shops 1–6','Shops 7–12','CCTV','Guest Wi-Fi','Internet']
 const options=groups.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')
 root.innerHTML=`<p>Try the mall’s guest Wi-Fi and CCTV isolation rules. This local simulation never sends traffic to a real network.</p>
 <div class="pair"><label>From<select>${options}</select></label><label>To<select>${options}</select></label></div>
 <div class="scene"><svg viewBox="0 0 510 156" class="diagram" role="img" aria-label="Packet through the mall router"></svg></div>
 <div class="status" role="status">Send a packet to check this path.</div><button class="prime">Send packet</button>`
 const [src,dst]=root.querySelectorAll('select'), svg=root.querySelector('svg'), status=root.querySelector('.status')
 src.value=4;dst.value=0
 let timer
 const button=root.querySelector('button')
 function route(send){
  clearTimeout(timer)
  const a=+src.value,b=+dst.value
  const denied=(a===4&&b!==5&&b!==4)||(b===4&&a!==5&&a!==4)||(a===3&&b===5)||(a===5&&b===3)
  const local=a===b
  const text=denied?(a===4||b===4?'Guests are isolated from internal networks.':'CCTV has no internet access.'):(local?'Both endpoints are on the same segment.':'This path passes the two example rules.')
  const labels=[groups[a],local?'Same segment':'Policy check',groups[b]]
  const names=[a,null,b].map(i=>i===null?'':i===5?'External':'VLAN '+10*(i+1))
  svg.innerHTML='<path d="M78 66H432" stroke="#384c66" stroke-width="5" stroke-dasharray="7 5"/>'+labels.map((label,i)=>'<g transform="translate('+(78+177*i)+' 66)"><rect x="-70" y="-31" width="140" height="62" rx="13" fill="#192940" stroke="#6894b9"/><text font-size="18" fill="#edf5ff" y="6" text-anchor="middle">'+label+'</text><text font-size="17" fill="#adc8e3" y="65" text-anchor="middle">'+names[i]+'</text></g>').join('')
  if(!send){status.className='status';status.textContent='Send a packet to check this path.';return}
  function finish(){
    status.textContent=(denied?'Blocked. ':'Delivered. ')+text
    status.className='status '+(denied?'warm':'good')
  }
  const stop=denied?255:432
  const motion=!matchMedia('(prefers-reduced-motion:reduce)').matches
  svg.insertAdjacentHTML('beforeend','<circle cx="'+stop+'" cy="25" r="9" fill="'+(denied?'#ffc597':'#65f1cd')+'">'+(motion?'<animate attributeName="cx" dur=".65s" from="78" to="'+stop+'"/>':'')+'</circle>')
  status.textContent='Checking route…'
  if(motion)timer=setTimeout(finish,650);else finish()
 }
 src.onchange=dst.onchange=()=>route(false)
 button.onclick=()=>route(true)
 signal.addEventListener('abort',()=>clearTimeout(timer))
 route(false)
}
