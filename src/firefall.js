import * as T from 'three'

// Apparent altitude in radians over the northern breakwater. The trail is
// integrated in the sky atlas, before the surface samples its reflection.
// For a ~70 km/s November meteor at a slant range of about 190 km, half
// a second fills a 10-degree arc. No coincident or local impact sound.
const VS=`
uniform float pathShift;
varying vec2 P;
void main(){
 P=vec2(.096,.148+pathShift)+position.xy;
 gl_Position=vec4(P.x/1.87,2.*P.y/1.054-1.,0.,1.);
}`
const FS=`
uniform float elapsed,pathShift,filterWidth,strength;
varying vec2 P;
void main(){
 vec2 first=vec2(.216,.217+1.28*pathShift);
 vec2 last=vec2(-.009,.102+.23*pathShift);
 vec2 span=last-first;
 float L=length(span);
 vec2 axis=span/L;
 vec2 a=P-first;
 float x=dot(axis,a)/L,y=dot(vec2(-axis.y,axis.x),a);
 float head=elapsed/.667;
 float dt=elapsed-.667*x;
 // The parent starts faint, fragments, and goes out without an explosion.
 float alive=smoothstep(.019,.29,head)*(1.-smoothstep(.867,1.,head));
 float flare=.54+.21*sin(4.51*head)+.69*exp(-267.*(head-.788)*(head-.788));
 float r=length(vec2((x-head)*L,y));
 float headLight=exp(-r*r/(.0000065+filterWidth*filterWidth))+.076*exp(-r*147.);
 float d=clamp(dt,.0,3.);
 float shear=.00184*sin(31.*x+.781*d)+.00082*sin(53.*x-d*1.19);
 float trail=y-d*(.00213+shear);
 float width=.00078+d*.00086;
 float f=length(vec2(width,filterWidth));
 float energy=.00096/f*exp(-(trail*trail)/(f*f));
 float cloud=.064*exp(-abs(trail)*164.);
 float rise=smoothstep(.0,.38,x)*(1.-smoothstep(.82,1.,x));
 float life=rise*smoothstep(-.017,.007,dt)*(.68*exp(-3.99*d)+.32*exp(-1.072*d));
 vec3 gas=mix(vec3(.21,1.,.86),vec3(1.,.57,.285),smoothstep(.33,.91,x));
 gas=mix(gas,vec3(.467,.262,.37),smoothstep(.16,1.47,d));
 vec3 colour=gas*(energy*2.46+cloud)*life;
 colour+=vec3(2.16,1.97,1.429)*alive*flare*headLight;
 // Two small chips lag as their projected tracks diverge.
 for(int i=0;i<2;i++){
  float off=float(i);
  float tail=head-(.33+.08*off)*max(.0,head-.667);
  float r2=length(vec2((x-tail)*L,y+(off-.51)*.031*(tail-.667)));
  float onset=smoothstep(.63,.79,head)*(1.-smoothstep(.91,1.16,head));
  colour+=onset*vec3(1.,.587,.267)*.757*exp(-r2*547.);
 }
 gl_FragColor=vec4(colour*strength*(1.-smoothstep(2.37,3.26,elapsed)),1.);
}`
export function meteor(stage,settings,width){
 const uniforms={elapsed:{value:0},pathShift:{value:0},strength:{value:1},filterWidth:{value:1.59/width}}
 const m=new T.ShaderMaterial({...settings,uniforms,vertexShader:VS,fragmentShader:FS})
 m.forceSinglePass=true
 const quad=new T.Mesh(new T.PlaneGeometry(.376,.257),m)
 quad.frustumCulled=false
 stage.add(quad)
 let initial=true
 return (t,mild)=>{
   uniforms.elapsed.value=t
   uniforms.pathShift.value=mild?-.048:0
   // Compile with the curtains. Keep this tiny layer dormant until the call.
   uniforms.strength.value=t<0?0:mild?.81:1
   quad.visible=initial||t>=0&&t<=3.26
   initial=false
 }
}