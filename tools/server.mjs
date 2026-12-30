import http from 'node:http'
import path from 'node:path'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {root,list,build} from './build.mjs'
const media={
 '.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2',
 '.mp3':'audio/mpeg','.json':'application/json','.ogg':'audio/ogg','.bin':'application/octet-stream'
}
// Only generated HTML and explicitly bundled assets are ever served.
// The editor, credentials, checkpoints and raw audio are outside this root.
export async function preview({port=0,prefix='/Guideng/',studio=false}={}){
 const zh=Buffer.from(await build({studio,single:false}))
 const en=Buffer.from(await build({studio,single:false,lang:'en'}))
 const resources=new Set(list())
 const server=http.createServer((req,res)=>{
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('Cache-Control','no-store')
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end()}
   const target=(req.url||'/').split('?')[0]
   if(target==='/'&&prefix!=='/'){res.writeHead(303,{Location:prefix});return res.end()}
   if(target===prefix||target===prefix+'index.html'||target===prefix+'en.html'){
    const page=target===prefix+'en.html'?en:zh
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':page.length})
    return res.end(req.method==='HEAD'?undefined:page)
   }
   const from=prefix+'assets/',file=target.slice(from.length)
   if(!target.startsWith(from)||!resources.has(file)){res.writeHead(404);return res.end()}
   const src=path.join(root,'assets',file)
   res.writeHead(200,{'Content-Type':media[path.extname(src)]||'application/octet-stream','Content-Length':fs.statSync(src).size})
   if(req.method==='HEAD')return res.end()
   fs.createReadStream(src).on('error',()=>res.destroy()).pipe(res)
 })
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve)})
 const address='http://127.0.0.1:'+server.address().port+prefix
 return {server,address,close:()=>new Promise(done=>{server.close(done);server.closeAllConnections()})}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {address}=await preview({port:+process.env.PORT||8173})
 console.log('归灯 · 雾岬港　'+address)
}
