/* Reads the sources of the game and lists every place of the save that they write, so that a test can ask whether each of
   them has a rule in assets/ranch-shape.mjs. No page, no browser: a text search that errs on the side of finding too much. */
import {readFileSync,readdirSync} from 'node:fs';
const ROOT=new URL('../../../',import.meta.url),SAVES=/syncSave\(|\.sync\(|save\.ensure|SAVE_ENSURES|freshSave\(/,
 /* A file of rules that gets the save handed over (kept-dates.mjs): it calls it s and knows some of its old places. */
 RULES=t=>/\((?:s|save)\b[^()]*\)\s*(?:\{|=>)/.test(t)&&/\b(?:s|save)\??\.(?:horses|decor|tack|pass|inbox|story|lbClaims|streakLast|wk|coins|gems|stats|trophies|hunt|house)\b/.test(t);
/* Every folder of ours: a feature may live in a new one (assets/wreath-road/). */
const js=dir=>readdirSync(new URL(dir,ROOT),{withFileTypes:true}).flatMap(f=>f.isDirectory()?f.name==='vendor'?[]:js(dir+f.name+'/'):/\.m?js$/.test(f.name)?[dir+f.name]:[]);
export const sources=()=>['ranch3d.html',...js('assets/')].map(f=>[f,readFileSync(new URL(f,ROOT),'utf8')]);

const PUT='\\s*(=(?!=|>)|\\+\\+|--|\\.(?:push|unshift|add)\\(|[-+*]=|\\?\\?=|\\|\\|=|&&=)',DEEP='((?:\\??\\.[A-Za-z_$][\\w$]*(?![\\w$]*\\()|\\[(?:[^\\][]|\\[[^\\]]*\\]){1,80}\\])*)';
/* From the "{" at i: the keys of the object that is written there, and its end. null when it is a block of code. */
export function literal(t,i){
 const out=[];let d=0,quote='',word='',fresh=true;
 for(let j=i;j<t.length&&j<i+6000;j++){
  const c=t[j];
  if(quote){if(c==='\\'){j++;continue;}if(c===quote)quote='';else if(d===1&&fresh)word+=c;continue;}
  if(c==='\''||c==='"'||c==='`'){quote=c;continue;}
  if(c==='/'&&t[j+1]==='*'){j=t.indexOf('*/',j)+1;continue;}
  if(c==='/'&&t[j+1]==='/'){j=t.indexOf('\n',j);continue;}
  if('{[('.includes(c)){if(d===1&&c==='('&&fresh&&word)return out.length?{keys:out,end:j}:null;d++;if(d===1){word='';fresh=true;}else if(c==='['&&d===2&&fresh)word='[';continue;}
  if('}])'.includes(c)){d--;if(!d){if(fresh&&/^[\w$]+$/.test(word))out.push(word);return {keys:out,end:j};}continue;}
  if(d!==1)continue;
  if(c===','){if(fresh&&/^[\w$]+$/.test(word))out.push(word);word='';fresh=true;continue;}
  if(c===':'&&fresh){if(/^[\w$-]+$/.test(word))out.push(word);fresh=false;continue;}
  if(c===';'||c==='='&&fresh)return null;
  if(fresh&&!/\s/.test(c))word+=c;
 }
 return null;
}
/* The end of a statement, and the objects written in it: s.x=s.x||{a:1,b:2} */
function written(t,i){
 const out=[];let d=0,quote='';
 for(let j=i;j<t.length&&j<i+4000;j++){
  const c=t[j];
  if(quote){if(c==='\\')j++;else if(c===quote)quote='';continue;}
  if(c==='\''||c==='"'||c==='`'){quote=c;continue;}
  if(c==='{'){const o=/(=>|\))\s*$/.test(t.slice(Math.max(0,j-6),j))?null:literal(t,j);if(o&&!d)out.push(o.keys);if(o){j=o.end;continue;}d++;continue;}
  if('[('.includes(c)){d++;continue;}
  if('}])'.includes(c)){if(--d<0)break;continue;}
  if(!d&&(c===';'||c===','))break;
 }
 return out;
}
/* Where the block ends in which i stands. */
function scopeEnd(t,i){
 let d=0,quote='';
 for(let j=i;j<t.length&&j<i+9000;j++){
  const c=t[j];
  if(quote){if(c==='\\')j++;else if(c===quote)quote='';continue;}
  if(c==='\''||c==='"'||c==='`'){quote=c;continue;}
  if(c==='/'&&t[j+1]==='*'){j=t.indexOf('*/',j)+1;continue;}
  if(c==='/'&&t[j+1]==='/'){j=t.indexOf('\n',j);continue;}
  if(c==='{')d++;else if(c==='}'&&--d<0)return j;
 }
 return Math.min(t.length,i+9000);
}
const steps=v=>[...v.matchAll(/\.([A-Za-z_$][\w$]*)|\[((?:[^\][]|\[[^\]]*\])*)\]/g)].map(m=>m[1]??'[]').filter(k=>k!=='length');
/* [{file, root:'save'|'horse'|'tack', path:['pass','pts'], keys:['a','b']|undefined, text}] */
export function saveWrites(files=sources(),tops){
 const out=[],TOPS=new Set(tops||files.flatMap(([,t])=>SAVES.test(t)||RULES(t)?[...t.matchAll(/(?<![\w.$])(?:s|sv)\.([A-Za-z_$][\w$]*)\s*=(?!=|>)/g)].map(m=>m[1]):[]));
 for(const [file,t] of files){
  if(!SAVES.test(t)&&!RULES(t))continue;
  /* What this file calls the save: the word it takes in its hand when it writes, and the usual ones. */
  const called=re=>[...new Set([...t.matchAll(re)].map(m=>m[1]))];
  const saves=[...new Set(['s','sv',...called(/(?:syncSave|\.sync|\.ensure|SAVE_ENSURES\.push)\(\(?(\w+)\)?=>/g),...called(/\b(\w+)=(?:freshSave|\w+\.fresh|G\.save\.fresh)\(\)/g)])],horses=[...new Set(['h','foal','horse',...called(/(?:\.ensureHorse|HORSE_ENSURES\.push)\(\(?(\w+)\)?=>/g)])];
  for(const [root,names] of [['save',saves],['horse',horses]])for(const m of t.matchAll(new RegExp('(?<![\\w.$])(?:'+names.join('|')+')\\??\\.([A-Za-z_$][\\w$]*)'+DEEP+PUT,'g')))
   out.push({file,root,path:[m[1],...steps(m[2])],text:t.slice(m.index,m.index+80).split('\n')[0],keys:m[3].includes('=')||m[3].endsWith('(')?written(t,m.index+m[0].length):[]});
  /* A place that got a short name first: const H=s.hunt; … H.weeks={}. As far as the block goes in which it got it, and in the
     functions of this file that take the same short name: rollState(st,s). */
  const under=(root,at,name,part)=>{for(const w of part.matchAll(new RegExp('(?<![\\w.$])'+name+'\\??\\.([A-Za-z_$][\\w$]*)'+DEEP+PUT,'g')))
   out.push({file,root,short:true,path:[...at,w[1],...steps(w[2])],text:part.slice(w.index,w.index+80).split('\n')[0],keys:w[3].includes('=')||w[3].endsWith('(')?written(part,w.index+w[0].length):[]});};
  const heads=[...t.matchAll(/\(([\w$]+(?:=[^,()]*)?(?:,[\w$]+(?:=[^,()]*)?)*)\)\s*(?:=>\s*)?\{/g)].map(m=>[m[1].split(',').map(p=>p.split('=')[0]),m.index+m[0].length]),given=new Map();
  for(const [root,names] of [['save',saves],['horse',horses]])for(const m of t.matchAll(new RegExp('(?<![\\w.$])(\\w+)=(?:'+names.join('|')+')\\??\\.([A-Za-z_$][\\w$]*)((?:\\??\\.[A-Za-z_$][\\w$]*)*)(?![\\w$(.[])','g'))){
   if([...saves,...horses].includes(m[1]))continue;const from=m.index+m[0].length,at=[m[2],...steps(m[3])];under(root,at,m[1],t.slice(from,scopeEnd(t,from)));given.set(m[1]+' '+root+' '+at.join('.'),[root,at,m[1]]);
  }
  for(const [root,at,name] of given.values())for(const [taken,from] of heads)if(taken.includes(name))under(root,at,name,t.slice(from,scopeEnd(t,from)));
  /* And one that is handed over under its own name: countTry(story,m). */
  for(const [taken,from] of heads)for(const name of taken)if(name.length>3&&TOPS.has(name))under('save',[name],name,t.slice(from,scopeEnd(t,from)));
  for(const m of t.matchAll(/(?<![\w$])(?:statBump|stat)\('(\w+)'/g))if(!/El$/.test(m[1]))out.push({file,root:'save',path:['stats',m[1]],text:t.slice(m.index,m.index+80).split('\n')[0],keys:[]});
  /* A horse, or a piece of tack, that is written down in one go. */
  for(const [root,re,must] of [['horse',/\bcolors:/g,['breed','level']],['tack',/\brarity(?::|,)/g,['slot','bonus']]])for(const m of t.matchAll(re)){
   for(let i=m.index,n=0;i>0&&n<4000;i--,n++)if(t[i]==='{'){const o=literal(t,i);if(o&&o.end>m.index){if(must.every(k=>o.keys.includes(k)))out.push({file,root,path:[],keys:[o.keys],text:t.slice(i,i+80).split('\n')[0]});break;}}
  }
 }
 return out;
}
