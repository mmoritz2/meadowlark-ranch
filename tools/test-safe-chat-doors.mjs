/* The way into somebody's room is her code, and nothing else. This reads the shipped files and runs the real page
   that asks for the code, without a browser and without a network. */
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createClubJoinView,codeFrom} from '../assets/club-join-view.js';
import {isPublicName} from '../assets/safe-names.mjs';
import {MOTTOS} from '../assets/phrases.mjs';
import {CLUBS,MOTTOS_TYPED} from './fixtures/safe-chat/names.mjs';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const files=['ranch3d.html',...['assets/','assets/features/'].flatMap(d=>readdirSync(new URL(d,root)).filter(f=>/\.m?js$/.test(f)).map(f=>d+f))];
const src=Object.fromEntries(files.map(f=>[f,read(f)]));
/* No list of clubs to walk into, and no letter asking a stranger to be let in. */
for(const [f,s] of Object.entries(src)){
 for(const gone of ['srf1/dir','clubDir','clubMembership=','G.clubMembership','club-membership','clubs:find','clubs:join','clubs:pub','name="pub"','chSearchForm'])assert.ok(!s.includes(gone),f+' still holds '+gone);
 if(f!=='assets/safe-wire.mjs')for(const kind of ['clubapply','clubdecision'])assert.ok(!s.includes(kind),f+' still knows '+kind);
}
/* A room is entered from three places only: the code form, the old panel's own code field, and an invite link.
   All three go through one door, and the link asks before anything happens. */
const callers=files.filter(f=>/\.joinClub\(/.test(src[f]));assert.deepEqual(callers,['assets/features/clubhouse-ui.js']);
assert.equal(src['assets/features/clubhouse-ui.js'].match(/joinClub\(/g).length,1);assert.match(src['assets/features/clubhouse-ui.js'],/function enter\(code,then\)\{\n[^\n]*C\.joinClub\(code\)/);assert.match(src['assets/features/clubhouse-ui.js'],/function joinByCode\(text,/);
{
 const ui=src['assets/features/clubhouse-ui.js'],link=ui.slice(ui.indexOf(' function invited('),ui.indexOf(' function goEarn('));
 assert.equal(link.match(/enter\(/g).length,1);assert.match(link,/U\.ask\(\{title:'Ride with this club\?',lines:\[\['Only say yes if a friend sent you the link\.'\]/);assert.match(link,/onYes\(\)\{enter\(code,/);
 const html=src['ranch3d.html'],at=html.indexOf(".get('club')"),block=html.slice(at,html.indexOf('setTimeout(()=>{const s=freshSave();if(s&&s.playerName)netConnect();}',at));
 assert.ok(at>0&&block.length<900,'the invite block');assert.match(block,/G\.clubHub\.invited\(inv,/);assert.ok(!/syncSave|\.club=|joinClub|netConnect/.test(block),'a link changes nothing by itself');
 const old=html.slice(html.indexOf("$('netGo').onclick"),html.indexOf("$('netInvite').onclick"));assert.match(old,/G\.clubHub\.joinByCode\(typed,/);assert.ok(!/sv\.club=/.test(old),'the old panel uses the same door');
}
assert.match(src['assets/features/clubhouse-ui.js'],/chJoinForm'\)joinByCode\(data\.get\('code'\)\)/);
/* Both club doors in the villages, the button and the key open the club menu. */
assert.match(src['assets/features/world.js'],/Club House'\},label:[^\n]{0,60}open:\(\)=>G\.clubHub\?G\.clubHub\.open\(\):UI\.openOnline\(\)/);
assert.match(src['assets/features/world-quarters.js'],/eel house',\(\)=>G\.clubHub\?G\.clubHub\.open\(\):UI\.openOnline\(\)\)/);
assert.match(src['assets/features/account-economy.js'],/name==='club'&&G\.clubHub\?G\.clubHub\.toggle\(\)/);

/* The page itself. */
let save={playerName:'Emma22',club:'mr-mine',ridingClub:'mr-mine'};
const G={net:{net:{club:'mr-mine'},myName:()=>save.playerName,publishMyBoards(){}},save:{fresh:()=>structuredClone(save),sync(f){f(save);}},clubs:{publishClubCard(){}},toast(){}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),button=(k,l,d='',c='')=>'<button data-chub="'+k+'" '+d+' class="'+c+'">'+l+'</button>';
const V=createClubJoinView(G,{esc,button,icon:()=>''});
const page=V.page(save,{code:'mr-mine',name:'Emma Club',motto:''});
assert.match(page,/id="chJoinForm"/);assert.match(page,/mr-mine/);assert.equal((page.match(/<input/g)||[]).length,1,'One field to type in: the code');assert.ok(!/data-code|Apply|accept/i.test(page));
for(const [t,c] of [['mr-abc-12','mr-abc-12'],['  MR-ABC-12 ','mr-abc-12'],['https://example.test/ranch3d.html?club=mr-abc-12','mr-abc-12'],['https://example.test/?a=1&club=mr-abc-12&b=2','mr-abc-12'],['','']])assert.equal(codeFrom(t),c);
/* A club is named with words from the lists and carries a ready motto. Nothing else can come out of the form. */
const form=o=>({get:k=>o[k]??null});
const blank={name:'',motto:'',code:''};assert.deepEqual(V.clubPatch(form({clubA:'Starry',clubB:'Comet',clubEnd:'Riders',motto:'2'}),blank),{name:'Starry Comet Riders',motto:MOTTOS[1][1]});
for(const x of [...CLUBS,...MOTTOS_TYPED]){assert.equal(V.clubPatch(form({clubA:x,clubB:'',clubEnd:'Riders',motto:'1'}),blank),null);assert.equal(V.clubPatch(form({clubA:'Starry',clubB:'Comet',clubEnd:x,motto:'1'}),blank),null);assert.equal(V.clubPatch(form({clubA:'Starry',clubB:'Comet',clubEnd:'Riders',motto:x}),blank).motto,'');}
const fields=V.clubFields(blank);assert.ok(!/<input|<textarea/.test(fields),'Nothing to type');assert.equal((fields.match(/<select/g)||[]).length,4);
/* A club she named herself long ago keeps that name on her own screen until she picks another. */
const mine={name:'Emma en Sanne',motto:'onze club',code:'mr-mine'};assert.match(V.clubFields(mine),/Emma en Sanne/);
{const [a,b,end]=(()=>{const w=[...V.clubFields(mine).matchAll(/<option selected>([^<]+)</g)].map(m=>m[1]);return w.length===3?w:['',...w];})();assert.deepEqual(V.clubPatch(form({clubA:a,clubB:b,clubEnd:end,motto:'own'}),mine),{name:'Emma en Sanne',motto:'onze club'});}
assert.equal(V.useName(form({riderA:'Kill',riderB:'Yourself'})).ok,false);assert.equal(save.playerName,'Emma22');assert.equal(V.useName(form({riderA:'Starry',riderB:'Comet'})).ok,true);assert.equal(save.playerName,'Starry Comet');assert.ok(isPublicName(save.playerName));
console.log('Safe doors passed: '+files.length+' files hold no list of clubs; a room opens with its code only.');
