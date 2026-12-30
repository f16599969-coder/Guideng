import * as T from 'three'
import {mesh,box,material,basic,group,glow,fuse,rod,wire} from './workshop.js'
import {prng,TAU} from './mechanism.js'
export function stormPanes(g,M){
 const u={anchorage:{value:M.harbor},time:{value:0},day:{value:0},damp:{value:1},message:{value:0}}
 // All geometry behind the sash is optically distant. Rain is evaluated in
 // pane coordinates, so drops survive a camera move and can slide over the view.
 const glass=new T.ShaderMaterial({uniforms:u,vertexShader:`
 varying vec3 P;
 void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:`
 varying vec3 P;
 uniform float time,day,damp,message;
 uniform sampler2D anchorage;
 vec3 hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);return fract((q.xxy+q.yzz)*q.zyx);
 }
 vec3 bead(vec2 xy,float rate){
  vec2 tile=floor(xy);
  vec3 r=hash(tile);
  vec2 q=fract(xy)-.17-r.xy*.66;
  q.x+=.023*sin(q.y*11.+r.x*22.);
  q.y*=.87;
  float w=.024+.094*r.y*r.y;
  float d=length(q)/w;
  float f=(1.-smoothstep(.72,1.,d))*smoothstep(.15,.54,r.z);
  return vec3(f*q/w,f);
 }
 vec3 runnels(vec2 p){
  p*=vec2(2.71,.49);
  float id=floor(p.x);
  vec3 r=hash(vec2(id,10.));
  float t=time*(.27+.18*r.y)+r.z*81.;
  p.y+=t*.35+.095*sin(t*3.78)+.021*sin(t*4.8);
  vec2 q=fract(p)-.5;
  q.x+=(r.x-.5)*.48+.068*sin(P.y*7.+r.z*21.)+.037*sin(P.y*19.);
  q.y*=5.31;
  float r2=length(q*vec2(1.,.68))*(8.+r.x*12.);
  float f=1.-smoothstep(.65,1.,r2);
  float trail=(1.-smoothstep(.01,.073,abs(q.x)))*smoothstep(.01,.23,q.y)*(1.-smoothstep(.16,1.72,q.y));
  return vec3(f*q*7.+vec2(trail*q.x*1.2,0.),f+trail*.21);
 }
 void main(){
  vec3 D=normalize(P-cameraPosition);
  vec2 q=vec2(.525+atan(D.x,-D.z)*.428,.636+asin(D.y)*.631);
  vec3 wet=bead(P.xy*5.3,1.)+bead(P.xy*13.41,.43)*.45+runnels(P.xy);
  // At the foot of each light, drops merge into an intermittent film,
  // retained by the putty. Mask the film at the mullions.
  float stop=P.y>7.21?7.306:P.y>4.18?4.279:1.321;
  float gap=max(.0,P.y-stop);
  float edge=abs(fract(P.x/3.35+.5)-.5)*3.35;
  vec3 freq=hash(vec2(floor(P.x*21.),stop));
  float creep=.021+.028*freq.x+.007*sin(time*2.16+P.x*73.);
  float film=exp(-abs(gap-creep)*54.)*smoothstep(.13,.327,edge);
  wet*=smoothstep(0.,.092,gap)*smoothstep(.085,.167,edge);
  wet+=vec3((freq.z-.5)*film,-.51*film,film*.91);
  vec2 slope=wet.xy;
  vec2 st=clamp(q-slope*vec2(.021,.039),.001,.999);
  vec3 sea=texture2D(anchorage,st).rgb;
  float horizon=smoothstep(-.65,.17,D.y);
  sea*=vec3(1.26,1.147,1.082);
  sea+=vec3(.008,.028,.043)*(.73+.29*horizon);
  // Reflected lamp lies behind the pane at the mirror of its fixture.
  vec3 l=normalize(vec3(-4.35,2.57,-9.36)-cameraPosition);
  vec2 z=(D-l).xy;
  float dist=length(z);
  vec3 glass=vec3(1.,.53,.172)*(.132*exp(-dist*14.)+.292*exp(-length(z*vec2(41.,443.))));
  glass+=vec3(.137,.18,.221)*wet.z*max(0.,.42-dot(slope,vec2(.31,.91)))*.57;
  glass+=vec3(1.,.76,.49)*wet.z*max(0.,dot(slope,vec2(.74,-.51)))*exp(-dist*7.);
  float sheen=pow(1.-abs(D.z),3.);
  vec3 color=sea+glass+.023*sheen;
  color*=.781+.219*smoothstep(.0,.14,min(gap,edge-.079));
  color+=day*vec3(.113,.082,.067)*pow(horizon,.7);
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`})
 const pane=mesh(g,new T.PlaneGeometry(30,15),glass,0,6.952,-6.46)
 pane.castShadow=false;pane.receiveShadow=false;pane.userData.dynamic=true
 return {tick(t,day){u.time.value=t;u.day.value=day}}
}
