/* Two horses that can never meet: the mare of the evening walks over the hills in the west when the sun has gone, the stallion of the
   morning runs along the river when it comes. Here is only what can be reckoned: their ways, what each of them does when somebody rides
   behind or beside, how the sky goes along, what is kept. No three.js, no game in here (tools/test-two-skies.mjs). */
export const MARE='eventide',STALLION='daystar',FOAL='twosky';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,k)=>a+(b-a)*k,hyp=Math.hypot;

/* ---- the ways ---- */
/** a line through these points that has no corners: a point for every metre, with the direction there */
export function way(pts){
 const P=pts.map(([x,z])=>({x,z})),L=[];
 for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],n=Math.max(4,Math.ceil(hyp(c.x-b.x,c.z-b.z)*2));
  for(let j=0;j<n;j++){const t=j/n,q=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);L.push({x:q('x'),z:q('z')});}}
 L.push(P[P.length-1]);let s=0;const S=L.map((p,i)=>i?(s+=hyp(p.x-L[i-1].x,p.z-L[i-1].z)):0);
 const at=v=>{v=clamp(v,0,s);let a=0,b=S.length-1;while(b-a>1){const m=(a+b)>>1;if(S[m]<=v)a=m;else b=m;}const k=(v-S[a])/((S[b]-S[a])||1);return {x:mix(L[a].x,L[b].x,k),z:mix(L[a].z,L[b].z,k),turn:Math.atan2(L[b].x-L[a].x,L[b].z-L[a].z)};};
 /** how far along the way somebody is, looked for near `from` */
 const along=(x,z,from=null,reach=60)=>{let best=1e9,v=0;for(let i=0;i<L.length;i+=2){if(from!==null&&Math.abs(S[i]-from)>reach)continue;const d=hyp(L[i].x-x,L[i].z-z);if(d<best){best=d;v=S[i];}}return {s:v,off:best};};
 return {length:s,at,along,points:L};
}
/** her three hills: the low one behind the big pasture, the little one before the pines, and the one with the larkspur */
export const HILLS=Object.freeze([{x:-150,z:-80},{x:-217,z:-62},{x:-192,z:-13}].map(Object.freeze));
export const WALK=Object.freeze([[-150,-80],[-168,-87],[-190,-84],[-206,-73],[-217,-62],[-218,-48],[-210,-34],[-199,-22],[-192,-13]]);
/** his way: from the bridge along the south bank, behind the old ferry landing, and up to where the whole river lies below */
export const RUN=Object.freeze([[14,148],[34,156],[56,163],[78,167],[98,172],[114,177.5],[127,184.5],[140,187],[154,183.5],[172,177],[190,171.5],[210,166],[232,157],[252,150]]);
export const evening=way(WALK),morning=way(RUN);
/** where she stands on each hill, in metres along her way */
export const STOPS=Object.freeze(HILLS.map(h=>+evening.along(h.x,h.z).s.toFixed(1)));
/** Round places in a row where no tree and no boulder grows (assets/make-room.mjs). Grass and flowers stay. */
export const SKY_GLADES=Object.freeze([...[evening,6.5].reduce((w,r)=>{const l=[];for(let s=0;s<=w.length;s+=7){const p=w.at(s);l.push({x:+p.x.toFixed(1),z:+p.z.toFixed(1),r,trees:true});}return l;}),...[morning,8].reduce((w,r)=>{const l=[];for(let s=-6;s<=w.length+7;s+=7){const p=w.at(s);l.push({x:+p.x.toFixed(1),z:+p.z.toFixed(1),r,trees:true});}return l;})].map(Object.freeze));

/* ---- when ---- 0 and 1 = midnight ---- */
/** She is seen from the last sun until it is dark; he from the first grey until the sun has dried the grass. */
export const DUSK=Object.freeze({from:.80,to:.895,rest:.815,end:.857}),DAWN=Object.freeze({from:.118,to:.235,rest:.135,end:.190});
export const isDusk=t=>t>=DUSK.from&&t<DUSK.to,isDawn=t=>t>=DAWN.from&&t<DAWN.to;
/** What the sky does while somebody is with one of them: it goes on as far as they have come, and never back. */
export const skyAt=(kind,from,part)=>mix(from,Math.max(kind.end,from+.006),clamp(part,0,1));

/* ---- the mare ---- she goes before you, and you may not hurry her ---- */
export const NEAR=5.5,WELL=14,FAR=25,LOUD=9.6;
export const follow=()=>({step:'stand',s:0,trust:0,hill:0,wait:0,spook:0,t:0});
/** One moment. `d`: how far away you are, `v`: how fast you are. Answers how fast she goes and what may be said about it. */
export function mare(m,{d,v},dt){
 const o={speed:0,look:'west',say:''};m.t+=dt;
 const pace=()=>{if(m.spook>0){m.spook-=dt;return 7.6;}if(v>LOUD&&d<34){m.spook=1.5;m.trust=Math.max(0,m.trust-.10);o.say='loud';return 7.6;}if(d<NEAR){o.say='close';return 6.6;}if(d>FAR){o.say='far';o.look='you';return 0;}return d>WELL?2.6:d<8.5?5.6:4.3;};
 if(d>NEAR-1&&d<WELL+4&&v<LOUD&&m.step!=='stand')m.trust=Math.min(1,m.trust+dt/26);
 if(m.step==='stand'){if(d<30){o.look='you';m.wait+=dt;if(m.wait>.2)o.say='hello';if(m.wait>2.6&&d<25){m.step='walk';m.hill=1;m.wait=0;}}return o;}
 if(m.step==='walk'){if(m.wait>0){o.look=m.wait>2.2?'west':'you';if(d<FAR)m.wait-=dt;else o.say='far';o.say||='hill';return o;}
  o.speed=pace();if(o.speed)o.look='way';m.s=Math.min(STOPS[m.hill],m.s+o.speed*dt);
  if(m.s>=STOPS[m.hill]-.01){o.speed=0;m.spook=0;if(m.hill<2){m.hill++;m.wait=5;o.at=m.hill-1;}else{m.step='last';m.t=0;o.at=2;}}
  return o;}
 if(m.step==='last'){if(d<24&&v<4)m.trust=Math.min(1,m.trust+dt/8);o.say=d>FAR?'far':d<4?'close':m.t<5?'last':'quiet';if(m.trust>=1&&d<18&&v<1.2&&m.t>3.2){m.step='star';m.t=0;}return o;}
 if(m.step==='star'){o.say='star';if(m.t>4.4){m.step='come';m.t=0;}return o;}
 if(m.step==='come'){o.look='you';if(d>FAR){m.step='last';m.t=0;return o;}o.say='still';if(v>.8)return o;if(d<2.7){m.step='touch';m.t=0;}else{o.speed=Math.min(1.5,.5+(d-2.4)*.8);o.look='way';}return o;}
 return o;}

/* ---- the stallion ---- he runs beside you, and he always waits ---- */
export const BESIDE=5.5,WIDE=12;
export const race=()=>({step:'mist',s:0,v:0,wait:0,with:0,run:0,t:0});
/** `d`: how far away you are, `v`: your speed, `lead`: how many metres he is before you on the way (less than nothing: behind you) */
export function stallion(m,{d,v,lead},dt){
 const o={speed:0,look:'sun',say:''};m.t+=dt;
 if(m.step==='mist'){if(d<34){o.look='you';o.say='hello';}if(d<13){m.step='go';m.t=0;o.start=true;}return o;}
 if(m.step==='go'){o.look='way';o.say='go';if(m.t>1.5){m.step='run';m.t=0;}return o;}
 if(m.step==='run'){const left=morning.length-m.s;
  let want=lead>32?0:lead>16?5:clamp(v+(1-lead)*.55,6.5,lead<-2?18.2:15.6);want=Math.min(want,2.4+left*.75,7+m.t*8);
  if(want<.5&&m.v<1){m.v=0;o.look='you';}m.v+=(want-m.v)*Math.min(1,dt*3);o.speed=m.v;if(m.v>.4)o.look='way';
  m.s=Math.min(morning.length,m.s+m.v*dt);if(v>3||m.v>3)m.run+=dt;const by=Math.abs(lead)<BESIDE&&d<WIDE;if(by&&v>4)m.with+=dt;o.by=by;o.say=lead>20?'far':by?'by':'';
  if(left<.6){m.step='top';m.t=0;m.v=0;o.speed=0;}return o;}
 if(m.step==='top'){o.look=m.t<3.4?'sun':'you';o.say='top';if(m.t>3.4&&d<20&&v<1.2){m.step='come';m.t=0;}return o;}
 if(m.step==='come'){o.look='you';if(d>FAR){m.step='top';m.t=0;return o;}o.say='still';if(v>.8)return o;if(d<2.7){m.step='touch';m.t=0;}else{o.speed=Math.min(2.2,.6+(d-2.4)*.9);o.look='way';}return o;}
 return o;}
/** how much of the way you were beside him, 0 to 1 */
export const together=m=>m.run>1?clamp(m.with/(m.run*.8),0,1):0;

/* ---- what is said ---- */
export const SAY=Object.freeze({
 mare:Object.freeze({hello:'A mare, and she has the evening on her back. Softly now.',loud:'Slowly. She hears every hoofbeat.',close:'Not so close. Give her a little room.',far:'She stands still and waits for you.',hill:'She looks at the sky. She is in no hurry.',last:'This is her last hill.',quiet:'Be quite still, and look where she looks.',star:'The first star!',still:'Stand still. Let her come to you.'}),
 stallion:Object.freeze({hello:'Somebody is standing in the mist, and he has seen you.',go:'He wants to run!',far:'He turns round and waits for you.',by:'',top:'Look. There it comes.',still:'Stand still. He wants to say thank you.'})
});

/* ---- what is kept ---- */
/** mare, stallion: they live with you; dusk, dawn: you have seen them; met: they have seen each other */
export function clean(v){const o={};for(const k of ['mare','stallion','dusk','dawn','met'])if(v?.[k])o[k]=1;return o;}
const WICK='Wick the Almanac-Keeper';
/** Two letters: the first when somebody has a few horses and knows how to sit on them, the second when the mare has come home. */
export const LETTERS=Object.freeze([
 {id:'sky-mare',from:WICK,title:'She was there again',body:'When the sun goes down, a mare walks over the hills behind your big pasture. I write down everything the sky does, and I have her in my book forty times now. But she never lets me come near, because I am too loud. You sit so quietly on a horse. She begins on the low hill west of the pasture, a little to the north. I have made a mark on your map.'},
 {id:'sky-stallion',from:WICK,title:'And one for early risers',body:'I could not sleep, so I walked down to the river bridge before the sun was up. A stallion was standing in the mist on the far side, all gold, and he looked at me as if I should run with him. My knees said no. What do yours say? There is a second mark on your map.'}
].map(Object.freeze));
export const letterDue=(s,k=clean(s?.skies))=>{const n=(s?.horses||[]).filter(h=>!h.foal&&!h.egg).length;return !k.mare&&!k.stallion&&n>=3?LETTERS[0]:k.mare&&!k.stallion?LETTERS[1]:null;};
/** is this one of the two, word for word? (assets/ranch-letters.mjs) */
export const skyLetter=l=>LETTERS.find(q=>q.id===l?.id&&q.from===l.from&&q.title===l.title&&q.body===l.body)||null;
export const GIFT=Object.freeze({c:400,g:4});
