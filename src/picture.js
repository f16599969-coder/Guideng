import * as T from 'three'

// Embedded assets get one short-lived object URL per file. Feeding a scene
// full of multi-megabyte Data URLs to fetch repeatedly forces URL parsing,
// escaping and decoding on the input thread. The H5 ZIP uses relative URLs.
export function asset(file){
 const f=globalThis.GD_FILES
 if(!f?.[file])return './assets/'+file
 const data=f[file]
 if(!data.startsWith('data:')||!URL.createObjectURL)return data
 try{
   const prefix=data.indexOf(','),type=data.slice(5,data.indexOf(';')),chunk=data.slice(prefix+1)
   const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(chunk):(()=>{const str=atob(chunk),out=new Uint8Array(str.length);for(let i=0;i<str.length;i++)out[i]=str.charCodeAt(i);return out})()
   return f[file]=URL.createObjectURL(new Blob([bytes],{type}))
 }catch{return data}
}
const loader=new T.TextureLoader()
let tier=0
// Select the material atlas budget once, before the first decode. Manual
// framebuffer quality can change in the middle of a level independently.
export function materialBudget(touch,quality){
 tier=quality==='lite'?2:touch&&quality==='auto'?1:0
}
function dimensions(name){
 const low=tier===2
 if(!tier)return
 if(/^(alloy|desk|wood|hide)/.test(name)){
   const w=name.startsWith('alloy')?low?640:896:name.startsWith('wood')?low?640:1024:low?512:768
   return [w,w]
 }
 if(name==='etch-patina')return [512,512]
 if(name==='anchorage')return low?[1116,446]:[1586,634]
 if(name==='squall'||name==='daybreak')return low?[1452,528]:[1892,688]
 if(name.startsWith('plating'))return low?[1152,288]:[1536,384]
 if(/^(marker|signal|boulder|cliff)/.test(name)){
   const w=low?384:name.endsWith('r')||name==='signale'?512:640
   return [w,w]
 }
}
export async function imageAsset(name,srgb=false,flipY=false,wrap=false){
 const url=asset(name+'.webp'),target=dimensions(name)
 let map
 if(typeof createImageBitmap==='function'){
   try{
     const data=await fetch(url).then(r=>r.blob())
     const bitmap=await createImageBitmap(data,{imageOrientation:flipY?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none',
       ...(target?{resizeWidth:target[0],resizeHeight:target[1],resizeQuality:'high'}:{})})
     map=new T.Texture(bitmap);map.needsUpdate=true
   }catch{}
 }
 if(!map){
   map=await loader.loadAsync(url)
   if(target){
     const c=document.createElement('canvas')
     c.width=target[0];c.height=target[1]
     const g=c.getContext('2d');g.imageSmoothingQuality='high'
     g.drawImage(map.image,0,0,...target)
     map.image=c;map.needsUpdate=true
   }
 }
 map.name=name
 if(srgb)map.colorSpace=T.SRGBColorSpace
 map.flipY=flipY;map.anisotropy=tier===2?2:4
 if(wrap)map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}

// Keep the physical print coordinates of the engraving. Only the number
// of device samples is scaled. The full-resolution log chart is retained.
export function enamelSize(w,h){
 return w!==h||w<768||!tier?w:tier===2?Math.round(w*.5):Math.round(w*.75)
}
