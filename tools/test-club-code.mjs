/* The old room for everybody stays closed however it is written, and a code anybody would guess is noticed. */
import assert from 'node:assert/strict';
import {isClosedRoom,isGuessable,plainCode,CLOSED_ROOM,CLOSED_WORDS} from '../assets/club-code.mjs';
import {clubCode} from '../assets/club-state.js';
import {tidySocialSave} from '../assets/safe-save.mjs';
const closed=['meadowlark-commons','Meadowlark Commons','meadowlarkcommons','MEADOWLARK.COMMONS','meadow-lark-commons','meadowlark_c0mm0ns','m3adowlark commons','meadowlark common','meadowlark commons2',
 'medowlark commons','meadowIark commons','meadowlark---------commons','commons meadowlark','\u043ceadowlark commons','meadowlark c\u043emm\u043ens','meadowlark cornrnons','the-meadowlark-commons','meadowlark com mons','mr-meadowlark-commons',' M e a d o w l a r k  C o m m o n s '];
for(const c of closed){assert.ok(isClosedRoom(c),c+' is the old room');assert.equal(clubCode(c),'',c+' is no club code');}
const open=['mr-abc123','mr-p1a2b3c4d5-xk2p9','kestrel','luna-team','meadowlark','meadow','commons','mr-meadowlark','larkcommons','meadowlark-riders','sunny-meadow-riders','https://somebody.example/meadowlark-ranch/?club=mr-abc123',''];
for(const c of open)assert.ok(!isClosedRoom(c),c+' is not the old room');
for(const c of ['a','abc','pony','horses','luna','kestrel','unicorn','horse1','sunshine2024','12345678','aaaaaaaaaa','horse-club','PONY'])assert.ok(isGuessable(c),c+' is easy to guess');
for(const c of ['mr-abc123','mr-p1a2b3c4d5-xk2p9','k7q2-wz94-tb','riders-8h3k-2v'])assert.ok(!isGuessable(c),c+' is a good code');
assert.equal(plainCode(' My-Club 12! '),'my-club12');assert.ok(CLOSED_WORDS.length<140&&/friend/.test(CLOSED_WORDS));
/* A save in which she sits in the old room under another spelling is taken out of it, and keeps its records tidy. */
for(const c of ['meadowlarkcommons','meadowlark-c0mm0ns',CLOSED_ROOM]){
 const s=tidySocialSave({playerName:'Luna',horses:[],club:c,clubPriv:c,ridingClub:c},'pabc');
 for(const k of ['club','clubPriv','ridingClub'])assert.ok(!isClosedRoom(s[k]),k+' left the room '+c+': '+s[k]);
}
console.log('club codes ok: '+closed.length+' spellings of the old room are closed');
