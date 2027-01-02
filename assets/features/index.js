import * as jumpTraining from './jump-training.js?v=jump-clinic-1';
import * as trainingDrills from './training-drills.js?v=horse-training-plan-1';
import * as levelGifts from './level-gifts.js?v=home-ranch-1';
import * as storyHelp from './story-help.js?v=repairs-1';
import * as calmAsk from './calm-ask.js?v=safe-chat-8';
import * as ranchShed from './ranch-shed.js?v=repairs-1';
import * as menuPolish from './menu-polish.js?v=party-1';
import * as tackSummon from './tack-summon.js?v=bench-1';
import * as tackCollection from './tack-collection.js?v=bench-1';
import * as paidTack from './paid-tack.js?v=bench-1';
/* ============================================================================================
   FEATURE MODULES — the registry, and the whole contract in one place.
   ============================================================================================

   Each package is one file in this directory that exports  { id, install(G) }.  This file
   imports all sixteen and exports FEATURES; ranch3d.html calls installFeatures() once, just
   before the animation loop starts, which builds the context object G and calls
   f.install(G) for every entry (errors are caught and logged as 'feature <id>', so one
   broken package never stops the others).  A package edits ONLY its own file here and the
   inline hot spots it was assigned.  Nothing may touch game state at import time: imports
   are hoisted and run before a single const in the game exists — do everything in install.

   ---- 1. Register ------------------------------------------------------------------------
     export const id='my-package';
     export function install(G){ ... }

   ---- 2. What G exposes (all names final; read them, never re-declare them) -------------
     G.THREE G.scene G.camera G.renderer G.composer
     G.$ G.toast G.hidePanels G.openDlg G.nameSprite G.beep G.sChime G.sGem G.sNeigh G.sCoin
     G.save   {KEY, fresh(), sync(fn), ensure(fn), ensureHorse(fn), flag(s,name), build, boot}
     G.money  {addCoins, addGems, addKeys, grantGems(s,n), payReward(s,r), rewardLabel(r),
               rewardKind(k,pay,label), refreshWallet, statBump, logEarn}
     G.xp     {addXp3D(n,opts), applyXp(s,h,n), grantStatXp(s,h,k,xp), addSP, passAdd, masteryOf,
               statCeil(h,k), statCap, statNeed, effStats, ensureStats, trainXp}
     G.mul(name,s,h,ctx) -> product of every factor registered with
     G.addMul(name, fn(s,h,ctx)->number).  Names in use: 'xp' 'gem' 'coin' 'event'
               'stamDrain' 'stamRegen' 'speed' 'accel' 'jump' 'bond'.  VIP and the ranch level
               are already registered as 'coin'/'xp' factors — add yours, never edit addCoins.
     G.quest  {questEvt, dailyEvt, story:{append(entries), insertBefore(idx,entries,tag), list()},
               types{} , addDaily(row), addAch(row), STORY, DAILYQ, ACHS, NPC_DEFS,
               storyIdx(), storyProg(), todayDaily, claimDaily, claimAch, saveStory, missionDone}
     G.tables {EVENTS3 RACE_ROUTES RACE_ITEMS BREEDS3 TIER_BASE FOODS3 FEED_TIER_LBL PERS PERS_KEYS
               SEASONS PASS_FREE PASS_GOLD VIP_PLANS WAGE_TIERS WEEK_TIERS CALENDAR DECOR_CAT
               RANCH_LEVELS RANCH_PERKS TACK_SETS RARITIES GEAR_SLOTS GEAR_NOUN GEAR_ADJ RAR_SELL
               RAR_W RAR_COL SUMMON_TIERS SUMMON_POOL PETS3 BOARDS MILES NEIGHBOURS WILD_BREEDS
               EMOTES MASTERY_UNLOCKS TAIL_COLS STUD_COLS DYE_HAIR DYE_BODY DYE_MARK MARKS STAT_KEYS
               STAT_LBL CHESTS COLL_SETS FT REGIONS TRAIL_STOPS TACK_ROOM NAMES3 REWARD_KINDS
               TRAITS{} BREED_CEIL{} HAIR_STYLES{mane:[],tail:[]} KEYMAP}
     G.horse  {myHorses, rideIdx(), ridden(), RIG(), TACK(), player, herd(), remotes,
               grantHorse(s,breedKey,opts), makeFoal(s,a,b,opts), breedSrc(b), breedAvailable(b,ctx),
               sourceRule(fn(ctx,b)->true|false|undefined), reloadHorses, rebuildAll, attachTack,
               dressWithRig, makeHorse, applyCoat, hairColour, horseEmote, bondGain, persMul,
               gearBonus, genGear, gearSet, setBonus, refreshTack, dressSaddle, breedLabel, horseValue}
     G.world  {things, colliders, walls, groundH, terrainH, riverZ, riverLevel, streamX, pathDist,
               followCamera, ranchArchitecture, arrivalArt, geology, box, tube, blob,
               mats:{plankBrownMat,whitePaintMat,paintMat}, makeGate, buildPen, buildDecorMesh,
               addThing(t), addNPC(def), addFT(entry), addRegion(rg), addBuilding(o),
               addForageSpot(item,box,mk), addBoard(row), npcList, visitors, spawnCritter,
               updateShoes, regionAt(x,z), mapMarkers[], miniMarkers[], forage, nearThing(), buildFtBar}
     G.net    {SOCIAL, net, remotes, lbData, myName, isFriend, publish(topic,obj,opts),
               subscribe(topic), sendChat(phraseNumber,extra), onMessage(topic,payloadStr), publishMyBoards,
               publicName(raw,kind), words (every word another rider may see: safe-wire.mjs),
               openProfile, chatMsg, showBubble, netConnect, topic(t), subs}
     G.time   {seasonNow, passSeason(s), seasonByNumber(n), south, weekKey, isoWeekKey(t), dateKey(t), marketDay, calMonth}
              the season follows the real date; seasonNow().row is the 28-day row of prizes
     G.course {get(), startCourse, cancelCourse, finishCourse, finishDressage, awardRibbons,
               judgeJump, weeklyFeatured, startDressage, startDrill, startRoundup, ARENA_LETTERS,
               DRESSAGE_TESTS, eventPar(ev), kinds{}}
     G.ui     see section 4.
     G.key(name) -> the key code for a KEYMAP name ('care' 'shop' 'events' 'stable' 'quests'
               'club' 'boards' 'chat' 'pet' 'whistle' 'slide' 'wild' 'firstPerson' 'emoteBar'
               'kick' 'brush' 'guitar' 'sprint'), honouring the player's s.keymap overrides.
     G.on(name,fn) / G.run(name,...args) / G.off(name,fn)  — the event bus (section 3).
     G.installed[] / G.errors[]  — what installFeatures recorded (for QA).

   ---- 3. Hooks: G.on(name, fn).  G.run returns the FIRST truthy result, so a hook can
           swallow input or a message by returning true. ----------------------------------
     'tick'        (dt,t)                 every frame, after the built-in tick cluster
     'lighting'    (dt,t)                 after the base day cycle, before shadows/reflections/render
     'ride'        (RIDE,dt)              mutate RIDE={target,spMul,acMul,agMul,jpMul,drain,regen,
                                          jumpMul,noJump,fwd,back,gallop,HS,PM} before the stamina
                                          and acceleration integrate
     'key'/'keyup' (e)                    keydown (return true to swallow) / keyup
     'camera'      ({camDesired,camLook,camSafe,dt,t,sp,grounded})  return true to own the camera
     'netPos'      (payload,s,h)          add fields to the /pos packet
     'remote'      (m,r)                  after a remote rider updates
     'remoteTick'  (r,dt,t)               per remote per frame
     'chat'        (m,nm2)                a /chat message (return true to swallow it)
     'message'     (topic,m)              every MQTT message before the built-in dispatch
     'connect'     (club)                 after the built-in subscribes
     'clubRoom'    (club,previousClub)    before the network room changes; clear room-scoped state
     'starPoints'  (s,n,why)              inside addSP's save transaction; mutate s without another sync
     'wallet'      (s)                    end of refreshWallet — paint #dustEl/#btokEl/#tokEl, pips
     'courseFinish'({c,ev,stars,RB,pay,dressage,pct?})   after pay is computed
     'courseStart' (course)               end of startCourse / startDressage
     'ribbons'     (RB0)                  mutate RB0.rib (acc/lineOff/refusals default 0)
     'careAct'     (k,s,h)                an unknown care action (return true if handled)
     'dlg'         (def,s) -> html        extra html in an NPC's idle dialogue
     'seasonRoll'  (s,oldRow,newRow)      'weekRoll' (s)      'passClaim' (sv,r,i,gold)
                   a new season or a new row of prizes; s is a copy to read, the save is written already
     'rebuild' ()  'attachTack' (h)  'coat' (h)   'grantHorse' (s,h,opts)   'foal' (s,foal,a,b,opts)
     'boot'        (s,BOOT_INFO)          end of installFeatures (BOOT_INFO={rolled,wkClosed})
     'state'       (o)                    render_game_to_text — APPEND keys only
     'interval30'  (s,now)                the 30 s save pass       'dailyEvt' (type,val)
     'region'      (rg)                   the player entered a region
     A thing pushed with addThing may carry its own tick(dt,t,dist), label(t) and use(t).

   ---- 4. Panels, dock buttons, tabs, sections, actions (G.ui) ---------------------------
     G.ui.panel({id:'inboxPanel', title:'📥 Inbox',
                 dock:{label:'📥', after:'questBtn', title:'Inbox', pip:()=>n},   // or sys:true
                 hotkey:'KeyJ',
                 render(p,s){ return html; },                      // or write into p yourself
                 vr:{tab:'inbox', label:'Inbox', build(rows,sv){ ... return note; }}})
       creates <div id class="fpanel">, registers it with hidePanels, inserts the button,
       and toggles on click.  G.ui.open(id) / toggle(id) / rerender(id).
     G.ui.shopTab({id,label,pos?,render(s,h)->html,bind?(p,s)})  — same shape for
       G.ui.questTab, G.ui.lbTab, G.ui.buildTab.  Registering an existing id OVERRIDES it.
     Sections (fn returns html spliced at one point of the renderer):
       careSection(fn(s,h))  careHeader(fn(s,h))  stableRow(fn(h,i))  stableHeader(fn(s))
       eventCard(fn(s,h))  eventRow(fn(ev,s,h))  onlineSection(fn(s))  moneyRow(fn(s))
       buildSection(fn(sv))  lbWeekSection(fn(s))  passRow(fn(s))  profileSection(fn(name,r))
     Actions: G.ui.action('inbox',(args,btn)=>...) and render  data-fx="inbox:claim:12".
       Inputs/selects use data-fxin.  Every built-in renderer ends with bindFx(p).
       Built in: close[:panelId]  open:panelId  shop:tab  rerender:panelId.
     G.ui.nameDialog({title,def,max,onDone(name|null)})   G.ui.confirm({title,body,onYes,onNo})
     G.ui.hud.badge(btnId,n)   G.ui.hud.stat('dustEl',html)   G.ui.hotkey(code,fn)

   ---- 5. Save fields --------------------------------------------------------------------
     G.save.ensure(s=>{ s.myThing=s.myThing||{}; });   // ||-guards only; runs on every
     G.save.ensureHorse(h=>{ h.myField??=null; });     // read/write, so keep it cheap
     ensureCore already gives you: items stats life flags mig pid dust inbox btok tokens doors
     perks mastery wardrobe codes seenBuild friends{} blocked rider keymap a11y story{idx,prog,v}
     and on every horse: traits variant blood hair acc fx sex bondDay trait lineage.
     G.save.flag(s,'seen-x') is a one-shot boolean.  Read with G.save.fresh(), write with
     G.save.sync(s=>...).  Never keep a reference to a save object across frames.

   ---- 6. Data tables --------------------------------------------------------------------
     EVENTS3.push(row)            RACE_ROUTES[key]=[[x,z],...]     FOODS3[k]={...}
     G.quest.addDaily(row)        G.quest.addAch(row)              BREEDS3.push(row)
     PETS3.push  SUMMON_TIERS.push  TACK_SETS[k]=  DECOR_CAT[k]=  WILD_BREEDS.push  EMOTES[k]=
     G.quest.story.append([...]) / insertBefore(idx,[...],'tag')
     G.world.addFT(['🏰 Name',x,z])  addRegion({name,x,z,r})  addNPC({id,name,icon,x,z,hat,shirt,
       idle, extraHtml?(s), role?:{open:'shopTab',label}, onTalk?(def,s)})
     G.world.addBoard({k,g,label,rate,cap?,val?(s)})   G.world.addThing({kind,id,g,x,z,label,use,tick})
     G.world.addBuilding({x,z,rot,build:()=>group,label,r})
     G.world.addForageSpot('berry',[cx,cz,rMin,rMax,count],()=>group)
     G.world.mapMarkers.push({x,z,glyph,label?,hidden?(s)})   miniMarkers.push({x,z,col})
     G.tables.BREED_CEIL['breed']={speed:9,...}   G.tables.TRAITS['nimble']={...}
     G.money.rewardKind('scroll',(s,v)=>{...},v=>v+'📜')   rewards {c,g,k,p,sp,xp,sxp,items,gear,
       dust,btok,tok,tickets} are pre-registered; payReward(s,r) pays whatever it knows.
     G.horse.sourceRule((ctx,b)=>...) decides whether a breed shows in 'shop'|'market'|'summon'.
     G.course.kinds['gauntlet']=ev=>{...} builds a course for EVENTS3 rows with kind:'gauntlet'.

   ---- 7. Club messages ------------------------------------------------------------------
     G.net.subscribe('notice')                 // inside the club: srf1/<club>/notice
     G.net.subscribe('srf1/{club}/members/#')  // absolute, {club} is filled in
     G.net.publish('notice',{no:4},{retain:true})   // {id,n} are added; a kind or field that safe-wire.mjs does not know never leaves
     G.on('message',(topic,m)=>{ if(topic.endsWith('/notice')){ ...; return true; } });
     Piggy-back on chat instead with G.net.sendChat(text,{fr:1}) and G.on('chat',(m,nm)=>...).
     QA can feed synthetic messages with G.net.onMessage(topic, JSON.stringify({...})).

   ---- 8. Headless checks ----------------------------------------------------------------
     Open ranch3d.html?qa=<pkg>: window.__features is G.  Wait on render_game_to_text()
     graphics.horseReady, then drive the game (window.advanceTime(ms) steps deterministically).
     Copy tools/qa-features.cjs as tools/qa-<pkg>.cjs.
   ============================================================================================ */
/* BUILD STAMP: every import below carries the same ?v= build id, so a normal reload after an update fetches every changed
   module instead of running a cached mix of old and new ones. Bump it (all of them at once) whenever a feature file changes. */
import * as stats from './stats-progression.js?v=leafy-orchard-1';
import * as roster from './horse-roster.js?v=wild-bond-1-loon-lake-4';
import * as bond from './bond-personality-emotes.js?v=rider-level-1';   // horse action readiness and rider gestures
import * as mastery from './mastery-style.js?v=dragon-family-1';
import * as tack from './tack-wardrobe.js?v=sound-1';   // versioned: the Character screen, then the character herself (outfits, eyes)
import * as course from './course-engine.js?v=programme-club-regroup-1';
import * as events from './events-pvp.js?v=three-wishes-1';
import * as ranchRush from './ranch-rush.js?v=race-riders-1';
import * as ranchRushUI from './ranch-rush-ui.js?v=rush-recovery-1';
import * as rushGhost from './rush-ghost.js?v=rider-journey-1';
import * as story from './story-quests.js?v=sky-isles-1';
import * as storyGuidance from './story-guidance.js?v=horse-training-plan-1-loon-lake-4';
import * as screenInput from './screen-input.js?v=menus-publish-20261005';
import * as missionReceipt from './mission-receipt.js?v=ranch-life-1';
import * as dialogueFocus from './dialogue-focus.js?v=talk-view-1';
import * as talkView from './talk-view.js?v=kip-1';                 // the camera steps up to whoever speaks
import * as account from './account-economy.js?v=party-1';
import * as commerce from './commerce.js?v=tack-summon-20261007';
import * as petModels from './pet-models.js?v=fair-view-1';   // each pet its own animal, walked where the camera sees it, the winged ones flying with you; portraits for the menus
import * as market from './market-summon-keys-pets.js?v=tack-ceremony-20261007';
import * as breeding from './breeding.js?v=comtois-1';
import * as ranch from './ranch.js?v=party-1';
import * as world from './world.js?v=comtois-1';
import * as clubs from './clubs-boards.js?v=photo-studio-1';
import * as social from './social-play.js?v=families-1';
import * as clubActivities from './club-activities.js?v=club-rally-1';
import * as clubRides from './club-rides.js?v=formal-approach-resume-1';
import * as clubHerd from './club-herd.js?v=club-post-relay-1';
import * as clubHerdUI from './club-herd-ui.js?v=club-herd-2';
import * as clubFriends from './club-friends.js?v=club-rally-1';
import * as clubChat from './club-chat.js?v=safe-chat-2';
import * as phraseBar from './phrase-bar.js?v=gestures-1';
import * as seasons from './seasons.js?v=own-names-1';
import * as seasonHunts from './season-hunts.js?v=talk-view-1';
import * as seasonQuests from './season-quests.js?v=old-homes-1';
import * as ev2disc from './events2-disciplines.js?v=living-sky-1';
import * as ev2ladder from './events2-ladder.js?v=three-wishes-1';
import * as courseGuide from './course-guide.js?v=riding-foundation-1-formal-approach-resume-1-loon-lake-4';
import * as wVistas from './world-vistas.js?v=welcome-1';
import * as wFlora from './world-flora.js?v=coyote-macroform-5-commons-landscape-1-grove-field-1-countryside-fields-1-regional-cover-2-connected-landforms-1-loon-lake-4-final-environment-1';
import * as wWater from './world-water.js?v=fair-view-1';
import * as wAtmos from './world-atmosphere.js?v=moonlit-riding-1-estate-arrival-1';
import * as wQuarters from './world-quarters.js?v=valley-tales-3';
import * as wPaths from './world-paths.js?v=living-sky-1';
import * as wOutcrops from './world-outcrops.js?v=make-room-1';
import * as uikit from './ui-kit.js?v=horse-art-20261009b';
import * as ui2horse from './ui2-horse.js?v=b20261001b';
import * as ui2shop from './ui2-shop.js?v=dragon-family-1';
import * as ui2compete from './ui2-compete.js?v=repairs-1';
import * as ui2hud from './ui2-hud.js?v=b20261001b';
import * as ui2club from './ui2-club.js?v=rider-level-1';
import * as lookGrade from './look-grade.js?v=b20261001b';
import * as ui2merge from './ui2-merge.js?v=hair-cuts-1';
import * as seHud from './se-hud.js?v=photo-studio-1';
import * as ridingModes from './riding-modes.js?v=own-names-1';
import * as seCare from './se-care.js?v=hair-cuts-1';   // versioned so a browser that cached an earlier cut fetches this one
import * as onFoot from './on-foot.js?v=starter-tack-2-loon-lake-4';   // versioned: she walks, runs, jumps, climbs and swims on the animation library's clips, and the view turns round her
import * as seMarket from './se-market.js?v=stall-menu-3';
import * as treasures from './hidden-treasures.js?v=bench-1';   // golden horseshoes on the rocks and in the water, for on-foot
import * as courseClear from './course-clear.js?v=fine-meadows-1-mown-course-turf-4-loon-lake-4';   // a mown, cleared track on every event course; routes bent round what cannot be cleared
import * as seFrame from './se-frame.js?v=new-year-1';   // every menu in one full-screen frame, the ☰ menu as a screen of parchment tiles, and the kit the rebuilt screens use
import * as seEvents from './se-events.js?v=three-wishes-1';
import * as seJourney from './se-journey.js?v=valley-tales-1';   // My Journey as a hub of story and discipline cards, each with its picture and how far along you are
import * as seHorses from './se-horses.js?v=keepsake-1';   // My Horses as portrait cards: favourites, then each breed with its mastery track
import * as stallMenu from './stall-menu.js?v=dragon-family-1';   // the main menu as your horse's stall, with My Horses in the barn aisle
import * as clubRally from './club-rally.js?v=cottonwood-post-1';
import * as clubhouseUI from './clubhouse-ui.js?v=rider-level-1';
import * as newBreeds from './new-breeds.js?v=comtois-1';   // more horses: the very rare camouflage horse whose coat takes on the ground it stands on, and a new batch across every rarity
import * as expansionHorses from './expansion-horses.js?v=month-1';
import * as nativeHorses from './native-horses.js?v=five-breeds-1';
import * as rescueRides from './rescue-rides.js?v=first-partners-1';
import * as roundupUpgrade from './roundup-upgrade.js?v=roundup-route-2';
import * as riderJourney from './rider-journey.js?v=rider-journey-1';
import * as riderJourneyUI from './rider-journey-ui.js?v=journey-story-1';
import * as rideHub from './ride-hub.js?v=first-partners-1';
import * as petTricks from './pet-tricks.js?v=yard-1';   // friendship with the pets, ten tricks each, the ball, riding along, and their screen
import * as phoneHints from './phone-hints.js?v=light-1';   // a phone held upright is told once that turned sideways it shows more
import * as handsOn from './hands-on.js?v=lead-1';   // a hand on the horse: stroke, scratch, heads together, hug
import * as leading from './leading.js?v=1';   // on foot, her horse beside her on the reins
import * as horseVoices from './horse-voices.js?v=dragon-family-1';   // whinny, nicker, snort: horses that sound like horses
import * as readAloud from './read-aloud.js?v=party-1';   // talks, tales and letters read by the device's own voice, each word lit up
import * as lakeBirds from './lake-birds.js?v=light-1';   // two swans and a few geese on Loon Lake
import * as families from './families.js?v=light-1';   // two or three horses at your side, foals that play and may stay little, good homes with people of the valley
import * as livingYard from './living-yard.js?v=light-1';   // homes for chicks, ducklings, lambs, a goat, rabbits and piglets, and garden beds that grow
import * as ranchUse from './ranch-use.js?v=bench-1';   // the pieces on the ranch do something: seats to sit on, lamps to switch
import * as petFantasy from './pet-fantasy.js?v=b20261001b';   // fantasy pets: the Emberling dragon, the Mossglow fawn, the wyvern, the griffin cub and friends
import * as airSchool from './air-school.js?v=fair-view-1';
import * as foalTale from './foal-tale.js?v=read-aloud-1';   // the foal who learns to fly: a tale in twelve chapters
import * as noEmoji from './no-emoji.js?v=bench-1';   // nothing on the page is an emoji: meaningful ones become drawn icons, the rest go (installed last, so it sees everything)
import * as boutique from './boutique.js?v=fair-1';   // new arrivals: 122 earned-coin items, each wired to the system that already owns that part of the game
import * as cottonwoodPost from './cottonwood-post.js?v=akhal-live-1';
import * as clubPostRelay from './club-post-relay.js?v=club-post-relay-1';
import * as clubPostRelayUI from './club-post-relay-ui.js?v=club-post-relay-1';
import * as hoofPrints from './hoof-prints.js?v=photo-studio-1';   // prints of hooves and boots in snow, sand and bare earth
import * as wreathRoad from './wreath-road.js?v=year-1';   // the winter feast: loads itself only from 21 December to 6 January
import * as valleyTales from './valley-tales.js?v=read-aloud-1';   // small stories about the people of the Basin
import * as raceTogether from './race-together.js?v=three-wishes-1';   // races with friends: riders of the other ranches fill the free places
import * as rideDays from './ride-days.js?v=party-1';                 // one page of games on horseback and a row of forty gifts
import * as showDay from './show-day.js?v=1';                               // a ride to music in the home ring
import * as weather from './weather.js?v=year-1';                                // clouds that gather, showers, far storms, mist, wind and snow in the mountains
import * as photoStudio from './photo-studio.js?v=gestures-1';                       // the camera button: a still valley, poses, light, stickers and six albums
import * as shadowClock from './shadow-clock.js?v=party-1';                        // tall stones with an eye, sleeping slabs, and an old clock that shows the time again
import * as oldMaps from './old-maps.js?v=1';                                // what a mail rider drew a hundred years ago, and what his mare dug in
import * as riderRoad from './rider-road.js?v=1';                              // a present at every level of the rider, and a colour for the name
import * as keepsake from './keepsake.js?v=1';                                // the horse that is white as an empty page, and what the lands leave on it
import * as kettle from './kettle.js?v=light-1';                                // Marta's copper kettle, nine herbs of the valley, and thirteen potions for foals
import * as bench from './bench.js?v=month-1';                                       // half of Bo's workbench: make your own saddle, pad, bridle and legwear, and wool from the pasture rails
import * as landYear from './land-year.js?v=1';                                        // snow over the whole land in winter, gold in autumn, blossom in spring
import * as skyIsles from './sky-isles.js?v=quick-change-1';                              // three islands above the clouds, and the warm winds that lead up to them
import * as moonLamp from './moon-lamp.js?v=light-1';                              // an old lamp, small moths, and a large one that comes when it is quiet
import * as fair from './fair.js?v=light-1';                                       // the little fair at Cottonwood: four stalls, four games of skill, rosettes
import * as guests from './guests.js?v=1';                                     // the horse of the month: a guest of the Blossom Inn, ten horseshoes, and a guest book the horses write in
import * as party from './party.js?v=1';                                       // the Lantern Meadow: a party with five riders, music, four games and a picture of everybody
import * as goldBowl from './gold-bowl.js?v=1';                              // six pieces of a black bowl, gold for the cracks, and who comes to drink
import * as house from './house.js?v=dragon-family-1';                                     // the farmhouse from inside: a room to walk into, live in and furnish
import * as homes from './homes.js?v=light-1';                                     // three more ranches to live on: an orchard, a clay house, a log lodge
import * as newYear from './new-year.js?v=1';                                // quiet fire on 31 December and 1 January, the countdown, and "My year"
import * as twoSkies from './two-skies.js?v=1';                              // the mare of the evening, the stallion of the morning, and the first time they see each other
import * as hobsRound from './hobs-round.js?v=old-homes-1';                              // sixty small things from ten houses that are gone, hidden chests, and places to sit down
import * as nightHerd from './night-herd.js?v=1';                              // three horses with owls' wings that come to a ruin in the dark
import * as oldMine from './old-mine.js?v=party-1';                                // the door in the hill, and what lies behind it
import * as raceWishes from './race-wishes.js?v=tall-post-1';             // what each race wishes for this week, and the ribbons for it
import * as raceCuts from './race-cuts.js?v=three-wishes-1';          // a high fence across one corner of every race
import * as raceRiders from './race-riders.js?v=light-1';   // real riders on the horses you race against
import * as letterDay from './letter-day.js?v=show-day-1';   // the kind post in February, and from the ranch calendar on any day
export const FEATURES=[stats,roster,newBreeds,expansionHorses,nativeHorses,bond,mastery,tack,course,events,story,account,petModels,petFantasy,market,breeding,ranch,tackCollection,tackSummon,paidTack,commerce,boutique,world,clubs,social,clubActivities,clubChat,phraseBar,seasons,seasonHunts,seasonQuests,ranchRush,ev2disc,ev2ladder,courseGuide,wVistas,wFlora,wWater,wAtmos,weather,wQuarters,wPaths,wOutcrops,nightHerd,uikit,ui2horse,ui2shop,ui2compete,ui2hud,ui2club,ui2merge,lookGrade,seHud,seCare,onFoot,ridingModes,seMarket,treasures,courseClear,seFrame,seEvents,seJourney,seHorses,petTricks,phoneHints,ranchUse,livingYard,lakeBirds,families,twoSkies,keepsake,kettle,bench,newYear,skyIsles,moonLamp,guests,goldBowl,fair,homes,house,landYear,party,handsOn,leading,horseVoices,readAloud,stallMenu,clubRides,clubFriends,storyGuidance,dialogueFocus,talkView,screenInput,missionReceipt,rushGhost,ranchRushUI,rescueRides,roundupUpgrade,riderJourney,riderJourneyUI,rideHub,cottonwoodPost,clubRally,clubHerd,clubHerdUI,clubPostRelay,clubPostRelayUI,clubhouseUI,airSchool,foalTale,wreathRoad,letterDay,hoofPrints,noEmoji,valleyTales,raceCuts,raceRiders,raceTogether,raceWishes,rideDays,showDay,photoStudio,shadowClock,oldMine,oldMaps,riderRoad,hobsRound,menuPolish,jumpTraining,trainingDrills,levelGifts,storyHelp,calmAsk,ranchShed];
