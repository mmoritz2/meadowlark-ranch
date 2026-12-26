// node tools/make-start-pack.mjs [--check] [--out DIR] [ROOT] — the page's game code and the 570 files it imports, packed into a few
// files in start/, in the same order and with the same identities (a module that is imported under two ?v= stamps
// stays two modules, as in the browser). Part of tools/make-ship-files.mjs, the last step before a build is shipped.
//
// The pack is named after the page: its file is called like the content of the page's import map and game code. A page
// that was changed after packing asks for a name that is not there and then loads the single files, as it always did;
// helpers on localhost never use the pack. --check says whether pack and sources still belong together.
// Needs esbuild, which the native app already uses: npm ci --prefix mobile  (or ESBUILD=/path/to/node_modules/esbuild)
import {createHash} from 'node:crypto';import {readFileSync,writeFileSync,existsSync,mkdirSync,readdirSync,rmSync} from 'node:fs';import {join,resolve,dirname,basename} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createRequire} from 'node:module';
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,16),O='http://x/',PAGE=O+'ranch3d.html';
const between=(s,a,b)=>{const i=s.indexOf(a);if(i<0)throw Error('The page has no '+a);const j=s.indexOf(b,i+a.length);return s.slice(i+a.length,j);};
export function readPage(html){
 const map=between(html,'<script type="importmap">','</script>'),code=between(html,'<script id="gameModule" type="text/plain">','</script>');
 return {map,code,id:hash(map+code)};
}
function resolver(map){
 const im=JSON.parse(map).imports,exact={},folders=[];
 for(const k in im)if(k.endsWith('/'))folders.push([k.startsWith('./')?new URL(k,O).href:k,new URL(im[k],O).href]);else exact[k.startsWith('./')?new URL(k,O).href:k]=new URL(im[k],O).href;
 return (s,from)=>{if(exact[s])return exact[s];for(const [k,v] of folders)if(s.startsWith(k))return v+s.slice(k.length);if(!/^(\.|\/|http)/.test(s))throw Error('No address for '+s+' in '+from);const u=new URL(s,from).href;return exact[u]||u;};
}
// The imports whose address is put together while the game runs. Any other one stops the tool.
// Two of them ask for a lost module under a new address, because a browser may remember that it was lost:
// packed, the first try asks for the part and every later one for the same part with ?again=.
const PUT_TOGETHER=[["import('./pet-autorig.js?v=quick-load-1'+(revision?'&build='+revision:'')+(autorigTry?'&again='+autorigTry:''))","__again(autorigTry,()=>import('./pet-autorig.js?v=quick-load-1'))"],
 ["import('../pet-library.js?v=pl4'+(REAL.again?'&again='+REAL.again:''))","__again(REAL.again,()=>import('../pet-library.js?v=pl4'))"],["import('./pet-bird-rig.js'+new URL(import.meta.url).search)","import('./pet-bird-rig.js?v=creatures-1')"]];
export function prepareSource(code,home){
 for(const [a,b] of PUT_TOGETHER)code=code.replaceAll(a,()=>b);
 return code.replaceAll('import.meta.url','__home('+JSON.stringify(home)+')');
}
function askAgain(text){
 const s=text.replace(/__again\(([\w$.]+),\(\)=>import\("(\.\/part-[A-Z0-9]+\.js)"\)\)/g,(_,n,part)=>'import("'+part+'"+('+n+'?"?again="+'+n+':""))');
 if(s.includes('__again('))throw Error('A second try for a lost part was packed in an unknown shape: '+s.slice(s.indexOf('__again('),s.indexOf('__again(')+120));
 return s;
}
async function findEsbuild(root){
 const places=[process.env.ESBUILD,join(root,'mobile/node_modules/esbuild')].filter(Boolean);
 for(const p of places)if(existsSync(p))return createRequire(join(p,'package.json'))(p);
 throw Error('esbuild is not there. Run: npm ci --prefix mobile   (or set ESBUILD to its folder)');
}
// esbuild writes the letters of texts as \u2192 and so on, but leaves those inside of /patterns/ as they are. There the same way of writing
// means the same, too. In a tagged template (String.raw`→`) it would not, so such a place stops the packer.
export function plainLetters(code){
 const tagged=code.match(/[\w$)\]]`(?:[^`\\]|\\[^])*`/g)?.find(t=>/[^\x00-\x7f]/.test(t));if(tagged)throw Error('A tagged template with a special letter cannot be packed: '+tagged.slice(0,120));
 return code.replace(/(\\*)([^\x00-\x7f])/g,(all,slashes,letter)=>{if(slashes.length%2)slashes=slashes.slice(1);return slashes+'\\u'+letter.charCodeAt(0).toString(16).padStart(4,'0');});
}
export async function makeStartPack(root,out=join(root,'start'),{edit=x=>x}={}){
 const es=await findEsbuild(root),html=edit(readFileSync(join(root,'ranch3d.html'),'utf8')),{map,code,id}=readPage(html),find=resolver(map),inputs={},open=[];
 const plugin={name:'page',setup(p){
  p.onResolve({filter:/.*/},r=>r.kind==='entry-point'?{path:PAGE,namespace:'page'}:{path:find(r.path,r.importer),namespace:'page'});
  p.onLoad({filter:/.*/,namespace:'page'},r=>{
   if(r.path===PAGE)return {contents:prepareSource(code,'./ranch3d.html'),loader:'js'};
   const u=new URL(r.path),path=decodeURIComponent(u.pathname.slice(1)),bytes=readFileSync(join(root,path));inputs[path]=hash(bytes);
   const s=prepareSource(bytes.toString('utf8'),'./'+path+u.search);
   for(const m of s.matchAll(/(?<![\w.$*/'"`])import\((?!\s*['"][^'"]*['"]\s*\))[^)]*\)/g))if(!/^\s*(\*|\/\/)/.test(s.slice(s.lastIndexOf('\n',m.index)+1,m.index)))open.push(path+': '+m[0]);
   return {contents:s,loader:'js'};
  });}};
 // ascii: a single wide letter (an arrow, an emoji) in a file of ten million makes the browser keep two bytes for every letter of it.
 const r=await es.build({entryPoints:{[id]:'game'},bundle:true,format:'esm',splitting:true,outdir:out,entryNames:'[name]',chunkNames:'part-[hash]',plugins:[plugin],write:false,metafile:true,target:'es2022',minifyWhitespace:true,minifySyntax:true,legalComments:'none',logLevel:'error',charset:'ascii',banner:{js:'const __home=p=>new URL(p,document.baseURI).href;'}});
 if(open.length)throw Error('An import with an address put together at run time cannot be packed (see PUT_TOGETHER):\n  '+open.join('\n  '));
 const files=r.outputFiles.map(f=>({name:basename(f.path),bytes:Buffer.from(plainLetters(f.text.includes('__again(')?askAgain(f.text):f.text))}));
 mkdirSync(out,{recursive:true});for(const f of readdirSync(out))if(/^(part-[A-Z0-9]+|[0-9a-f]{16})\.js$/.test(f)||f==='pack.json')rmSync(join(out,f));
 for(const f of files)writeFileSync(join(out,f.name),f.bytes);
 const pack={note:'made by tools/make-start-pack.mjs from ranch3d.html and the files below; make it again before every ship',id,files:files.map(f=>f.name).sort(),inputs:Object.fromEntries(Object.entries(inputs).sort(([a],[b])=>a<b?-1:1))};
 writeFileSync(join(out,'pack.json'),JSON.stringify(pack,null,1)+'\n');
 return {...pack,bytes:files.reduce((s,f)=>s+f.bytes.length,0),biggest:Math.max(...files.map(f=>f.bytes.length))};
}
// [] when the pack in start/ belongs to this page and these sources.
export function checkStartPack(root,dir=join(root,'start')){
 let pack;try{pack=JSON.parse(readFileSync(join(dir,'pack.json'),'utf8'));}catch{return ['there is no pack'];}
 const wrong=[];if(readPage(readFileSync(join(root,'ranch3d.html'),'utf8')).id!==pack.id)wrong.push('ranch3d.html was changed after packing');
 for(const f of pack.files)if(!existsSync(join(dir,f)))wrong.push('missing: start/'+f);if(!pack.files.includes(pack.id+'.js'))wrong.push('the pack has no file for its page');
 for(const [f,h] of Object.entries(pack.inputs))if(!existsSync(join(root,f)))wrong.push('gone: '+f);else if(hash(readFileSync(join(root,f)))!==h)wrong.push('changed after packing: '+f);
 return wrong;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2),o=args.indexOf('--out'),out=o>=0?resolve(args.splice(o,2)[1]):undefined,root=resolve(args.find(a=>!a.startsWith('--'))||join(dirname(fileURLToPath(import.meta.url)),'..'));
 if(args.includes('--check')){const wrong=checkStartPack(root,out);if(wrong.length){console.error('The start pack does not fit. Run: node tools/make-ship-files.mjs\n  '+wrong.slice(0,12).join('\n  '));process.exit(1);}console.log('the start pack fits');}
 else{const p=await makeStartPack(root,out);console.log('start pack '+p.id+': '+p.files.length+' files, '+(p.bytes/1e6).toFixed(2)+' MB, from '+Object.keys(p.inputs).length+' files');}
}
