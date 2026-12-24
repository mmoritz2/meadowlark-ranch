// node tools/make-file-list.mjs [--check] [ROOT] — writes files.json: which content every file of this build has, and
// which pages belong to it. sw.js answers a returning player's files from the cache by this list, so it must be made
// again as the LAST step before a build is shipped. --check changes nothing and says what does not fit.
// A forgotten list cannot break the game: when the page is not the one in the list, sw.js asks the network as before.
import {createHash} from 'node:crypto';import {readFileSync,readdirSync,writeFileSync,existsSync} from 'node:fs';import {join,resolve,dirname,extname} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
export const PAGES=['ranch3d.html'];
// What a browser may ask for while playing. Sources, notes and studies stay out; a file that is not listed is simply asked from the network.
const KINDS=new Set(['.js','.mjs','.json','.css','.glb','.bin','.hdr','.webp','.png','.jpg','.jpeg','.svg','.woff2','.mp3','.m4a','.ogg','.wav','.wasm','.ktx2']);
const FOLDERS=['assets','start']; // start/ is the code pack; it lies beside assets/ so that the app, which copies assets/, does not carry the code twice
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,16);
// The live horses and the reins still load files from review/: only those folders that the game's code names.
function reviewFolders(root,files){const out=new Set();for(const f of [...PAGES,...files.filter(f=>/\.(js|mjs|json)$/.test(f))]){const s=readFileSync(join(root,f),'utf8');for(const m of s.matchAll(/review\/([A-Za-z0-9_-]+)\//g))if(existsSync(join(root,'review',m[1])))out.add('review/'+m[1]);}return [...out].sort();}
export function makeFileList(root){
 const files=[];const walk=d=>{for(const e of readdirSync(join(root,d),{withFileTypes:true})){if(e.name.startsWith('.')||e.name.startsWith('_')||e.name==='node_modules')continue;const p=d+'/'+e.name;if(e.isDirectory())walk(p);else if(e.isFile()&&KINDS.has(extname(e.name).toLowerCase()))files.push(p);}};
 for(const d of FOLDERS)if(existsSync(join(root,d)))walk(d);for(const d of reviewFolders(root,files.slice()))walk(d);
 const list={note:'made by tools/make-file-list.mjs; make it again before every ship',pages:{},files:{}};
 for(const p of PAGES)list.pages[p]=hash(readFileSync(join(root,p)));
 for(const f of [...new Set(files)].sort())list.files[f]=hash(readFileSync(join(root,f)));
 return list;
}
export const listText=list=>JSON.stringify(list).replaceAll('","','",\n"').replaceAll('":{"','":{\n"')+'\n';
// What does not fit: [path, what is wrong]
export function compareLists(was,now){const out=[];for(const part of ['pages','files']){const a=was?.[part]||{},b=now[part];for(const p in b)if(a[p]!==b[p])out.push([p,p in a?'changed':'missing in the list']);for(const p in a)if(!(p in b))out.push([p,'no longer there']);}return out;}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2),check=args.includes('--check'),root=resolve(args.find(a=>!a.startsWith('--'))||join(dirname(fileURLToPath(import.meta.url)),'..'));
 const now=makeFileList(root),path=join(root,'files.json');let was=null;try{was=JSON.parse(readFileSync(path,'utf8'));}catch{}
 const wrong=compareLists(was,now);
 if(check){if(wrong.length){console.error('files.json does not fit this build ('+wrong.length+' files). Run: node tools/make-file-list.mjs');for(const [p,w] of wrong.slice(0,12))console.error('  '+w+': '+p);process.exit(1);}console.log('files.json fits: '+Object.keys(now.files).length+' files');}
 else{writeFileSync(path,listText(now));console.log('files.json: '+Object.keys(now.files).length+' files, '+wrong.length+' entries changed');}
}
