import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {build,translate,root} from '../tools/build.mjs'
import * as zh from '../src/mechanism.js'

// Translations must not change a voyage, invalidate saves or leave UI untranslated.
for(const file of fs.readdirSync(path.join(root,'src'))){
 if(!/\.(js|html|css)$/.test(file))continue
 const source=fs.readFileSync(path.join(root,'src',file),'utf8')
 assert.doesNotMatch(translate(source,file),/\p{Script=Han}/u,'Missing translation in '+file)
}
const localized=translate(fs.readFileSync(path.join(root,'src/mechanism.js'),'utf8'),'mechanism.js')
const en=await import('data:text/javascript;base64,'+Buffer.from(localized).toString('base64'))
for(const seed of [0,...Array.from({length:366},(_,n)=>20260101+n)]){
 const mission=zh.mission(seed)
 assert.deepEqual(en.mission(seed),mission)
 assert.deepEqual(en.fresh(seed),zh.fresh(seed))
}
for(const lang of ['zh-CN','en']){
 const html=await build({lang,single:false})
 assert(html.includes(lang==='en'?'Take the watch':'接过夜班'))
 assert(html.includes(lang==='en'?'href="./index.html"':'href="./en.html"'))
 assert(html.includes('issues/new?template=commercial.md'))
 assert(html.includes('SIL OPEN FONT LICENSE')||html.includes('SIL Open Font License'))
 assert(!html.includes('createRewardedVideoAd'))
 assert(!html.includes('<!--NOTICE-->'))
}
console.log('Both locales built. Voyage data and initial saves match.')
