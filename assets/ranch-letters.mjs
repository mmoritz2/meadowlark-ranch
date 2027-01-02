/* The letters in which the game tells what has happened on this ranch: a horse has come, an old row of prizes was paid,
   a gift for a high level. They carry no parcel and their number does not say what stood in them, so nobody can write
   them again. When a child's own ranch comes back (safe-import.mjs), such a letter keeps its words, if every word of it
   is one of these sentences. Whatever else calls itself a letter from the ranch loses its words, as everywhere.

   A new letter in the game gets a line here; tools/test-safe-chat-import.mjs reads the sources and fails without it.
   Pure text in, text out. Runs in node. */
import {letterName} from './families/plan.mjs?v=1';
import {skyLetter} from './two-skies/plan.mjs?v=1';
import {lampLetter} from './moon-lamp/plan.mjs?v=1';
import {bowlLetter} from './gold-bowl/plan.mjs?v=1';
import {houseLetter} from './house/plan.mjs?v=1';
import {pageLetter} from './keepsake/plan.mjs?v=1';
import {brewLetter} from './kettle/plan.mjs?v=1';
import {benchLetter} from './bench/plan.mjs?v=1';
import {windLetter} from './sky-isles/plan.mjs?v=sky-flights-1';
import {fairLetter} from './fair/plan.mjs?v=1';
import {guestLetter} from './guests/plan.mjs?v=1';
import {partyLetter} from './party/plan.mjs?v=1';
import {yearLetter} from './new-year/plan.mjs?v=1';
const GIFT='(?:a running braid|a title|a new way of standing|a golden name plate)',GIFTS=GIFT+'(?:(?:, '+GIFT+')* and '+GIFT+')?',FIND=' You find them under 🐎 My Horses, or in Care under 🎁 Level gifts\\.';
const WHY='An exclusive horse|🎟️ (?<season>[^:]{1,40}) (?:pass|deluxe|banner) horse|🏅 A champion week on the weekly board|📷 First place in the weekly photo gallery|🏰 Top of the club\'s weekly (?:Merit Stars|Star Points) board|Five days of riding in one week';
const RANCH='Meadowlark Ranch',WREN='Grandpa Wren',re=t=>new RegExp('^'+t+'$','u');
const FORMS=[
 [/^horse-/,RANCH,re('🐴 (?<name>.{1,40}) has come to the ranch'),re('(?:'+WHY+'): (?<name>.{1,40}) the (?<breed>[^:]{1,40})\\.')],
 [/^horses-/,RANCH,re('🎟️ \\d{1,3}💎 for you'),re('You already have every (?:pass|deluxe|banner) horse of the four seasons\\. Here are \\d{1,3}💎 instead\\.')],
 [/^row-/,RANCH,re('🎟️ Prizes from your last row'),re('Your last row of prizes ended on tier \\d{1,2}\\. You had not picked up everything, so here it is, all of it yours: (?<prizes>.+)\\.')],
 [/^month-/,RANCH,re('📅 Squares from your last calendar'),re('You had opened these and not picked them up, so here they are, all yours: (?<prizes>.+)\\.')],
 [/^week-/,WREN,re('📅 Your week is in'),re('\\d{1,6} (?:Merit Stars|Star Points) over \\d days?\\. The wages are in the 🏅 panel under Week\\.')],
 [/^lvgift-/,WREN,re('🎁 A gift for (?<name>.{1,40})'),re('(?<name>.{1,40}) is level \\d{1,2} now, and a horse that has learned so much deserves something of its own: '+GIFTS+'\\.'+FIND)],
 [/^lvgift-/,WREN,re('🎁 Gifts for (?:\\d{1,3} horses|(?<names>.{1,130}))'),re('Horses that have learned so much deserve something of their own\\. (?<each>(?:.{1,40}?: '+GIFTS+'\\. ?)+)(?:And \\d{1,3} more\\.)?'+FIND)],
];
/* may: {name(text), words(text), prizes(text)}: whether these words may stand in the place of a name, a breed, a prize. */
const PARTS={name:(v,may)=>may.name(v),names:(v,may)=>v.split(/, | and /).every(may.name),season:(v,may)=>may.words(v),breed:(v,may)=>may.words(v),prizes:(v,may)=>may.prizes(v),
 each:(v,may)=>[...v.matchAll(new RegExp('(.{1,40}?): '+GIFTS+'\\. ?','gu'))].every(m=>may.name(m[1]))};
export function toldLetter(l,may){
 if(typeof l?.title!=='string'||typeof l.body!=='string'||l.body.length>2000)return null;
 if(/^home-/.test(l.id)){const n=letterName(l);return n&&may.name(n)?{from:l.from,title:l.title,body:l.body}:null;}   // a family writes about a horse that lives with them
 {const q=/^page-/.test(l.id)&&pageLetter(l);if(q)return {from:q.from,title:q.title,body:q.body};}                                     // somebody is reading the signpost
 {const q=/^brew-/.test(l.id)&&brewLetter(l);if(q)return {from:q.from,title:q.title,body:q.body};}                                     // Marta has hung up her kettle
 {const q=/^bench-/.test(l.id)&&benchLetter(l);if(q)return {from:q.from,title:q.title,body:q.body};}                                   // Bo has cleared half of the workbench
 {const q=/^(?:year|wish)-/.test(l.id)&&yearLetter(l);if(q)return {from:q.from,title:q.title,body:q.body};}                             // Wick at the turn of the year, and a wish that came true
 {const q=/^wind-/.test(l.id)&&windLetter(l);if(q)return {from:q.from,title:q.title,body:q.body};}                                     // a wind that blows upward
 {const q=/^lamp-/.test(l.id)&&lampLetter(l);if(q)return {from:q.from,title:q.title,body:q.body};}                                     // Hesper and the lamp nobody lights
 {const q=/^bowl-/.test(l.id)&&bowlLetter(l);if(q)return {from:q.from,title:q.title,body:q.body};}                                     // Marta and the bowl that fell
 {const q=/^fair-/.test(l.id)&&fairLetter(l);if(q)return {from:q.from,title:q.title,body:q.body};}                                     // Tilda and the stalls behind the inn
 {const q=/^party-/.test(l.id)&&partyLetter(l);if(q)return {from:q.from,title:q.title,body:q.body};}                                   // Maren about the Lantern Meadow
 {const q=/^guest-/.test(l.id)&&guestLetter(l);if(q)return {from:q.from,title:q.title,body:q.body};}                                   // the Blossom Inn and the horse of the month
 {const q=/^house-/.test(l.id)&&houseLetter(l);if(q)return {from:q.from,title:q.title,body:q.body};}                                   // Wren has found the key of the farmhouse
 {const q=/^sky-/.test(l.id)&&skyLetter(l);if(q)return {from:q.from,title:q.title,body:q.body};}                                       // the two letters of the almanac-keeper
 for(const [id,from,title,body] of FORMS){
  const t=id.test(l.id)&&l.from===from&&title.exec(l.title),b=t&&body.exec(l.body);
  if(b&&[t.groups,b.groups].every(g=>Object.entries(g||{}).every(([k,v])=>v===undefined||PARTS[k](v,may))))return {from,title:l.title,body:l.body};
 }
 return null;
}
