// One additional texture read per surface. All wear is attached to local
// coordinates, so a witness mark turns with the wheel that received it.
// RGB is a *data* texture. Red describes oxidation, green the two flanks
// of cuts and blue the film of oil left by handling.
import {Vector4} from 'three'
const recipes=new WeakMap(),installed=new WeakSet()

export function benchFinishes(M,texture,compact){
 if(compact&&texture.image.width!==512){
  const scaled=document.createElement('canvas')
  scaled.width=scaled.height=512
  const ctx=scaled.getContext('2d',{alpha:false})
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(texture.image,0,0,512,512)
  texture.image=scaled
  texture.needsUpdate=true
 }
 texture.anisotropy=Math.min(compact?2:3,texture.anisotropy)
 recipes.set(M,{texture,library:new Map()})
 M.desk=coat(M.desk,M,'varnish',[0,0,0,0])
}

const include=(src,name,code)=>src.replace('#include <'+name+'>',p=>p+'\n'+code)

// Change the geometric normal before the renderer evaluates direct light,
// shadow and image-based lighting. dFdx(Height) is distance across a pixel,
// so a groove naturally disappears at the resolving limit of the camera.
const polishing=`
 vec3 hx=dFdx(-vViewPosition),hy=dFdy(-vViewPosition);
 vec3 east=cross(hy,normal),north=cross(normal,hx);
 float area=dot(hx,east);
 vec3 widthGrad=(east*dFdx(cutDepth)+north*dFdy(cutDepth))*sign(area)/max(.00000007,abs(area));
 normal=normalize(normal-widthGrad*inversesqrt(1.+22.*dot(widthGrad,widthGrad)));
`
const foundation=`
 varying vec4 vBench;
 uniform vec4 operation;
 uniform sampler2D patina;
 float toolWave(float radians){
   float q=fwidth(radians);
   return sin(radians)*(1.-smoothstep(.71,3.07,q));
 }
`

const shades={
  mark:`
    // White enamel and shell inlay are distinct from gilt foil. Never
    // obscure the sigils: oxidation and the turning pattern end at a cut.
    vec2 q=vMapUv*2.-1.;
    float rad=length(q);
    float fromEdge=operation.x>0.?min(1.-rad,rad-operation.x):1.-rad;
    float lip=1.-smoothstep(.009,.063,fromEdge);
    float bearing=atan(q.y,q.x+.00001);
    float spread=1./max(.01,1.-operation.x);
    float r=(rad-operation.x)*spread;
    float slot=smoothstep(.084,.192,r)*(1.-smoothstep(.804,.915,r));
    float relief=smoothstep(.071,.329,diffuseColor.g);
    float leaf=smoothstep(.117,.551,diffuseColor.r);
    float shell=smoothstep(.495,.808,diffuseColor.g);
    float lightEtch=max(leaf,relief);
    vec3 grain=texture2D(patina,operation.zw+q*1.233).rgb;
    float salts=grain.r-.441,tool=grain.g-.499,glaze=grain.b-.328;
    float bloom=smoothstep(.216,.449,salts+.142*lip);
    float metal=smoothstep(.339,.495,salts+tool*.84+.102*lip);
    float dent=1.-smoothstep(.003,.029,fromEdge);
    float score=toolWave(rad*1227.-2.1*salts);
    // Intersecting shallow rose-engine passes are cut before lacquering.
    float fan=sin(24.*bearing);
    float fillet=toolWave(345.*rad+4.64*fan)+toolWave(345.*rad-4.64*fan);
    float hatch=.5*max(0.,fillet)*slot*(1.-lightEtch)*operation.y;
    // The medallions lie in a shallow socket. Handling is concentrated
    // on the rims while the glassy pool beneath each sign remains clean.
    float sector=mod(bearing+.39269908,.78539816)-.39269908;
    float radius=.5*(1.+operation.x);
    float d=length(vec2(rad*cos(sector)-radius,rad*sin(sector)))*spread;
    float badge=step(.95,operation.y);
    float socket=badge*(1.-smoothstep(.323,.369,d));
    float shadow=badge*(1.-smoothstep(.008,.046,abs(d-.355)));
    float clear=1.-.75*socket;
    hatch*=clear;metal*=clear;tool*=clear;
    vec3 base=diffuseColor.rgb;
    float dusty=clear*smoothstep(.3,.46,salts+.144*lip-.187*glaze);
    float old=clear*clamp(.629*salts-.012*score+.29*bloom,-.38,.356);
    vec3 enamel=base*(1.056-old+.75*tool+.091*hatch-.119*socket);
    enamel=mix(enamel,vec3(.074,.208,.167),.393*dusty);
    enamel=mix(enamel,vec3(.356,.187,.061),metal*.419);
    vec3 gold=base*vec3(1.212,1.124,1.033)*(.973+.319*tool-.112*salts);
    gold=mix(gold,base*1.039,shell);
    diffuseColor.rgb=mix(enamel,gold,lightEtch)*(1.-.215*dent-.316*shadow);
    float rough=.388+.159*salts+.202*bloom-.263*glaze-.027*hatch-.046*socket;
    roughnessFactor=clamp(mix(rough,.295+.096*shell+.156*salts,lightEtch)+.282*abs(tool),.227,.618);
    metalnessFactor=mix(.247,.511-.29*shell,lightEtch);
    float cutDepth=.00162*relief-.00222*leaf*(1.-relief)+.000034*clear*score*(1.-lightEtch)-.000206*hatch-.00121*metal+.000864*tool;
  `,
  bronze:`
    // The diagonal projection crosses fillets without changing texture
    // scale. A narrow ring of satin finish follows the turned shoulders.
    vec3 p=vBench.xyz;
    vec2 local=vec2(p.x+.223*p.y-.085*p.z,p.y*.926+p.z+.041*p.x);
    vec3 pat=texture2D(patina,local*.664+vec2(.421,.183)).rgb;
    float salts=pat.r-.414,gash=pat.g-.498,oil=pat.b-.323;
    float edge=vBench.w;
    float pressure=operation.x*smoothstep(.284,.634,abs(p.x));
    float hand=clamp(.56*edge+pressure+1.41*oil,0.,1.);
    // Only copper and its alloys carry verdigris. Painted parts show
    // exposed bronze at corners, steel stays neutral.
    float copper=smoothstep(.052,.319,diffuseColor.r-diffuseColor.b);
    float paint=1.-smoothstep(.42,.761,metalnessFactor);
    float pits=smoothstep(.248,.453,salts+.18*gash-.114*hand);
    float fleck=smoothstep(.318,.441,salts-.392*gash+.117*edge-.09*hand);
    float green=copper*pits*(1.-.941*hand);
    vec3 patinated=diffuseColor.rgb*(1.053-.563*salts+.246*hand+.732*gash);
    patinated=mix(patinated,vec3(.091,.194,.139),.574*green);
    patinated=mix(patinated,vec3(.407,.22,.069),paint*.647*fleck);
    float pitch=toolWave((p.y+length(p.xz)*.157)*1177.);
    diffuseColor.rgb=patinated*(1.+.019*pitch);
    metalnessFactor=clamp(metalnessFactor-.364*green+.371*paint*fleck,.05,.975);
    roughnessFactor=clamp(roughnessFactor+.119*salts+.16*green-.121*hand-.156*oil+.198*abs(gash),.231,.843);
    float cutDepth=.001322*gash-.00118*pits-.000351*fleck+.000049*pitch;
  `,
  glass:`
    vec3 p=vBench.xyz;
    vec2 q=vec2(p.x+.196*p.y,p.z+.943*p.y);
    vec3 pat=texture2D(patina,q*.614+vec2(.486,.37)).rgb;
    float nick=abs(pat.g-.497);
    float oil=smoothstep(.405,.767,pat.b);
    float salt=smoothstep(.728,.952,pat.r);
    float facing=abs(dot(normal,normalize(vViewPosition)));
    float edge=pow(1.-min(facing,1.),3.);
    roughnessFactor=clamp(.104+oil*.233+nick*.546+.116*salt,.092,.479);
    diffuseColor.a=.128+.387*edge+.132*oil+.189*nick+.069*salt;
    diffuseColor.rgb+=vec3(.22,.206,.159)*oil+.183*nick;
    float cutDepth=-.00047*nick+.000294*salt;
  `,
  varnish:`
    vec2 t=vMapUv+vec2(.177,.33);
    vec3 pat=texture2D(patina,t*vec2(1.671,1.264)).rgb;
    float streak=pat.g-.501;
    float dull=pat.r-.431;
    float shellac=pat.b-.349;
    float casework=operation.x;
    float edge=casework*(1.-smoothstep(.05,.354,min(vMapUv.y,1.-vMapUv.y)));
    float rub=smoothstep(.279,.422,dull+.125*edge-.46*streak);
    diffuseColor.rgb*=1.06-.35*dull-.15*edge+.75*streak;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.276,.094,.037),.317*rub);
    roughnessFactor=clamp(roughnessFactor*(.852-.137*casework)+.179*dull-.207*shellac+.199*abs(streak),.286,.851);
    float cutDepth=.00214*streak-.00157*rub;
  `
}

function coat(m,M,kind,op){
 const table=recipes.get(M)
 if(!table)return m
 const k=m.uuid+kind+op.join(',')
 if(table.library.has(k))return table.library.get(k)
 const dest=m.clone(),prepare=m.onBeforeCompile,key=m.customProgramCacheKey()
 dest.name='Etch '+kind
 dest.customProgramCacheKey=()=>key+' / '+kind
 dest.onBeforeCompile=function(shader,renderer){
   // Let foundry supply the packed colour and finish channels first.
   prepare.call(this,shader,renderer)
   shader.uniforms.patina={value:table.texture}
   shader.uniforms.operation={value:new Vector4(...op)}
   shader.vertexShader='varying vec4 vBench;\n'+include(shader.vertexShader,'begin_vertex',`
     float lip=1.-smoothstep(.083,.276,abs(abs(normal.y)-.687));
     vBench=vec4(position,lip);
     #ifdef USE_INSTANCING
       // Quantise to the fixed relay cell. Offset the material once per
       // socket without letting the texture swim as an arm crosses centre.
       vBench.xz+=.319*floor(instanceMatrix[3].xz/.716+2.);
     #endif
   `)
   shader.fragmentShader=foundation+include(shader.fragmentShader,'normal_fragment_maps',shades[kind]+polishing)
 }
 table.library.set(k,dest)
 return dest
}
export const chasing=(m,M,ratio=0,engine=0,offset=0)=>coat(m,M,'mark',[ratio,engine,offset*.376,offset*.139])
export const mahogany=M=>coat(M.wood,M,'varnish',[1,0,0,0])
// The object's real rigid transform and packed surface are only available
// after weld -> foundry -> tighten. Install once at init, before preheating.
export function surfacePass(root,M,grip=null){
 if(installed.has(root))return
 function visit(o,key){
  key=key||o===grip
  const m=o.material
  if(o.isMesh&&m?.visible){
   if(m.map===M.brass.map)o.material=coat(m,M,'bronze',[key?1:0,0,0,0])
   else if(m===M.glass)o.material=coat(m,M,'glass',[0,0,0,0])
  }
  for(const c of o.children)visit(c,key)
 }
 visit(root,false)
 installed.add(root)
}
