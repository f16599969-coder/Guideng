import * as T from 'three'
import {level} from './swell.js'
import {prng} from './mechanism.js'

// Each source is a material point on a fluke margin. Columns in releases
// are independent rivulets. Rows are equally spaced true past world poses.
// Stage stills, slow motion and live play therefore use the same trajectory.
const vertex=`
attribute vec4 outlet,character,parcel;
uniform sampler2D releases;
uniform float phase,interval,rows,sunrise,strike;
uniform vec3 direction;
uniform vec4 collar;
varying vec2 cell;
varying vec4 tint;
varying vec4 motion;
const float gravity=9.80665;
vec4 sampleEdge(float row){
 return texture2D(releases,vec2(outlet.x,(row+.5)/rows));
}
// Cubic Hermite interpolation, including its derivative. A piecewise
// linear derivative would snap a hanging thread at every frame boundary.
vec4 releaseState(float age,out vec3 speed){
 float k=clamp(age/interval,0.,rows-3.001);
 float i=floor(k),u=fract(k);
 vec4 b=sampleEdge(i),c=sampleEdge(i+1.);
 vec4 a=i<.5?b+b-c:sampleEdge(i-1.);
 vec4 d=sampleEdge(i+2.);
 vec4 V=.5*(c-a),W=.5*(d-b);
 vec4 M=3.*(c-b)-V-V-W,N=2.*(b-c)+V+W;
 speed=-(V.xyz+u*(2.*M.xyz+3.*u*N.xyz))/interval;
 return b+u*(V+u*(M+u*N));
}
float fallTime(float dy,float vy){
 return max(0.,(vy+sqrt(max(0.,vy*vy+2.*gravity*dy)))/gravity);
}
vec3 trajectory(vec3 at,vec3 vel,float age,vec2 wind){
 vec3 p=at+vel*age;
 p.y-=.5*gravity*age*age;
 p.xz+=wind*age*age;
 return p;
}
void main(){
 float mode=parcel.x;
 float seed=character.x;
 float side=sign(character.y);
 float span=abs(character.y);
 float end=step(1.,span);
 vec2 axis=direction.zx*vec2(1.,-1.);
 vec2 corner=2.*uv-1.;
 cell=corner;
 float spread=parcel.z;
 float age=1.164*fract((phase+parcel.y*1.164)/1.164);
 float feed=1.-step(0.,outlet.y);
 float life=.079+.122*character.w+.156*pow(seed,3.);
 life*=1.-.32*smoothstep(9.12,10.16,phase);
 // Negative half-width tags a low notch. A thin, laminar cord stays
 // attached for a little longer than the broad sheets to either side.
 float stream=feed*smoothstep(8.65,9.418,phase);
 life=mix(life,.332+.111*character.w+.051*seed+.094*cos(2.903*phase+23.17*seed),stream);
 if(mode<.5)age=life*(parcel.y+uv.y*parcel.z);
 if(mode>3.5)age=.436*fract(phase/.436+parcel.y);
 vec3 velocity;
 vec4 root=releaseState(age,velocity);
 float head=root.y-root.w;
 float start=phase-age;
 float angle=6.283185*parcel.w;
 vec2 ray=vec2(cos(angle),sin(angle));
 float time=11.2*start+73.15*seed;
 float pressure=smoothstep(8.137,8.618,start)*(1.-smoothstep(9.364+character.z,11.522+.616*character.z,start));
 pressure=mix(pressure,smoothstep(8.41,9.02,start)*(1.-smoothstep(9.724+.341*seed,11.491+.304*character.z,start)),stream);
 pressure*=smoothstep(-.016,.087,head);
 float jet=sin(time+1.2*sin(.468*time));
 float broken=.57+.43*cos(11.83*start+44.1*seed+1.47*sin(time*.528));
 float amount=pressure*(.287+.713*broken)*(.56+.44*character.w);
 amount=mix(amount,pressure*(.456+.544*broken),stream);
 float alpha=0.,radius=0.,lengthen=1.;
 vec3 p=vec3(0.);
 vec3 seaGlass=mix(vec3(.38,.552,.733),vec3(.812,.917,.934),sunrise);
 vec3 gold=mix(vec3(.71,.84,1.),vec3(1.617,1.091,.657),sunrise);
 vec3 col=seaGlass;
 motion=vec4(mode,0.,0.,0.);
 if(mode>3.5){
   // A margin coming through the surface displaces a narrow sheet outward.
   // As the animal descends, the leading edge pierces first. The jets
   // switch to the trailing edge as the last teeth go below the surface.
   float burst=1.-smoothstep(.038,.439,abs(head));
   burst*=smoothstep(8.086,8.476,start)*(1.-smoothstep(12.768,13.181,start));
   float impulse=min(2.3,.416+.618*abs(velocity.y));
   float spray=burst*impulse;
   vec2 beam=axis*side;
   vec3 pivot=root.xyz;pivot.y=root.w;
   velocity.xz=.176*velocity.xz+(ray*(.19+1.386*spread)+.553*beam)*impulse;
   velocity.y=(.79+1.279*parcel.w)*impulse;
   if(mode>4.5){
    pivot=collar.xyz;
    pivot.xz+=ray*(collar.w+.087*spread);
    float churn=smoothstep(8.846,9.32,phase)*(1.-smoothstep(11.677,12.676,phase));
    spray=.61*churn;
    velocity=vec3(ray.x*.84,.423+.872*spread,ray.y*.84);
   }
   p=trajectory(pivot,velocity,age,vec2(.137,.05));
   velocity.y-=gravity*age;
   radius=.00287+.0119*pow(spread,2.73);
   lengthen=1.08+min(1.497,.684*abs(velocity.y));
   alpha=min(.89,spray)*smoothstep(0.,.038,age)*(1.-smoothstep(.263,.436,age));
   alpha*=smoothstep(-.016,.041,p.y-pivot.y);
   col=mix(seaGlass,gold,parcel.w*.61)*(.67+1.57*spread);
 }else{
   // Momentum transfer varies with the load and the local bevel. Surface
   // tension delays drainage around nicks, diverting each little waterfall.
   velocity*=mix(outlet.z,.792,stream);
   velocity.y-=.437+.741*seed+.123*jet;
   velocity.xz+=axis*(outlet.w+(.257*jet+.128*sin(37.*start+seed*114.))*(1.-.628*stream));
   velocity.xz+=direction.xz*((.62*end-.317)*(.398+.737*character.z));
   vec2 wind=vec2(.211,.078)*(.62+weather*.94);
   vec3 spout=root.xyz;
   if(mode>.5){
     float fan=spread*spread;
     spout.xz+=axis*(.031*ray.y+.023*ray.x);
     velocity.xz+=ray*(.12+1.131*fan)*(1.-.732*stream);
     velocity.y+=.436*(parcel.w-.51)-.177*fan;
     wind+=vec2(.144,.039)*fan;
   }
   p=trajectory(spout,velocity,age,wind);
   if(mode<.5){
     // A strip is tesselated in release time. Its edges share exact
     // positions with the next panel so the thin film can tear naturally
     // without segment edges appearing as a string of overlapping quads.
     float u=age/life;
     float thinning=inversesqrt(1.+9.3*age);
     float ripple=.798+.202*sin(32.*start+13.*seed+2.4*jet);
     float width=abs(outlet.y)*thinning*ripple*(.254+.746*sqrt(amount))*(1.-.81*u);
     width=mix(width,(.032+.013*jet+.006*cos(83.1*start+10.*seed))*(.513+.487*sqrt(amount))*thinning*(1.-.447*u),stream);
     // Contact-line recoil before pinch-off curls short sheets inboard.
     p.xz+=axis*side*.048*jet*sin(3.141593*u)*character.w;
     vec4 tangent=sampleEdge(rows-1.);
     vec3 downflow=vec3(axis.x,.081,axis.y);
     vec3 edge=mix(tangent.xyz,downflow,smoothstep(.0,.71,u));
     p+=edge*corner.x*min(width,tangent.w);
     cell.y=u;
     alpha=amount*(1.-smoothstep(.317,1.,u))*smoothstep(-.056,.037,p.y-root.w);
     alpha=mix(alpha,amount*smoothstep(-.03,.09,p.y-root.w)*(1.-smoothstep(.59,1.,u)),stream);
     motion.yzw=vec3(seed+3.*feed,start,jet);
     col=mix(seaGlass,gold,.21+.16*jet);
     tint=vec4(col*(1.+.81*strike),alpha);
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     return;
   }
   if(mode<1.5){
     velocity.y-=gravity*age;
     velocity.xz+=2.*age*wind;
     float alive=smoothstep(.027,.167,age)*(1.-smoothstep(1.029,1.16,age));
     radius=(.00219+.00788*pow(parcel.w,3.)+.00148*character.w)*(1.+.543*stream);
     lengthen=1.06+min(2.055,abs(velocity.y)*.241);
     alpha=min(.976,(.266+amount*1.293)*pressure)*alive;
     alpha*=mix(1.,smoothstep(life*.264,life*.876,age),stream);
     float flash=pow(max(0.,cos(31.24*start+seed*69.+age*26.31)),10.);
     col=mix(seaGlass,gold,.04+.53*parcel.w)*(.28+.863*spread+1.833*flash);
   }else{
     // The same launch and random seed are reused for selected rings and
     // secondary droplets. Estimate impact once, then correct it at the
     // advected landing point on today's displaced, time-dependent sea.
     float contact=fallTime(head,velocity.y);
     vec3 hit=trajectory(spout,velocity,contact,wind);
     float water=seaLevel(hit.xz);
     contact=fallTime(spout.y-water,velocity.y);
     hit=trajectory(spout,velocity,contact,wind);
     float passed=age-contact;
     float energy=min(1.36,.214+.145*abs(velocity.y-gravity*contact));
     float opacity=amount*energy*smoothstep(.0,.038,passed);
     if(mode<2.5){
       float u=clamp(passed/.51,0.,1.);
       float r=.021+(.443+.519*spread)*max(0.,passed);
       hit.xz+=vec2(.046,.018)*passed;
       p.xz=hit.xz+corner*r;
       p.y=seaLevel(p.xz)+.025;
       alpha=opacity*(1.-smoothstep(.051,.511,passed));
       motion.yzw=vec3(u,spread,parcel.w);
       tint=vec4(mix(seaGlass,gold,.28)*(1.+.71*strike),alpha);
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
       return;
     }
     velocity=vec3(ray.x*.39,.502+.973*spread,ray.y*.39)*energy;
     p=hit+velocity*passed;
     p.y=water+.014+passed*(velocity.y-.5*gravity*passed);
     velocity.y-=gravity*passed;
     radius=.0026+.0057*parcel.w;
     alpha=opacity*(1.-smoothstep(.087,.248,passed))*smoothstep(-.018,.023,p.y-water);
     lengthen=1.19+.597*abs(velocity.y);
     col=gold;
   }
 }
 if(alpha<.003){
   tint=vec4(0.);gl_Position=vec4(2.,2.,2.,1.);return;
 }
 tint=vec4(col*(1.+.85*strike),alpha);
 vec4 eye=viewMatrix*vec4(p,1.);
 vec3 world=mat3(viewMatrix)*velocity;
 vec2 up=world.xy-world.z*eye.xy/min(-.024,eye.z);
 up*=inversesqrt(.000001+dot(up,up));
 eye.xy+=radius*(corner.x*vec2(up.y,-up.x)+corner.y*lengthen*up);
 gl_Position=projectionMatrix*eye;
}
`
const fragment=`
varying vec2 cell;
varying vec4 tint;
varying vec4 motion;
uniform sampler2D spray;
float bell(float x){return exp(-x*x);}
void main(){
 vec3 col=tint.rgb;
 float op=tint.a;
 if(motion.x<.5){
   float x=cell.x,h=cell.y;
   float stream=motion.z;
   vec2 lookup=vec2(motion.y*7.613+.168*x,stream*1.782);
   vec3 n=texture2D(spray,lookup).rgb-.5;
   float vein=x+.164*n.g+.12*motion.w;
   float edge=1.-smoothstep(.719,1.,abs(x));
   float rim=bell((abs(vein)-.623)*7.311);
   float glint=bell((vein-.341*n.r+.312*motion.w)*5.261);
   float perforated=smoothstep(-.161,.118,.342-.613*h+n.b*1.43+.327*n.r);
   float filament=.35+.25*rim+.452*glint;
   float cord=step(2.,motion.y);
   float neck=sin(71.73*stream+motion.y*68.16+1.7*motion.w)+.624*cos(133.*stream-127.*motion.y);
   float band=smoothstep(-.063,.074,.503-.714*h+n.b*.796+.176*h*neck+.047*motion.w);
   perforated=mix(perforated,band,cord);
   filament=mix(filament,.682+.198*glint,cord);
   col*=.147+.718*rim+.916*glint+.864*n.g;
   vec3 inner=mix(vec3(.066,.087,.096),tint.rgb*(1.64+1.27*glint),clamp(.117+rim+.786*glint+.17*n.r,0.,1.));
   inner*=.743+(.726+.567*motion.w)*glint+.151*neck;
   col=mix(col,inner,cord);
   op*=edge*perforated*filament;
 }else if(motion.x>1.5&&motion.x<2.5){
   float r=length(cell);
   float noise=.012*sin(dot(cell,vec2(19.3,11.2))+motion.z*22.);
   float v=(r+noise-.71);
   float line=bell(v*(7.54+motion.y*14.));
   float shadow=bell((v+.152)*9.892);
   float second=bell((v+.333)*12.67)*smoothstep(.11,.37,motion.y);
   float crest=line+.46*second;
   col=mix(vec3(.038,.067,.086),col*(1.147+.494*cell.y),crest);
   op*=.55*max(.68*shadow,crest)*(.772+.228*sin(6.86*cell.x+motion.z*29.81));
 }else{
   float d=dot(cell,cell);
   float flare=bell((cell.x+.273)*3.9)*bell((cell.y+.175)*3.1);
   op*=(1.-smoothstep(.033,1.,d));
   col*=.419+flare*1.677+.247*cell.y;
 }
 if(op<.002)discard;
 gl_FragColor=vec4(max(col,vec3(0.)),clamp(op,0.,1.));
`

export function cascade(make,uniforms,moisten,swell,closeFragment,lite){
 const random=prng(551961)
 const tracks=[],outlet=[],character=[],parcel=[]
 const count=lite?7:11,threads=lite?2:3,chords=lite?7:11
 for(let d=-1;d<=1;d+=2){
   for(let i=0;i<count;i++){
    const centre=.239+.715*(i+.517*(random()-.5))/(count-1)
    const power=.17+.83*random()
    const drift=.841*(random()-.5)+d*.077
    for(let j=0;j<threads;j++){
     const u=centre+(j?(.008+.019*random())*(j===1?1:-1):0)
     const weight=power*(j?.45+.36*random():1)
     const size=(j?.01+.028*weight:.054+.123*weight)
     const drag=.093+.776*random()
     const notch=!j&&(d<0?(i===2||i===count-3):(i===1||i===Math.round(count*.527)||i===count-2))
     tracks.push([d,Math.min(.994,Math.max(.209,u)),0,notch?-size:size,drag,drift+.35*(random()-.5),weight])
    }
   }
   for(let j=0;j<(lite?4:7);j++){
    const u=.233+.741*random()
    tracks.push([d,u,1,.011+.017*random(),.289+.441*random(),.61*(random()-.5),.14+.291*random()])
   }
 }
 const n=tracks.length
 const steps=lite?7:10,step=1.166/(steps-1)
 const prior=new Float32Array(n*(steps+2)*4)
 const map=new T.DataTexture(prior,n,steps+2,T.RGBAFormat,T.FloatType)
 map.minFilter=map.magFilter=T.NearestFilter
 map.generateMipmaps=false
 map.needsUpdate=true
 uniforms.interval={value:step}
 uniforms.rows={value:steps+2}
 uniforms.releases={value:map}
 // Consecutive strips in a cluster move independently. Selected beads
 // reuse their launch parameters for the expanding ring and splashback.
 for(let i=0;i<n;i++){
   const [d,u,v,width,drag,drift,weight]=tracks[i]
   const seed=random(),delay=random()
   function add(kind,id,k,r){
    outlet.push((i+.5)/n,width,drag,drift)
    character.push(seed,d*(u+v),delay,weight)
    parcel.push(kind,id,k,r)
   }
   for(let j=0;j<chords;j++)add(0,j/chords,1/chords,0)
   const drops=lite?15:19
   for(let j=0;j<drops;j++){
    const id=(j+random())/drops,spread=random(),r=random()
    add(1,id,spread,r)
    if(j%4===0)add(2,id,spread,r)
    if(j%8===0)add(3,id,spread,r)
   }
   for(let j=0;j<(lite?6:9);j++)add(4,random(),random(),random())
   for(let j=0;j<2;j++)add(5,random(),random(),random())
 }
 const plane=new T.PlaneGeometry(1,1)
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',plane.attributes.position)
 g.setAttribute('uv',plane.attributes.uv)
 g.setIndex(plane.index)
 for(const [key,a] of Object.entries({outlet,character,parcel})){
  g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(a),4))
 }
 g.instanceCount=parcel.length/4
 const fall=make(g,swell+vertex,fragment+closeFragment,{},'尾鳍挂水',6)
 const p=new T.Vector3(),emit=tracks.map(([d,u,t])=>moisten(d,u,t))
 const width=tracks.map(([d,u,t])=>moisten(d,u>.592?u-.021:u+.021,t))
 const adjacent=new T.Vector3()
 function sample(j,t,weather){
  let k=j*n*4,x=1e6,z=1e6,h=0
  for(let i=0;i<n;i++){
    emit[i](p)
    if(!j){
      // The last row contains the current material tangent. A wide film
      // at the shoulder must run along the bevel rather than cutting off
      // horizontally in space, especially as the blade leaves the sea.
      const track=tracks[i],u=track[1],d=track[0]
      const idx=(steps+1)*n*4+i*4
      width[i](adjacent).sub(p).normalize().multiplyScalar(u>.592?-d:d)
      prior[idx]=adjacent.x;prior[idx+1]=adjacent.y;prior[idx+2]=adjacent.z
      prior[idx+3]=Math.min(.153,(1-u)*2.57,(u-.206)*2.57)
    }
    // A cluster samples the same water when separated by less than
    // 62 mm. Farther apart, invert the Gerstner displacement again.
    if((x-p.x)**2+(z-p.z)**2>.003844){
     x=p.x;z=p.z;h=level(x,z,t,weather)
    }
    prior[k++]=p.x;prior[k++]=p.y;prior[k++]=p.z;prior[k++]=h
  }
 }
 return {fall,sample,map,steps,step}
}
