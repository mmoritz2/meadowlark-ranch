/* The gate between this game and the open message server.

   The server has no lock: anyone can listen and anyone can write to it. So nothing goes out and nothing
   comes in without passing here. Every kind of message the game knows is rebuilt from its own fields:
   numbers in their own range, colours, ids the game itself knows, chosen phrases, and names made of the words
   in name-words.mjs. Free text has no field to sit in. A kind this file does not know is dropped, both ways,
   without a word on the screen.

   There is one way into somebody's room: her code. No list of clubs to walk into travels here, and no letter
   asking to be let in: the old topics for that ('dir', 'clubapply', 'clubdecision') are unknown kinds now.

     outgoing(topic,object) -> {topic,data} or null        incoming(topic,object) -> object or null

   ctx: {id(), name(), blocked(name,id), words, now(), riders}. No page, no network: runs in node.
   riders (assets/rider-names.mjs) keeps two riders with the same name apart: shown(id,name) for what a rider says
   now, known(id,name) for what the server kept or others say about her, idOf(shown), baseOf(shown). Without it every
   rider simply has her name. */
import {publicName} from './safe-names.mjs?v=safe-chat-2';
import {phraseText,phraseNumber,noticeText,noticeNumber,mottoText,mottoNumber,RIDE_NAMES,RIDE_NOTES} from './phrases.mjs?v=safe-chat-2';

import {CLOSED_ROOM,isClosedRoom} from './club-code.mjs?v=safe-chat-3';
export const PUBLIC_ROOM=CLOSED_ROOM;                // the old room for everybody. Nobody goes there any more, however it is spelled
const UNSAFE=['__proto__','prototype','constructor'];
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const isObject=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const num=(v,lo=-1e15,hi=1e15)=>typeof v==='number'&&Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):undefined;
const ident=(v,max=100)=>typeof v==='string'&&v.length<=max&&/^[A-Za-z0-9_#:.|-]+$/.test(v)&&!UNSAFE.includes(v)?v:undefined;
const whole=(v,lo,hi)=>{const n=num(v,lo,hi);return n===undefined?undefined:Math.round(n);};
const colour=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:undefined;
const day=v=>typeof v==='string'&&/^20\d\d-(0\d|1[0-2])-[0-3]\d$/.test(v)?v:undefined;
const truth=v=>v===undefined||v===null?undefined:!!v;
const flag=v=>v?1:0;
/* Points that strangers can read on a ranking. A total of all time is told in round hundreds. */
const WEEK_MAX=99999,EVER_MAX=9999900;
const weekPoints=v=>whole(v,0,WEEK_MAX)||0,everPoints=v=>{const n=whole(v,0,EVER_MAX);return n===undefined?undefined:Math.floor(n/100)*100;};
/* A score in the club: a time keeps its hundredths, a big total is told in round hundreds. */
const score=v=>Math.abs(v)<10000?Math.round(v*100)/100:Math.trunc(v/100)*100;
const put=(o,k,v)=>{if(v!==undefined)o[k]=v;return o;};

/* Numbers and ids only, any shape: the state of a shared ride. No screen prints any of its ids. */
export function wordless(v,deep=0){
 if(v===null||typeof v==='boolean')return v;
 if(typeof v==='number')return Number.isFinite(v)?v:undefined;
 if(typeof v==='string')return v===''?'':ident(v,120);
 if(deep>6||typeof v!=='object')return undefined;
 if(Array.isArray(v))return v.slice(0,600).map(x=>{const y=wordless(x,deep+1);return y===undefined?null:y;});
 const o={};for(const k of Object.keys(v).slice(0,140)){if(ident(k,100)===undefined)continue;put(o,k,wordless(v[k],deep+1));}
 return o;
}

/* The words the game itself knows: event names, stops, titles, coats, hats. Packages add theirs as [id,label] or
   as a plain id. A list may still grow while the game loads, so a word that is not found is looked up afresh,
   though not more than once in two seconds. */
export function createWords(now=Date.now){
 const from={},books={},rules={};
 const add=(kind,list)=>{(from[kind]=from[kind]||[]).push(typeof list==='function'?list:()=>list);delete books[kind];};
 const also=(kind,f)=>{(rules[kind]=rules[kind]||[]).push(f);};                                   // ids that are on no list: f(id) gives the label, or nothing if it is not one
 const ruled=(kind,v)=>{for(const f of own(rules,kind)?rules[kind]:[]){let l;try{l=f(v);}catch(e){}if(typeof l==='string')return l;}return undefined;};
 function* rows(kind){for(const f of own(from,kind)?from[kind]:[]){let l=null;try{l=f();}catch(e){}if(l)yield* l;}}
 function find(kind,v){
  if(typeof v!=='string'||!v||!own(from,kind))return undefined;
  let b=books[kind];if(b?.words.has(v))return b.words.get(v);const r=ruled(kind,v);if(r!==undefined)return r;
  const t=now();if(b&&t>=b.at&&t-b.at<2000)return undefined;
  b=books[kind]={at:t,words:new Map()};for(const x of rows(kind)){const [k,l]=Array.isArray(x)?x:[x,''];if(!b.words.has(k)||!b.words.get(k))b.words.set(k,String(l??''));}
  return b.words.get(v);
 }
 const has=(kind,v)=>find(kind,v)!==undefined,label=(kind,k)=>find(kind,k)||'';
 add('ride',RIDE_NAMES);add('note',RIDE_NOTES);
 return {add,also,has,label,list:kind=>[...rows(kind)],all:()=>Object.keys(from).flatMap(kind=>[...rows(kind)])};
}

const SIGN_OUT={'joined the club! 🐴':{k:'join'}};    // the one fixed sentence an older game says by itself
export function createSafeWire(ctx){
 const W=ctx.words,now=ctx.now||Date.now;
 const mine=()=>publicName(ctx.name()),riders=ctx.riders;
 const shown=(n,id,live=false)=>riders&&id!==undefined&&id!==ctx.id()?live?riders.shown(id,n):riders.known(id,n):n;      // on this screen: "Luna", and "Luna 2" for the next one
 const lines=new Map();                               // who said how much lately: a flood of phrases is noise
 function tooMany(id){const t=now(),a=(lines.get(id)||[]).filter(x=>t-x<10000);a.push(t);lines.set(id,a);if(lines.size>200)lines.delete(lines.keys().next().value);return a.length>8;}

 /* dir 'out': my own words become public ones. dir 'in': public ones are checked again, and where a message
    is addressed to me by my public name, the game finds the name I gave myself. */
 function kit(dir){
  const out=dir==='out';
  const plain=v=>out&&riders&&riders.baseOf(v)||publicName(v);
  const rider=(v,id)=>{if(out)return plain(v);if(id!==undefined&&id===ctx.id())return ctx.name();const n=shown(publicName(v),ident(id,64));return ctx.blocked(n,id)?'Rider':n;};
  /* Somebody is meant: her name travels, and the id behind it, so a friend with the same name does not answer. */
  const to=(v,id)=>{if(v===0||v===undefined||v===null||v==='')return undefined;const n=plain(v);if(out)return n;id=ident(id,64);return id!==undefined?id===ctx.id()?ctx.name():shown(n,id):n===mine()?ctx.name():n;};
  const idOf=v=>out&&riders&&typeof v==='string'?ident(riders.idOf(v),64):undefined;
  const list=v=>Array.isArray(v)?v.slice(0,40):[];
  const toList=(v,ids)=>Array.isArray(v)?list(v).map((n,i)=>to(n,list(ids)[i])).filter(Boolean):undefined;
  const idList=v=>{const l=list(v).filter(n=>to(n)).map(n=>idOf(n)||0);return l.some(Boolean)?l:undefined;};
  const word=(kind,v,other='')=>W.has(kind,v)?v:other;
  const stops=v=>{if(!Array.isArray(v)||v.length<2||v.length>12)return undefined;const l=v.map((p,i)=>Array.isArray(p)&&num(p[1])!==undefined&&num(p[2])!==undefined?[word('stop',p[0],'Stop '+(i+1)),num(p[1],-4000,4000),num(p[2],-4000,4000)]:null);return l.includes(null)?undefined:l;};
  return {out,rider,to,toList,idOf,idList,word,stops};
 }

 /* ---- one chat packet: a phrase number, a game message, or a small errand (a gift, a friend request) ---- */
 function game(g){
  if(!isObject(g))return undefined;
  switch(g.k){
   case 'join':return {k:'join'};
   case 'start':return W.label('event',g.e)?{k:'start',e:g.e}:undefined;
   case 'photo':return W.label('photo',g.p)?{k:'photo',p:g.p}:undefined;
   case 'dress':return W.label('event',g.e)&&num(g.v)!==undefined?{k:'dress',e:g.e,v:Math.round(num(g.v,0,100))}:undefined;
   case 'fin':return W.label('event',g.e)&&num(g.t)!==undefined?{k:'fin',e:g.e,t:+num(g.t,0,5999).toFixed(1),s:Math.round(num(g.s,0,3)||0)}:undefined;
   case 'trail':return {k:'trail',nm:W.has('ride',g.nm)?g.nm:'a trail ride'};
  }
  return undefined;
 }
 function chat(m,K){
  const o={t:''};
  let ph=m.ph;if(!Number.isInteger(ph)&&!K.out)ph=phraseNumber(m.t);          // an older game sends its four signs as pictures
  if(phraseText(ph))o.ph=ph;
  put(o,'gm',game(m.gm)||(!K.out&&own(SIGN_OUT,String(m.t))?SIGN_OUT[m.t]:undefined));
  if(m.to!==undefined){if(Array.isArray(m.to)){put(o,'to',K.toList(m.to,m.toIds));put(o,'toIds',K.idList(m.to));}else{put(o,'to',K.to(m.to,m.toId));put(o,'toId',K.idOf(m.to));}}
  if(!K.out&&typeof o.to==='string'&&o.to!==ctx.name())return null;                                      // meant for somebody else
  if(m.tr){put(o,'tr',K.stops(m.tr));if(o.tr){o.nm=K.word('ride',m.nm,'a trail ride');if(W.has('expedition',m.ex))o.ex=m.ex;}}
  if(isObject(m.party)){const p=m.party;o.party={priv:flag(p.priv),to:K.toList(p.to,p.toIds),x:num(p.x,-4000,4000),z:num(p.z,-4000,4000),len:num(p.len,30,600),game:K.word('game',p.game,null)};if(o.party.to===undefined)delete o.party.to;put(o.party,'toIds',K.idList(p.to));}
  if(isObject(m.fr)&&['req','acc','rm'].includes(m.fr.k)&&K.to(m.fr.to))o.fr=put({k:m.fr.k,to:K.to(m.fr.to,m.fr.toId)},'toId',K.idOf(m.fr.to));
  if(isObject(m.sync)&&W.has('emote',m.sync.type))o.sync=put({type:m.sync.type,at:num(m.sync.at),to:K.to(m.sync.to,m.sync.toId)||0},'toId',K.idOf(m.sync.to));
  if(isObject(m.gift)&&W.has('gift',m.gift.item)&&K.to(m.gift.to))o.gift=put({item:m.gift.item,to:K.to(m.gift.to,m.gift.toId)},'toId',K.idOf(m.gift.to));
  if(m.like&&typeof m.like==='string'){o.like=K.to(m.like,m.likeId);put(o,'likeId',K.idOf(m.like));}
  if(Array.isArray(m.fg)&&W.has('forage',m.fg[0]))o.fg=[m.fg[0],num(m.fg[1])||0,num(m.fg[2])||0];
  if(isObject(m.trp)&&num(m.trp.idx)!==undefined)o.trp={idx:num(m.trp.idx,0,99)};
  if(isObject(m.rep)&&K.to(m.rep.who))o.rep=put({who:K.to(m.rep.who,m.rep.whoId)},'whoId',K.idOf(m.rep.who));
  if(m.ban&&typeof m.ban==='string'){o.ban=K.to(m.ban,m.banId);put(o,'banId',K.idOf(m.ban));}
  if(isObject(m.race)){const r=m.race,q={};
   if(Array.isArray(r.hz))q.hz=[num(r.hz[0])||0,num(r.hz[1])||0];
   if(r.e==='fr'||W.label('event',r.e))q.e=r.e;
   if(W.has('route',r.rt))q.rt=r.rt;put(q,'at',num(r.at));put(q,'seed',num(r.seed));if(r.fr)q.fr=1;
   if(r.hit)q.hit=1;put(q,'done',num(r.done,0,5999));
   // races that always start (race-together.mjs): the call with its settings, the caller's new list, "I ride along", "without me"
   if(q.e){if(W.label('event',r.ev))q.ev=r.ev;put(q,'w',whole(r.w,0,20000));put(q,'lap',whole(r.lap,1,2));for(const k of ['log','gift'])if(r[k]!==undefined)q[k]=flag(r[k]);if(r.fo)q.fo=1;if(r.up)q.up=1;
    const best=num(r.bt,0,5999);if(best!==undefined)q.bt=+best.toFixed(1);if(Array.isArray(r.ids))q.ids=r.ids.slice(0,9).map(x=>ident(x,24)).filter(Boolean);}
   put(q,'in',whole(r.in,0,1e7));put(q,'out',whole(r.out,0,1e7));
   if(q.hz||q.e||q.hit||q.done!==undefined||q.in!==undefined||q.out!==undefined)o.race=q;}
  if(W.has('figure',m.fig))o.fig=m.fig;
  if(m.dance)o.dance=1;
  if(isObject(m.house)&&W.has('house',m.house.h))o.house={h:m.house.h,p:num(m.house.p,0,1e7)||0};
  if(isObject(m.wild)&&W.has('herd',m.wild.h))o.wild={h:m.wild.h,i:num(m.wild.i)||0,tr:num(m.wild.tr,0,100)||0,x:num(m.wild.x)||0,z:num(m.wild.z)||0};
  if(isObject(m.wildDone)&&W.has('herd',m.wildDone.h))o.wildDone=put({h:m.wildDone.h,i:num(m.wildDone.i)||0,by:K.rider(m.wildDone.by,K.out?undefined:ident(m.id,64))},'runId',ident(m.wildDone.runId,110));
  if(m.clubChat)o.clubChat=true;
  put(o,'mid',ident(m.mid,120));put(o,'at',num(m.at));
  if(!Object.keys(o).some(k=>!['t','to','toId','toIds','clubChat','mid','at'].includes(k)))return null;   // nothing we know: nothing happens
  if(!K.out){o.t=line(o);if(o.t&&tooMany(String(m.id||m.n)))return null;}
  return o;
 }
 /* The sentence a packet stands for. Built here, from the lists, on the reader's own side. */
 function line(m){
  if(phraseText(m.ph))return phraseText(m.ph);
  const ev=k=>W.label('event',k),g=game(m.gm);
  if(g)switch(g.k){
   case 'join':return 'joined the club! 🐴';
   case 'start':return '🏁 started '+ev(g.e)+' — join from 🏆 Events and race me!';
   case 'photo':return "📸 won today's Photo Quest: "+W.label('photo',g.p)+'!';
   case 'dress':return '🎽 rode '+ev(g.e)+' for '+g.v+'%';
   case 'fin':return '🏆 finished '+ev(g.e)+' in '+g.t.toFixed(1)+'s '+'⭐'.repeat(g.s);
   case 'trail':return '🥾 finished '+g.nm+'!';
  }
  if(m.tr)return '🥾 started a trail ride: '+m.tr.map(p=>p[0]).join(' → ');
  if(m.party)return m.party.priv?'🎉 is throwing a private ranch party — you are invited!':'🎉 is throwing a ranch party — ride to the ranch!';
  if(m.sync)return '✨ wants to '+(W.label('emote',m.sync.type)||'dance')+' together';
  if(m.like)return '⭐ liked '+m.like+"'s ranch";
  if(m.fig)return '🎽 calls '+m.fig;
  if(m.dance)return '💃 calls the Meadow Reel at the arena!';
  if(m.race){const r=m.race;
   if(r.up||r.out!==undefined)return '';                                       // news for the start line, not for the chat
   if(r.in!==undefined)return '🏁 rides along!';
   if(r.hz)return '🌾 dropped a bale on the track';
   if(r.hit)return '🪣 threw a mud slick';
   if(r.done!==undefined)return '🏁 finished '+(ev(r.e)||'the race')+' in '+r.done.toFixed(1)+'s';
   if(r.fr)return '🏁 calls a friendly race';
   if(r.e)return '🏁 challenges the club to '+ev(r.e)+'!';}
  return '';
 }

 /* ---- the rider on the road ----
    One line for each thing she shows. A field that is not here does not travel, and a value that is not a number in
    its range, a colour or an id from the game's own lists is left out: the reader then draws the plain look. */
 const book=(v,keys,kind)=>{if(!isObject(v))return undefined;const o={};for(const k of keys)if(W.has(kind(k),v[k]))o[k]=v[k];return Object.keys(o).length?o:undefined;};
 const pick=(v,...of)=>of.includes(v)?v:undefined;
 function pos(m,K){
  const o={},id=(k,kind)=>{if(W.has(kind,m[k]))o[k]=m[k];};
  put(o,'x',num(m.x,-4000,4000));put(o,'z',num(m.z,-4000,4000));put(o,'y',num(m.y,-50,900));put(o,'h',num(m.h,-1000,1000));put(o,'sp',num(m.sp,-90,90));
  for(const k of ['rev','ld','fl','bb','wm','pb','bd'])if(m[k]!==undefined)o[k]=flag(m[k]===true||m[k]===1);
  for(const k of ['wg','hrn','dg'])put(o,k,truth(m[k]));
  // the horse
  o.hn=m.hn?publicName(m.hn,'horse'):null;o.b=W.has('breed',m.b)?m.b:null;o.ct=W.has('coat',m.ct)?m.ct:null;
  put(o,'hl',typeof m.hl==='number'?whole(m.hl,1,50):undefined);                                                 // the level is printed, so it is a level or nothing
  o.c=isObject(m.c)&&colour(m.c.body)?put(put({body:m.c.body},'mane',colour(m.c.mane)),'page',typeof m.c.page==='string'&&/^[0-6]{3}$/.test(m.c.page)?m.c.page:undefined):null;
  o.ma=isObject(m.ma)&&pick(m.ma.source,'natural','dyed')?put({source:m.ma.source},'color',colour(m.ma.color)):null;
  for(const k of ['k','tailCol','markCol'])o[k]=colour(m[k])||null;
  o.mark=W.has('mark',m.mark)?m.mark:null;
  if(isObject(m.tc))o.tc=book(m.tc,['saddle','pad','bridle','shoes'],()=>'tack')||{};                           // nothing on is a look too
  put(o,'fx',book(m.fx,['mane','tail','hair','horn','mask','brow'],()=>'glow'));
  put(o,'ac',book(m.ac,['mask','legs','tail','neck','blanket','brow','mane','bags'],()=>'horseWear'));
  if(isObject(m.hs))put(o,'hs',book(m.hs,['mane','tail'],k=>k));else id('hs','riderHair');
  put(o,'ss',pick(m.ss,'western','english'));
  // the rider
  for(const k of ['s','p','hr','sk','bt'])o[k]=colour(m[k])||null;
  o.hm=m.hm==='none'?'none':colour(m.hm)||null;
  id('rhs','riderHair');put(o,'bo',pick(m.bo,'m','f'));id('of','outfit');id('ey','eyes');id('ew','riderWear');id('er','riderWear');id('nw','riderWear');id('fk','riderWear');id('fp','riderWear');id('lg','riderWear');id('fo','riderWear');id('gv','riderWear');id('pt','title');id('nc','nameColour');
  // what the two of them are doing
  o.em=W.has('emote',m.em)?m.em:null;o.rem=W.has('riderEmote',m.rem)?m.rem:null;
  o.he=Array.isArray(m.he)&&W.has('emote',m.he[0])?[m.he[0],num(m.he[1],0,60)||0]:0;
  if(isObject(m.horseAction)&&(m.horseAction.type===null||W.has('emote',m.horseAction.type)))o.horseAction={seq:num(m.horseAction.seq,0,9e15)||0,type:m.horseAction.type,elapsedS:num(m.horseAction.elapsedS,0,60)||0};
  o.crs=Array.isArray(m.crs)?[K.word('eventName',m.crs[0],'a round'),whole(m.crs[1],0,99)||0,num(m.crs[2],0,5999)||0,whole(m.crs[3],0,99)||0]:0;
  if(Array.isArray(m.tr2))o.tr2=[K.word('ride',m.tr2[0],'a trail ride'),whole(m.tr2[1],0,20)||0,whole(m.tr2[2],0,20)||0];
  if(isObject(m.rc)&&(m.rc.e==='fr'||W.label('event',m.rc.e)))o.rc=put(put({e:m.rc.e,i:whole(m.rc.i,0,99)||0,t:num(m.rc.t,0,5999)||0},'s',num(m.rc.s,-99,99999)),'k',whole(m.rc.k,0,1e7));
  put(o,'rg',whole(m.rg,0,99));put(o,'rp',whole(m.rp,0,99999));
  return o;
 }

 /* ---- the club: its card, its board, its plans ---- */
 const clubName=(v,code)=>{const s=String(v??'').trim();return !s||s===code?publicName('/'+code,'club'):publicName(s,'club');};   // a club without a name never shows its code
 function roleBook(v,K,value){if(!isObject(v))return {};const o={};for(const k of Object.keys(v).slice(0,100)){if(UNSAFE.includes(k))continue;const x=value(v[k]);if(x!==undefined)o[K.to(k)||'Rider']=x;}return o;}
 const crest=v=>W.has('crest',v)?v:undefined;
 const officer=v=>v==='officer'?'officer':undefined;
 function clubMeta(m,K){
  const o={at:num(m.at)||0,crest:crest(m.crest),color:colour(m.color),rev:num(m.rev,0,1e9)||0,fid:ident(m.fid,64)};
  o.roleIds={};if(isObject(m.roleIds))for(const k of Object.keys(m.roleIds).slice(0,100))if(ident(k,64)&&m.roleIds[k]==='officer')o.roleIds[k]='officer';
  o.nm=m.nm?publicName(m.nm,'club'):'';
  const mo=mottoText(m.mo)?m.mo:K.out?mottoNumber(m.mo):0;o.mo=K.out?mo:mottoText(mo);                              // the motto travels as its number; typed words are not read
  o.f=m.f?(m.fid===ctx.id()?(K.out?mine():ctx.name()):K.out?K.to(m.f):shown(publicName(m.f),ident(m.fid,64))):'';
  o.roles=roleBook(m.roles,K,officer);o.roleOwners=roleBook(m.roleOwners,K,v=>ident(v,64));
  return o;
 }
 const weekThen=(v,key)=>isObject(v)&&day(v.week)?{week:v.week,[key]:weekPoints(v[key])}:undefined;
 function card(m,K,code){
  if(!day(m.wk))return null;
  const o={at:num(m.at)||0,sp:weekPoints(m.sp),level:whole(m.level,1,50)||1,mem:whole(m.mem,1,99)||1,wk:m.wk,nm:clubName(m.nm,code)};
  put(o,'allTime',everPoints(m.allTime));put(o,'lastWeek',weekThen(m.lastWeek,'total'));put(o,'crest',crest(m.crest));put(o,'color',colour(m.color));
  return o;
 }
 function notice(m,K){
  const no=noticeText(m.no)?m.no:noticeNumber(m.t),empty=!no&&!String(m.t||'').trim()&&!m.no;
  if(!no&&!empty)return null;                                                   // an old typed notice stays unread
  return {no:no||0,t:K.out?'':noticeText(no),at:num(m.at)||0};
 }
 function plan(m,K){
  const o={startsAt:num(m.startsAt)||0,routeId:W.has('expedition',m.routeId)?m.routeId:null,creator:ident(m.creator,64),revision:num(m.revision,0,1e9)||0,deleted:!!m.deleted};
  o.title=K.word('ride',m.title,'Club ride');o.meetingPoint=K.word('stop',m.meetingPoint,'The ranch');o.notes=K.word('note',m.notes,'');o.host=K.rider(m.host||m.n,m.creator);return o;
 }
 /* The points a rider brings to her own club. */
 function member(m){
  const o={sp:weekPoints(m.sp),wk:day(m.wk)||'',last:num(m.last)||0,allTime:everPoints(m.allTime)||0,lastWeek:weekThen(m.lastWeek,'sp')||null,h:whole(m.h,0,999)||0};
  if(m.left)o.left=true;return o;
 }
 function shares(m){
  if(!day(m.week)||!isObject(m.counts))return null;
  const o={week:m.week,counts:{}};for(const k of Object.keys(m.counts).slice(0,40))if(ident(k,24))put(o.counts,k,num(m.counts[k],0,1e6));
  return put(o,'xp',num(m.xp,0,1e6));
 }
 /* Shared rides, herd drives and the post relay carry only numbers and ids, plus the riders' names and a title. */
 function session(v,K,deep=0){
  if(!isObject(v)&&!Array.isArray(v)||deep>7)return wordless(v,deep);
  if(Array.isArray(v))return v.slice(0,600).map(x=>{const y=session(x,K,deep+1);return y===undefined?null:y;});
  const o={};
  for(const k of Object.keys(v).slice(0,140)){
   if(ident(k,100)===undefined||(deep===0&&(k==='id'||k==='n')))continue;
   if(k==='name'&&typeof v[k]==='string'&&v.id===undefined)o[k]=publicName(v[k],'horse');                   // the herd's own horses
   else if((k==='name'||k==='n'||k==='host')&&typeof v[k]==='string')o[k]=K.rider(v[k],k==='host'?v.hostId:v.id??undefined);
   else if(k==='title')o[k]=K.word('ride',v[k],'Club ride');
   else if(deep===0&&typeof v[k]==='string'&&!SESSION_IDS.has(k))continue;
   else put(o,k,session(v[k],K,deep+1));
  }
  return o;
 }

 /* Which message is this? Room, kind, and the parts behind it. */
 function route(topic){
  if(typeof topic!=='string'||topic.length>240)return null;
  const p=topic.split('/');if(p[0]!=='srf1'||p.length<3||p.length>7||p[1]==='dir'||p.includes(PUBLIC_ROOM)||isClosedRoom(p[1])||p[1]==='clubs'&&isClosedRoom(p[2]))return null;
  return {p,room:p[1],kind:p[2],n:p.length};
 }
 const SESSION_IDS=new Set(['kind','code','sid','hostId','runId','routeId','planId','status','mode','firstId','action','route','offerId','nonce']);
 const HEAVY=new Set(['clubride2','herddrive','postrelay']);
 const QUIET=new Set(['members','clubactivity','clubrally','coop','clubrsvp']);   // points for the whole club: counted, never read
 function build(R,m,K){
  const {room,kind,n,p}=R;
  if(room==='clubs')return n===3?card(m,K,kind):n===5&&p[3]==='departures'?day(m.wk)?{wk:m.wk,at:num(m.at)||0}:null:null;
  switch(kind){
   case 'pos':return n===3?pos(m,K):null;
   case 'chat':case 'party':return n===3?chat(m,K):null;
   case 'loc':return n===4&&/^\d{1,3}$/.test(p[3])?chat(m,K):null;
   case 'lb':return n===5&&ident(p[3],80)&&num(m.v)!==undefined?{v:score(num(m.v,-9999900,9999900))}:null;
   case 'coop':return n===5&&num(m.v)!==undefined?{v:num(m.v,0,9999)}:null;
   case 'ranch':return n===4?{pts:num(m.pts,0,99999)||0,lk:num(m.lk,0,99999)||0,rn:publicName(m.rn||'Meadowlark Ranch','ranch'),
     d:(Array.isArray(m.d)?m.d:[]).slice(0,300).filter(x=>Array.isArray(x)&&W.has('decor',x[0])).map(x=>[x[0],num(x[1],-400,400)||0,num(x[2],-400,400)||0,num(x[3],-100,100)||0])}:null;
   case 'meta':return n===3?clubMeta(m,K):null;
   case 'notice':return n===3?notice(m,K):null;
   case 'members':return n===4?member(m):null;
   case 'photo':return n===5?{v:num(m.v,0,200)||0}:null;                      // the score only: a picture can say anything
   case 'clubactivity':case 'clubrally':return n===5?shares(m):null;
   case 'clubrides':return n===4?plan(m,K):null;
   case 'clubrsvp':return n===5?{going:!!m.going,at:num(m.at)}:null;
  }
  return HEAVY.has(kind)?session(m,K):null;
 }
 /* The server keeps the last row of each topic. Before, that topic was a name alone; now the id stands behind it.
    Once a rider's new row is here, what the server still keeps under her bare name is old news. */
 const NAMED=new Set(['lb','coop','ranch']),fresh=new Set();
 const rowOf=(name,id)=>name.replace(/ /g,'_')+'~'+id;
 function olderRow(R,id){
  const key=R.p.slice(1,R.n-1).join('/')+'|'+id,last=R.p[R.n-1],base=riders?.baseOf(riders.nameOf(id));
  if(last.endsWith('~'+id)&&(!base||last===rowOf(base,id))){if(fresh.size>4000)fresh.clear();fresh.add(key);return false;}
  return fresh.has(key);                                                         // under her bare name, or under a name she had before
 }
 /* A rider who picks another name writes new rows. Her own old ones are taken off the server: at once when this game
    wrote them, and otherwise when they come back to her at the next connect. */
 const LIVE=new Set(['pos','chat','party','loc']);                                // what a rider says now. Everything else may be a kept row
 function leftover(topic){const R=route(topic),last=R?.p[R.n-1];return !!R&&NAMED.has(R.kind)&&last.endsWith('~'+ctx.id())&&last!==rowOf(mine(),ctx.id());}
 /* The last part of some topics is my own name, and a topic is as public as what is in it. */
 function safeTopic(R){
  const {p,kind,n}=R,last=n-1;
  if(NAMED.has(kind))p[last]=rowOf(mine(),ctx.id());                             // with her id: two friends of one name do not write over each other
  return p.every(x=>x&&!/[+#]/.test(x))?p.join('/'):null;
 }
 function outgoing(topic,m){
  if(typeof topic==='string'&&/^srf1\/[^/]+\/lb\//.test(topic))topic=topic.split('/').slice(0,4).concat('me').join('/');      // her own name may hold a slash
  const R=route(topic);if(!R||!isObject(m))return null;
  const o=build(R,m,kit('out'));if(!o)return null;
  const t=safeTopic(R);if(!t)return null;
  return {topic:t,data:{id:ctx.id(),n:mine(),...o}};
 }
 function incoming(topic,m){try{return read(topic,m);}catch(e){return null;}}                 // anybody can write anything: an odd shape is no message
 function read(topic,m){
  const R=route(topic);if(!R||!isObject(m))return null;
  const last=R.p[R.n-1],raw=m.n??(['lb','coop','ranch','photo'].includes(R.kind)?last.replace(/_/g,' '):'Rider');
  const id=m.id===undefined?undefined:ident(String(m.id),64);if(m.id!==undefined&&id===undefined)return null;
  if(NAMED.has(R.kind)&&id!==undefined&&olderRow(R,id))return null;
  const n=R.room==='clubs'?publicName(raw):shown(publicName(raw),id,LIVE.has(R.kind));
  if(ctx.blocked(n,id)&&!(QUIET.has(R.kind)||R.room==='clubs'||HEAVY.has(R.kind)))return null;
  const o=build(R,m,kit('in'));if(!o)return null;
  if(id!==undefined)o.id=id;
  o.n=R.kind==='lb'&&id===undefined&&n===mine()?ctx.name():n;
  return o;
 }
 /* No listening in the old public room, in the old list of clubs, or in everybody's room at once. */
 const mayListen=topic=>{const [a,room,...rest]=String(topic).split('/');return a==='srf1'&&!!room&&!!rest.length&&!['+','#','dir'].includes(room)&&!isClosedRoom(room)&&!rest.includes(PUBLIC_ROOM)&&!(room==='clubs'&&isClosedRoom(rest[0]));};
 /* Put this gate in front of any client: whatever the rest of the game hands it, only checked messages leave. */
 function client(raw){
  if(!raw||typeof raw!=='object')return raw;
  const rows=new Map(),clear=(t,topic)=>t.publish(topic,'',{retain:true});            // an empty row takes the kept one away
  return new Proxy(raw,{get(t,k){
   if(k==='publish')return (topic,payload,...rest)=>{
    if(payload==='')return leftover(topic)?clear(t,topic):undefined;
    let m=null;try{m=JSON.parse(String(payload));}catch(e){}const safe=outgoing(topic,m);if(!safe)return undefined;
    const sent=t.publish(safe.topic,JSON.stringify(safe.data),...rest),key=safe.topic.slice(0,safe.topic.lastIndexOf('/')),old=rows.get(key);
    if(rest[0]?.retain&&NAMED.has(safe.topic.split('/')[2])){rows.set(key,safe.topic);if(old&&old!==safe.topic)clear(t,old);}
    return sent;};
   if(k==='subscribe')return (topic,...rest)=>mayListen(topic)?t.subscribe(topic,...rest):undefined;
   const v=t[k];return typeof v==='function'?v.bind(t):v;
  }});
 }
 return {outgoing,incoming,line,client,mayListen,leftover,publicMe:mine};
}
