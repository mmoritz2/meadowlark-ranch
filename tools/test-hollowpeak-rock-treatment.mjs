import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three/build/three.module.js';
import {createFallsLandscape,fallsTerrainHeight} from '../assets/falls-landscape.js';
import {hollowpeakRockSurface,applyHollowpeakRockSurface,HOLLOWPEAK_ROCK_GLSL} from '../assets/hollowpeak-rock-surface.mjs';

const args=()=>({THREE:T,scene:new T.Scene(),heightAt:(x,z)=>fallsTerrainHeight(x,z,.7),terrainStep:2,waterMaterial:new T.MeshPhysicalMaterial(),colliders:[],loadTextures:false});

test('the actual shared-terrain vertices distinguish sheltered feet from scoured shoulders without changing cover',()=>{
 const a=createFallsLandscape(args()),field=a.rock.geometry.attributes.rockLandform;
 let feet=0,upper=0,scoured=0,sheltered=0;
 for(let i=0;i<field.count;i++){
  const toe=field.getX(i),scour=field.getY(i);
  assert(Number.isFinite(toe)&&toe>=0&&toe<=1);
  assert(Number.isFinite(scour)&&scour>=0&&scour<=1);
  if(toe>.9)feet++;if(toe<.1)upper++;if(scour>.9)scoured++;if(scour<.1)sheltered++;
 }
 assert(feet>100&&upper>100&&scoured>100&&sheltered>100,'treatment addresses distinct actual landform regions');
 for(const slope of [0,.5,1,3])for(const curvature of [-4,-.5,0,.5,4])for(const relief of [0,3,7,11,35]){
  const dry=hollowpeakRockSurface({slope,curvature,relief,wet:false}),wet=hollowpeakRockSurface({slope,curvature,relief,wet:true});
  assert.equal(wet.toe,0,'wet marble banks never become vegetated foot deposits');
  assert(wet.cover>=.94&&wet.weather===1);
  for(const value of [dry.toe,dry.scoured,wet.scoured])assert(Number.isFinite(value)&&value>=0&&value<=1);
 }
});

test('a slope shows one photograph at a time: blocks of a third over their size, no texture more, and none read in vain',()=>{
 const material=new T.MeshStandardMaterial({map:new T.Texture(),normalMap:new T.Texture(),roughnessMap:new T.Texture()});
 applyHollowpeakRockSurface(material);
 const sh={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 material.onBeforeCompile(sh);
 assert(HOLLOWPEAK_ROCK_GLSL.includes('return p/11.0+'));
 // Every reading stands behind a question for its share, with the slopes of its own place taken outside of any branch.
 assert.equal((HOLLOWPEAK_ROCK_GLSL.match(/textureGrad\(/g)||[]).length,1);assert.equal((HOLLOWPEAK_ROCK_GLSL.match(/texture2D\(/g)||[]).length,0);
 assert.equal((HOLLOWPEAK_ROCK_GLSL.match(/if\(rockShare[^)]*\)[^;]*hollowRockRead/g)||[]).length,4);assert(sh.fragmentShader.includes('if(rockShare[i]>0.0)leant+='));
 assert(sh.fragmentShader.indexOf('hollowRockPlace();')<sh.fragmentShader.indexOf('hollowRockColour(map)'));
 // The share as the shader makes it: never nothing, together one, and on a steep wall one photograph alone.
 const share=(w,l)=>{const s=w.map((v,i)=>v>.02?v+.55*Math.sqrt(l[i]):-9),t=Math.max(...s)-.10,b=s.map(v=>Math.max(v-t,0)),n=b[0]+b[1]+b[2];return b.map(v=>v/n);};
 let two=0,all=0;for(let i=0;i<4000;i++){const a=i*.7,b=Math.acos(1-2*((i*.618034)%1)),n=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)].map(Math.abs),p=[n[0],n[1]*.88,n[2]].map(v=>v**6),q=p[0]+p[1]+p[2],s=share(p.map(v=>v/q),[.05+(i%7)*.05,.05+(i%5)*.06,.05+(i%11)*.03]);
  assert(Math.abs(s[0]+s[1]+s[2]-1)<1e-9&&s.every(v=>v>=0));all++;if(s.filter(v=>v>0).length>1)two++;}
 assert(two/all<.25,'hardly anywhere two over each other: '+two/all);
 assert(!sh.fragmentShader.includes('discard;'),'coverage remains continuous on the terrain skin');
 assert(sh.fragmentShader.indexOf('float wetRock=')<sh.fragmentShader.indexOf('float roughnessFactor='));
 assert(sh.fragmentShader.indexOf('float scour=')<sh.fragmentShader.indexOf('vec2 rockDetail='));
 assert(sh.fragmentShader.includes('attribute')===false,'all new landform data is interpolated through varyings');
 assert.equal((sh.fragmentShader.match(/uniform sampler/g)||[]).length,(T.ShaderLib.standard.fragmentShader.match(/uniform sampler/g)||[]).length);
});
