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
export function surfaces(paths,material,compact){
 N=compact?74:90;L=N*N;unit=4.5/N;half=N/2
 const mesh=new MarchingCubes(N,material,false,false,59000)
 mesh.frustumCulled=false;mesh.isolation=0
 const items=[
 tube(t=>[sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.08*sin(3*t)],.74),
 tube(t=>[(2+.45*cos(5*t))*cos(t),(2+.45*cos(5*t))*sin(t),.9*sin(5*t)],.43),
 tube(t=>[1.8*sin(t)*(1+.48*cos(t)),2*cos(t),.45*sin(2*t)],.51),
 tube(t=>[2.3*cos(t),1.38*sin(2*t),.79*sin(t)],.48),
 null,tube(t=>[2*cos(t),2*sin(t),1.25*sin(3*t)],.56),
 ...paths.map(logo)]
 let last='',snapshot
 function freeze(){snapshot=mesh.field.slice();return -1}
 function morph(a,b,p){
  const key=p===0?a:p===1?b:[a,b,p].join('/')
  if(last===key)return
  last=key
  const from=a<0?snapshot:items[a],to=items[b]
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
