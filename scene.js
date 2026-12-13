import * as T from './assets/three.js'
import {fluid} from './fluid.js'
const V=T.Vector3,TAU=2*Math.PI,{sin,cos}=Math
function tube(fn,r){
 let data=[],faces=[],n=280,m=48
 for(let i=0;i<=n;i++){
  let u=TAU*i/n,p=fn(u),a=fn(u+.001).sub(fn(u-.001)).normalize()
  let b=new V(-a.y,a.x,0).normalize(),c=new V().crossVectors(a,b)
  for(let j=0;j<m;j++){
   let t=TAU*j/m,k=i*m+j,l=i*m+(j+1)%m
   data.push(...p.clone().addScaledVector(b,cos(t)*r).addScaledVector(c,sin(t)*r).toArray())
   if(i<n)faces.push(k,l,k+m,l,l+m,k+m)
  }
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.setIndex(faces);g.computeVertexNormals()
 return fit(g)
}
function fit(g){
 g.center();g.computeBoundingBox()
 let d=g.boundingBox.getSize(new V()),s=3.35/Math.max(d.x,d.y)
 return g.scale(s,s,s)
}
async function icon(file){
 let raw=await (await fetch('assets/icons/'+file+'.svg')).text()
 let svg=new T.SVGLoader().parse(raw)
 let shapes=svg.paths.flatMap(p=>p.toShapes())
 let g=new T.ExtrudeGeometry(shapes,{depth:2,bevelThickness:.35,bevelSize:.14,bevelSegments:4,curveSegments:8})
 return fit(g.rotateX(Math.PI))
}
const head=`
uniform float clock,blend,zoom,soft;
uniform vec2 offset,ratio;
uniform sampler2D flow;
vec3 wave(vec3 p){
 float t=clock;
 p+=soft*.056*sin(p.yzx*3.5+t)*cos(p.zxy*2.8-t*.68);
 return p;
}
vec4 project(vec3 p){
 vec4 h=projectionMatrix*modelViewMatrix*vec4(p,1.);
 h.xy=h.xy*ratio*zoom+h.w*offset;
 vec2 v=texture2D(flow,.5+.5*h.xy/h.w).rg-.502;
 h.xy+=v*.16*h.w*ratio;
 return h;
}`
const vert=head+`
varying vec3 P,S;
void main(){
 vec3 p=wave(position);
 vec3 n=normalize(normal);
 vec3 u=normalize(cross(n,abs(n.y)>.9?vec3(1,0,0):vec3(0,1,0)));
 vec3 v=cross(n,u);
 S=normalMatrix*normalize(cross(wave(position+u*.01)-p,wave(position+v*.01)-p));
 P=(modelViewMatrix*vec4(p,1.)).xyz;
 gl_Position=project(p);
}`
const frag=`
varying vec3 P,S;
uniform float blend,clock;
float line(float x,float w){return exp(-abs(x)/w);}
void main(){
 vec3 N=normalize(S)*(gl_FrontFacing?1.:-1.);
 vec3 V=normalize(-P),R=reflect(-V,N);
 float f=pow(1.-abs(dot(N,V)),2.);
 float a=R.y+.36*R.x+.18*sin(R.z*4.+clock*.35)+.15*sin(P.x*4.+P.y);
 float b=R.x-.42*R.z+.34*sin(P.y*3.+clock*.45);
 vec3 col=vec3(.026,.075,.18);
 col+=vec3(.04,.21,.49)*(.5+.5*cos(5.*a-1.));
 col+=vec3(.18,.12,.44)*smoothstep(.1,1.,-b);
 col+=vec3(.27,.60,.87)*line(a-.42,.24);
 col+=vec3(.92,1.,1.)*line(a-.55,.056);
 col+=vec3(.68,.92,1.)*line(a-.40,.012);
 col+=vec3(.52,.2,.85)*line(a+.7,.19);
 col+=vec3(.88,.76,1.)*line(a+.71,.035);
 col+=vec3(.26,.75,.96)*line(b-.76,.085);
 col+=vec3(.65,.93,1.)*line(b-.78,.016);
 col+=vec3(.28,.62,1.)*f+vec3(.76,1.,1.)*pow(f,6.);
 col*=.82+.18*cos(3.*P.z);
 gl_FragColor=vec4(col,1.-blend);
}`
const dots=head+`
attribute vec3 next,scatter;
uniform float progress,amount;
varying float opacity;
void main(){
 vec3 p=mix(position,next,progress);
 p=wave(p)+scatter*amount;
 float a=amount*2.+.15*sin(clock+p.y);
 p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
 gl_Position=project(p);
 gl_PointSize=(1.5+abs(scatter.x)*2.)*zoom;
 opacity=.35+scatter.z*.25;
}`
export async function create(tools){
 let canvas=document.querySelector('canvas')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.1,50),water=fluid()
 camera.position.z=6
 const forms=[
 tube(t=>new V(sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.08*sin(3*t)),.74),
 tube(t=>new V((2+.45*cos(5*t))*cos(t),(2+.45*cos(5*t))*sin(t),.9*sin(5*t)),.43),
 tube(t=>new V(1.8*sin(t)*(1+.48*cos(t)),2*cos(t),.45*sin(2*t)),.51),
 tube(t=>new V(2.3*cos(t),1.38*sin(2*t),.79*sin(t)),.48),
 null,tube(t=>new V(2*cos(t),2*sin(t),1.25*sin(3*t)),.56),
 ...await Promise.all(tools.map(t=>icon(t[0])))]
 let uni={clock:0,soft:1,zoom:1,blend:0,progress:0,amount:0,flow:water.tex,ratio:new T.Vector2(),offset:new T.Vector2()}
 const uniforms=Object.fromEntries(Object.entries(uni).map(([k,value])=>[k,{value}]))
 let glass=new T.Mesh(forms[0],new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,transparent:true,side:T.DoubleSide}))
 let count=innerWidth<760?4600:10500
 let cloud=new T.BufferGeometry(),scatter=[]
 for(let i=0;i<count;i++)scatter.push((Math.random()-.5)*3,(Math.random()-.5)*3,(Math.random()-.5)*2)
 cloud.setAttribute('scatter',new T.Float32BufferAttribute(scatter,3))
 let particles=new T.Points(cloud,new T.ShaderMaterial({uniforms,vertexShader:dots,fragmentShader:`
 varying float opacity;uniform float blend;
 void main(){float l=length(gl_PointCoord-.5);gl_FragColor=vec4(.51,.81,1.,opacity*blend*(1.-smoothstep(.12,.5,l)));}`,
 transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(glass,particles);particles.frustumCulled=glass.frustumCulled=false
 const samples=new Map()
 function sample(g){
  if(!samples.has(g)){
   let sampler=new T.MeshSurfaceSampler(new T.Mesh(g)).build(),data=[],v=new V()
   for(let i=0;i<count;i++){sampler.sample(v);data.push(v.x,v.y,v.z)}
   samples.set(g,new T.Float32BufferAttribute(data,3))
  }
  return samples.get(g)
 }
 function layout(){
  const w=innerWidth,h=innerHeight,mobile=w<=760
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));renderer.setSize(w,h,false)
  let size=mobile?Math.min(w*.78,h*.39):Math.min(w*.47,h*.84)
  uniforms.ratio.value.set(size/w,size/h)
  uniforms.offset.value.set(mobile?0:Math.min(.48,820/w),mobile?.45:0)
 }
 layout();addEventListener('resize',layout)
 let phase=0,tool=0,pause=false,prev=0,t=0,change=-10,old=0,raf
 function draw(now){
  raf=0
  if(!pause){
   t+=Math.min(.045,(now-prev)/1000);water.step()
  }
  if(pause&&prev===0)water.step();prev=now
  let f=pause?Math.round(phase):phase,i=Math.floor(f),j=Math.min(5,i+1)
  let a=i===4?6+tool:i,b=j===4?6+tool:j
  let p=Math.min(1,Math.max(0,(f-i-.16)/.68))
  if(!pause&&now-change<850&&Math.abs(f-4)<.14){a=6+old;b=6+tool;p=(now-change)/850}
  p=p*p*(3-2*p)
  let strength=sin(Math.PI*p),g=p<.5?a:b
  uniforms.progress.value=p;uniforms.clock.value=t;uniforms.soft.value=g>=6?.12:1
  uniforms.blend.value=Math.min(1,strength*1.85)
  uniforms.amount.value=strength;uniforms.zoom.value=1-.2*strength
  glass.geometry=forms[g];glass.visible=strength<.54;particles.visible=strength>.001
  if(particles.visible){cloud.setAttribute('position',sample(forms[a]));cloud.setAttribute('next',sample(forms[b]))}
  glass.rotation.set(.16*sin(t*.67),.36*sin(t*.54)+strength*.7,g===0?.28+t*.10:.1*sin(t*.71))
  particles.rotation.copy(glass.rotation)
  renderer.render(scene,camera)
  if(!pause)raf=requestAnimationFrame(draw)
 }
 return {update(f,id,stop){
  if(id!==tool){old=tool;change=performance.now();tool=id}
  phase=f;pause=stop;if(!raf)raf=requestAnimationFrame(draw)
 }}
}
