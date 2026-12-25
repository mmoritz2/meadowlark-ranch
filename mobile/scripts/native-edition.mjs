// What the iPhone edition changes in its GENERATED copy of the game. The browser source is never edited.
// The app has no store, no accounts and no chat yet, so nothing in it may show a price, ask the internet
// for an account, or open a page that is not inside the app. Every edit names the exact text it expects:
// if the game changes, staging stops here with the file's name instead of quietly shipping the old wording.

const once=(relative,code,from,to)=>{
 const count=typeof from==='string'?code.split(from).length-1:(code.match(from)||[]).length;
 if(count!==1)throw Error('Native edition: expected one match in '+relative+' for '+String(from).slice(0,80)+', found '+count);
 return code.replace(from,()=>to);
};
const LOOK='For looking at only';
const SCRIPT_EDITS={
 // No request to the account service, ever.
 'assets/commerce-client.js':[[/export const isStaticStore\s*=[^;]+;/g,'export const isStaticStore = true; // Native edition: no accounts or purchases.']],
 'assets/features/tack-collection.js':[
  [/export const isStaticTackPreview=\(hostname=[^\n]+;/g,'export const isStaticTackPreview=()=>true;'],
  ['Preview only · purchases unavailable on this site',LOOK],
  [/^  if\(!item&&p\.premiumProduct\)return `<a class="tc-primary" href="store\.html[^\n]+\n/gm,''],
  ['<a class="tc-link" href="store.html?tab=tack">Ranch Store ↗</a>',''],
  ["(isStaticTackPreview()?'Preview set · draft price ':'Part of the ')+dollars(p.priceCents)+' USD '+esc(p.collectionName)+' set'","'Part of the '+esc(p.collectionName)+' set · for looking at only'"],
 ],
 'assets/tack-studio.js':[
  ['const staticStore=studioIsStaticHost(location.hostname);','const staticStore=true;'],
  [/premium\?price\+' USD · '\+\(staticStore\?'draft set price':paidSets\.length\+' set'\+\(paidSets\.length===1\?'':'s'\)\):''/g,"premium?'"+LOOK+"':''"],
  ['Preview only; purchases are not available on this site.',LOOK+'.'],
  ["premium&&!staticStore?'store.html?tab=tack'+(paidSets.length===1?'&product='+encodeURIComponent(paidSets[0].productId):''):",''],
 ],
 /* The Black Dragon by 3DHaupt is CC BY-NC and NoAI: neither the model nor its name for the file may be in the app. Its five dragons
  * (Black, Storm, Gloomflight, Elder, Polaris) are the elder build of the CC BY European Dragon here, whatever the website shows. */
 'assets/native-breed-profiles.js':[
  ['export const USE_RESTRICTED_BLACK_DRAGON=true;','export const USE_RESTRICTED_BLACK_DRAGON=false;'],
  [/^const asked=[^\n]*blackdragon=[^\n]*$/gm,'const asked=null;'],
  [/^ 'black-dragon-native':\{\.\.\.common,[^\n]*black-dragon-native-2k-candidate\.glb[^\n]*\},\n/gm,''],
 ],
 // The dye of the old horse body: no horse of today reaches it, and its picture stays out of the app.
 'assets/native-horse-customization.js':[["profile.nativeNeutralCoatFile||'./models/native-roster/neutralcoat.png'",'profile.nativeNeutralCoatFile']],
 // Without other players: no club in the menus, no challenge to call, no daily task that needs somebody else.
 'assets/features/stall-menu.js':[["{id:'club',t:'Friends & Club',tiles:['club','race','podium'],","{id:'club',t:'Races & Ranks',tiles:['race','podium'],"]],
 'assets/features/se-frame.js':[
  ["location.assign('tack-studio.html')","window.MeadowlarkNative.openPage('tack-studio.html')"],
  ["{k:'race',t:'Race club',s:'Challenge other riders',","{k:'race',t:'Race club',s:'Racing ranks and rewards',"],
 ],
 'assets/features/events-pvp.js':[
  [/^   \/\* tickets \*\/\n[\s\S]*?(?=^   \/\* the rank ladder \*\/\n)/gm,''],
  [/^ *(?:Q|G\.quest)?\.?addDaily\(\{type:'pvpwin'[^\n]*\n/gm,''],
  ["addAch({id:'pvpwin5',","addAch({id:'pvpwin5',social:true,"],
  ['and fifteen for every rival you beat.','and more for harder races.'],
 ],
 'assets/features/se-journey.js':[["L.push('show','ach','coll','vistalog','mastery','coop');","L.push('show','ach','coll','vistalog','mastery');"]],
 'assets/features/clubs-boards.js':[
  ["U.lbTab({id:'club',label:'🏇 Club',pos:1,render(s){","void({id:'club',label:'🏇 Club',pos:1,render(s){"],
  ['your best time against the valley and against everyone riding with your club code.','your best time against the valley.'],
  ["Club mates\\' entries are real and arrive over your club topic; the rest are the valley\\'s own ranch families.","The others are the valley\\'s own ranch families."],
  ["entering publishes it to your club\\'s board.","it joins this week\\'s competition."],
 ],
 // Settings: no gift codes (Apple: nothing may be unlocked by a code of our own), no link to a website, no keys to set without a keyboard.
 'assets/features/account-economy.js':[
  ["['controls','⌨️ Controls'],['access','♿ Accessibility'],['codes','🎁 Codes'],","...(document.body.classList.contains('touch')?[]:[['controls','⌨️ Controls']]),['access','♿ Accessibility'],"],
  ['<button data-fx="acct:exportLink">🔗 Copy hand-off link</button>',''],
  [', or send yourself the link.</div>','.</div>'],
  ['accessibility options and a place to type gift codes.','and accessibility options.'],
  ['Nothing yet. Gift codes, prizes,','Nothing yet. Prizes,'],
 ],
 // Leaving the ranch for another page waits for the save to reach the phone's storage first (se-frame.js above).
};
// The store feature is replaced whole: nothing can open it and its menu entries hide themselves.
const SCRIPT_REPLACEMENTS={'assets/features/commerce.js':"// Native edition: there is no store.\nexport const id='commerce';\nexport function install(){}\n"};
const PAGE_EDITS={'tack-studio.html':[['<a href="store.html">Store</a>','']],
 // The Black Dragon of the free website is not in the app, so its maker is not named there either.
 'credits.html':[[/^<p data-web-only>[^\n]*\n/gm,'']]};

export function adaptScript(relative,code){
 if(SCRIPT_REPLACEMENTS[relative])return SCRIPT_REPLACEMENTS[relative];
 for(const [from,to] of SCRIPT_EDITS[relative]||[])code=once(relative,code,from,to);
 return code;
}
export function adaptPage(relative,html){
 for(const [from,to] of PAGE_EDITS[relative]||[])html=once(relative,html,from,to);
 return html;
}
const GAME_EDITS=[
 // The website lifts old saves to High once. A phone starts on Medium (stage.mjs) and climbs by itself when it runs smoothly.
 ['const restore=!save.qualityLocked;','const restore=false;'],
 [' Account passes and cloud saves are in Shop → Gems &amp; VIP.',''],
 // The service worker keeps files of the website; the app has them all on the phone.
 [/^<script src="assets\/kept-files\.js[^\n]*\n/gm,''],
 // The first try-out horse's coat: no horse of today reaches it.
 ["'./assets/models/horse-candidates/b2przemo/bay-study-albedo.png'","''"],
 // The oldest rider figure (Hunyuan3D 2: not allowed in every country) stood in only if the real one failed to load.
 [/^function loadSculptRider\(\)\{\n[^\n]*rider_seat_textured\.glb[^\n]*\n/gm,'function loadSculptRider(){\n if(1)return;void(g=>{\n'],
];
export function adaptGame(html){
 for(const [from,to] of GAME_EDITS)html=once('ranch3d.html',html,from,to);
 return html;
}
/* Everything that needs other players. The app is offline until its own message server exists, and a tile that only says
 * "connect first" has no place in it. */
export const OTHER_PLAYERS=['social-play','club-chat','phrase-bar','club-activities','club-rides','club-friends','club-rally','club-herd','club-herd-ui','club-post-relay','club-post-relay-ui','clubhouse-ui','ui2-club'];
export const editedFiles=[...Object.keys(SCRIPT_EDITS),...Object.keys(SCRIPT_REPLACEMENTS),...Object.keys(PAGE_EDITS)];

// Words that mean "you can pay here". None may reach the app until real In-App Purchase exists.
// (Stripe is also a shirt pattern, and a bare currency code is only a number formatter.)
const MONEY=/store\.html|Stripe (?:test )?checkout|[}\d'"] USD\b|draft (?:set )?price/;
export const showsMoney=code=>{const m=code.match(MONEY);return m?m[0]:null;};

// Names that only stand beside work we may not sell. Comments do not count (they are not shown to anybody).
const NOT_FOR_SALE=/WildMesh|3DHaupt|\bBY-NC\b|\bby-nc\b/;
const withoutComments=code=>code.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[\s;,{}()])\/\/[^\n]*/g,'$1');
export const notForSale=code=>{const m=withoutComments(code).match(NOT_FOR_SALE);return m?m[0]:null;};
