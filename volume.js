// All surfaces share the same signed distance lattice. Positive means inside.
// The polygonizer only runs when a transition changes the field.
import {MarchingCubes} from './assets/three.js?v=2'
const {sin,cos,sqrt,min,max,abs}=Math
let N,L,unit,half
const volume=()=>new Float32Array(N*L).fill(-.85)

function tube(point,radius){
 const field=volume()
 const points=Array.from({length:360},(_,i)=>point(i*Math.PI/180))
 const box=[0,1,2].map(i=>points.map(p=>p[i]))
 const center=box.map(a=>(min(...a)+max(...a))/2)
 const scale=3.35/(max(...box.slice(0,2).map(a=>max(...a)-min(...a)))+2*radius)
 const r=radius*scale/unit, reach=r+.85/unit
 // Rasterize spheres along a closed curve. Compute square roots only once.
 field.fill(reach*reach)
 for(let p of points){
  const [a,b,c]=p.map((v,i)=>half+(v-center[i])*scale/unit)
  for(let z=max(0,Math.ceil(c-reach));z<=min(N-1,c+reach);z++){
   const dz=(z-c)**2
   for(let y=max(0,Math.ceil(b-reach));y<=min(N-1,b+reach);y++){
    const yz=dz+(y-b)**2
    if(yz>=reach*reach)continue
    const start=z*L+y*N
    for(let x=max(0,Math.ceil(a-reach));x<=min(N-1,a+reach);x++){
     const d=yz+(x-a)**2
     if(d<field[start+x])field[start+x]=d
    }
   }
  }
 }
 for(let i=0;i<field.length;i++)field[i]=(r-sqrt(field[i]))*unit
 return field
}
function logo(paths){
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):document.createElement('canvas'),k=4
 canvas.width=canvas.height=N*k
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.translate((half+.5)*k,(half+.5)*k)
 ctx.scale(k*3.35/(24*unit),-k*3.35/(24*unit));ctx.translate(-12,-12)
 for(const path of paths)ctx.fill(new Path2D(path))
 const pixels=ctx.getImageData(0,0,N*k,N*k).data
 const d=new Float32Array(L),field=volume()
 // Subpixel coverage and two chamfer passes provide a rounded, extruded edge.
 for(let i=0;i<L;i++){
  let n=0
  for(let a=0;a<k;a++)for(let b=0;b<k;b++)
   n+=pixels[4*((Math.floor(i/N)*k+a)*N*k+(i%N*k+b))+3]
  d[i]=n/(255*k*k)-.5
 }
 for(let s of [1,-1]){
  for(let j=N+1;j<L-N-1;j++){
   const i=s===1?j:L-1-j
   if(abs(d[i])<.5)continue
   const sign=Math.sign(d[i])
   let best=25
   for(let delta of [1,N,N-1,N+1]){
    const h=d[i-s*delta]*sign
    best=min(best,h<0?.5:h+(delta===1||delta===N?1:1.414))
   }
   d[i]=best*sign
  }
 }
 // Smooth the signed distances without closing the counters in small logos.
 for(let stride of [1,N]){
  const temp=d.slice()
  for(let i=N;i<L-N;i++)d[i]=.54*temp[i]+.23*(temp[i-stride]+temp[i+stride])
 }
 for(let z=0;z<N;z++)for(let i=0;i<L;i++){
  const side=d[i]*unit+.013,cap=.19-abs(z-half)*unit
  field[z*L+i]=min(side,cap)-.025*max(0,1-abs(side-cap)/.1)**2
 }
 return field
}
// Sculpt in the same coordinate space as the hero and toolkit. Limit sampling
// to the neighborhood of each solid, keeping a halo for the liquid blend.
function sculpture(name){
 const field=volume()
 function stamp(x,y,z,w,h,d,distance){
  const lo=(v,r)=>max(1,Math.floor(half+(v-r-.47)/unit))
  const hi=(v,r)=>min(N-2,Math.ceil(half+(v+r+.47)/unit))
  const x0=lo(x,w),x1=hi(x,w),y0=lo(y,h),y1=hi(y,h),z0=lo(z,d),z1=hi(z,d)
  for(let k=z0;k<=z1;k++){
   const c=(k-half)*unit-z
   for(let j=y0;j<=y1;j++){
    const b=(j-half)*unit-y,base=k*L+j*N
    for(let i=x0;i<=x1;i++){
     const index=base+i,v=distance((i-half)*unit-x,b,c)
     if(v>field[index])field[index]=v
    }
   }
  }
 }
 function box(x,y,z,w,h,d,r=.08){
  w/=2;h/=2;d/=2;r=min(r,w,h,d)
  stamp(x,y,z,w,h,d,(a,b,c)=>{
   a=abs(a)-w+r;b=abs(b)-h+r;c=abs(c)-d+r
   return r-sqrt(max(0,a)**2+max(0,b)**2+max(0,c)**2)-min(0,max(a,b,c))
  })
 }
 function orb(x,y,z,r,ry=r,rz=r){
  stamp(x,y,z,r,ry,rz,(a,b,c)=>(1-sqrt((a/r)**2+(b/ry)**2+(c/rz)**2))*min(r,ry,rz))
 }
 function ring(x,y,z,R,r){
  stamp(x,y,z,R+r,R+r,r,(a,b,c)=>r-sqrt((sqrt(a*a+b*b)-R)**2+c*c))
 }
 function stroke(points,r,z=0){
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y
   const l=dx*dx+dy*dy
   stamp(x+dx/2,y+dy/2,z,abs(dx)/2+r,abs(dy)/2+r,r,(a,b,c)=>{
    const t=min(.5,max(-.5,(a*dx+b*dy)/l))
    return r-sqrt((a-t*dx)**2+(b-t*dy)**2+c*c)
   })
  }
 }
 const models={
  launch(){
   // Diagonal rocket with swept fins, open porthole and exhaust.
   stamp(0,0,0,1.78,1.78,.64,(x,y,z)=>{
    const u=(x+y)*.707107,v=(x-y)*.707107
    const body=min(.64-.16*(u-.13)**2-sqrt(v*v+z*z),2.05-u,u+.72)
    const port=sqrt((u-.64)**2+v*v)-.285
    const fin=min(-.08-u,1.17+u,abs(v)-.23,1.16-abs(v),.16-abs(z),.31-u-abs(v),abs(v)-.68+(.99+u)*1.65)
    const nozzle=min(-.83-u,1.04+u,.39-sqrt(v*v+z*z))
    const jet=min(-1.2-u,2.02+u,.34*(2.02+u)-sqrt(v*v+z*z))
    return max(min(body,port),fin,nozzle,jet)
   })
  },
  coupe(){
   // Round the sill, hood and shoulders. Leave the side glazing open so that
   // the roof pillars and the wheel wells remain visible from either side.
   const arch=(x,y)=>Math.hypot(Math.abs(x)-1.07,y+.48)
   stamp(0,0,0,1.87,1,.82,(x,y,z)=>{
    const a=Math.abs(x),w=Math.abs(z)
    const upper=.142-.077*(x/1.65)**2-.43*Math.max(0,x-1.39)**2
    const hull=Math.min(upper-y,y+.545,1.8-a-.68*(y+.27)**2,.707-w-.12*a*a/3)
    const outer=Math.min(y-.04,.76-y-.14*(x+.16)**2,1.1-1.08*y-x,1.57+x-1.18*y,.65-w-.135*y)
    const window=Math.min(.631-y-.14*(x+.16)**2,y-.167,.867-1.065*y-x,1.34+x-1.18*y,Math.abs(x+.26)-.062)
    return Math.max(Math.min(hull,arch(x,y)-.433),Math.min(outer,-window))
   })
   for(const x of [-1.07,1.07])for(const side of [-1,1]){
    ring(x,-.48,.59*side,.254,.11)
    orb(x,-.48,.59*side,.092)
   }
   for(const side of [-1,1]){
    box(.035,-.46,.697*side,1.06,.10,.135,.05)
    orb(.45,.219,.69*side,.155,.079,.10)
    box(1.78,-.17,.39*side,.115,.12,.32,.048)
    box(-1.77,-.125,.405*side,.115,.105,.34,.045)
   }
  },
  maze(){
   const paths=[
    [[-1.5,1],[-1.5,-1.5],[1,-1.5]],[[1.5,-1],[1.5,1.5],[-1,1.5]],
    [[-1.5,.5],[-.5,.5],[-.5,1],[.5,1],[.5,1.5]],
    [[-1,-1.5],[-1,0],[0,0],[0,.5],[1,.5],[1,1]],
    [[-.5,-.5],[.5,-.5],[.5,0],[1.5,0]],[[0,-.5],[0,-1]],
    [[.5,-1],[1,-1],[1,-.5]]]
   paths.forEach(p=>stroke(p,.112))
   orb(-1.5,1.5,.03,.175);orb(1.5,-1.5,.03,.175)
  },
  dispatch(){
   ring(0,.51,0,1.03,.195)
   stroke([[-.84,-.09],[0,-1.46],[.84,-.09]],.195)
   box(0,.51,.04,1.12,.34,.36);box(0,.51,.04,.34,1.12,.36)
  },
  search(){
   ring(-.38,.38,0,1.07,.2)
   stroke([[.39,-.39],[1.46,-1.46]],.252)
   stroke([[-1,.43],[-.93,.67],[-.72,.9],[-.53,.97]],.082,.07)
  },
  glacier(){
   // Two triangular mountain ridges above a pair of rippling water lines.
   for(const [x,y,z,w,h] of [[-.43,.55,0,1.26,1.98],[.84,.28,.13,.92,1.41]]){
    stamp(x,y,z,w,h/2,.48,(a,b,c)=>min((w*(.5-b/h)-abs(a))*.72,b+h/2,.45-abs(c)-.16*b-.15*abs(a)))
   }
   for(const y of [-.85,-1.32])stamp(0,y,.12,1.56,.26,.23,(a,b,c)=>.129-sqrt((b-.097*sin(5*a))**2+c*c+max(0,abs(a)-1.49)**2))
  },
  music(){
   stroke([[-.96,-.93],[-.96,1.05],[1.12,1.47],[1.12,-.54]],.145)
   stroke([[-.96,.72],[1.12,1.14]],.19)
   orb(-1.29,-1,.02,.5,.39,.36);orb(.79,-.62,.02,.5,.39,.36)
  },
  network(){
   orb(0,0,0,.48)
   for(let i=0;i<6;i++){
    const x=1.38*cos(i*2*Math.PI/6),y=1.38*sin(i*2*Math.PI/6)
    stroke([[0,0],[x,y]],.085)
    box(x,y,0,.56,.56,.56,.125)
   }
  },
  atm(){
   box(0,.92,-.27,3.3,1.05,.63,.19)
   box(0,.68,.11,2.76,.31,.31,.14)
   box(0,-.36,.04,2.34,2.1,.19,.08)
   ring(0,-.49,.22,.47,.107)
   for(const x of [-.84,.84])orb(x,-.49,.2,.11)
   box(0,-1.22,.17,1.95,.095,.14,.045)
  },
  blocks(){
   for(const [x,y] of [[0,0],[1,0],[2,0],[3,0],[0,1],[1,1],[3,1],[3,2],[1,3],[2,3],[2,4]]){
    box((x-1.5)*.68,(y-2)*.68,0,.59,.59,.64,.1)
   }
  },
  board(){
   for(const x of [-.54,.54]){
    box(x,0,0,.145,3.18,.22);box(0,x,0,3.18,.145,.22)
   }
   for(const x of [-1.08,0,1.08]){
    for(const s of [-1,1])stroke([[x-.29,-x-s*.29],[x+.29,-x+s*.29]],.102,.04)
   }
   ring(-1.08,-1.08,0,.278,.102);ring(0,1.08,0,.278,.102);ring(1.08,0,0,.278,.102)
  },
  browser(){
   stroke([[-1.56,-1.22],[-1.56,1.22],[1.56,1.22],[1.56,-.4]],.106)
   stroke([[-1.56,.64],[1.56,.64]],.096)
   stroke([[-1.56,-1.22],[-.28,-1.22]],.106)
   for(const x of [-1.23,-.88,-.53])orb(x,.93,0,.087)
   stroke([[.01,.13],[.26,-1.19],[.59,-.85],[1.27,-1.51],[1.54,-1.24],[.87,-.58],[1.2,-.29],[.01,.13]],.109,.06)
  },
  snake(){
   stroke([[-1.45,-1.22],[.94,-1.22],[1.25,-.91],[1.25,-.36],[.94,-.05],[-1,-.05],[-1.3,.25],[-1.3,.85],[-.98,1.17],[.22,1.17]],.214)
   box(.36,1.17,0,.74,.65,.56,.18)
   orb(1.42,1.17,0,.23)
   for(const y of [.16,.63])box(-.39,y,0,.26,.26,.26,.06)
  },
  branch(){
   for(const [x,y] of [[-.83,1.29],[-.83,-1.29],[.93,.97]])ring(x,y,0,.313,.133)
   stroke([[-.83,-.97],[-.83,.97]],.153)
   stroke([[-.83,-.63],[-.29,-.09],[.46,-.09],[.93,.38],[.93,.64]],.153)
  }
 }
 models[name]()
 if(name==='coupe'){
  // Soften the intersections at the wheel arches and the window pillars
  // before computing surface normals. Retain the thin A-pillars on phones.
  const temp=new Float32Array(field.length)
  for(const stride of [1,N,L]){
   temp.set(field)
   for(let i=stride;i<field.length-stride;i++){
    field[i]=.54*temp[i]+.23*(temp[i-stride]+temp[i+stride])
   }
  }
 }
 return field
}

export function surfaces(paths,material,compact){
 N=compact?74:90;L=N*N;unit=4.5/N;half=N/2
 const mesh=new MarchingCubes(N,material,false,false,59000)
 mesh.frustumCulled=false;mesh.isolation=0
 // Keep memory independent of the number of projects.
 const cache=new Map()
 function get(name){
  if(name===-1)return snapshot
  let data=cache.get(name)
  if(!data){
   if(name==='knot')data=tube(t=>[sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.08*sin(3*t)],.74)
   else if(name==='wave')data=tube(t=>[2*cos(t),2*sin(t),1.25*sin(3*t)],.56)
   else if(name.startsWith('tool'))data=logo(paths[Number(name.slice(4))])
   else data=sculpture(name)
  }
  cache.delete(name);cache.set(name,data)
  if(cache.size>5)cache.delete(cache.keys().next().value)
  return data
 }
 let last='',snapshot
 function freeze(){snapshot=mesh.field.slice();return -1}
 function morph(a,b,p){
  const key=p===0?a:p===1?b:[a,b,p].join('/')
  if(last===key)return
  last=key
  const from=p===1?null:get(a),to=p===0?null:get(b)
  const f=mesh.field
  if(!p||p===1)f.set(p?to:from)
  else{
   // Maintain a liquid bridge between disconnected features as they merge.
   const bridge=4*p*(1-p)
   for(let i=0;i<f.length;i++){
    const x=from[i],y=to[i]
    f[i]=x+(y-x)*p+bridge*(.145+.29*abs(x-y))
   }
  }
  mesh.normal_cache.fill(0)
  mesh.update()
  for(const name of ['position','normal']){
   const attr=mesh.geometry.attributes[name]
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,mesh.count*3)
  }
 }
 return {mesh,morph,freeze}
}
