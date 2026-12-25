import path from 'node:path';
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
export const isExcluded=(spec,file)=>rules(spec).some(rule=>rule.match.test(file));
export const unusedRules=(spec,files)=>rules(spec).filter(rule=>!files.some(file=>rule.match.test(file))).map(rule=>rule.text);
// Bundled code that names a left-out file would show a hole in the game, so it stops the build.
export function namedExclusions(excludedFiles,sources){
 const names=new Map(excludedFiles.map(file=>[path.posix.basename(file),file])),found=[];
 for(const [source,code] of sources)for(const match of code.matchAll(/[\w.-]+\.(?:glb|gltf|bin|json|webp|jpg|png|js|mjs|css|ktx2|hdr|mp3|ogg|wav)\b/g)){
  const file=names.get(match[0]);if(file)found.push(source+' names '+file);
 }
 return [...new Set(found)];
}
