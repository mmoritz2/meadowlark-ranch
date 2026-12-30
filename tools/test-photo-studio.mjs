/* node --test tools/test-photo-studio.mjs : the rules of the photo studio, without the game */
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {ALBUMS,TASKS,PAY,finds,progress} from '../assets/photo-studio/albums.mjs';
import {clean,record,total} from '../assets/photo-studio/keep.mjs';
import {createOrbit,LIMIT} from '../assets/photo-studio/orbit.mjs';
import {STICKERS,hit} from '../assets/photo-studio/stickers.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),DIR='assets/photo-studio/';
const empty={see:[],cam:{high:2,down:.1,lens:40,far:60},day:.42,elev:50,rain:false,snow:false,stars:false,sky:.5,bow:false,region:'meadows',places:[],shape:'wide',look:'none',frame:'',soft:0,foot:false,sun:null,saddle:0,flower:0};
const horse={kind:'horse',id:'bay',breed:'bay',mine:true,x:0,y:0,tall:.5,near:5,whole:true,does:'',gait:'',air:0,fly:0,front:0,goes:-.4,head:.1};
test('six albums with ten pictures each, every one with its own name and a hint',()=>{
 assert.equal(ALBUMS.length,6);for(const a of ALBUMS)assert.equal(a.tasks.length,10,a.id);assert.equal(TASKS.length,60);
 assert.equal(new Set(TASKS.map(t=>t.id)).size,60);assert.equal(new Set(TASKS.map(t=>t.name)).size,60);
 for(const t of TASKS){assert.match(t.id,/^[a-z]+_[a-z]+$/);assert.ok(t.hint.length>=8&&t.hint.length<80,t.id);assert.ok(!/[\u{1F000}-\u{1FFFF}<>]/u.test(t.name+t.hint));}
});
test('an empty meadow fulfils nothing, and a broken report does no harm',()=>{assert.deepEqual(finds(empty),[]);assert.deepEqual(finds({}),[]);assert.deepEqual(finds({see:null}),[]);});
test('a picture is judged by what is in it',()=>{
 const ids=(o,h={})=>finds({...empty,...o,see:o.see||[{...horse,...h}]},{},99).map(t=>t.id),yes=(id,o,h)=>assert.ok(ids(o,h).includes(id),id),no=(id,o,h)=>assert.ok(!ids(o,h).includes(id),'not '+id);
 yes('horse_side',{});no('horse_side',{},{does:'rear'});no('horse_side',{},{whole:false});yes('horse_look',{},{front:.97,tall:.8});no('horse_look',{},{front:.5,tall:.8});yes('horse_rear',{},{does:'rear'});yes('horse_gallop',{},{gait:'gallop'});
 yes('horse_jump',{},{air:.6});no('horse_jump',{},{air:.6,fly:12});yes('light_dawn',{elev:4,day:.2});no('light_dawn',{elev:4,day:.8});yes('light_golden',{elev:4,day:.8});no('light_golden',{elev:40,day:.7});
 yes('light_moon',{elev:-9,stars:true});no('light_moon',{elev:-9,stars:false});yes('light_against',{elev:4,day:.8,sun:{x:.1,y:.3}});no('light_against',{elev:4,day:.8,sun:{x:.9,y:.9}});
 yes('art_third',{},{x:.4,goes:-.3});no('art_third',{},{x:.4,goes:.3});no('art_third',{},{x:0});yes('art_tall',{shape:'tall'});yes('places_mill',{places:['mill'],see:[]});no('places_mill',{see:[]});
 const n=k=>Array.from({length:k},(_,i)=>({...horse,mine:!i,x:-.8+i*.4,tall:.15}));yes('friends_five',{see:n(5)});no('friends_five',{see:n(4)});yes('art_together',{see:n(4)});no('art_together',{see:n(4).map(h=>({...h,x:0}))});yes('art_together',{see:[...n(4),{...horse,mine:false,x:-.38,tall:.12}]});
 yes('small_bunny',{see:[{kind:'animal',id:'bunny',tall:.1,x:0,y:0}]});no('small_bunny',{see:[{kind:'animal',id:'bunny',tall:.01,x:0,y:0}]});
 assert.ok(finds({...empty,elev:4,day:.8,look:'noir',frame:'white',shape:'tall',soft:.8,see:[horse]}).length<=3,'three at once at most');
});
test('the book pays each picture once, a half and a whole album once',()=>{
 let r=null,coins=0,gems=0;const ids=ALBUMS[0].tasks.map(t=>t.id);for(const id of [...ids,...ids]){const o=record(r,[id]);r=o.rec;coins+=o.coins;gems+=o.gems;}
 assert.equal(coins,10*PAY.task);assert.equal(gems,PAY.half.g+PAY.album.g);assert.equal(r.n,20);assert.equal(total(r),10);assert.deepEqual(record(r,['nonsense','__proto__']).got,[]);
 assert.equal(progress(r.done)[0].got,10);assert.equal(progress(r.done)[1].got,0);
});
test('a spoiled book is mended',()=>{
 for(const bad of [undefined,null,5,'x',[],{n:-4},{n:NaN,done:7,paid:'no'}])assert.deepEqual(clean(bad),{n:0,done:{},paid:{}});
 assert.deepEqual(clean({n:1e9,done:{horse_bow:true,evil:1},paid:{horse_half:1,x_half:1}}),{n:99900,done:{horse_bow:1},paid:{horse_half:1}});
});
test('the camera stays above the ground and near its subject, whatever a hand does',()=>{
 const g=(x,z)=>Math.sin(x*.2)*3+Math.cos(z*.15)*2,o=createOrbit({ground:g,at:[0,g(0,0)+1.2,0]});let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647-.5;
 for(let i=0;i<4000;i++){const k=i%5;if(k===0)o.swing(rnd()*900,rnd()*900,700);else if(k===1)o.slide(rnd()*900,rnd()*900,700);else if(k===2)o.pinch(1+rnd()*1.6);else if(k===3)o.zoom(14+rnd()*200);else o.walk(rnd()*9,rnd()*9,rnd()*9);
  const e=o.step(1/60);assert.ok(e.eye.every(Number.isFinite)&&e.eye[1]>=g(e.eye[0],e.eye[2])+LIMIT.low-1e-6);assert.ok(Math.hypot(o.want.x,o.want.z)<=LIMIT.reach+1e-6);assert.ok(o.want.dist>=LIMIT.dist[0]&&o.want.dist<=LIMIT.dist[1]&&o.want.lens>=LIMIT.lens[0]&&o.want.lens<=LIMIT.lens[1]);}
});
test('another lens keeps the subject as large as it was',()=>{const o=createOrbit({at:[0,1,0],dist:6,lens:50}),size=()=>1/(o.want.dist*Math.tan(o.want.lens*Math.PI/360)),a=size();o.zoom(24);assert.ok(Math.abs(size()-a)<1e-9);});
test('a sticker is found under the finger, the uppermost first',()=>{assert.ok(STICKERS.length>=12);assert.equal(new Set(STICKERS.map(s=>s.id)).size,STICKERS.length);const a=STICKERS[0].id,l=[{id:a,x:100,y:100,size:60,turn:0},{id:a,x:110,y:100,size:60,turn:.4}];assert.equal(hit(l,105,100),1);assert.equal(hit(l,69,100),0);assert.equal(hit(l,300,300),-1);});
test('everybody asks for a file under the same address, and the page brings in all of them',()=>{
 const files=fs.readdirSync(new URL('../'+DIR,import.meta.url)).filter(f=>/\.m?js$/.test(f)),seen={};
 for(const f of [...files.map(f=>DIR+f),'assets/features/photo-studio.js','assets/ranch-shape.mjs'])for(const m of read(f).matchAll(/photo-studio\/([\w-]+\.m?js)\?v=([\w-]+)|'\.\/([\w-]+\.m?js)\?v=([\w-]+)'/g)){if(m[3]&&!f.startsWith(DIR))continue;const n=m[1]||m[3];(seen[n]||=new Set()).add(m[2]||m[4]);assert.ok(files.includes(n),f+' asks for '+n);}
 for(const f of files)assert.equal(seen[f]?.size,1,f);
});
test('the pictures stay on the device: nothing in the studio talks to a server',()=>{for(const f of fs.readdirSync(new URL('../'+DIR,import.meta.url)))assert.ok(!/\bfetch\(|XMLHttpRequest|WebSocket|https?:\/\/|G\.net\.(send|say|publish)/.test(read(DIR+f)),f);});
test('the save knows the book, and the old pose bar is gone',()=>{assert.match(read('assets/ranch-shape.mjs'),/photoBook:obj\(\{n:int\(99900\)/);const page=read('ranch3d.html');assert.ok(!/id="poseBar"|setPosing\(/.test(page));assert.match(page,/G\.photoPause/);assert.match(read('assets/features/index.js'),/showDay,photoStudio,(?:shadowClock,)?(?:oldMine,)?(?:oldMaps,)?(?:riderRoad,)?(?:hobsRound,)?menuPolish/);});
