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
 // Leaving the ranch for another page waits for the save to reach the phone's storage first.
 'assets/features/se-frame.js':[["location.assign('tack-studio.html')","window.MeadowlarkNative.openPage('tack-studio.html')"]],
};
// The store feature is replaced whole: nothing can open it and its menu entries hide themselves.
const SCRIPT_REPLACEMENTS={'assets/features/commerce.js':"// Native edition: there is no store.\nexport const id='commerce';\nexport function install(){}\n"};
const PAGE_EDITS={'tack-studio.html':[['<a href="store.html">Store</a>','']]};

export function adaptScript(relative,code){
 if(SCRIPT_REPLACEMENTS[relative])return SCRIPT_REPLACEMENTS[relative];
 for(const [from,to] of SCRIPT_EDITS[relative]||[])code=once(relative,code,from,to);
 return code;
}
export function adaptPage(relative,html){
 for(const [from,to] of PAGE_EDITS[relative]||[])html=once(relative,html,from,to);
 return html;
}
export function adaptGame(html){
 return once('ranch3d.html',html,' Account passes and cloud saves are in Shop → Gems &amp; VIP.','');
}
export const editedFiles=[...Object.keys(SCRIPT_EDITS),...Object.keys(SCRIPT_REPLACEMENTS),...Object.keys(PAGE_EDITS)];

// Words that mean "you can pay here". None may reach the app until real In-App Purchase exists.
// (Stripe is also a shirt pattern, and a bare currency code is only a number formatter.)
const MONEY=/store\.html|Stripe (?:test )?checkout|[}\d'"] USD\b|draft (?:set )?price/;
export const showsMoney=code=>{const m=code.match(MONEY);return m?m[0]:null;};
