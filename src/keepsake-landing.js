import * as T from 'three'
import {group,mesh,box,ball,knob,band,lathe,loop,rod,cylinder,wire,material,polar} from './workshop.js'
import {TAU} from './mechanism.js'
import {weld} from './batch.js'

// Paint, glass and stone use a shared surface pass. The integer part of
// u/2 is the finish, leaving each unit UV tile free for the part itself.
// No material switch per pane, plank or stair. The mineral field is the
// existing etched-noise texture used by the sea and the shoreline.
function finish(o,key){
 const a=o.geometry.attributes.uv
 for(let j=0;j<a.count;j++)a.setX(j,a.getX(j)+2*key)
 return o
}
const pigment=`
 vec3 local=vPoint;
 // Keep the floor away from exact integer tile boundaries after interpolation.
 float kind=floor(.5*(vTile.x+.125));
 vec2 st=vec2(vTile.x-2.*kind,vTile.y);
 vec2 grain=local.xz+vec2(.406,-.711)*local.y;
 vec2 endgrain=vec2(local.x-.361*local.z,local.y+.71*local.z);
 bool turned=kind<1.5||kind>7.5;
 vec2 broad=turned?vec2(st.x*3.,local.y*1.53):grain*1.463;
 vec2 middle=turned?vec2(st.x*13.,local.y*6.31):endgrain*5.492;
 vec2 dusting=turned?vec2(st.x*33.,local.y*14.93):grain*13.371;
 vec3 wide=texture2D(piece,broad+vec2(.216,.725)).rgb-.5;
 vec3 fine=texture2D(piece,middle+.047*wide.zy).rgb-.5;
 vec3 grit=texture2D(piece,dusting+.036*fine.xy).rgb-.5;
 float fleck=1.41*grit.b+.873*fine.r+.41*wide.g;
 float rough=.68,metal=.09,relief=.0;
 vec3 lamp=vec3(0.);
 vec3 paint=vec3(.5);
 if(kind<1.5){
   // Buffed eggshell enamel with shallow circumferential turning marks.
   float red=kind;
   float margin=min(abs(local.y-.222),abs(local.y-.008));
   float rim=1.-smoothstep(.001,.021,margin-.005*wide.b);
   float run=texture2D(piece,vec2(st.x*9.,local.y*.371)).b-.5;
   float dust=smoothstep(.111,.443,run+wide.b*.519+grit.r*.316)*rim;
   float chips=smoothstep(.277,.493,fleck+rim*.206-.277);
   float score=sin(1990.*local.y+1.715*wide.b)*(1.-smoothstep(.81,3.1,fwidth(local.y)*1990.));
   vec3 oxide=mix(vec3(.627,.501,.347),vec3(.327,.037,.019),red);
   paint=oxide*(.979+.146*wide.b+.213*fine.b+.319*grit.g+.023*score);
   paint=mix(paint,vec3(.213,.079,.031),dust*.96);
   paint=mix(paint,vec3(.087,.074,.057),chips*.949);
   paint*=1.-.443*rim;
   // Shadows follow the actual projecting sill and door hood. Use the
   // sleeve's angular coordinates so they stay in register as it slides.
   float sleeve=floor((st.y+.125)*.5);
   float angle=st.x*6.2831853-sleeve*1.54;
   float opening=mod(floor((angle+1.0471976)/2.0943951),3.);
   float x=(mod(angle+1.0471976,2.0943951)-1.0471976)*length(local.xz);
   float y=local.y-.119-.032*sin(sleeve*4.37+opening);
   float edge=max(abs(x)-.0365,abs(y+.002)-.057);
   if(sleeve<.5&&opening<.5){
     edge=length(vec2(x,max(.0,local.y-.157)))-.0623;
   }
   float contact=1.-smoothstep(-.001,.014,edge+.00191*wide.b);
   float drip=(1.-smoothstep(.001,.008,abs(abs(x)-.031-.003*fine.b)))*smoothstep(.038,.066,-y);
   paint*=1.-.592*contact;
   paint=mix(paint,paint*vec3(.69,.379,.193),drip*(.21+.469*wide.b+.58*run));
   paint*=.968+.203*wide.g+.108*run;
   relief=.000188*grit.g+.000116*fine.r-.000226*chips+.000009*score;
   rough=clamp(.517+.337*grit.r+.301*wide.b+.193*dust,.25,.85);
   metal=.07+.51*chips;
 }else if(kind<4.5){
   // Amber glazing is recessed. Vary transmission by pane, with a
   // slight inner glow towards the lower insert and a cooler skylight.
   vec2 aperture=min(st,1.-st);
   float edge=smoothstep(.002,.134,min(aperture.x,aperture.y));
   vec2 offset=st-vec2(.463,.317);
   float oil=exp(-dot(offset,offset)*3.517);
   float light=kind<2.5?1.11:.457;
   float blind=1.-.57*smoothstep(.713,.749,st.y);
   float stain=clamp(.981+.386*fine.g+.731*wide.b,.55,1.14);
   paint=mix(vec3(.029,.037,.031),vec3(.217,.149,.053),light);
   lamp=mix(vec3(.517,.157,.031),vec3(1.,.577,.176),oil);
   lamp*=light*stain*blind*(.59+1.79*oil)*(.317+.683*edge);
   rough=.152+.093*(.5+grit.b);
   metal=.162;
   relief=.000034*wide.b;
 }else if(kind<5.5){
   float left=min(st.x,1.-st.x);
   float bevel=1.-smoothstep(.008,.087,left);
   float edge=1.-smoothstep(.024,.207,st.y-.046*wide.g);
   float rub=smoothstep(.239,.403,fleck+.206*bevel+.082*edge-.113);
   float streak=texture2D(piece,vec2(local.x*14.,local.y*2.19)).g-.5;
   paint=vec3(.018,.113,.119)*(.953+.55*streak+.411*fine.b+.244*grit.g);
   paint=mix(paint,vec3(.298,.129,.037),rub*.875);
   paint*=1.-.381*edge-.447*bevel;
   relief=.000157*streak+.000038*grit.g-.000094*rub;
   rough=.528+.371*fine.b+.21*edge;
   metal=.058;
 }else{
   // The high tide wets the lower stone course. Salt dries above
   // the tide mark while the exposed edges of the tread are polished.
   float y=local.y;
   float ash=kind==7.?1.:0.;
   float slab=kind==6.?1.:0.;
   float pier=kind==8.?1.:0.;
   float age=sin(local.y*89.+local.x*19.+local.z*127.+3.83*fine.g+1.38*wide.b);
   float salt=smoothstep(.101,.318,.474*wide.g+fine.b+grit.r);
   float line=.023+.023*pier+.012*fine.b+.021*wide.b+.004*grit.r;
   float verdigris=smoothstep(-.027,.146,.713*wide.r+.86*fine.b+.661*grit.g);
   float wash=(1.-smoothstep(.001,.016,abs(y-line-.018)))*verdigris;
   float wet=1.-smoothstep(-.003,.015,y-line);
   float foam=(1.-smoothstep(.001,.006,abs(y-line-.013)))*salt;
   float pit=smoothstep(.142,.372,grit.r+fine.g*.7-.253*wide.g);
   float quartz=smoothstep(.183,.364,fleck*.726+.371*fine.b+.041*age);
   float lip=st.x*slab;
   float heel=st.y*slab;
   float rust=smoothstep(.048,.258,wide.b+.66*fine.b+.32*grit.r);
   paint=mix(vec3(.286,.261,.218),vec3(.144,.138,.126),ash);
   paint=mix(paint,vec3(.058,.069,.073),pier);
   paint*=1.+.578*wide.b+.859*fine.b+1.043*grit.g+.071*age;
   paint=mix(paint,vec3(.353,.148,.047),rust*(.241-.097*pier));
   paint+=quartz*vec3(.098,.091,.082)*(1.-.61*pier);
   paint*=1.-.33*pit;
   float scuff=lip*smoothstep(-.172,.144,.61*fine.b+grit.g+.64*wide.b);
   paint=mix(paint,vec3(.622,.531,.387),scuff*.787);
   paint*=1.-.641*heel;
   paint*=mix(vec3(1.),vec3(.321,.379,.424),wet);
   paint+=vec3(.148,.134,.116)*foam;
   paint=mix(paint,vec3(.053,.108,.092),wash*(.235+.326*pier));
   rough=clamp(.848+.22*grit.b-.414*wet-.086*scuff-.21*pier,.164,.987);
   metal=.022+.484*pier;
   relief=(.000234*grit.b+.000257*fine.g-.000322*pit+.000116*quartz+.000031*age)*(1.-.783*pier);
 }
 diffuseColor.rgb=max(vec3(.003),paint);
`
const pores=`
 vec3 hx=dFdx(-vViewPosition),hy=dFdy(-vViewPosition);
 vec3 uSlope=cross(hy,normal),vSlope=cross(normal,hx);
 float det=dot(hx,uSlope);
 vec3 gradient=(uSlope*dFdx(relief)+vSlope*dFdy(relief))*sign(det)/max(.0000000001,abs(det));
 normal=normalize(normal-gradient*inversesqrt(1.+4.76*dot(gradient,gradient)));
`
function painted(M){
 const m=material(0xffffff,.68,.1)
 m.name='Keeper • fired colours and granite'
 m.onBeforeCompile=s=>{
   s.uniforms.piece={value:M.spectrum}
   const vary='varying vec3 vPoint; varying vec2 vTile;\n'
   s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPoint=position;vTile=uv;')
   s.fragmentShader=vary+'uniform sampler2D piece;\n'+s.fragmentShader
     .replace('#include <color_fragment>',pigment)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=rough;')
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=metal;')
     .replace('#include <normal_fragment_maps>',pores)
     .replace('#include <emissivemap_fragment>','totalEmissiveRadiance=lamp;')
 }
 m.customProgramCacheKey=()=> 'keeper-landing'
 return m
}

// A single coping stone: front bevel, worn and slightly dished tread,
// shaded back joint. Close each end with a fan so the steps remain
// solid when seen from the channel at grazing incidence.
function coping(well,m,i,top,front){
 const w=.0912+.00087*i,n=13
 const back=i?-.047:-.0532
 const outline=[
  [back,-.0123,0,.78],[-.002,-.0123,0,.236],[0,-.0103,.05,0],
  [0,-.0023,.391,0],[-.0019,0,1,0],[-.0068,0,.791,0],
  [-.0091,0,.043,0],[-.023,.0001,0,0],[-.034,0,0,.091],
  [back,0,0,.936]
 ]
 const a=[],uv=[],idx=[],count=outline.length
 for(let j=0;j<=n;j++){
   const u=j/n*2-1
   const toe=Math.exp(-3.82*u*u)
   const strike=.000361*Math.sin(8.71*j+11*i)+.000341*Math.cos(5.23*j-.756*i)
   const chip=j===((5*i+7)%14)+1?.002431:0.
   for(let k=0;k<count;k++){
     const [z,y,lip,heel]=outline[k]
     const edge=Math.abs(u)===1
     const wear=(k>1&&k<8)?.00112*toe:0
     const first=k===3||k===4
     const x=u*(w-(edge&&first?.0015:0))
     const riser=y-wear+(first?strike-.679*chip:0)-(edge&&k>=4?.00098:0)
     a.push(x,top+riser,front+z+(k>0&&k<5?.54*strike:0)-(first?chip:0))
     uv.push(12+lip,heel)
     if(j){
       const p=(j-1)*count+k,q=(j-1)*count+(k+1)%count
       idx.push(p,p+count,q,q,p+count,q+count)
     }
   }
 }
 for(const s of [-1,1]){
   const b=s===-1?0:n*count,mid=a.length/3
   a.push(s*w,top-.0068,front+back*.5);uv.push(12,0)
   for(let j=0;j<count;j++){
     const pp=3*(b+j)
     a.push(a[pp],a[pp+1],a[pp+2]);uv.push(12,0)
   }
   for(let j=0;j<count;j++){
     const c=mid+1+j,d=mid+1+(j+1)%count
     if(s<0)idx.push(mid,c,d);else idx.push(mid,d,c)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(a,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 mesh(well,g,m)
}

function landing(well,M,m){
 // A machined collar in the model's stationary socket. All screw heads
 // and rail feet sit beyond the opening into which the lamp retracts.
 finish(band(well,m,.407,.158,.032,.043,68),8)
 lathe(well,M.black,[[.404,.107],[.41,.109],[.41,.119]],0,68)
 lathe(well,M.iron,[[.408,.1185],[.411,.1198],[.411,.124],[.409,.1255],[.377,.1255],[.375,.122]],0,68)
 lathe(well,M.old,[[.403,.123],[.4087,.125],[.406,.1275],[.403,.1244]],0,68)
 lathe(well,M.dark,[[.405,.049],[.413,.052],[.413,.057],[.406,.061]],0,68)
 for(let i=0;i<12;i++){
   const [x,z]=polar(.394,TAU*i/12)
   if(z>.362)continue
   cylinder(well,M.dark,.014,.005,x,.128,z,9)
   cylinder(well,M.old,.0106,.007,x,.133,z,6).rotation.y=.73*i
   box(well,M.black,.015,.0019,.0024,x,.1365,z,0).rotation.y=3.672*i
 }
 for(let i=0;i<4;i++){
   const top=.136-.029*i,front=.43+.043*i
   coping(well,m,i,top,front)
   const bottom=.0016,h=top-.0124-bottom
   finish(box(well,m,.172+i*.0012,h,.043,0,bottom+h*.5,front-.0266,0),7)
   box(well,M.iron,.1748+.0012*i,.0027,.042,0,top-.0133,front-.027,0)
 }
 // Bronze grip, two forged shoes and a low iron return. One side is
 // deliberately free for hauling a cask across the stone threshold.
 {
   const x=-.0793
   const a=[x,.222,.401],b=[x,.141,.537]
   wire(well,M.old,[[x,.136,.401],[x,.205,.401],a,[x,.222,.414],
     [x,.173,.491],b,[x,.123,.539],[x,.053,.539]],.0033,28,7)
   rod(well,M.iron,[x,.165,.402],[x,.08,.538],.00191,6)
   for(const [z,h] of [[.401,.136],[.539,.049]]){
     cylinder(well,M.black,.0089,.0054,x,h+.0004,z,10)
     cylinder(well,M.old,.0059,.0091,x,h+.0063,z,8,.0071)
     cylinder(well,M.dark,.0045,.0041,x,h+.012,z,8)
   }
 }
 weld(well)
}

// Roll the brass appliqués around the tube in the same coordinate space
// as the plating. A flat window of this size would foul the lip of the
// next sleeve. Normals follow the bend so that highlights travel with it.
function roll(plate,r){
 for(const obj of plate.children){
  obj.updateMatrix()
  const g=obj.geometry
  g.applyMatrix4(obj.matrix)
  const p=g.attributes.position,n=g.attributes.normal
  for(let j=0;j<p.count;j++){
    const a=p.getX(j)/r,ss=Math.sin(a),cc=Math.cos(a)
    const R=r+p.getZ(j),x=n.getX(j),z=n.getZ(j)
    p.setXYZ(j,R*ss,p.getY(j),R*cc)
    n.setXYZ(j,x*cc+z*ss,n.getY(j),z*cc-x*ss)
  }
  obj.position.setScalar(0);obj.quaternion.identity()
 }
}

function transom(plate,M,m){
 const arch=.157
 // The shadowed recess, timber jambs and recessed fanlight sit inside
 // a turned bronze hood. Keep the keyway and ring clear of the socket.
 box(plate,M.black,.124,.12,.009,0,.097,-.0006,.0016)
 knob(plate,M.black,.062,.009,0,arch,-.0007,24)
 for(let j=-2;j<=2;j++){
    const h=.111+.00046*Math.sin(37.25*j)
    finish(box(plate,m,.01965,h,.0048,j*.02005,.099,.0046,0),5)
 }
 for(const sign of [-1,1]){
    box(plate,M.dark,.013,.121,.009,sign*.0566,.098,.0048,.0012)
    box(plate,M.old,.0027,.114,.0022,sign*.0497,.099,.0097,0)
    box(plate,M.iron,.017,.017,.013,sign*.0566,.048,.0052,0)
    box(plate,M.old,.017,.004,.011,sign*.0566,.152,.006,0)
 }
 const arc=[]
 for(let j=0;j<=18;j++){
    const a=Math.PI*j/18
    arc.push([.0568*Math.cos(a),arch+.0568*Math.sin(a),.0057])
 }
 wire(plate,M.dark,arc,.0065,21,7)
 wire(plate,M.old,arc.map(([x,y])=>[x*.877,arch+(y-arch)*.877,.0098]),.00151,20,5)
 finish(mesh(plate,new T.CircleGeometry(.0476,24,0,Math.PI),m,0,arch,.007),2)
 for(let k=1;k<4;k++){
    const a=k*Math.PI/4
    rod(plate,M.dark,[0,arch,.009],[.048*Math.cos(a),arch+.048*Math.sin(a),.009],.00147,6)
 }
 box(plate,M.dark,.112,.0052,.008,0,arch,.007,.0006)
 box(plate,M.old,.132,.005,.012,0,.0414,.0071,.0008)
 knob(plate,M.old,.0044,.0031,0,arch,.011,8)
 for(const y of [.064,.133]){
   box(plate,M.iron,.036,.0051,.0025,-.035,y,.0085,0)
   cylinder(plate,M.dark,.0025,.012,-.05,y,.0103,7)
   for(const x of [-.043,-.021])knob(plate,M.old,.00146,.0018,x,y,.0102,6)
 }
 box(plate,M.dark,.012,.021,.003,.034,.098,.0084,.0018)
 knob(plate,M.brass,.004,.004,.034,.103,.0106,9)
 mesh(plate,new T.TorusGeometry(.0067,.00145,5,14),M.brass,.034,.096,.013)
 knob(plate,M.black,.00115,.0016,.034,.091,.0106,7)
}

function inset(plate,M,m,i,j){
 const y=.119+.032*Math.sin(i*4.37+j)
 const type=(i+2*j)%5===1?3:2
 box(plate,M.black,.073,.112,.009,0,y,-.0012,.0017)
 finish(mesh(plate,new T.PlaneGeometry(.052,.081,5,1),m,0,y,.0047),type)
 for(const side of [-1,1]){
    box(plate,M.dark,.008,.095,.005,side*.0295,y,.0055,0)
    box(plate,M.old,.0024,.084,.003,side*.0258,y,.0064,0)
    box(plate,M.dark,.061,.0075,.004,0,y+.043*side,.0057,0)
 }
 box(plate,M.iron,.0036,.087,.0026,0,y,.0071,0)
 box(plate,M.iron,.055,.0039,.0026,0,y+.011,.0071,0)
 box(plate,M.old,.074,.003,.0075,0,y+.049,.0053,0)
 box(plate,M.dark,.079,.0082,.012,0,y-.052,.0042,0)
 box(plate,M.old,.077,.0017,.0039,0,y-.049,.0081,0)
}

export function keeperBase(q,well,M){
 const m=painted(M)
 landing(well,M,m)
 const sleeves=[]
 for(let i=0;i<5;i++){
   const p=group(q),r=.357-.032*i
   const shell=finish(band(p,m,r,.256,.015,.109,60),i%2)
   const a=shell.geometry.attributes.uv
   for(let j=0;j<a.count;j++)a.setY(j,a.getY(j)+2*i)
   // Only the exposed half of a rolled seam is needed. The surfaces
   // buried in the sliding tube do not contribute to the silhouette.
   lathe(p,M.iron,[[r-.02,.2285],[r+.0015,.2285],[r+.003,.23],
     [r+.003,.238],[r+.0015,.2395],[r-.02,.2395],[r-.02,.2285]],0,56)
   lathe(p,M.old,[[r-.0008,.218],[r+.0048,.2203],
     [r+.0058,.225],[r+.0039,.229],[r-.0006,.2301]],0,56)
   for(let j=0;j<3;j++){
     const plate=group(p)
     plate.rotation.y=TAU*j/3+i*1.54
     if(i===0&&j===0)transom(plate,M,m)
     else inset(plate,M,m,i,j)
     roll(plate,r)
   }
   weld(p);sleeves.push(p)
 }
 return sleeves
}
