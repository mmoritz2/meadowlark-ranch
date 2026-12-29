/* The club jacket: that it is sewn from the rider's own cloth, wears the colour and the crest of the club, changes with them at once, is for members and
   stays out of everything given at random. How it looks and that it is put on from the Clubhouse: qa-club-jacket.cjs. */
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {register} from 'node:module';
const lib=new URL('../assets/vendor/three/',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){if(s==='three')return{url:'${lib}build/three.module.js',shortCircuit:true};if(s.startsWith('three/addons/'))return{url:'${lib}examples/jsm/'+s.slice(13),shortCircuit:true};return n(s,c);}`));
const T=await import('three');
import {CLUB_CRESTS,CLUB_COLORS} from '../assets/club-state.js';
import {CREST_PATHS} from '../assets/club-crests.mjs';
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
let drawn=0;const pen=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?s=>({width:s.length*8}):()=>{if(k==='fillText')drawn++;},set:(o,k,v)=>{o[k]=v;return true;}});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>pen})};globalThis.Path2D=class{constructor(d){assert.match(d,/^m/i);}};
const {RIDER_OUTFITS}=await import('../assets/rider-clothes.js');
const {setClubJacket,clubJacketLook}=await import('../assets/rider-club-jacket.js');

test('every sign and colour a club can choose can be worn',()=>{
 assert.deepEqual(Object.keys(CREST_PATHS).sort(),[...CLUB_CRESTS].sort());
 for(const crest of CLUB_CRESTS)for(const color of CLUB_COLORS){setClubJacket({crest,color,name:'Misty Meadow'});assert.deepEqual(clubJacketLook(),{crest,color,name:'Misty Meadow'});}
});
test('nothing strange from outside gets on the jacket, and the same club is not painted twice',()=>{
 setClubJacket({crest:'<b>',color:'red',name:null});assert.deepEqual(clubJacketLook(),{crest:'horse',color:'#497657',name:''});
 assert.equal(setClubJacket({}),false);assert.equal(setClubJacket({color:'#885da6'}),true);assert.equal(setClubJacket({color:'#885da6'}),false);
});
test('it is dyed and painted once the first one is sewn, and a new club is on every jacket at once',async()=>{
 const J=await import('../assets/rider-club-jacket.js');setClubJacket({crest:'star',color:'#b35d69',name:'Clover Hill'});const S=J.clubJacketSheets(T),before=S.color.value.getHex(),v=S.back.t.version;drawn=0;
 setClubJacket({crest:'crown',color:'#436b99',name:'Star Club'});assert.notEqual(S.color.value.getHex(),before);assert.equal(S.back.t.version,v+1);assert.equal(drawn,'Star Club'.length);
});
test('one jacket among the outfits, with a construction of its own',()=>{
 const all=RIDER_OUTFITS.filter(o=>o.id==='club');assert.equal(all.length,1);assert.equal(RIDER_OUTFITS.length,49);assert.equal(all[0].design,0,'no printed pattern under the crest');
 const w=src('assets/rider-wardrobe.js');assert.match(w,/club:'club'/);assert.match(w,/family==='club'\?clubJacketFinish/);
});
test('only members put it on, and dice never do',()=>{
 const w=src('assets/features/tack-wardrobe.js');
 assert.match(w,/const myClub=\(\)=>\{const i=G\.clubs\?\.identity\?\.\(\);return i\?\.code&&!i\.canCreate\?i:null;\}/);
 assert.match(w,/if\(o\?\.id==='club'&&!myClub\(\)\)toast\(CLUB_FIRST\)/);assert.match(w,/if\(o\.id==='club'&&!myClub\(\)\)\{toast\(CLUB_FIRST\);return;\}/);
 assert.match(w,/OUTFITS\.filter\(o=>o\.id!=='club'\)\[Math\.floor\(Math\.random\(\)\*\(OUTFITS\.length-1\)\)\]/);
 assert.match(w,/setClubJacket\(myClub\(\)\|\|\{\}\)/,'a new crest is on the jacket within half a second');
});
test('one address for each shared file',()=>{
 const at=(f,n)=>src(f).match(new RegExp(n.replace('.','\\.')+"\\?v=[^'\"]+"))?.[0];
 assert.equal(at('assets/features/tack-wardrobe.js','rider-club-jacket.js'),at('assets/rider-wardrobe.js','rider-club-jacket.js'));
 assert.equal(at('assets/rider-club-jacket.js','club-crests.mjs'),at('assets/features/clubhouse-ui.js','club-crests.mjs'));
 assert.equal(at('assets/rider-club-jacket.js','runner.mjs'),at('assets/rider-road/pieces.js','runner.mjs'));
 assert.equal(at('assets/rider-club-jacket.js','rider-outdoor-finish.js'),at('assets/rider-wardrobe.js','rider-outdoor-finish.js'));
});
