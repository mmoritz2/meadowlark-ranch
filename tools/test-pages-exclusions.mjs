/* What _config.yml keeps off the website must be something nobody asks for: the app has left the same files out for long, and runs. */
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync,statSync} from 'node:fs';import {join} from 'node:path';
import {isExcluded} from '../mobile/scripts/asset-exclusions.mjs';import {AHEAD_FILES,AHEAD_VIEWS,EARLY_FILES,RIDER_FILES} from '../assets/early-files.mjs';import {packedAddress} from '../assets/packed-models.mjs';
const root=new URL('../',import.meta.url).pathname,read=f=>readFileSync(join(root,f),'utf8'),spec=JSON.parse(read('mobile/runtime-assets.json'));
// Jekyll: an entry is a beginning, or a pattern whose * also matches "/".
const rules=read('_config.yml').split('\n').filter(l=>/^ +- /.test(l)).map(l=>l.replace(/^ +- /,'').trim().replace(/^"(.*)"$/,'$1'));
const off=f=>rules.some(r=>f.startsWith(r)||new RegExp('^'+r.split('*').map(s=>s.replace(/[.+?^${}()|[\]\\]/g,'\\$&')).join('.*')+'$').test(f));
const walk=d=>readdirSync(join(root,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):[d+'/'+e.name]);
test('whatever is kept off the website is left out of the app too',()=>{
 const files=walk('assets'),gone=files.filter(off);assert.ok(gone.length>200);assert.deepEqual(gone.filter(f=>!isExcluded(spec,f)&&!spec.excludedExtensions.some(x=>f.endsWith(x))),[]);
 assert.equal(files.filter(f=>off(f)&&/\.(js|mjs|css)$/.test(f)&&!/rider-authored-head/.test(f)).length,0,'code stays');
 for(const f of files.filter(f=>/horse-imports\/black-dragon|dragon-motions/.test(f)))assert.ok(!off(f),f+' is still worn on the website');
});
test('pages, start pack and everything fetched early are there',()=>{
 for(const f of ['ranch3d.html','index.html','breeds.html','tack-studio.html','credits.html','store.html','files.json','start/pack.json','sw.js','manifest.webmanifest'])assert.ok(!off(f),f);
 for(const f of [...EARLY_FILES,...RIDER_FILES,...AHEAD_FILES,AHEAD_VIEWS]){const at=(packedAddress(f)||f).replace(/^\.\//,'').split('?')[0];assert.ok(!off(at),at);assert.ok(statSync(join(root,at)).size,at);}
});
test('the website stays well below the 1 GB that GitHub allows',()=>{
 const size=['assets','start','review'].flatMap(walk).filter(f=>!off(f)).reduce((n,f)=>n+statSync(join(root,f)).size,0);assert.ok(size<800e6,Math.round(size/1e6)+' MB');
});
