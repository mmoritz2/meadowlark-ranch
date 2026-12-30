/* What an older game left in the save.

   Two things, both quiet. A rider who had joined the old public room is put back in her own private one,
   every time the save is read, so no saved choice can lead there. And once: names of OTHER riders, typed
   messages, mottos and notices that were kept from before go through the same check as a new message, and what
   the old list of clubs left behind (letters asking to be let in, the record of the public room) is dropped.
   A child's own name, her horses' names and her own club's name stay as she wrote them.

   Works on the plain save object. No page, no storage of its own. */
import {publicName,isPublicName} from './safe-names.mjs?v=safe-chat-2';
import {phraseNumber,noticeNumber,mottoNumber,RIDE_NAMES,RIDE_NOTES} from './phrases.mjs?v=safe-chat-2';
import {isShownName,tidyRiderNames} from './rider-names.mjs?v=safe-chat-4';
import {CLOSED_ROOM as PUBLIC_ROOM,isClosedRoom} from './club-code.mjs?v=safe-chat-3';

const isMap=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function leavePublicRoom(s){
 if(isClosedRoom(s.clubPriv))s.clubPriv='';
 if(isClosedRoom(s.ridingClub))s.ridingClub='';
 if(isClosedRoom(s.club))s.club=s.clubPriv||s.ridingClub||'';     // empty: the game makes her a private code of her own
 s.pubWorld=false;s.pubChat=false;
 if(s.chatRoom&&!['club','local','party'].includes(s.chatRoom))s.chatRoom='club';
}
/* "<" and ">" have no place in a name; without them a name can never become a piece of page. */
const plain=v=>typeof v==='string'&&/[<>]/.test(v)?v.replace(/[<>]/g,'').trim()||'Rider':v;
function rename(map,keep){
 if(!isMap(map))return map;const out={};
 for(const k of Object.keys(map)){const n=k===keep||isShownName(k)?k:publicName(k);if(!(n in out)||typeof map[k]==='number'&&map[k]>out[n])out[n]=map[k];}
 return out;
}
const knownRows=(rows,who)=>(Array.isArray(rows)?rows:[]).filter(r=>isMap(r)&&(phraseNumber(r.t)||r.mine||r.m)).map(r=>({...r,n:r.mine||r.m?r.n:publicName(r.n)}));
const NAMES=new Set(['n','name','host','by','founder','decidedByName','partner','partnerName']);
function renameInside(v,skip,depth=0){
 if(depth>8||!v||typeof v!=='object')return;
 for(const k of Object.keys(v)){
  if(typeof v[k]==='string'){if(NAMES.has(k)&&v[k]!==skip)v[k]=v[k]&&publicName(v[k]);else if(k==='clubName')v[k]=v[k]&&publicName(v[k],'club');}
  else renameInside(v[k],skip,depth+1);
 }
}
/* knowsStop tells whether a meeting place is one of the game's own. A save that came from outside (mine=false) has
   no words of the child's own in it, whoever it says she is: nothing is kept because "she wrote it herself". */
export function tidySocialSave(s,myId='',knowsStop=()=>false,mine=true){
 if(!isMap(s))return s;
 leavePublicRoom(s);
 for(const k of ['playerName','ranchName'])if(typeof s[k]==='string')s[k]=plain(s[k]);
 for(const h of [...Array.isArray(s.horses)?s.horses:[],...Array.isArray(s.homes)?s.homes.map(o=>o?.h):[]])if(h&&typeof h.name==='string'&&/[<>]/.test(h.name))h.name=plain(h.name);
 s.blockedIds=isMap(s.blockedIds)?s.blockedIds:{};
 if(s.safeNames===1)return s;
 s.riderNames=tidyRiderNames(s.riderNames);
 const me=mine?s.playerName||'Rider':undefined;
 for(const k of ['friends','blocked','tempMute','muteList','likesGiven'])if(isMap(s[k]))s[k]=rename(s[k],me);
 if(isMap(s.friendReq)){s.friendReq.in=rename(s.friendReq.in||{},me);s.friendReq.out=rename(s.friendReq.out||{},me);}
 if(Array.isArray(s.reports))s.reports=s.reports.filter(isMap).map(r=>({who:publicName(r.who),at:r.at}));
 if(isMap(s.coopByClub))for(const club of Object.values(s.coopByClub))if(isMap(club))for(const w of Object.keys(club))club[w]=rename(club[w],me);
 if(isMap(s.clubMessages))for(const c of Object.keys(s.clubMessages))s.clubMessages[c]=knownRows(s.clubMessages[c]);
 s.chatLog=knownRows(s.chatLog);
 const card=m=>{if(!isMap(m)||mine&&(m.founderId?m.founderId===myId:m.founder===me))return;if(m.name)m.name=publicName(m.name,'club');if(!mottoNumber(m.motto))m.motto='';if(m.founder)m.founder=publicName(m.founder);m.roles=rename(m.roles||{},me);m.roleOwners=rename(m.roleOwners||{},me);};
 const board=n=>{if(!isMap(n))return;if(!noticeNumber(n.t))n.t='';if(n.by&&n.by!==me)n.by=publicName(n.by);};
 card(s.clubMeta);board(s.clubNotice);
 delete s.clubMembership;
 for(const k of ['clubRecords','clubMessages','coopByClub'])if(isMap(s[k]))delete s[k][PUBLIC_ROOM];
 if(isMap(s.clubActivities?.clubs))delete s.clubActivities.clubs[PUBLIC_ROOM];
 if(isMap(s.clubRecords))for(const r of Object.values(s.clubRecords)){if(!isMap(r))continue;card(r.meta);board(r.notice);r.log=knownRows(r.log);renameInside(r.members,me);}
 if(isMap(s.clubActivities))for(const r of Object.values(s.clubActivities.clubs||{})){if(!isMap(r))continue;renameInside(r.participants,me);
  for(const ride of Object.values(r.rides||{})){if(!isMap(ride))continue;if(!RIDE_NAMES.includes(ride.title))ride.title='Club ride';if(ride.host!==me&&!knowsStop(ride.meetingPoint))ride.meetingPoint='The ranch';if(!RIDE_NOTES.includes(ride.notes))ride.notes='';if(ride.host&&ride.host!==me)ride.host=publicName(ride.host);}}
 for(const k of ['clubHerdRecords','clubPostRelayRecords','clubRideResume'])renameInside(s[k],me);
 for(const h of Array.isArray(s.horses)?s.horses:[]){const l=h&&h.lineage;if(l&&h.src==='club'&&l.damName&&!isPublicName(String(l.damName).replace(/'s horse$/,'')))l.damName='a club horse';}
 s.safeNames=1;
 return s;
}
