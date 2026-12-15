const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
export function winner(cells){
 for(const [a,b,c] of lines){
  if(cells[a]&&cells[a]!=='='&&cells[a]===cells[b]&&cells[b]===cells[c])return cells[a]
 }
 return cells.every(Boolean)?'=':''
}
export function initial(){
 return {cells:Array(81).fill(''),owners:Array(9).fill(''),turn:'X',target:-1,end:''}
}
export function moves(state){
 if(state.end)return []
 const result=[]
 for(let i=0;i<81;i++){
  const board=Math.floor(i/9)
  if(!state.cells[i]&&!state.owners[board]&&(state.target<0||state.target===board))result.push(i)
 }
 return result
}
export function move(state,i){
 const board=Math.floor(i/9),start=board*9
 const cells=state.cells.slice(),owners=state.owners.slice()
 cells[i]=state.turn
 owners[board]=winner(cells.slice(start,start+9))
 return {cells,owners,target:owners[i%9]?-1:i%9,turn:state.turn==='X'?'O':'X',end:winner(owners),last:i}
}
function weight(cells){
 let score=0
 for(const line of lines){
  let x=0,o=0
  for(const i of line){
   if(cells[i]==='='){x=o=1;break}
   if(cells[i]==='X')x++
   if(cells[i]==='O')o++
  }
  if(!x)score+=[0,1,7,25][o]
  if(!o)score-=[0,1,7,25][x]
 }
 return score
}
function value(state){
 if(state.end)return {X:-100000,O:100000,'=':0}[state.end]
 let score=weight(state.owners)*85
 for(let b=0;b<9;b++){
  if(!state.owners[b])score+=weight(state.cells.slice(b*9,b*9+9))
 }
 return score
}
function minimax(state,depth,alpha,beta){
 if(!depth||state.end)return value(state)
 const maximizing=state.turn==='O'
 let best=maximizing?-Infinity:Infinity
 for(const i of moves(state)){
  const score=minimax(move(state,i),depth-1,alpha,beta)
  if(maximizing){best=Math.max(best,score);alpha=Math.max(alpha,best)}
  else{best=Math.min(best,score);beta=Math.min(beta,best)}
  if(beta<=alpha)break
 }
 return best
}
export function choose(state){
 let best=-Infinity,selected
 for(const i of moves(state)){
  const val=minimax(move(state,i),2,best,Infinity)
  if(val>best){selected=i;best=val}
 }
 return selected
}

export function board(root,signal){
 root.innerHTML='<p>Play X against the computer. Each square sends your opponent to the matching small board. Win three boards in a row.</p>'+
 '<div class="nine"></div><div class="row"><span role="status"></span><button class="fit">Undo turn</button></div>'
 const arena=root.querySelector('.nine'),status=root.querySelector('[role=status]'),undo=root.querySelector('.fit')
 let state=initial(),timer
 const history=[]
 const boards=state.owners.map((_,b)=>{
  const field=document.createElement('div')
  arena.append(field)
  const claim=document.createElement('span')
  field.append(claim)
  const cells=Array.from({length:9},(_,j)=>{
   const btn=document.createElement('button')
   const i=b*9+j
   btn.onclick=()=>{
    if(state.turn!=='X'||!moves(state).includes(i))return
    history.push(state)
    state=move(state,i);draw()
    if(!state.end)timer=setTimeout(()=>{
     if(signal.aborted)return
     state=move(state,choose(state));draw()
    },310)
   }
   field.append(btn)
   return btn
  })
  return {field,cells,claim}
 })
 function draw(){
  const allowed=new Set(moves(state))
  boards.forEach(({field,cells,claim},b)=>{
   const owner=state.owners[b]
   claim.hidden=!owner
   claim.textContent=owner==='='?'Draw':owner
   claim.dataset.symbol=owner
   field.classList.toggle('focus-board',!owner&&!state.end&&state.target===b)
   cells.forEach((button,j)=>{
    const index=b*9+j,mark=state.cells[index]
    button.disabled=state.turn!=='X'||!allowed.has(index)
    button.textContent=mark
    button.dataset.symbol=mark
    button.classList.toggle('latest',index===state.last)
    button.setAttribute('aria-label','Board '+(b+1)+', square '+(j+1)+(mark?', '+mark:''))
   })
  })
  status.textContent=state.end?(state.end==='='?'Draw.':state.end+' wins the match.'):state.turn==='O'?'Computer thinking…':state.target<0?'Your turn · choose any open board':'Your turn · board '+(state.target+1)+' is highlighted'
  undo.disabled=!history.length
 }
 undo.onclick=()=>{clearTimeout(timer);state=history.pop();draw()}
 signal.addEventListener('abort',()=>clearTimeout(timer))
 draw()
}

// Lightfall is a separate, turn-based puzzle. The first two placements teach
// the landing preview and rotation, without a timer or automatic drops.
const pieces=[
 [[0,0],[1,0]],[[0,0],[0,1],[1,1]],[[0,0],[1,0],[2,0]],[[0,0]],
 [[0,0],[1,0],[1,1]],[[0,0],[1,0]],[[0,0],[0,1],[1,1]],[[0,0],[1,0],[2,0]]
]
export function blocks(root,signal){
 root.innerHTML='<p>Clear four bands in eight drops. The outlines show where the next piece will land. Tap a column to aim, or use the arrows and Space.</p>'+
 '<div class="drop-area"><div class="well" role="group" aria-label="Puzzle board"></div><div class="game-stats"><span class="eyebrow">Bands cleared</span><strong></strong><span class="eyebrow">Drops left</span><strong></strong><span class="eyebrow">Next</span><div class="next-piece"></div></div></div>'+
 '<div class="tabs"><button aria-label="Move left">←</button><button>Rotate</button><button aria-label="Move right">→</button><button class="prime">Drop</button></div>'+
 '<div class="row"><span class="note" role="status"></span><button class="fit">Undo</button></div>'
 const width=7,height=8
 let rows=['.......','.......','.......','.......','##....#','##....#','##..###','##..###'].map(s=>s.split(''))
 let index=0,count=0,x=2,piece=pieces[0],done=false
 const stack=[]
 const [left,rotate,right,drop,undo]=root.querySelectorAll('button')
 const status=root.querySelector('[role=status]'),well=root.querySelector('.well')
 const dimensions=()=>Math.max(...piece.map(p=>p[0]))+1
 function landing(){
  let y=0
  const free=r=>piece.every(([a,b])=>r+b<height&&rows[r+b][x+a]==='.')
  if(!free(0))return -1
  while(free(y+1))y++
  return y
 }
 function draw(){
  const y=landing()
  done=count>=4||index===pieces.length
  const preview=done||y<0?[]:piece.map(([a,b])=>(y+b)*width+x+a)
  well.innerHTML=rows.flat().map((v,i)=>'<i class="'+(v==='.'?preview.includes(i)?'target':'':v==='#'?'solid':'lit')+'"></i>').join('')
  const stats=root.querySelectorAll('.game-stats strong')
  stats[0].textContent=count+' / 4';stats[1].textContent=pieces.length-index
  root.querySelector('.next-piece').innerHTML=(pieces[index+1]||[]).map(([a,b])=>'<i style="grid-area:'+(b+1)+' / '+(a+1)+'"></i>').join('')
  status.textContent=count>=4?'Solved in '+index+' drops!':done?'Out of drops. Undo or reset.':y<0?'Blocked. Move or rotate.':'Landing in column '+(x+1)
  left.disabled=done||x===0;right.disabled=done||x+dimensions()===width
  rotate.disabled=done||piece.length===1;drop.disabled=done||y<0;undo.disabled=!stack.length
 }
 function aim(to){if(!done){x=Math.max(0,Math.min(width-dimensions(),to));draw()}}
 well.onclick=e=>{
  const r=well.getBoundingClientRect()
  aim(Math.floor((e.clientX-r.left)*width/r.width))
 }
 left.onclick=()=>aim(x-1);right.onclick=()=>aim(x+1)
 rotate.onclick=()=>{
  const maxY=Math.max(...piece.map(p=>p[1]))
  piece=piece.map(([a,b])=>[maxY-b,a]);aim(x)
 }
 drop.onclick=()=>{
  const y=landing()
  if(done||y<0)return
  stack.push({rows:rows.map(r=>r.slice()),count,x,index,piece})
  for(const [a,b] of piece)rows[y+b][x+a]='*'
  rows=rows.filter(row=>row.includes('.'))
  count+=height-rows.length
  while(rows.length<height)rows.unshift(Array(width).fill('.'))
  index++;piece=pieces[index]||pieces[0];x=2
  draw()
 }
 undo.onclick=()=>{({rows,count,x,index,piece}=stack.pop());draw()}
 document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  const action={ArrowLeft:left,ArrowRight:right,ArrowUp:rotate,ArrowDown:drop,Space:drop}[e.code]
  if(!action||e.code==='Space'&&e.target.matches('button')&&e.target!==document.getElementById('lab-close'))return
  e.preventDefault();if(!e.repeat||action!==drop)action.click()
 },{signal})
 draw()
}
