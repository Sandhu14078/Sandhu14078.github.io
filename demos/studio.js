// All inputs and transactions are local to the current demo.
export function atm(root){
  let balance=10000,mode='Withdraw'
  root.innerHTML='<p>Try the transaction rules from the 8086 simulator. This practice account resets when you leave. No PIN or bank details needed.</p>'+
    '<div class="scene terminal"><span class="eyebrow">Available balance · PKR</span><output class="meter"></output><code></code></div>'+
    '<div class="tabs"><button aria-pressed="true">Withdraw</button><button aria-pressed="false">Deposit</button></div>'+
    '<form class="row"><input aria-label="Amount in PKR" inputmode="numeric" autocomplete="off" maxlength="8" value="1500"><button class="fit prime">Withdraw</button></form>'+
    '<div class="status" role="status">Cash is dispensed in multiples of PKR 100. Try 250 to test the check.</div><div class="ledger"></div>'
  const status=root.querySelector('.status'),input=root.querySelector('input')
  const fmt=n=>n.toLocaleString('en-US')
  function draw(){
    root.querySelector('output').textContent=fmt(balance)
    root.querySelector('code').textContent='16-bit word   '+balance.toString(2).padStart(16,'0').match(/.{4}/g).join(' ')
  }
  const tabs=root.querySelectorAll('.tabs button')
  tabs.forEach(b=>b.onclick=()=>{
    mode=b.textContent
    tabs.forEach(t=>t.setAttribute('aria-pressed',b===t))
    root.querySelector('.prime').textContent=mode
    status.textContent=mode==='Deposit'?'The 16-bit balance cannot exceed PKR 65,535.':'Withdraw in multiples of PKR 100.'
  })
  root.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    const raw=input.value.trim(),amount=Number(raw),out=mode==='Withdraw'
    if(!/^\d{1,5}$/.test(raw)||!amount||amount>65535){status.textContent='Enter a whole amount from 1 to 65,535.';return}
    if(out&&amount%100){status.textContent='Declined. Select a multiple of PKR 100.';return}
    const next=balance+(out?-amount:amount)
    if(next<0||next>65535){
      status.textContent=next<0?'Declined. Insufficient balance.':'Declined. This deposit would overflow the 16-bit balance.'
      return
    }
    balance=next;draw()
    const entry=document.createElement('div')
    entry.textContent=(out?'Withdrawal −':'Deposit +')+fmt(amount)+'   →   '+fmt(balance)
    const list=root.querySelector('.ledger')
    list.prepend(entry)
    if(list.children.length>3)list.lastChild.remove()
    status.textContent=(out?'Withdrawal':'Deposit')+' approved. Balance updated.'
  }
  draw()
}

export function work(root){
  root.innerHTML='<p>Draft a startup listing and preview how its title and description could look in search. This local example does not publish anything or query a search engine.</p>'+
   '<label>Startup name<input maxlength="80" value="LaunchVoid" autocomplete="off"></label>'+
   '<label>Short description<textarea rows="3" maxlength="250">Help founders list their startup, review search visibility and see where their visitors come from.</textarea></label>'+
   '<div class="note"></div><div class="scene listing"><span class="eyebrow">Listing preview</span><div class="slug"></div><strong></strong><p></p></div>'
  const name=root.querySelector('input'),summary=root.querySelector('textarea')
  function draw(){
    const title=name.value.trim(),text=summary.value.trim()
    const slug=title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
    root.querySelector('.slug').textContent='launchvoid.com / '+(slug||'your-startup')
    root.querySelector('strong').textContent=(title||'Your startup')+' · LaunchVoid'
    root.querySelector('.listing p').textContent=text.length>155?text.slice(0,154)+'…':text||'Add a short description.'
    root.querySelector('.note').textContent=text.length+' characters'+(text.length>155?' · This preview trims the description at 155.':'')
  }
  name.oninput=summary.oninput=draw;draw()
}

export function branch(root){
  const actions=['Create branch','Commit change','Open pull request','Merge pull request']
  const tips=['Start a separate branch for your edit.','Change the headline and commit it to your branch.','Review the change before opening a pull request.','The pull request is ready. Merge it into main.','Merged. The headline on main now matches your branch.']
  const before='My study notes'
  let stage=0
  root.innerHTML='<p>Try the GitHub Skills workflow on a local example. No sign-in, Git commands or changes to a real repository.</p>'+
   '<div class="scene"><svg class="diagram commits" viewBox="0 0 500 148" role="img" aria-label="Commit graph"></svg></div>'+
   '<label>README heading<input maxlength="56" value="My algorithm study notes" disabled></label>'+
   '<div class="diff"><div></div><div></div></div><div role="status" class="status"></div><button class="prime"></button>'
  const go=root.querySelector('button'),input=root.querySelector('input')
  function draw(){
    const points=[[105,35],[185,108],[285,108],[375,108],[452,35]]
    const svg=root.querySelector('svg')
    svg.innerHTML='<text x="12" y="41" fill="white" font-size="18">main</text><text x="12" y="114" fill="#b7d7ff" font-size="18">edit</text><path d="M94 35H460" stroke="#415d77" stroke-width="3"/><polyline points="'+points.slice(0,stage+1).join(' ')+'" fill="none" stroke="#76e9cb" stroke-width="4"/>'+points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="10" fill="'+(i>stage?'#2d4259':i===stage?'#f7e2ad':'#75e6de')+'"/>').join('')
    input.disabled=stage!==1
    root.querySelector('.diff div').textContent=stage===4?'main   '+input.value:stage===0?'main   '+before:'−  '+before
    root.querySelector('.diff div:last-child').textContent=stage>0&&stage<4?'+  '+input.value:''
    root.querySelector('.status').textContent=tips[stage]
    go.disabled=stage===4||(stage===1&&(!input.value.trim()||input.value.trim()===before))
    go.textContent=actions[stage]||'Merged'
  }
  input.oninput=draw
  go.onclick=()=>{if(stage<4){stage++;draw()}}
  draw()
}

class Track {
  constructor(name,pitch){this.name=name;this.pitch=pitch;this.next=this.prev=this}
  insert(track){
    track.prev=this;track.next=this.next
    this.next.prev=track;this.next=track
    return track
  }
  remove(){
    this.prev.next=this.next
    this.next.prev=this.prev
    return this.next
  }
}
export function music(root,signal){
  const first=new Track('First light',220)
  first.insert(new Track('Orbit',293.66)).insert(new Track('After hours',174.61))
  let current=first,count=3,ctx,timer,beat=0
  root.innerHTML='<p>Follow a circular playlist. Go back from the first track or insert one in the middle. Each track plays an original synthesized loop.</p>'+
    '<div class="scene deck"><div class="disc" aria-hidden="true"></div><div class="eyebrow">Now selected</div><strong></strong><div class="note"></div></div>'+
    '<div class="row"><button>Previous</button><button class="prime">Play</button><button>Next</button></div>'+
    '<form class="row"><input placeholder="New track name" aria-label="New track name" maxlength="25" autocomplete="off"><button class="fit">Insert after</button></form>'+
    '<div class="row"><span class="note" role="status"></span><button class="fit">Remove track</button></div>'
  const [prev,play,next,insert,remove]=root.querySelectorAll('button'),input=root.querySelector('input')
  function draw(){
    root.querySelector('.deck strong').textContent=current.name
    root.querySelector('.deck .note').textContent='← '+current.prev.name+'   /   '+current.next.name+' →'
    root.querySelector('[role=status]').textContent=count+' linked tracks'
    remove.disabled=count===1;insert.disabled=count>=12
    root.querySelector('.disc').style.setProperty('--hue',Math.round(current.pitch)+'deg')
    beat=0
  }
  function tone(){
    const osc=ctx.createOscillator(),volume=ctx.createGain(),t=ctx.currentTime
    osc.frequency.value=current.pitch*2**([0,7,12,3,7,10,5,7][beat++%8]/12)
    volume.gain.setValueAtTime(0,t);volume.gain.linearRampToValueAtTime(.075,t+.022)
    volume.gain.exponentialRampToValueAtTime(.0001,t+.36)
    osc.connect(volume).connect(ctx.destination);osc.start(t);osc.stop(t+.37)
  }
  function stop(){
    clearInterval(timer);timer=null
    play.textContent='Play'
    root.querySelector('.disc')?.classList.remove('playing')
    if(ctx){ctx.close().catch(()=>{});ctx=null}
  }
  play.onclick=async()=>{
    if(ctx){stop();return}
    try{
      const active=new AudioContext()
      ctx=active
      await active.resume()
      if(signal.aborted||ctx!==active)return
      tone();timer=setInterval(tone,320)
      play.textContent='Pause';root.querySelector('.disc').classList.add('playing')
    }catch{
      stop();root.querySelector('[role=status]').textContent='Audio unavailable. Browsing still works.'
    }
  }
  prev.onclick=()=>{current=current.prev;draw()}
  next.onclick=()=>{current=current.next;draw()}
  root.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    if(!input.value.trim()){root.querySelector('[role=status]').textContent='Enter a track name first.';return}
    if(count>=12)return
    current=current.insert(new Track(input.value.trim(),[196,246.94,329.63,261.63,349.23][count%5]))
    input.value='';count++;draw()
  }
  remove.onclick=()=>{if(count>1){current=current.remove();count--;draw()}}
  signal.addEventListener('abort',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},{signal})
  draw()
}
