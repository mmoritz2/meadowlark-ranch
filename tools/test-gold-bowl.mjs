/* The black bowl: its six pieces fit together without a gap, the hand and the gold behave, the guest drinks and comes, and what is kept is clean. */
import test from 'node:test';import assert from 'node:assert/strict';
import * as K from '../assets/gold-bowl/plan.mjs';
import {GLADES} from '../assets/shadow-clock/rules.mjs';
test('six pieces make one whole bowl, and every point of it belongs to exactly one',()=>{
 assert.equal(K.IDS.length,6);assert.equal(new Set(K.IDS).size,6);assert.equal(new Set(K.PIECES.map(p=>p.mark)).size,6);
 let all=0;for(const id of K.IDS){const a=K.areaOf(K.SHAPES[id]);assert(a>.1,id+' '+a);all+=a;assert(K.inside(K.SHAPES[id],...K.middleOf(K.SHAPES[id])),id);}assert(Math.abs(all-Math.PI)<.02,String(all));
 let lost=0,twice=0,n=0;for(let x=-.97;x<=.97;x+=.031)for(let y=-.97;y<=.97;y+=.031){if(Math.hypot(x,y)>.97)continue;n++;const k=K.IDS.filter(i=>K.inside(K.SHAPES[i],x,y)).length;if(!k)lost++;if(k>1)twice++;}assert(n>2500);assert.equal(lost,0);assert.equal(twice,0);
});
test('a piece falls into its place only when it is let go near it, and never twice',()=>{
 const w=K.begin();assert.equal(K.drop(w,'lake',.5,0),false);assert.equal(K.drop(w,'nothing',0,0),false);assert.equal(K.pour(w,[0,0]),0);
 for(const [i,id]of K.IDS.entries()){assert.equal(w.step,'fit');assert.equal(K.drop(w,id,.1,-.1),true);assert.equal(K.drop(w,id,0,0),false);assert.equal(w.placed.length,i+1);}assert.equal(w.step,'pour');
 for(const id of K.IDS){const l=K.LAID[id];assert(Math.hypot(l.x,l.y)>K.SNAP*2,id+' lies away from its place');}
});
test('gold runs only where the brush goes, and along all cracks it fills the bowl',()=>{
 const w=K.begin();while(w.step==='fit')K.help(w);assert.equal(K.pour(w,[-.9,.9],[-.8,.95]),0);assert.equal(K.filled(w),0);
 const l=K.CRACKS.a;K.pour(w,l[0],l[1]);const some=K.filled(w);assert(some>0&&some<.2);
 for(const c of Object.values(K.CRACKS))for(let i=1;i<c.length;i++)K.pour(w,c[i-1],c[i]);assert.equal(w.step,'whole');assert.equal(K.filled(w),1);
});
test('somebody who cannot drag comes to the end with the help button alone',()=>{const w=K.begin();let n=0;while(w.step!=='whole'&&n++<40)K.help(w);assert.equal(w.step,'whole');assert(n<=14,String(n));});
test('the guest comes, drinks while the gold runs, looks up and comes to whoever stands near',()=>{
 const m={step:'come',t:0};let o,last=0,sec=0;const go=(q,s)=>{for(let t=0;t<s;t+=.05){o=K.moment(m,q,.05);assert(o.mend>=last-1e-9||m.step==='come');last=o.mend;sec+=.05;}};
 go({d:20,v:0},6);assert.equal(m.step,'come');assert.equal(o.mend,0);go({d:12,v:0,there:true},K.DRINK+.4);assert.equal(m.step,'look');assert.equal(o.mend,1);
 go({d:40,v:0},8);assert.equal(o.walk,0);assert.equal(o.say,'far');go({d:8,v:0},1);assert(o.walk>.3);go({d:8,v:6},1);assert.equal(o.walk,0);assert.equal(o.say,'slow');go({d:2.4,v:0},.2);assert.equal(m.step,'touch');
});
test('what is kept is six pieces and four small flags, and the letter is told word for word',()=>{
 assert.deepEqual(K.clean({read:3,lake:true,x:1,mare:0}),{read:1,lake:1});assert.deepEqual(K.clean('x'),{});assert.equal(K.count(K.clean({lake:1,mill:1,read:1})),2);
 const s={horses:[{},{},{}]};assert.equal(K.letterDue(s),K.LETTER);assert.equal(K.letterDue({...s,goldBowl:{mare:1}}),null);assert.equal(K.letterDue({horses:[{},{foal:true},{egg:true}]}),null);
 assert.equal(K.bowlLetter({...K.LETTER,r:{}}),K.LETTER);assert.equal(K.bowlLetter({...K.LETTER,body:K.LETTER.body+' '}),null);
});
test('the ground round the kiln is kept free, and it is trodden down between kiln, bench and stone',()=>{
 assert(GLADES.some(g=>g.x===K.KILN.x&&g.z===K.KILN.z));for(const p of[K.STONE,K.BENCH]){const q=K.spot(p.x,p.z);assert(Math.hypot(q.x-K.KILN.x,q.z-K.KILN.z)<5);assert(K.trodden(q.x,q.z));}assert.equal(K.trodden(K.KILN.x+12,K.KILN.z),false);
});
