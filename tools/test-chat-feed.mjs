/* The newest chat line is always in sight, except for somebody who rolled up to read. A small stand-in for the
   element: every line is 20 high, 60 fit. */
import assert from 'node:assert/strict';
import {createChatFeed} from '../assets/chat-feed.mjs';
function element(){
 let top=0,height=60;const heard={},classes=new Set();
 const e={children:[],get firstChild(){return e.children[0];},appendChild(n){n.parentNode=e;e.children.push(n);},removeChild(n){n.parentNode=null;e.children.splice(e.children.indexOf(n),1);},
  get clientHeight(){return height;},get scrollHeight(){return height?Math.max(height,e.children.length*20):0;},
  get scrollTop(){return height?Math.min(top,e.scrollHeight-height):0;},set scrollTop(v){if(!height)return;top=Math.max(0,Math.min(v,e.scrollHeight-height));},
  addEventListener(k,f){heard[k]=f;},classList:{toggle(c,on){on?classes.add(c):classes.delete(c);},contains:c=>classes.has(c)},
  roll(v){e.scrollTop=v;heard.scroll();},wheel(ev){heard.wheel(ev);},size(h){height=h;resized();}};
 let resized=()=>{};e.Resize=class{constructor(f){resized=f;}observe(){}};return e;
}
const el=element(),feed=createChatFeed(el,{most:()=>10,Resize:el.Resize,later(){},frame:f=>f()}),line=()=>({style:{}}),end=()=>el.scrollHeight-el.clientHeight;
for(let i=0;i<8;i++){feed.add(line());assert.equal(el.scrollTop,end(),'line '+i+' is in sight');}
assert.ok(el.classList.contains('long'));
/* She rolls up to read: new lines do not pull her away, and lines that drop out on top do not either. */
el.roll(40);assert.equal(feed.reading,true);
const reading=el.children[2];const place=()=>el.children.indexOf(reading)*20-el.scrollTop;const was=place();
for(let i=0;i<2;i++){feed.add(line());assert.equal(place(),was);}
feed.add(line());assert.equal(el.children.length,10);assert.equal(place(),was,'the oldest line went, the one she reads stays in place');
/* Back at the end she follows again. */
el.roll(end());assert.equal(feed.reading,false);feed.add(line());assert.equal(el.scrollTop,end());
/* Hidden in photo mode while two riders speak, then shown again: the newest line is there. */
el.size(0);feed.add(line());feed.add(line());el.size(60);assert.equal(el.scrollTop,end(),'shown again at the newest line');
el.size(40);assert.equal(el.scrollTop,end(),'the phone was turned');
/* The wheel over long lines is not the camera's. */
let stopped=0;el.wheel({stopPropagation(){stopped++;}});assert.equal(stopped,1);
console.log('chat feed ok');
