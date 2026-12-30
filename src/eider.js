// The full-size White Egret, rebuilt in metres rather than enlarging the toy.
import * as T from 'three'
import {group,mesh,box,cylinder,ball,loop,lathe,ring,rod,wire,glow,material,basic,canvasMap,polar,knob,fuse,dynamic,v} from './workshop.js'
import {TAU,prng,clamp,lerp,ease,angle} from './mechanism.js'
import {weldInStages} from './batch.js'
import {rigging} from './rigging.js'
import {letter} from './letter.js'
import {label,circle} from './engrave.js'

const sections=[
 [0,2.757,0],[1.47,2.741,.021],[3.171,2.673,.054],[4.61,2.571,.086],
 [6.02,2.391,.135],[7.21,2.137,.213],[8.53,1.767,.302],[9.51,1.338,.422],
 [10.32,.897,.512],[10.93,.464,.611],[11.39,.139,.734],[11.48,.052,.746]]
const frames=[...sections.slice(1).reverse().map(([z,x,y])=>[-z,x,y]),...sections]
// Offset the wet plating slightly above the chine. UVs are continuous
// along each broadside, so rain, lettering and rivets have a physical scale.
function shell(g,mat,profile,cap=false){
 const pos=[],uv=[],indices=[],N=frames.length
 for(const s of [-1,1]){
  const base=pos.length/3
  for(let j=0;j<profile.length;j++){
   const [y,w,l,curve]=profile[j]
   for(let i=0;i<N;i++){
    const [z,x,r]=frames[i]
    pos.push(s*x*w,y+curve*r,z*l)
    uv.push(.5-s*z/22.96,(y+1.72+.23*r*curve)/4.424)
    const k=base+j*N+i
    if(i&&j){
     const a=k-N-1,b=k-N,c=k-1
     if(s===1)indices.push(a,c,b,c,k,b)
     else indices.push(a,b,c,c,b,k)
    }
    if(cap&&j===profile.length-1&&i&&s===1){
     const a=k-N*profile.length
     indices.push(a-1,a,k-1,k-1,a,k)
    }
   }
  }
 }
 const n=N*profile.length
 for(let i=1;i<profile.length;i++){
   const a=i*N,b=a+N-1
   indices.push(a-N,a,a+n,a-N,a+n,a+n-N,b-N,b+n,b,b-N,b+n-N,b+n)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices)
 geo.computeVertexNormals()
 return mesh(g,geo,mat)
}
function castings(M,S){
 const plated=material(0xffffff,.96,.86,{map:S.plates,roughnessMap:S.coatings,metalnessMap:S.coatings,normalMap:S.bumps,aoMap:S.coatings,normalScale:new T.Vector2(.89,.89)})
 plated.envMapIntensity=1.573
 plated.aoMapIntensity=.68
 plated.roughness=.857;plated.metalness=.739
 const color=(c,r=.76,m=.26)=>material(c,r,m,{normalMap:M.old.normalMap,normalScale:new T.Vector2(.18,.18),map:M.old.map})
 const ivory=color(0xe9d5ac,.656,.177),jade=color(0x213b40,.57,.49),rust=color(0x633325,.752,.32)
 const iron=color(0x333b3e,.514,.73),deck=material(0xffffff,.77,.01,{map:M.wood.map}),tar=color(0x1c2020,.743,.041),red=color(0xad3f23,.693,.126)
 const glass=new T.MeshPhysicalMaterial({color:0x87aac0,metalness:.13,roughness:.113,clearcoat:.613,transparent:true,opacity:.173,depthWrite:false,envMapIntensity:1.292})
 const wall=canvasMap(1296,324,(c,w,h)=>{
   // Backlit inner walls. Vary lamp spacing and lamp distance to the ceiling.
   c.fillStyle='#59402c';c.fillRect(0,0,w,h)
   for(let i=0;i<8;i++){
    const x=(i+.53)*w/8,y=63+Math.sin(i*13)*12
    const spot=c.createRadialGradient(x,y,5,x,y,i%3?171:121)
    spot.addColorStop(0,'#fff4cd');spot.addColorStop(.26,i%2?'#ffc073':'#ffd895')
    spot.addColorStop(.553,'#e7914c9a');spot.addColorStop(1,'#a5470f00')
    c.fillStyle=spot;c.fillRect(x-192,0,384,h)
   }
   for(let i=0;i<26;i++){
    c.fillStyle='rgba(45,23,11,.4)';c.fillRect(i*w/26,0,2,h)
   }
   for(let i=0;i<5;i++){
    c.fillStyle='#28160788';c.fillRect((i+.23)*w/5,129,101,68)
    c.fillStyle='#8659368f';c.fillRect((i+.23)*w/5+5,134,91,58)
   }
   c.fillStyle='#392216d9';c.fillRect(0,h*.758,w,h*.242)
 })
 const inside=material(0x583220,.65,.05,{map:wall,emissiveMap:wall,emissive:0xffcb85,emissiveIntensity:1.23})
 const warm=material(0xe9b675,.5,.12,{emissive:0xfcaf4b,emissiveIntensity:.18})
 const lamp=material(0xfce8cc,.21,.1,{emissive:0xffbf7d,emissiveIntensity:4.84})
 const rope=material(0xa5835a,.92,.05,{normalMap:M.leather.normalMap})
 // Use the existing alloy batch for plated ladder rungs and pins.
 const stay=material(0x545353,.61,.73),nickel=color(0x939286,.614,.67)
 return {plated,ivory,jade,rust,iron,deck,tar,red,glass,inside,warm,lamp,rope,stay,nickel}
}
function keel(g,C,M){
 shell(g,C.plated,[[-1.731,.068,.68,.425],[-1.611,.424,.776,.449],[-1.346,.736,.884,.484],[-.571,.894,.944,.46],
  [-.078,.936,.966,.419],[.554,.976,.981,.489],[1.23,.998,.992,.71],[1.89,1,1,.91],[2.117,.997,1,1]])
 shell(g,C.tar,[[1.394,1.003,.998,.766],[1.432,1.031,1,.776],[1.588,1.031,1,.79],[1.651,1.007,1,.795]])
 shell(g,C.iron,[[1.458,1.032,1.001,.777],[1.514,1.033,1.001,.785]])
 shell(g,C.ivory,[[1.846,1.006,1.002,.925],[1.907,1.006,1.002,.949]])
 shell(g,C.deck,[[2.105,1.,1.,1],[2.143,1.,1.,1]],true)
 shell(g,C.jade,[[2.123,1.006,1.002,1],[2.232,1.004,1.002,1]])
 // Flared bows, cast stems, hawse pipes and the white load marks.
 for(let side of [-1,1]){
  wire(g,C.iron,[[0,-1,side*10.76],[0,.08,side*11.09],[0,1.491,side*11.373],[0,2.99,side*11.525]],.092,16,7)
  for(let s of [-1,1]){
   const hawse=group(g,s*.995,1.999,side*10.11);hawse.rotation.y=s*Math.PI*.5-side*s*.509
   knob(hawse,C.tar,.195,.178,0,0,0,17)
   mesh(hawse,new T.TorusGeometry(.199,.033,7,18),C.iron,0,0,.082)
   const rank=group(g,s*2.208,1.036,side*6.95);rank.rotation.y=s*Math.PI*.5-side*s*.253
   for(let j=0;j<6;j++)box(rank,C.ivory,j%2?.073:.133,.036,.045,0,-.143*j,.026-j*.024,0)
  }
 }
 const name=letter('白   鷺   號','#172831','#efdeac',752,146,.73)
 const registry=letter('霧 岬 港　·　017','#13222a','#d1bf91',512,88,.622)
 for(let s of [-1,1]){
   const mark=group(g,s*2.738,1.012,0);mark.rotation.y=s*Math.PI/2;mark.rotateX(-.041)
   box(mark,C.jade,3.094,.672,.068,0,0,.024,.031)
   mesh(mark,new T.PlaneGeometry(2.95,.536),name,0,0,.06)
   mesh(mark,new T.PlaneGeometry(1.83,.196),registry,0,-.427,.039)
   for(let j=-2;j<=2;j++){
    const z=(j<0?-1:1)*(2.18+Math.abs(j)*1.391)
    const x=2.708-.0092*z*z
    if(!j)continue
    const rim=group(g,s*x,.981,z);rim.rotation.y=s*Math.PI/2-s*z*.033
    knob(rim,C.tar,.126,.099,0,0,.034,16)
    mesh(rim,new T.TorusGeometry(.128,.021,6,16),C.rust,0,0,.086)
   }
 }
}

function rail(g,C,pts,spacing=.82,h=1.04){
 for(let i=0;i<pts.length;i++){
   const [x,y,z]=pts[i],next=pts[i+1]
   if(!next)continue
   for(const [r,k] of [[.032,h],[.012,h*.61],[.012,h*.26]])rod(g,k===h?C.iron:C.stay,[x,y+k,z],[next[0],next[1]+k,next[2]],r,6)
   const n=Math.max(1,Math.round(Math.hypot(next[0]-x,next[2]-z)/spacing))
   for(let j=0;j<n+(i===pts.length-2?1:0);j++){
    const q=j/n,bx=lerp(x,next[0],q),by=lerp(y,next[1],q),bz=lerp(z,next[2],q)
    rod(g,C.iron,[bx,by-.123,bz],[bx,by+h,bz],.027,6)
    cylinder(g,C.jade,.052,.146,bx,by+.047,bz,8)
    if(h<.95&&Math.abs(bx)>2.35)cylinder(g,C.iron,.067,.019,bx,by+.047,bz,6,.084)
   }
 }
}
function trim(g,C,M){
 for(let s of [-1,1])for(let d of [-1,1]){
  const pts=sections.slice(1).map(([z,x,y])=>[s*(x-.032),2.214+y,d*z])
  rail(g,C,pts,1.297,.976)
  const stand=group(g,s*1.51,2.336,d*7.571)
  box(stand,C.iron,.372,.111,.869,0,0,0,.046)
  for(let k of [-1,1]){
   cylinder(stand,C.iron,.132,.382,0,.23,k*.246,14)
   cylinder(stand,C.iron,.154,.08,0,.438,k*.246,16)
  }
  const hose=group(g,s*1.14,2.522,d*8.79);hose.rotation.y=-s*.36*d
  for(let j=0;j<5;j++)loop(hose,C.rope,.304-.047*j,.031,j*.004,0,0,23)
  wire(hose,C.rope,[[.305,.034,0],[.41,.036,.278],[.52,.036,.351],[.58,.071,.724]],.029,11,5)
  // The rubbing strake is shielded by reclaimed hanging fenders.
  const fender=group(g,s*2.688,1.632,d*4.38);fender.rotation.y=s*Math.PI/2-d*.18*s
  fender.rotateX(-.173)
  mesh(fender,new T.TorusGeometry(.386,.104,7,23),C.tar)
  wire(fender,C.rope,[[-.079,.297,.04],[-.091,.546,.036],[.018,.916,-.131],[.064,.657,-.069],[.081,.309,.028]],.018,10,5)
 }
 for(let s of [-1,1]){
  const mooring=group(g,0,2.649,s*9.81)
  cylinder(mooring,C.iron,.252,.059,0,0,0,14)
  cylinder(mooring,C.iron,.183,.356,0,.206,0,14)
  cylinder(mooring,C.jade,.24,.073,0,.396,0,16)
  for(let d of [-1,1]){
   wire(mooring,C.stay,[[.12*d,.211,0],[.31*d,.161,.11*s],[.41*d,.164,.3*s],[.486*d,.36,.741*s]],.022,11,6)
  }
 }
}
function quarters(g,C,M,lit){
 const blocks=group(g,0,2.214,0)
 const deck=group(blocks)
 box(deck,C.jade,4.221,.237,13.919,0,.084,0,.085)
 box(deck,C.jade,4.143,.617,13.718,0,.452,0,.067)
 box(deck,C.ivory,4.093,.292,13.748,0,2.276,0,.055)
 for(let j=0;j<=9;j++){
  const z=(j-4.5)*1.37
  box(deck,C.iron,5.284,.073,.132,0,2.396,z,0)
 }
 // All windows open onto a real corridor with a lit inner partition,
 // shutter slats, ceiling fixtures and alternating timber benches.
 const wallpaper=mesh(blocks,new T.PlaneGeometry(13.221,2.184),C.inside,.13,1.158,0)
 wallpaper.rotation.y=Math.PI/2
 const opposite=mesh(blocks,new T.PlaneGeometry(13.221,2.184),C.inside,-.13,1.158,0)
 opposite.rotation.y=-Math.PI/2
 const lightRod=group(blocks)
 const r=prng(821)
 for(let s of [-1,1]){
   box(blocks,C.warm,.088,.05,13.343,s*.342,1.81,0,0)
   for(let j=0;j<8;j++){
    const z=(j-3.5)*1.594
    cylinder(lightRod,C.rust,.037,.372,.877*s,2.177,z,6)
    cylinder(lightRod,C.iron,.216,.091,.877*s,1.967,z,9,.111)
    ball(lightRod,C.lamp,.09,.877*s,1.847,z,10)
    box(blocks,C.deck,1.428,.15,.527,s*.956,.678,z,.026)
    box(blocks,C.warm,1.423,.63,.071,s*.967,.949,z+.273,.017)
    box(blocks,C.deck,1.475,.061,.092,s*.967,1.294,z+.273,.013)
    box(blocks,C.deck,1.351,.146,.356,s*1.053,1.557,z+.24,0)
   }
   // Recessed glass is set inside a two-step mahogany reveal.
   for(let j=-5;j<=5;j++){
    const z=j*1.183
    if(!j)continue
    const port=group(blocks,s*2.017,1.448,z)
    box(port,C.wood||M.wood,.142,.127,1.196,0,-.657,0,.012)
    box(port,C.ivory,.116,.096,1.131,0,.631,0,.009)
    box(port,M.wood,.158,1.286,.159,0,.014,-.555,.017)
    box(port,C.jade,.149,1.291,.053,s*.013,.012,-.442,.004)
    box(port,C.glass,.022,1.193,1.057,0,.001,.024,0)
    box(port,C.ivory,.061,1.236,.036,s*.083,.006,.033,0)
    box(port,C.ivory,.063,.038,1.101,s*.083,.329,.029,0)
    // Several venetian shades are halfway down after the crossing.
    const drop=r()
    const n=drop>.76?11:drop>.5?4:drop>.29?2:0
    for(let i=0;i<n;i++)box(port,C.warm,.047,.081,.975,-s*.094,.559-i*.086,0,0).rotation.z=s*.421
    if(n){
      rod(port,C.rope,[-s*.11,.597,.35],[-s*.11,-.21,.35],.007,4)
      rod(port,C.rope,[-s*.11,.597,-.35],[-s*.11,-.21,-.35],.007,4)
    }
   }
   for(let k of [-1,1]){
    box(blocks,C.ivory,.129,2.336,.481,s*2.019,1.238,k*6.65,.03)
    box(blocks,M.wood,.138,2.167,.143,s*2.034,1.235,k*.551,.012)
    box(blocks,C.jade,.19,2.441,.075,s*2.021,1.174,k*.739,0)
    box(blocks,C.jade,.077,2.142,.476,s*2.083,1.175,k*.244,.017)
    box(blocks,C.glass,.084,.973,.359,s*2.098,1.521,k*.241,.021)
    box(blocks,C.warm,.029,.878,.28,s*2.145,1.523,k*.241,.021)
    rod(blocks,M.old,[s*2.168,.957,k*.081],[s*2.168,1.296,k*.081],.014,6)
   }
   for(let j=-4;j<=4;j++){
    if(!j)continue
    const z=j*1.663
    cylinder(blocks,C.iron,.047,2.486,s*2.457,1.242,z,8)
    cylinder(blocks,C.jade,.069,.27,s*2.457,.106,z,9)
    rod(blocks,C.iron,[s*2.457,2.002,z],[s*2.457,2.441,z+.363],.024)
    rod(blocks,C.iron,[s*2.457,2.002,z],[s*2.457,2.441,z-.363],.024)
   }
   for(let k of [-1,1]){
     box(blocks,C.ivory,1.641,.441,.113,.987*k,1.89,6.831*s,.021)
     box(blocks,C.glass,1.713,1.071,.031,.998*k,1.253,6.862*s,0)
     for(let j=-1;j<=1;j++)box(blocks,M.wood,.081,1.288,.074,k*(1.028+j*.78),1.339,s*6.873,0)
     mesh(blocks,new T.PlaneGeometry(.951,1.884),C.inside,.907*k,1.14,s*6.412).rotation.y=s<0?Math.PI:0
   }
   box(blocks,C.jade,.875,2.26,.126,0,1.17,s*6.846,.036)
   knob(blocks,C.warm,.197,.123,0,1.539,s*6.864,16)
 }
 box(blocks,C.iron,5.461,.154,14.431,0,2.478,0,.072)
 box(blocks,C.ivory,5.418,.117,14.387,0,2.564,0,.041)
 box(blocks,C.deck,5.297,.064,14.287,0,2.623,0,.028)
 box(blocks,C.deck,5.347,.036,14.273,0,2.668,0,.015)
 for(let s of [-1,1]){
  for(let k of [-1,1]){
   rail(blocks,C,[[s*2.571,2.65,0],[s*2.571,2.65,k*6.865],[s*2.459,2.65,k*7.009],[s*.025,2.65,k*7.009]],1.211,.916)
   // The exterior lamp is hooded to protect dark adaptation.
   const bulb=group(blocks,s*2.237,2.076,k*3.211)
   cylinder(bulb,C.jade,.084,.146,0,.106,0,10)
   cylinder(bulb,C.iron,.087,.134,0,.045,0,12,.206)
   ball(bulb,C.lamp,.079,0,-.069,0,12)
   lit.push(glow(blocks,s*2.267,2.023,k*3.211,1.59,0xffbc64,.413))
  }
 }
}

function bridges(g,C,M,lit,lines){
 for(let s of [-1,1]){
  const b=group(g,0,4.873,4.579*s)
  if(s>0)b.rotation.y=Math.PI
  box(b,C.jade,3.611,.167,2.908,0,.094,0,.05)
  box(b,C.deck,3.418,.778,2.727,0,.546,0,.054)
  box(b,M.wood,3.422,.163,2.714,0,.851,0,.042)
  box(b,C.iron,3.588,.191,2.931,0,2.229,-.07,.052)
  box(b,C.jade,3.972,.109,3.256,0,2.316,-.099,.054)
  box(b,C.ivory,3.902,.069,3.187,0,2.369,-.097,.032)
  box(b,C.deck,3.837,.057,3.077,0,2.423,-.089,.032)
  box(b,M.wood,2.387,1.539,.084,0,1.499,.637,.017)
  mesh(b,new T.PlaneGeometry(2.787,1.48),C.inside,0,1.412,.518).rotation.y=Math.PI
  for(let j=-2;j<=2;j++){
    const z=-1.401,x=j*.814
    box(b,C.ivory,.103,1.393,.111,x,1.527,z,.012).rotation.x=-.147
    if(j<2){
     const screen=box(b,C.glass,.727,1.21,.032,x+.406,1.527,z,0)
     screen.rotation.x=-.147
     box(b,C.iron,.746,.042,.07,x+.406,1.974,z-.068,0)
     knob(b,C.iron,.036,.087,x+.406,1.974,z-.106,8)
     lines.wiper(s,j,x+.406,1.974,z)
    }
  }
  for(let k of [-1,1]){
    for(let j=-1;j<=1;j++){
     box(b,M.wood,.078,1.326,.092,1.638*k,1.498,j*1.334,0)
     box(b,C.glass,.027,1.312,.853,1.647*k,1.507,j*.877,0)
    }
    box(b,C.ivory,.066,1.207,.065,1.65*k,1.508,-.49,0)
    box(b,C.ivory,.066,1.207,.065,1.65*k,1.508,.49,0)
    box(b,C.jade,.114,1.337,1.993,1.684*k,1.531,1.089,.026)
    box(b,C.warm,.122,.936,.581,1.693*k,1.573,.711,.017)
    box(b,M.wood,.136,.074,.621,1.708*k,1.711,.711,0)
    mesh(b,new T.PlaneGeometry(1.781,1.277),C.inside,.036*k,1.507,-.447).rotation.y=k*Math.PI/2
    box(b,C.jade,.437,.518,.779,1.872*k,1.077,-.704,.063)
    const lamp=k===1?M.mint:M.red
    cylinder(b,lamp,.137,.267,2.018*k,1.154,-1.022,12)
    cylinder(b,C.iron,.147,.043,2.019*k,1.311,-1.022,12)
    lit.push(glow(b,2.041*k,1.201,-1.057,1.14,k>0?0x40dd85:0xfb260e,.51))
   }
   box(b,C.jade,3.232,1.883,.056,0,1.308,1.344,0)
   knob(b,C.iron,.207,.158,0,2.641,-.859,14)
   knob(b,C.lamp,.167,.174,0,2.641,-.862,14)
   for(let s of [-1,1])rod(b,C.iron,[.18*s,2.371,-.943],[.18*s,2.631,-.842],.042,6)
   // A ladder to the wheelhouse deck and life rings lashed along its rail.
   for(let k of [-1,1]){
     rod(b,C.iron,[k*.343,-2.427,-3.132],[k*.343,.41,-2.476],.041,7)
     wire(b,C.ivory,[[k*.343,.037,-2.567],[k*.343,.487,-2.44],[k*.343,.593,-2.143],[k*.343,.132,-1.918]],.037,9,6)
   }
   for(let i=0;i<9;i++){
    const y=-2.34+i*.291,z=-3.13+i*.066
    rod(b,M.wood,[-.339,y,z],[.339,y,z],.056,6)
   }
   for(const sign of [-1,1]){
    const wheel=group(b,2.615*sign,.497,-.22)
    wheel.rotation.y=sign*Math.PI/2
    mesh(wheel,new T.TorusGeometry(.378,.085,9,36),C.red)
    mesh(wheel,new T.TorusGeometry(.489,.016,5,32),C.rope)
    // Two retaining hooks with a ferrule on the upper guardrail.
    for(const u of [-.171,.171]){
      wire(wheel,C.iron,[[u,.219,.071],[u,.269,.112],[u,.451,.094],[u,.455,-.061],[u,.387,-.087]],.017,6,4)
      rod(wheel,C.rope,[u-.038,.41,-.044],[u+.038,.41,-.044],.042,6)
    }
    for(let i=0;i<4;i++){
     const a=TAU*(i+.35)/4
     mesh(wheel,new T.TorusGeometry(.378,.088,8,5,.398),C.ivory).rotation.z=a-.199
     rod(wheel,C.rope,[.37*Math.cos(a),.37*Math.sin(a),0],[.494*Math.cos(a),.494*Math.sin(a),0],.033,6)
    }
   }
 }
}
function ironwork(g,C,M){
 const stack=group(g,0,4.879,0);stack.rotation.x=.071
 cylinder(stack,C.jade,1.087,.401,0,.151,0,30,1.19)
 cylinder(stack,C.iron,.961,.314,0,.463,0,40,1.092)
 cylinder(stack,C.red,.845,3.99,0,2.492,0,36,.928)
 cylinder(stack,C.ivory,.878,.402,0,3.492,0,40,.892)
 cylinder(stack,C.tar,.867,1.057,0,4.159,0,40,.889)
 for(const i of [.72,1.93,3.294,3.68,4.344,4.691])loop(stack,C.iron,.949-.017*i,.027,i,0,0,36)
 cylinder(stack,C.tar,.844,.018,0,4.706,0,30)
 for(let k of [-1,1]){
  rod(stack,C.iron,[k*.969,.47,.154],[k*.947,4.067,.158],.059,8)
  for(let i=0;i<5;i++)box(stack,C.iron,.28,.069,.085,k*.927,.657+i*.83,.147,.017)
  for(let s of [-1,1]){
    rod(g,C.stay,[k*.724,8.235,s*.436],[2.145*k,4.944,s*2.516],.021,6)
    const vent=group(g,1.37*k,4.917,s*1.626)
    cylinder(vent,C.ivory,.169,1.243,0,.602,0,16)
    ball(vent,C.ivory,.219,0,1.178,0,12)
    knob(vent,C.red,.192,.123,0,1.177,.154*s,14)
    knob(vent,C.tar,.162,.123,0,1.177,.161*s,14)
  }
 }
 for(let j=0;j<11;j++)rod(stack,C.nickel,[-.231,.732+j*.308,-.968],[.231,.732+j*.308,-.968],.016,5)
 for(let s of [-1,1]){
  rod(stack,C.iron,[s*.218,.562,-.96],[s*.218,4.03,-.96],.017,5)
  cylinder(g,C.ivory,.073,3.591,s*1.063,6.591,-.89,9)
  const whistle=cylinder(g,M.old,.049,.714,1.041*s,8.494,-1.176,17,.207)
  whistle.rotation.x=Math.PI/2
  knob(g,C.tar,.177,.023,1.041*s,8.494,-1.534,17)
  box(g,C.iron,1.599,.241,.426,0,5.105,2.101*s,.063)
 }
}

function rig(g,C,M,lit,lines){
 for(let s of [-1,1]){
  const mast=group(g,0,2.48,s*8.364)
  mast.rotation.x=-s*.057
  const c=Math.cos(mast.rotation.x),sn=Math.sin(mast.rotation.x)
  const aboard=([x,y,z])=>[x,mast.position.y+c*y-sn*z,mast.position.z+sn*y+c*z]
  cylinder(mast,M.wood,.072,7.71,0,3.854,0,15,.163)
  for(let i=0;i<5;i++){
    cylinder(mast,C.iron,.162-.018*i,.114,0,.451+i*1.671,0,15)
  }
  box(mast,M.wood,2.553,.132,.129,0,5.883,0,.025)
  cylinder(mast,C.iron,.194,.098,0,7.497,0,12)
  cylinder(mast,C.lamp,.126,.278,0,7.678,0,14)
  cylinder(mast,C.iron,.047,.096,0,7.864,0,14,.151)
  ball(mast,M.old,.051,0,7.981,0,8)
  lit.push(glow(mast,0,7.681,0,2.04,0xffbf74,.703))
  for(let k of [-1,1]){
    lines.span([[k*1.125,5.883,0],[0,5.15,0]].map(aboard),.024)
    lines.span([[k*1.62,-.023,k*.014],[0,6.954,0]].map(aboard),.021)
    lines.span([[k*1.193,5.864,0],[0,7.01,0]].map(aboard),.013)
    lines.span([[1.138*k,5.86,.01],[1.261*k,3.856,.137],[1.692*k,.495,.066]].map(aboard),.013,1,.049,10)
    // A sheave at each yardarm, a cleat for the fall, and a short
    // turnbuckle on the taut stay. The securing point is on the rail.
    rod(mast,C.iron,[1.653*k,.057,0],[1.593*k,.491,0],.046,6)
    rod(mast,C.nickel,[1.462*k,.495,.063],[1.731*k,.495,.063],.026,7)
    rod(mast,C.iron,[1.597*k,.464,.003],[1.597*k,.496,.077],.038,7)
    cylinder(mast,C.iron,.073,.157,1.138*k,5.881,0,9)
    knob(mast,M.old,.041,.053,1.138*k,5.799,.047,10)
    rod(mast,C.nickel,[1.431*k,.791,.012*k],[1.383*k,.998,.012*k],.032,7)
  }
  lines.span([[0,9.612,7.989*s],[0,2.977,11.24*s]],.017)
  lines.span([[0,9.814,7.981*s],[.11,9.32,5.069*s],[.139,9.243,3.097*s],[0,9.392,s*.917+.283]],.022,0,.061,14)
  // Tarp-covered tender and swing davits stowed amidships.
  const b=group(g,1.993*s,5.819,0)
  const body=ball(b,C.ivory,.43,0,.012,0,18)
  body.scale.set(1.047,.926,4.631)
  const tarp=ball(b,C.jade,.416,0,.069,0,19)
  tarp.scale.set(1.172,.641,4.86)
  for(let j of [-1,1]){
    wire(b,C.ivory,[[s*.39,-1.021,1.346*j],[s*.39,.517,1.346*j],[s*.242,.748,1.346*j],[0,.764,1.346*j]],.053,10,6)
    wire(b,C.rope,[[0,.76,1.346*j],[-.35,.077,1.346*j],[0,-.329,1.346*j],[.356,.071,1.346*j],[0,.76,1.346*j]],.022,11,5)
   }
 }
 return lines.finish()
}
// A loose halyard and a narrow red pennant. Shape is integrated from the
// hoist so gusts change the angle of every fold without scaling the cloth.
function flag(g,C){
 const h=11,w=25,vertices=w*h,pos=new T.BufferAttribute(new Float32Array(vertices*3),3),uv=new T.BufferAttribute(new Float32Array(vertices*2),2),idx=[]
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=i+j*w
  uv.setXY(k,i/(w-1),j/(h-1))
  if(i&&j)idx.push(k-w-1,k-w,k,k,k-1,k-w-1)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',pos);geometry.setAttribute('uv',uv);geometry.setIndex(idx)
 const mat=C.red.clone();mat.side=T.DoubleSide
 const cloth=dynamic(mesh(g,geometry,mat,0,9.85,7.984));cloth.frustumCulled=false
 function tick(t,yaw,speed,wind){
   const d=Math.atan2((wind?.x??4.5)+speed*Math.sin(yaw),(wind?.z??1.7)+speed*Math.cos(yaw))-yaw
   const za=Math.cos(d),xa=Math.sin(d)
   for(let j=0;j<h;j++){
     let x=.032,z=0,y=-j*.083
     for(let i=0;i<w;i++){
       const k=i+j*w,u=i/(w-1),φ=t*8.314-7.8*u+j*.03
       const a=Math.sin(φ+Math.sin(φ*.38)*.73)*.468+Math.sin(12.8*t-19*u+j*.063)*.361
       const along=.11*Math.cos(a),across=.11*Math.sin(a)
       pos.setXYZ(k,x,y+.447*u*j/(h-1),z)
       x+=along*xa+across*za;z+=along*za-across*xa
       y+=.014*Math.cos(φ*.83)-.012+Math.sin(φ*1.68+t*3.14)*.019
     }
   }
   pos.needsUpdate=true;geometry.computeVertexNormals()
 }
 return {tick,tip:out=>out.fromBufferAttribute(pos,w-1).add(cloth.position)}
}
export async function steamFerry(scene,M,S,breathe=()=>Promise.resolve()){
 const g=group(scene),shells=group(g),C=castings(M,S),lit=[]
 keel(shells,C,M);await breathe('ship keel')
 trim(shells,C,M);await breathe('ship trim')
 quarters(shells,C,M,lit);await breathe('ship quarters')
 const lines=rigging(shells)
 bridges(shells,C,M,lit,lines);await breathe('ship bridges')
 ironwork(shells,C,M)
 const trimRig=rig(shells,C,M,lit,lines);await breathe('ship rig')
 const cloth=flag(g,C)
 C.glass.transparent=false
 await weldInStages(shells,breathe);await breathe('ship weld')
 C.glass.transparent=true
 shells.traverse(o=>{if(o.material===C.glass){o.castShadow=false;o.receiveShadow=false}})
 function tick(time,dt,speed,flash,moor,dir,wind,weather=1){
   cloth.tick(time,g.rotation.y,speed,wind)
   trimRig(time,g.rotation.y,speed,wind,weather)
   C.inside.emissiveIntensity=1.564+.051*Math.sin(time*20.6)
   for(let j=0;j<lit.length;j++){
    lit[j].material.opacity=(.516+.029*Math.sin(time*16.3+j))*((j>=lit.length-2&&flash)?2.16:1)
    if(j>=lit.length-2)lit[j].scale.setScalar(flash?5.52:2.04)
   }
 }
 return {g,shells,lit,C,tick,ensign:cloth.tip}
}