/* Valley Tales: small stories about the people of the Basin, a few minutes each. What is kept is only how far each
   one has come, which one the rider is following, and the day it ended. Pure: no page, no storage, runs in node. */
export const TALES=Object.freeze([
 {id:'gate',teller:'bf_lotte',people:['bf_lotte','otto','almanac'],steps:['shut','hook','glass','lantern','hang'],reward:{c:400,g:5}},
 {id:'letter',teller:'june',people:['june','rook'],steps:['rook','tell','walk'],reward:{c:300,g:5}},
 {id:'kip',teller:'bf_kip',people:['bf_kip','theo'],steps:['theo','pole','first','second','third','big'],reward:{c:400,g:5}},
 {id:'tracks',teller:'ilse',people:['ilse','tomas'],steps:['trail','back','path'],reward:{c:350,g:5}},
 {id:'bridge',teller:'cw_ned',people:['cw_ned'],steps:['ride','bump','name'],reward:{c:350,g:5}},
 {id:'thief',teller:'bea',people:['bea','rosa'],steps:['prints','wait','follow','den'],reward:{c:400,g:5}},
 {id:'bell',teller:'qf_ebbe',people:['qf_ebbe','hp_bjorn','qf_sanna'],steps:['far','clink','back'],reward:{c:350,g:5}},
 {id:'still',teller:'qo_juno',people:['qo_juno','qo_perrin','qo_hollis'],steps:['wait','run','pump','turn'],reward:{c:400,g:5}},
 {id:'punt',teller:'qw_nel',people:['qw_nel','qw_bram','qw_teiko'],steps:['rope','pull','lift'],reward:{c:400,g:5}}
]);
export const TALE_IDS=TALES.map(t=>t.id),STEPS=[...new Set(TALES.flatMap(t=>t.steps))];
export const taleOf=id=>TALES.find(t=>t.id===id)||null;
const isMap=v=>!!v&&typeof v==='object'&&!Array.isArray(v),isDay=v=>typeof v==='string'&&!isNaN(new Date(v))&&new Date(v).toDateString()===v;
/** Whatever stands in the save becomes something the tales can work with. */
export function sanitize(v){
 const at={},done={};
 for(const t of TALES){
  if(isMap(v?.done)&&isDay(v.done[t.id]))done[t.id]=v.done[t.id];
  else if(isMap(v?.at)&&t.steps.includes(v.at[t.id]))at[t.id]=v.at[t.id];
 }
 const follow=v?.follow;return {v:1,at,done,follow:TALE_IDS.includes(follow)&&!done[follow]?follow:null};
}
/** '' = nobody has told it yet, a step = under way, 'done' = it has ended. */
export const stepOf=(r,id)=>r.done[id]?'done':r.at[id]||'';
export function begin(r,id){const t=taleOf(id);if(!t||stepOf(r,id))return false;r.at[id]=t.steps[0];r.follow=id;return true;}
/** On to the next step. Only the step that is on now can end, so a second tap or a second window changes nothing. */
export function advance(r,id,from,today){
 const t=taleOf(id),i=t?t.steps.indexOf(from):-1;if(i<0||r.at[id]!==from)return false;
 if(i+1<t.steps.length){r.at[id]=t.steps[i+1];r.follow=id;return t.steps[i+1];}
 delete r.at[id];r.done[id]=today;if(r.follow===id)r.follow=null;return 'done';
}
export function follow(r,id){if(id&&(!taleOf(id)||r.done[id]))return false;r.follow=id||null;return true;}
/** Told again from the start: what it changed in the valley stays, and there is no second reward. */
export const share=(r,id)=>{const t=taleOf(id),s=stepOf(r,id);return !t||!s?0:s==='done'?1:(t.steps.indexOf(s)+1)/(t.steps.length+1);};
export const finished=r=>TALES.filter(t=>r.done[t.id]).length;
/** Kip puts the pole one hole higher every day: 0 on the day the tale ended, 10 at the most. */
export const holesOf=(r,today,id='kip')=>{const d=r.done[id]?Math.round((new Date(today)-new Date(r.done[id]))/864e5):0;return d>0?Math.min(10,d):0;};
/** Which part of the valley a tale lives in; two of them only want that the rider is no stranger any more. */
export const PLACE=Object.freeze({gate:'barleyfold',kip:'barleyfold',tracks:'hollowpeak',thief:'coyote',bell:'hollowpeak',still:'ochre',punt:'willowmere'});
export const mayStart=(id,{story=0,open=()=>true}={})=>Object.hasOwn(PLACE,id)?!!open(PLACE[id]):id==='letter'||id==='bridge'?story>=3:false;
