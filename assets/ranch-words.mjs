/* What the game itself writes into a saved ranch.

   A ranch from outside may hold any text at any place, and there is no place of which we can promise that it is never
   drawn: a coat the game does not know is printed as it stands. So of a ranch that is not the child's own, only this
   stays (assets/safe-import.mjs):

     a place         a name from FIELDS, or a place the ranch on this device has as well
     an id           one the game has in its tables (gather) or in IDS, by itself, with a number, or put together with
                     others ("shire:S12", "wk_2026-12-14_meadow_r2")
     a number, a day, a week, a season, a colour
     a made-up id    a saddle's number, a finished ride's number: replaced by one of our own, the same one everywhere

   Everything else is left out. The tables are read at the moment of the import, because packages add to them while the
   game starts. A package that keeps new ids in the save has them in a table with a name in CAPITALS on its own part of
   G; a new place that no other ranch has yet belongs in FIELDS.
   Pure: no page, no storage. Runs in node. */
const list=t=>t.trim().split(/\s+/);

/* Names of places. They count as a place only: none of them may stand as a value. */
export const FIELDS=new Set(list(`
 v ranchName founded coins gems items nextId horses decor projects trophies wild wildTrust muted lastSeen lastDaily questDate quests totalRaces started stats life flags mig
 dust inbox btok breedVoucher tokens doors perks mastery wardrobe codes seenBuild rider keymap a11y story tack keys parts pass wk wkLast board gfxStart quality qualityLocked ridingHorseId
 streakN streakLast streak cal dq fish traders roster emotes magnif magnifEv whistleHorse dirtSeen accInv wildMode masteryLv tw bestAcc bestTimes bestTime ribbons ribbonTotal ribbonGold ribbonsBy ribbonAwards
 evDiff gradeLog racing tix weekly lbLast lbClaims achClaims setsDone bundles showPerfect showBest side builderBonus met starterCoat named keysGiven stake tickets sfxVol prestige welcome newsRead mk
 petList activePet keyWeek breeding foalq coatsFound ranches land stallLast unlocked bottles toyUnicorn sanctuary wildSeen wildTaming companion clubHorseVoucher photoWins photoHist photoClaims photoFrame
 ranchLikes expDone sn seasonLog seasonTack hunt bounty house seasonQ ranchRush ev2 lad lastRun runSaved lastTraining vistas lookGrade treasure rushGhost rescueRides riderJourney cottonwoodPost
 wkRanks wkRanksLast roundupBest roundupRewards tackSummon paidTackArchive paidHorseArchive vip until dyes shoes chests goldTack
 id name breed colors body mane horn rainbow wings dragon coat ability glow speed stamina jump accel agility sxp level xp bond needs hunger thirst clean happy foal born src mark mark2 markCol tailCol hairCol studCol
 maneAppearance source color gear saddle pad bridle pers hair tail sex genes blood stars painted hitch out prestige trait traits traitHow persTraits variant variantFound mutant acc fx lineage sire dam sireName damName gen
 sireBreed damBreed bondDay bareback saddleStyle phase egg eggWarm eggWarmAt eggLaid hatched coatHow coatLabel newCoat recipeHit fav exclusive rescueClover stallAcc stamAcc trail wildEncounter lvl adoptedAt size
 t x y z ry rot at from kind text r c g k p sp slot rarity bonus set primary secondary style merged catalogId collectionId inventoryId journeyChapter
 paidAccountId paidEntitlementId paidProduct accountId entitlementId key wearers horse
 era idx prog clues rbase active done n repeat date roll claimed umbrella week lastDay days photos events place pts lifetime pending last claims gold prev tier paid store weeks seed got sets home kept posts seen
 owned worn made shirt pants helmet skin boots hairStyle outfit eyes eyewear earrings neckwear gloves cape glasses scarf mask legs neck blanket brow hat
 textScale cb contrast motion since m i d day market sold kitWeek starter spots calls coatsSeen exclusives seasonPity variantsFound pity draws combos doors dustEarned dustSpent dustSeen gemx petPity pets lastDoor
 a b ms pot mirror mode cost names chosen b since found climbed swimM enabled records version plays bestScore bestCombo medal splits layout lastRunId samples step time runId
 completions adopted adoptedHorseId closedBefore receipts distance horseId horseName pay starPoints newBest gearId lastClaimId feeds lastResult saved choice sanctuaryId reason
 xcBest handling gaunt pvp races wins podiums titles tiers champion season score total byEv wkTotal rib times ranks prizes ev excl field byDifficulty bestRib bestGold eventId diff accuracy faults refusals lineOff
 seq jumps course gate elapsed coinsEarned completed cleared baseXp statXp statRaised passPoints progress before after value cap growth stat label goal npc type activity clinic misses best beginner full penned
 pvpBest tint owns pasture barn town theme order index count amount
 partied tackBought tackUps merges strips summons wildPhotos clubBreeds skyHigh strays recipes wildFoals foals pairings foalPlays pot_mirror pot_prestige awards clubChests clubChamp slides gauntlet xc petcalls
 synced tours spectated nell honey cases builderQ coopTames gallop swim forage bag emote tints title turtleDate pkgDate encores cls
 earned dist grown shoesFound rounded drills decorGems decorSpend trails parties privParties built buildings ranchSpend landSpend released tamedWild balloons ferry expeditions stallXp breedToken help fishSold
`));

/* Ids that packages keep to themselves, and what they are put together with. */
export const IDS=new Set(list(`
 none natural dyed breed m f E e A a Cr D G Rn To Lp Z n english western gold silver bronze first second third home sanctuary helper wild summon shop bred club tame market bank gift contest exclusive once
 low medium high auto open novice elite beginner full training jump cones house vistas bottles tackroom starter larkgate world hunts
 lake rock river
 sq-init sq-prologue sq-builder sq-ribbons sq-search1 sq-search2 routes-r2 tw-m1 tw-m2 breeding-tutorial seen-world seen-hunts sp-welcome bredOnce bottles-all sync
`)).add('Weekly theme');

const DAY=/\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2} (?:19|20)\d\d\b/,WEEK='(?:19|20)\\d\\d[-.](?:\\d\\d[-.])?\\d\\d';
const ALONE=new RegExp('^(?:'+WEEK+'|(?:19|20)\\d\\d-W\\d\\d|S\\d{1,3}|1[5-9]\\d{11}|-?\\d{1,6}|(?:19|20)\\d\\d-\\d\\d-\\d\\dT[\\d:.]{5,12}Z|#[0-9a-f]{3}|#[0-9a-f]{6})$','i');
const TIMES=new RegExp(WEEK+'|1[5-9]\\d{11}','g');
/* The few ids that start with a word of their package: "clubpw-2026-12-14", "q-seen-harbour", "journey-river-rhythm". */
const FRONT=/^(?:clubpw|wk|wr|q-seen|sq-encore|encore|tw-kit|x2|journey|sn|code|week|news|sp)[-_:](.+)$/,WHEN=new RegExp('^('+WEEK+')[-_](.+)$'),BACK=new RegExp('^(.*?[A-Za-z])[-_]?(?:\\d{1,3}|S\\d{1,3}|r\\d)$'),SINCE=new RegExp('^(.+?)[-_]'+WEEK+'$');

/* knows(v): is this one of the game's own ids? ids: the set that gather() made. More than six loose digits are never an
   id: that is how a telephone number looks. */
export function createKnows(ids=new Set()){
 const word=v=>IDS.has(v)||ids.has(v);
 function whole(v,deep){
  if(word(v)||ALONE.test(v)||/^\d{1,2}-\d{1,2}$/.test(v))return true;
  if(deep>3)return false;
  for(const [rule,at] of [[FRONT,1],[WHEN,2],[BACK,1],[SINCE,1]]){const m=rule.exec(v);if(m&&whole(m[at],deep+1))return true;}
  return false;
 }
 return v=>{
  if(typeof v!=='string'||!v)return false;
  if(word(v)||ALONE.test(v))return true;
  const t=v.replace(DAY,'2026-01-01');
  if(t.length>120||(t.replace(TIMES,'').match(/\p{N}/gu)||[]).length>6)return false;
  const parts=t.split(/[:|/]/);
  return parts.length<6&&(whole(t,0)||parts.every(p=>whole(p,0)));
 };
}

/* Every short text and every key in the tables that are handed in. Only plain lists and maps are walked: no functions,
   nothing of the scene. Never hand in the save, or anything that holds what other riders sent. */
export function gather(...tables){
 const out=new Set(),seen=new Set(),todo=[...tables];let left=400000;
 const add=v=>{if(v&&v.length<=80)out.add(v);};
 while(todo.length&&left-->0){
  const v=todo.pop();
  if(typeof v==='string'){add(v);continue;}
  if(!v||typeof v!=='object'||seen.has(v))continue;seen.add(v);
  if(Array.isArray(v)||v instanceof Set){for(const x of v)todo.push(x);continue;}
  if(v instanceof Map){for(const [k,x] of v)todo.push(k,x);continue;}
  const up=Object.getPrototypeOf(v);if(up!==null&&up!==Object.prototype)continue;
  for(const k of Object.keys(v)){add(k);todo.push(v[k]);}
 }
 return out;
}
/* The tables of a package: the parts of it that are written in CAPITALS. The rest may be live. */
export const tablesOf=pkg=>Object.keys(pkg||{}).filter(k=>/^[A-Z][A-Z0-9_]+$/.test(k)).map(k=>pkg[k]);
