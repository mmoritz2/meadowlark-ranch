import path from 'node:path';
import {PACKED} from '../../assets/packed-list.mjs';
// runtime-assets.json lists files the game never loads. `*` matches inside one folder only, so a new
// subfolder is always bundled until somebody has looked at it.
const pattern=text=>new RegExp('^'+text.split('*').map(part=>part.replace(/[.+?^${}()|[\]\\]/g,'\\$&')).join('[^/]*')+'$');
const cache=new WeakMap();
function rules(spec){
 if(!cache.has(spec)){
  const groups=spec.excluded??[];
  if(!Array.isArray(groups)||groups.some(g=>!Array.isArray(g?.paths)||!g.paths.length||typeof g.reason!=='string'||!g.reason.trim()))throw Error('Every excluded asset group needs paths and a reason');
  for(const text of groups.flatMap(g=>g.paths))if(typeof text!=='string'||!text.startsWith('assets/')||text.includes('..')||text.includes('**')||path.posix.normalize(text)!==text||/^assets\/\*/.test(text))throw Error('Invalid excluded asset path: '+text);
  cache.set(spec,groups.flatMap(g=>g.paths).map(text=>({text,match:pattern(text)})));
 }
 return cache.get(spec);
}
// The big models travel packed (assets/packed/, tools/pack-models.mjs). Code goes on naming the originals; GLTFLoader.js asks for the copies.
const packed=new Set(Object.keys(PACKED).map(name=>'assets/models/'+name));
export const isExcluded=(spec,file)=>packed.has(file)||rules(spec).some(rule=>rule.match.test(file));
export const unusedRules=(spec,files)=>rules(spec).filter(rule=>!files.some(file=>rule.match.test(file))).map(rule=>rule.text);
// Bundled code that names a left-out file would show a hole in the game, so it stops the build. A name with folders in front of it
// has to be that very file; a bare name (manifest.json) counts only if no bundled file is called the same.
export function namedExclusions(excludedFiles,sources,bundled=[]){
 const names=new Map(),kept=new Set(bundled.map(file=>path.posix.basename(file))),found=[];
 for(const file of excludedFiles){if(packed.has(file))continue;const base=path.posix.basename(file);if(!names.has(base))names.set(base,[]);names.get(base).push(file);}
 for(const [source,code] of sources)for(const match of code.matchAll(/[\w./-]*[\w-]\.(?:glb|gltf|bin|json|webp|jpg|png|js|mjs|css|ktx2|hdr|mp3|ogg|wav)\b/g)){
  const text=match[0].replace(/^(?:\.{0,2}\/)+/,''),same=names.get(path.posix.basename(text));if(!same)continue;
  for(const file of same)if(text.includes('/')?('/'+file).endsWith('/'+text):!kept.has(text))found.push(source+' names '+file);
 }
 return [...new Set(found)];
}
