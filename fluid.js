// Stable grid fluid. Pointer impulses, semi-Lagrangian advection and
// pressure projection supply a flow field shared by the glass and motes.
import {DataTexture,LinearFilter,RGBAFormat} from './assets/three.js?v=2'
export function fluid(){
 const N=56,L=N*N, field=()=>new Float32Array(L)
 let u=field(),v=field(),x=field(),y=field(),p=field(),q=field(),div=field()
 const bytes=new Uint8Array(4*L),tex=new DataTexture(bytes,N,N,RGBAFormat)
 tex.magFilter=tex.minFilter=LinearFilter
 let last,remaining=1
 function move(x,y){
   let a=N*x,b=N*(1-y)
   remaining=64
   if(last) for(let i=0;i<L;i++){
     let w=.7*Math.exp(-((i%N-a)**2+(Math.floor(i/N)-b)**2)/19)
     u[i]+=w*Math.max(-2,Math.min(2,a-last[0]))
     v[i]+=w*Math.max(-2,Math.min(2,b-last[1]))
   }
   last=[a,b]
 }
 function step(){
  if(remaining<=0)return
  remaining--
  for(let i=N;i<L-N;i++){
    let a=Math.max(.01,Math.min(N-1.01,i%N-u[i])),b=Math.max(.01,Math.min(N-1.01,Math.floor(i/N)-v[i]))
    let k=Math.floor(a)+N*Math.floor(b),s=a%1,t=b%1
    const interp=f=>((1-t)*(f[k]*(1-s)+f[k+1]*s)+t*(f[k+N]*(1-s)+f[k+N+1]*s))*.946
    x[i]=interp(u);y[i]=interp(v)
  }
  for(let i=N;i<L-N;i++)div[i]=.5*(x[i+1]-x[i-1]+y[i+N]-y[i-N])
  p.fill(0)
  for(let r=0;r<9;r++){
   for(let i=N;i<L-N;i++) q[i]=(p[i+1]+p[i-1]+p[i+N]+p[i-N]-div[i])*.25
   ;[p,q]=[q,p]
  }
  for(let i=N;i<L-N;i++){
    u[i]=x[i]-.5*(p[i+1]-p[i-1]);v[i]=y[i]-.5*(p[i+N]-p[i-N])
    bytes[4*i]=Math.min(255,Math.max(0,128+105*u[i]))
    bytes[4*i+1]=Math.min(255,Math.max(0,128+105*v[i]))
  }
  tex.needsUpdate=true
 }
 return {tex,step,move}
}
