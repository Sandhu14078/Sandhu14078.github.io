async function read(file, signal) {
  const response = await fetch(new URL(file + '.json', import.meta.url), {signal})
  if (!response.ok) throw Error('Could not load ' + file)
  return response.json()
}
const words = text => text.toLowerCase().match(/[a-z0-9]+/g) || []
const stops = new Set(words('a an and are at best for from in is of on or please the to with'))
function distance(a, b) {
  const row = Array.from({length:b.length + 1}, (_, j) => j)
  for (let i=1; i<=a.length; i++) {
    let last=row[0]
    row[0]=i
    for(let j=1; j<=b.length; j++){
      const prev=row[j]
      row[j]=Math.min(prev+1,row[j-1]+1,last+(a[i-1]!==b[j-1]))
      last=prev
    }
  }
  return row[b.length]
}

// Grove's index records a card at most once per word, even when the title
// and tags overlap. The max-heap breaks ties by ascending card ID.
export function indexCards(cards){
  const index=new Map()
  for(const card of cards){
    for(const term of new Set(words([card.Title,card.Category,card.Tags].join(' ')))){
      if(stops.has(term))continue
      if(!index.has(term))index.set(term,[])
      index.get(term).push(card)
    }
  }
  function correct(word){
    if(stops.has(word)||index.has(word)||word.length>32)return word
    const near=[]
    for(const [term,list] of index){
      if(Math.abs(term.length-word.length)>2)continue
      const d=distance(term,word)
      if(d<=2)near.push({term,d,n:list.length})
    }
    return near.sort((a,b)=>a.d-b.d||b.n-a.n||a.term.localeCompare(b.term))[0]?.term||word
  }
  function query(text){
    const tokens=words(text),matches=new Map()
    for(const term of new Set(tokens)){
      for(const card of index.get(term)||[]){
        if(!matches.has(card))matches.set(card,[])
        matches.get(card).push(term)
      }
    }
    const normal=tokens.join(' '),suggestion=tokens.map(correct).join(' ')
    const heap=[]
    const beats=(a,b)=>a.score>b.score||(a.score===b.score&&+a.card.ID<+b.card.ID)
    const swap=(a,b)=>{[heap[a],heap[b]]=[heap[b],heap[a]]}
    for(const [card,hits] of matches){
      const exact=words(card.Title).join(' ')===normal
      let i=heap.push({card,hits,exact,score:5*hits.length+(exact?10:0)})-1
      while(i&&beats(heap[i],heap[(i-1)>>1])){
        swap(i,(i-1)>>1);i=(i-1)>>1
      }
    }
    const results=[]
    while(heap.length){
      results.push(heap[0])
      const end=heap.pop()
      if(!heap.length)break
      heap[0]=end
      let i=0
      while(i*2+1<heap.length){
        let child=i*2+1
        if(heap[child+1]&&beats(heap[child+1],heap[child]))child++
        if(!beats(heap[child],heap[i]))break
        swap(i,child);i=child
      }
    }
    return {results,suggestion:suggestion!==normal?suggestion:''}
  }
  return query
}

export async function search(root,signal){
  const query=indexCards(await read('catalog',signal))
  if(signal.aborted)return
  root.innerHTML='<p>Search 100 study cards. Accept a spelling suggestion to see the results change, then pick a card to test yourself.</p>'+
  '<input type="search" aria-label="Search study cards" value="binary serch" maxlength="64" placeholder="Try graph, queue or binary search">'+
  '<div class="row"><button class="suggest"></button><span class="note" role="status"></span></div>'+
  '<div class="results"></div><div class="scene card"><strong></strong><div class="note"></div><p></p><details><summary>Show answer</summary><div></div></details></div>'
  const $=s=>root.querySelector(s),input=$('input'),list=$('.results')
  function show(match,b){
    $('.card').hidden=false
    for(const el of list.children)el.setAttribute('aria-pressed',el===b)
    $('.card strong').textContent=match.card.Title
    $('.card .note').textContent=match.hits.length+' matched × 5'+(match.exact?' + 10 for the exact title':'')+' = '+match.score+' points'
    $('.card p').textContent=match.card.Question
    $('details').open=false
    $('details div').textContent=match.card.Answer
  }
  function update(){
    const {results,suggestion}=query(input.value)
    $('.suggest').hidden=!suggestion
    $('.suggest').textContent='Try “'+suggestion+'”'
    $('.suggest').onclick=()=>{input.value=suggestion;update();input.focus()}
    $('[role=status]').textContent=results.length?results.length+(results.length===1?' match':' matches'):'Try a topic or keyword.'
    list.replaceChildren()
    $('.card').hidden=true
    for(const match of results){
      const b=document.createElement('button'),score=document.createElement('span')
      b.textContent=match.card.Title
      score.textContent=match.score+' pts'
      b.append(score);list.append(b)
      b.onclick=()=>show(match,b)
    }
    list.scrollTop=0
    if(results.length)show(results[0],list.firstChild)
  }
  input.oninput=update
  update()
}

export async function glacier(root,signal){
  const data=await read('lakes',signal)
  if(signal.aborted)return
  root.innerHTML='<p>Explore 12,240 records from the project dataset. Compare regions and survey years to see how the project’s scoring rules grouped the observations.</p>'+
  '<div class="pair"><label>Region<select></select></label><label>Survey year<select></select></label></div>'+
  '<div class="scene"><div class="reading"></div><div class="distribution"></div></div>'+
  '<div class="note">These are score bands assigned during data preparation. They are not measured flood events or a live warning. A lake may appear in several surveys.</div>'
  const [region,year]=root.querySelectorAll('select')
  region.add(new Option('All regions',''))
  for(const name of new Set(data.map(r=>r.region)))region.add(new Option(name,name))
  function draw(){
    const rows=data.filter(r=>(!region.value||r.region===region.value)&&(!year.value||r.year===+year.value))
    const n=rows.reduce((s,r)=>s+r.count,0),area=rows.reduce((s,r)=>s+r.area,0)
    root.querySelector('.reading').innerHTML='<span>Observations<strong>'+n.toLocaleString('en-US')+'</strong></span><span>Mean lake area<strong>'+(area/n).toFixed(3)+' km²</strong></span>'
    root.querySelector('.distribution').innerHTML=['Low','Medium','High'].map((label,i)=>{
      const count=rows.reduce((s,r)=>s+r.bands[i],0),pct=(100*count/n).toFixed(1)
      return '<div><span>'+label+'</span><strong>'+count.toLocaleString('en-US')+' · '+pct+'%</strong><div><i style="width:'+pct+'%"></i></div></div>'
    }).join('')
  }
  region.onchange=()=>{
    const prev=year.value
    year.replaceChildren(new Option('All years',''))
    const list=[...new Set(data.filter(r=>!region.value||region.value===r.region).map(r=>r.year))].sort()
    for(const y of list)year.add(new Option(y,y))
    if(list.includes(+prev))year.value=prev
    draw()
  }
  year.onchange=draw;region.onchange()
}

export function trace(active){
  const route=[[0,3]]
  for(let col=0;col<=52;col++){
    let y=route.at(-1)[1]
    if(col)route.push([col,y])
    const targets=active.filter(a=>a[0]===col).map(a=>a[1])
    if(!targets.length)continue
    const ends=[Math.min(...targets),Math.max(...targets)].sort((a,b)=>Math.abs(a-y)-Math.abs(b-y))
    for(const end of ends)while(y!==end){y+=Math.sign(end-y);route.push([col,y])}
  }
  return route
}
export async function snake(root,signal){
  const {active,end}=await read('calendar',signal)
  if(signal.aborted)return
  const route=trace(active), id=([x,y])=>x*7+y
  const days=new Map(active.map(a=>[id(a),a[2]]))
  root.innerHTML='<p>Replay the route across my public GitHub calendar. Each lit square is a day with contributions. Scrub the timeline to see how the path changes rows.</p>'+
    '<div class="scene"><svg viewBox="0 0 636 84" class="diagram" role="img" aria-label="Contribution calendar and snake"></svg></div>'+
    '<div class="reading"></div><input type="range" aria-label="Replay position" min="0" max="'+(route.length-1)+'" value="0">'+
    '<div class="row"><button class="prime">Play</button><button>Step</button><button>Jump to end</button></div>'+
    '<div class="note">Public activity snapshot through '+end+'. The profile animation refreshes separately.</div>'
  const [play,step,finish]=root.querySelectorAll('button'),range=root.querySelector('input')
  let timer
  function stop(){clearInterval(timer);timer=null;play.textContent='Play'}
  function draw(){
    const at=+range.value,seen=new Set(route.slice(0,at+1).map(id))
    const covered=[...days.keys()].filter(x=>seen.has(x)).length
    const tail=route.slice(Math.max(0,at-6),at+1).reverse().map(id)
    root.querySelector('svg').innerHTML=Array.from({length:371},(_,i)=>{
      const t=tail.indexOf(i)
      const fill=t===0?'white':t>0?'#b8a1ff':days.has(i)&&!seen.has(i)?'#59e5ce':'#22324b'
      return '<rect x="'+Math.floor(i/7)*12+'" y="'+(i%7)*12+'" width="10" height="10" rx="2" fill="'+fill+'"/>'
    }).join('')
    root.querySelector('.reading').innerHTML='<span>Active days visited<strong>'+covered+' / '+days.size+'</strong></span><span>Moves<strong>'+at+' / '+(route.length-1)+'</strong></span>'
    if(at===route.length-1)stop()
    step.disabled=finish.disabled=at===route.length-1
  }
  function next(){range.value=Number(range.value)+1;draw()}
  play.onclick=()=>{
    if(timer)return stop()
    if(+range.value===route.length-1)range.value=0
    play.textContent='Pause';timer=setInterval(next,115)
  }
  step.onclick=()=>{stop();next()}
  finish.onclick=()=>{stop();range.value=range.max;draw()}
  range.oninput=()=>{stop();draw()}
  signal.addEventListener('abort',stop)
  draw()
}
