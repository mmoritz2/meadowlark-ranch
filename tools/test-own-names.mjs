/* Names of our own: what this game shows, and what its files say, must not use names that belong to another horse game.
   The names stand here as numbers only, so that this file is no list of them. A new one:
   node tools/test-own-names.mjs --number "some name"
   Ids in the code and in saves may keep an old word (written-with-hyphens or inOnePiece); only spoken names count. */
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';
const root=new URL('../',import.meta.url).pathname;
const number=t=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return 4294967296*(2097151&b)+(a>>>0);};
const plain=t=>t.toLowerCase().replace(/[’`\\]+/g,"'").replace(/\s+/g,' ').trim();
if(process.argv[2]==='--number'){for(const t of process.argv.slice(3))console.log(number(plain(t)));process.exit(0);}
const NOT_OURS=new Set([
 1124114401680229,1570065273386739,1663053820826260,1776503019555254,1859796124330465,1933218591182986,1941465094158616,
 2500500865573936,2516257889754577,2731485356053137,2784576449320656,2816759165423312,3214178024577795,3392827169015233,
 4296314131431041,4311367438751601,4539719461311565,4612641554781983,4644480403196164,4804741059344067,5231385915354832,
 5375682193625597,5479142132040056,5689471881999917,5744888217295520,5861496537107543,5905902959360744,6091528964116316,
 6115745014971494,6184022165778849,6187892107318825,629064743551527,6315557503597510,633685594618586,6386944459483816,
 6620736180385522,6633472687561351,6940138079554207,6955507713464343,7260739427051048,7351641359271817,7364952521655216,
 7402530636645949,7442583766370573,7464704636090703,7680518765778586,8327048281458852,8394549655304058,85331068933377,
 8675514667041279,8769882291166194,8906868964196967,8927777308206675,8998417250243366,
]);
/* Runs of words with nothing but a space between them, in pieces of one to five words. */
export function foreignNames(text){
 const found=[];
 for(const [run] of text.toLowerCase().replace(/\\?['’`]/g,"'").matchAll(/[a-z][a-z'-]*(?:[ \n]+[a-z][a-z'-]*)*/g)){
  const w=run.split(/[ \n]+/).map(x=>x.replace(/^[-']+|[-']+$/g,'')).filter(Boolean);
  for(let i=0;i<w.length;i++)for(let n=1,t='';n<=5&&i+n<=w.length;n++){t+=(n>1?' ':'')+w[i+n-1];if(t.length>3&&NOT_OURS.has(number(t)))found.push(t);}
 }
 return found;
}
/* Letters written before the renaming still quote the old word for the week's points; they must stay recognisable. */
const KEEPS={'assets/ranch-letters.mjs':2};
test('no shipped file uses a name that belongs to another horse game',()=>{
 const files=execFileSync('git',['ls-files','assets','mobile/scripts','mobile/web','*.html','*.webmanifest','mobile/*.json'],{cwd:root,maxBuffer:1e8,encoding:'utf8'}).split('\n')
  .filter(f=>/\.(js|mjs|cjs|css|html|webmanifest)$/.test(f)&&!/\/vendor\/|^tools\/|^review\/|^docs\//.test(f)||/^assets\/breed-thumbnails\/index\.json$/.test(f));
 assert.ok(files.length>300);
 const bad=files.map(f=>[f,foreignNames(readFileSync(root+f,'utf8'))]).filter(([f,n])=>n.length>(KEEPS[f]||0));
 assert.deepEqual(bad.map(([f,n])=>f+': '+[...new Set(n)].join(', ')),[]);
});
test('the guard sees a name in a label, over a line break and in any case',()=>{
 const some=['wild','mode'].join(' '),shown=`{label:'${some}'}`;
 assert.equal(foreignNames(shown).length,1);assert.equal(foreignNames(shown.toUpperCase().replace(' ','\n   ')).length,1);assert.equal(foreignNames("{'"+some.replace(' ','-')+"':1}").length,0);
});
