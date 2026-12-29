/* Trousers, boots and gloves for both riders: the lists, what a save or a friend may ask for, that changing them is only a number, and that they are
   kept, bought, checked and sent everywhere they have to be. The pictures and the shelves are looked at by qa-rider-mix.cjs. */
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import * as T from '../assets/vendor/three/build/three.module.js';
import {RIDER_LEGS,RIDER_FEET,RIDER_HANDS,mixFit,mixInto,createMix} from '../assets/rider-mix.mjs?v=1';
import {RIDER_ACCESSORIES,accessoryFit} from '../assets/rider-accessories.js';
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');

test('eleven trousers, eight boots, ten rows of gloves, each with a name of its own and a fair price',()=>{
 for(const [list,n] of [[RIDER_LEGS,11],[RIDER_FEET,8],[RIDER_HANDS,10]]){
  assert.equal(list.length,n);assert.equal(list[0].id,'none');assert.equal(new Set(list.map(x=>x.id)).size,n);assert.equal(new Set(list.map(x=>x.label)).size,n);
  for(const x of list){assert(x.label.length<17,x.label);assert(x.cost===0||x.cost>=4&&x.cost<=14,x.id);assert(!x.col||/^#[0-9a-f]{6}$/.test(x.col),x.id);}
  assert(list.filter(x=>!x.cost).length>=3,'some to choose from without paying');
 }
 assert.equal(RIDER_ACCESSORIES.legs,RIDER_LEGS);assert.equal(RIDER_ACCESSORIES.feet,RIDER_FEET);assert.equal(RIDER_ACCESSORIES.hands,RIDER_HANDS);
});

test('only known pieces are worn, whatever a save or a message says',()=>{
 assert.deepEqual(mixFit({legs:'cord',feet:'star',hands:'wool'}),{legs:'cord',feet:'star',hands:'wool'});
 for(const bad of [null,undefined,{},{legs:'<b>',feet:7,hands:{}},{legs:'star',feet:'cord',hands:'jeans'}])assert.deepEqual(mixFit(bad),{legs:'none',feet:'none',hands:'none'});
 assert.equal(accessoryFit({legs:'tartan?'}).legs,'none');
});

test('another pair is another number: no new shader, no new material',()=>{
 const mix=createMix(T),m={legs:new T.MeshStandardMaterial(),feet:new T.MeshStandardMaterial(),hands:new T.MeshStandardMaterial()},keys={};
 for(const k in m){assert.equal(mix[k](m[k]),true);assert.equal(mix[k](m[k]),false,'worked in only once');keys[k]=m[k].customProgramCacheKey();assert(keys[k].includes('mix'),keys[k]);}
 for(const [i,l] of RIDER_LEGS.entries()){mix.wear({legs:l.id});assert.equal(mix.uniforms.legs.uMixKind.value,i);}
 for(const [i,l] of RIDER_FEET.entries()){mix.wear({feet:l.id});assert.equal(mix.uniforms.feet.uMixKind.value,i);}
 for(const g of RIDER_HANDS){mix.wear({hands:g.id});assert.equal(mix.uniforms.hands.uMixKind.value,g.kind||0);if(g.kind)assert.equal('#'+mix.uniforms.hands.uMixA.value.getHexString(),g.a);}
 for(const k in m){assert.equal(m[k].customProgramCacheKey(),keys[k]);const v=m[k].version;mix.wear({legs:'stars',feet:'daisy',hands:'knit'});assert.equal(m[k].version,v);}
 mix.wear({});assert.deepEqual(['legs','feet','hands'].map(k=>mix.uniforms[k].uMixKind.value),[0,0,0]);
});

test('each part is drawn into the shader once, before main, and in every branch the list needs',()=>{
 for(const [part,list] of [['legs',RIDER_LEGS],['feet',RIDER_FEET]]){
  const m=new T.MeshStandardMaterial();createMix(T)[part](m);const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};m.onBeforeCompile(s);
  assert.equal(s.fragmentShader.split('void mixWear(').length,2,part);assert(s.fragmentShader.indexOf('void mixWear(')<s.fragmentShader.indexOf('void main()'),part);assert(s.uniforms.uMixKind);
  for(let i=1;i<list.length-1;i++)assert(s.fragmentShader.includes('uMixKind<'+i+'.5'),part+' '+list[i].id);
 }
});

test('they are kept, bought once with dust, checked, and sent to friends as known words',()=>{
 const w=src('assets/features/tack-wardrobe.js'),shape=src('assets/ranch-shape.mjs'),wire=src('assets/safe-wire.mjs');
 assert(shape.includes("legs:one('riderLegs'),feet:one('riderFeet'),hands:one('riderHands')"));assert(shape.includes('...G.wardrobe.GEAR'));
 assert(wire.includes("id('lg','riderWear');id('fo','riderWear');id('gv','riderWear')"));
 assert(w.includes("payload.lg=accessoryId('legs',r.legs);payload.fo=accessoryId('feet',r.feet);payload.gv=accessoryId('hands',r.hands)"));assert(w.includes('legs:m.lg,feet:m.fo,hands:m.gv'));assert(w.includes('f.legs,f.feet,f.hands].join'),'new gloves alone are a new look');
 assert.equal(w.split('ownGear(CH.draft)').length,3,'what was only tried on is neither saved nor hung up');
 assert(src('assets/rider-rain109.mjs').includes("|| abs(vRainBind.x)>uRainArmCuff+.075"),'a bent arm keeps its hand');
});
