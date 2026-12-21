import assert from 'node:assert/strict';
import {renderPixelRatio} from '../assets/render-budget.js';
for(const [tier,budget] of [['high',1650000],['medium',1100000],['low',850000]]){
 for(const [w,h,dpr] of [[900,650,1],[1280,850,2],[1920,1080,2],[3840,2160,2],[390,844,3],[874,402,3],[956,440,3]]){
  const ratio=renderPixelRatio(w,h,dpr,tier);
  assert(ratio>0&&ratio<=dpr,'Never exceed screen density');
  assert(w*h*ratio*ratio<=budget+.001,`${tier} pixel work stays bounded after resize`);
 }
}
assert.equal(renderPixelRatio(900,650,1,'high'),1,'Preserve ordinary display sharpness');
assert(renderPixelRatio(1280,850,2,'high')>renderPixelRatio(1280,850,2,'medium'),'High retains more resolution');
for(const [tier,cap,before] of [['low',1.5,1],['medium',1.75,1.25],['high',2,1.5]]){
 const phone=renderPixelRatio(874,402,3,tier);
 assert(phone>before&&phone<=cap,`${tier}: a dense phone screen uses more of the same pixel budget`);
 assert.equal(renderPixelRatio(874,402,1,tier),1,'A small ordinary window is unchanged');
 assert(renderPixelRatio(1280,850,3,tier)<=before,'A large dense display keeps the computer cap');
}
console.log('Graphics pixel budgets passed for laptop, Retina, 4K and phone viewports.');
