/* The three wishes of the week. Every race wishes for a certain horse, anew each week: one with a certain heart, and two
   strengths. A wish that comes true helps in that race, so the horse that fits counts for more than the dear one. Each wish
   has a first step that any horse can reach (a friend is brave with you, a strength of 4) and a second one for the horse
   that is made for it. Over a week every character is wished for in at least two races: every horse is somebody's wish.
   Pure: no page, no scene. */
export const HEARTS=Object.freeze({
 brave:{title:'A brave horse',pers:['relaxed','aloof']},
 eager:{title:'A horse that wants to go first',pers:['energetic','challenging']},
 friendly:{title:'A horse that likes company',pers:['social','relaxed']},
 watchful:{title:'A horse that sees everything',pers:['alert','aloof']},
 bold:{title:'A horse with a mind of its own',pers:['challenging','alert']},
 merry:{title:'A merry horse',pers:['energetic','social']}});
export const LEGS=Object.freeze({
 speed:{title:'A fast horse',word:'Speed',help:['Speed pads carry a little longer','Speed pads carry much longer']},
 stamina:{title:'A long breath',word:'Stamina',help:['Gallops longer before tiring','Gallops much longer before tiring']},
 jump:{title:'A good jumper',word:'Jump',help:['A knocked rail costs only half','A knocked rail costs nothing']},
 accel:{title:'A quick start',word:'Acceleration',help:['A push at the start','A big push at the start']},
 agility:{title:'Quick feet',word:'Agility',help:['Gates may be passed a little wider','Gates may be passed much wider']}});
export const HEART_HELP=Object.freeze(['The first bump costs no time','The first two bumps cost no time']);
/* What each track is about; the first strength of the week comes from here. */
export const TRACKS=Object.freeze({rr:['speed','agility'],r1:['stamina','speed'],r2:['stamina','agility'],pp:['accel','agility'],bd:['speed','stamina'],wt:['stamina','jump'],l1:['jump','accel']});
export const FRIEND=40,SMALL=4,FULL=7;                 // bond, and the two steps of a strength
const seed=t=>{let h=2166136261;for(const ch of String(t))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0;};
const luck=(...t)=>{let h=seed(t.join('|'));h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;h=Math.imul(h,3266489917);return ((h^h>>>16)>>>0)/4294967296;};
const mixed=(list,...t)=>[...list].map(v=>[luck(v,...t),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);
/** the wishes of one week: {rr:{heart,legs:[a,b]}, …} */
export function weekOf(week){
 const out={},ids=Object.keys(TRACKS),hearts=mixed(Object.keys(HEARTS),week,'heart'),order=mixed(ids,week,'order'),used={};hearts.push(mixed(hearts.slice(0,5),week,'again')[0]);
 order.forEach((id,i)=>{const own=TRACKS[id],a=own[luck(week,id,'own')<.5?0:1];used[a]=(used[a]||0)+1;out[id]={heart:hearts[i],legs:[a]};});
 for(const id of order){const a=out[id].legs[0],b=mixed(Object.keys(LEGS).filter(k=>k!==a),week,id).sort((p,q)=>(used[p]||0)-(used[q]||0))[0];used[b]=(used[b]||0)+1;out[id].legs.push(b);}
 return Object.fromEntries(ids.map(id=>[id,Object.freeze({heart:out[id].heart,legs:Object.freeze(out[id].legs)})]));
}
const n=(v,d=0)=>Number.isFinite(+v)?+v:d;
export const heartStep=(heart,h)=>!h||!HEARTS[heart]?0:HEARTS[heart].pers.includes(h.pers)?2:n(h.bond)>=FRIEND?1:0;
export const legStep=v=>n(v)>=FULL?2:n(v)>=SMALL?1:0;
/** how far this horse grants the three wishes: [0|1|2, 0|1|2, 0|1|2] */
export const steps=(wish,h,stats)=>wish&&h?[heartStep(wish.heart,h),...wish.legs.map(k=>legStep(stats?.[k]))]:[0,0,0];
export const granted=list=>list.filter(v=>v>0).length;
export const points=list=>list.reduce((a,b)=>a+b,0);
/** what the granted wishes do in the race */
export function helps(wish,list){
 const at=k=>{const i=wish?wish.legs.indexOf(k):-1;return i<0?0:list[i+1];};
 return {calm:list[0],pad:[0,.7,1.4][at('speed')],drain:[1,.8,.62][at('stamina')],rail:[1,.5,0][at('jump')],start:[0,1.4,2.8][at('accel')],gate:[0,.7,1.4][at('agility')]};
}
/** paid once a week for each race; whoever comes back with a horse that fits better gets the difference */
export const COINS=30,GEMS=2;
export function pay(list,before=0){const now=points(list);return now>before?{points:now,c:(now-before)*COINS,g:now===6&&before<6?GEMS:0}:{points:before,c:0,g:0};}
/** the page of the save: {week, got:{rr:4}} */
export function kept(r,week){const got={};if(r&&r.week===week&&r.got)for(const id of Object.keys(TRACKS)){const v=Math.floor(n(r.got[id]));if(v>0)got[id]=Math.min(6,v);}return {week,got};}
