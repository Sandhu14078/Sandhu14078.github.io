import * as T from './assets/three.js?v=2'
import {fluid} from './fluid.js?v=4'
import {surfaces} from './volume.js?v=7'
const {sin,cos,PI}=Math
const head=`
uniform float clock,blend,zoom,soft,chapter;
uniform vec2 offset,ratio;
uniform sampler2D flow;
vec3 wave(vec3 p){
 float t=clock;
 p+=soft*.056*sin(p.yzx*3.5+t)*cos(p.zxy*2.8-t*.68);
 float a=blend*(.52*p.y+.23*sin(3.*p.z+t)+.24*cos(p.x*3.+chapter*3.));
 p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
 p+=blend*.13*sin(p.yzx*3.+t)*sin(p.zxy*2.4-t*.9);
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
 vec3 source=position*2.25;vec3 p=wave(source);
 vec3 n=normalize(normal);
 vec3 u=normalize(cross(n,abs(n.y)>.9?vec3(1,0,0):vec3(0,1,0)));
 vec3 v=cross(n,u);
 S=normalMatrix*normalize(cross(wave(source+u*.01)-p,wave(source+v*.01)-p));
 P=(modelViewMatrix*vec4(p,1.)).xyz;
 gl_Position=project(p);
}`
const frag=`
varying vec3 P,S;
uniform float blend,clock,chapter;uniform vec3 tint;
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
 vec3 spectrum=mix(col,col.bgr,.34*(.5-.5*cos(chapter*1.6)));
 spectrum+=tint*(.32*line(b+.45*sin(a*4.+clock),.12)+.18*f);
 // The shifting dot screen belongs to the sculpture alone.
 float dots=1.-smoothstep(.19,.42,length(fract(gl_FragCoord.xy/5.)-.5));
 vec3 ice=mix(spectrum,vec3(dot(spectrum,vec3(.23,.59,.18))),.19);
 gl_FragColor=vec4(ice*(1.-.27*blend*dots),1.);
}`
const dots=head+`
attribute vec3 next,scatter;
uniform float progress,amount;
varying float opacity;
void main(){
 vec3 p=mix(position,next,progress);
 p=wave(p)+scatter*amount*.74;
 float a=amount*(1.1+scatter.z*.8+.5*sin(clock+p.y));
 p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
 gl_Position=project(p);
 gl_PointSize=(1.9+abs(scatter.x)*2.35)*zoom;
 opacity=.35+scatter.z*.25;
}`
export function create(canvas,paths,compact,forms){
 const toolIndex=forms.indexOf('tools'),carIndex=forms.indexOf('coupe'),end=forms.length-1
 const shape=(index,tool)=>index===toolIndex?'tool'+tool:forms[index]
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.1,50),water=fluid()
 camera.position.z=6
 let uni={clock:0,chapter:0,tint:new T.Vector3(),soft:1,zoom:1,blend:0,progress:0,amount:0,flow:water.tex,ratio:new T.Vector2(),offset:new T.Vector2()}
 const uniforms=Object.fromEntries(Object.entries(uni).map(([k,value])=>[k,{value}]))
 const {mesh:glass,morph,freeze}=surfaces(paths,new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,side:0}),compact)
 const count=compact?2200:4200,cloud=new T.BufferGeometry()
 const data=()=>new T.Float32BufferAttribute(new Float32Array(count*3),3)
 for(let name of ['position','next','scatter'])cloud.setAttribute(name,data())
 // Stable seeds give each point an orbit across the whole transition.
 const pos=cloud.attributes.position
 for(let k=0;k<count;k++){
  const a=2*PI*Math.random(),r=.85+.51*Math.random()
  pos.setXYZ(k,r*cos(a),r*sin(a),.48*sin(3*a))
 }
 cloud.setAttribute('next',pos)
 const scatter=cloud.attributes.scatter.array
 for(let i=0;i<scatter.length;i++)scatter[i]=(Math.random()-.5)*3
 const particles=new T.Points(cloud,new T.ShaderMaterial({uniforms,vertexShader:dots,fragmentShader:`
 varying float opacity;uniform float blend;uniform vec3 tint;
 void main(){float l=length(gl_PointCoord-.5);gl_FragColor=vec4(tint+.25,opacity*blend*(1.-smoothstep(.12,.5,l)));}`,
 transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(glass,particles);particles.frustumCulled=false
 uni.ratio.set(.92,.92)
 let preferred=0,scale=1,frames=0,elapsed=0
 function layout(size){
  preferred=Math.round(size)
  renderer.setSize(Math.round(preferred*scale),Math.round(preferred*scale),false)
 }
 let tool=0,change=-5000,old="tool0",t=0,saved=0
 function draw(f,id,paused,now,dt,tint,turn=0){
  if(!paused)t+=dt
  if(!paused||!saved)water.step()
  saved=1
  if(tool!==id){old=now-change<980?freeze():shape(toolIndex,tool);change=paused?-5000:now;tool=id}
  const i=Math.floor(f),j=Math.min(end,i+1)
  let a=shape(i,tool),b=shape(j,tool),p=f-i
  if(now-change<980&&Math.abs(f-toolIndex)<.04&&!paused){
   a=old;b=shape(toolIndex,tool);p=(now-change)/980
  }else change=-5000
  if(change>=0)p=p*p*(3-2*p)
  const pulse=sin(PI*p)
  uniforms.progress.value=p;uniforms.clock.value=t
  // Inserting the car must not recolor all the existing sculptures.
  uniforms.chapter.value=carIndex<0?f:f-Math.min(1,Math.max(0,f-carIndex))
  uni.tint.set(...tint)
  const softness=m=>m==='knot'||m==='wave'?1:.19
  uniforms.soft.value=(1-p)*softness(a)+p*softness(b)
  uniforms.blend.value=uniforms.amount.value=pulse
  uniforms.zoom.value=1-.08*pulse
  uni.offset.set(.05*pulse*sin(f*4),.055*pulse*cos(f*4))
  morph(a,b,p)
  particles.visible=pulse>.005
  glass.rotation.set(.17*sin(t*.67)+pulse*.32*sin(3*f),.35*sin(t*.54)+pulse*.79,.13*sin(t*.71)+.28*Math.max(0,1-f)+pulse*.42*cos(f*3))
  // Drag around the vertical axis. Keep the car at a slight three-quarter angle.
  const carWeight=(a==='coupe'?1-p:0)+(b==='coupe'?p:0)
  glass.rotation.x=glass.rotation.x*(1-carWeight)+.20*carWeight
  glass.rotation.z*=1-carWeight
  glass.rotation.y=glass.rotation.y*(1-.65*carWeight)-.4*carWeight+turn
  particles.rotation.copy(glass.rotation)
  renderer.render(scene,camera)
 }
 return {draw,layout,move:water.move,adapt(dt){
  if(dt>120&&scale<=.65)return
  frames++;elapsed+=dt
  if(frames<18)return
  const mean=elapsed/frames
  const next=mean>26?Math.max(.65,scale-.12):mean<18?Math.min(1,scale+.05):scale
  if(next!==scale){scale=next;layout(preferred)}
  elapsed=frames=0
 }}
}
