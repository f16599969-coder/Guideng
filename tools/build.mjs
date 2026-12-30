import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import esbuild from 'esbuild'
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
import ui from '../i18n/ui.mjs'
import watch from '../i18n/watch.mjs'
import plates from '../i18n/plates.mjs'
import harbor from '../i18n/harbor.mjs'
const text=n=>fs.readFileSync(path.join(root,n),'utf8').replace(/\r\n/g,'\n')
export const list=()=>fs.readdirSync(path.join(root,'assets')).sort().filter(name=>/^[a-z0-9_-]+\.(webp|hdr|mp3|jpg|json|woff2|bin|png|ogg)$/.test(name))
function data(){
 return Object.fromEntries(list().map(f=>{
 const ext=f.split('.').pop(),mime=({mp3:'audio/mpeg',ogg:'audio/ogg',woff2:'font/woff2',bin:'application/octet-stream',json:'application/json'})[ext]||'image/'+ext
 return [f,'data:'+mime+';base64,'+fs.readFileSync(path.join(root,'assets',f)).toString('base64')]
 }))
}
// Translate only first-party sources. Keep gameplay, saves and asset names shared.
export function translate(source,file){
 return [ui,watch,plates,harbor].reduce((s,fn)=>fn(s,file),source)
}
const english={
 name:'localize',
 setup(builder){
  builder.onLoad({filter:/\.js$/},args=>{
   if(path.dirname(args.path)!==path.join(root,'src'))return
   const file=path.basename(args.path)
   return {contents:translate(text('src/'+file),file),loader:'js',resolveDir:path.dirname(args.path)}
  })
 }
}
export async function build({studio=false,single=true,lang='zh-CN'}={}){
 if(!['zh-CN','en'].includes(lang))throw Error('Unknown locale '+lang)
 const en=lang==='en'
 const read=file=>en?translate(text('src/'+file),file):text('src/'+file)
 const js=(await esbuild.build({entryPoints:[path.join(root,'src/game.js')],write:false,minify:true,bundle:true,format:'iife',target:'es2020',plugins:en?[english]:[],define:{__STUDIO__:String(studio),__REWARDED__:'false'},legalComments:'inline'})).outputFiles[0].text
 const files=single?data():{}
 const extra=en?fs.readdirSync(path.join(root,'i18n')).filter(n=>n.endsWith('.css')).sort().map(n=>text('i18n/'+n)).join('\n'):''
 const switcher=single?'':'body:not([data-mode=title]) #language{display:none} #language{display:flex;align-items:center;text-decoration:none;color:#f0dfb9;border:1px solid #f7dda948;background:#10181799;font:500 13px var(--san);padding:0 12px;border-radius:3px} #language:hover,#language:focus-visible{background:#503820;color:#fff}'
 const css=esbuild.transformSync([read('style.css'),read('darkroom.css'),extra,switcher].join('\n'),{loader:'css',minify:true,target:'es2020'}).code.replace(/url\((["']?)(?:\.\/)?assets\/([a-z0-9_-]+\.[a-z0-9]+)\1\)/g,(full,q,file)=>{
   if(!single)return full
   if(!files[file])throw Error('Missing CSS asset '+file)
   const data=files[file]
   delete files[file]
   return 'url("'+data+'")'
 })
 const code=(single?'window.GD_FILES='+JSON.stringify(files)+';':'')+js
 const contacts=read('darkroom.html').split('<dialog id="etchOffer"')[0]
 const license=text('LICENSE').trim()
 const terms=en?license.slice(license.indexOf('Noncommercial License')):license.split('Noncommercial License')[0].trim()
 const notice=((en?'The Last Ferry · © 2026 f16599969-coder\nhttps://github.com/f16599969-coder/Guideng\n\n':'')+terms+'\n\n\n'+text(en?'licenses/NOTICE.en.txt':'licenses/NOTICE.txt').trim()).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const link=en?'<a id="language" href="./index.html" hreflang="zh-CN" lang="zh-CN">中文</a>':'<a id="language" href="./en.html" hreflang="en" lang="en">English</a>'
 return read('index.html').replace('<nav>','<nav>'+(single?'':link)).replace('<!--CONTACTS-->',()=>contacts).replace('<!--NOTICE-->',()=>notice.replace(/https:\/\/github\.com\/f16599969-coder\/Guideng\/issues\/new\?template=commercial\.md/g,url=>'<a style="color:inherit" target="_blank" rel="noopener noreferrer" href="'+url+'">'+url+'</a>')).replace('/*STYLE*/',()=>css).replace('/*GAME*/',()=>code.replace(/<\/script/gi,'<\\/script'))
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 for(const dir of ['dist','site/assets'])fs.mkdirSync(path.join(root,dir),{recursive:true})
 for(const lang of ['zh-CN','en']){
  const single=path.join(root,'dist','Guideng-'+lang+'.html')
  const web=path.join(root,'site',lang==='en'?'en.html':'index.html')
  fs.writeFileSync(single,await build({lang}))
  fs.writeFileSync(web,await build({lang,single:false}))
  console.log(path.basename(single),fs.statSync(single).size,'bytes /',path.basename(web),fs.statSync(web).size,'bytes')
 }
 for(const f of list())fs.copyFileSync(path.join(root,'assets',f),path.join(root,'site/assets',f))
 fs.writeFileSync(path.join(root,'site/.nojekyll'),'')
}
