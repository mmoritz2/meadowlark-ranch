/* Marta's kettle: which herb grows where, what is cooked from what, and how a brew comes together. Pure rules and words, no drawing.
   Nothing here can go wrong for a player: herbs grow again, stirring badly loses nothing, and every bottle says plainly what it does. */

/** Herbs. at: patches [x, z]; high: how tall a clump is (metres); night: opens after sunset only; where: said in the book */
export const HERBS=Object.freeze([
 {id:'clover',name:'Clover',many:'clover',where:'Home Pasture and the meadows round the ranch',at:[[-82,14],[-53,-23.7],[14,54],[44,-22]]},
 {id:'mint',name:'Water mint',many:'water mint',where:'By the water: Loon Lake, the river bank and the ford',at:[[8.5,24],[45.5,7],[15.5,110],[110.5,-66.8]]},
 {id:'barley',name:'Barley',many:'barley',where:'Barleyfold, at the edge of the fields',at:[[206,-120],[218.6,-130.1],[188,-92.5]]},
 {id:'sage',name:'Desert sage',many:'desert sage',where:'Coyote Canyon and Ochre Reach',at:[[-204,142],[-243,117.7],[-217,168],[-316,288]]},
 {id:'thyme',name:'Mountain thyme',many:'mountain thyme',where:'Hollowpeak Heights, between the rocks',at:[[-174,-202],[-146,-206],[-178,-224]]},
 {id:'juniper',name:'Juniper',many:'juniper',where:'Frostpine, in the snow',at:[[-286,-302],[-318.2,-302],[-296,-340]]},
 {id:'hip',name:'Rose hips',many:'rose hips',where:'Amberwood, where the trees stand apart',at:[[284,-284],[314,-286],[294,-318]]},
 {id:'kingcup',name:'Marsh marigold',many:'marsh marigolds',where:'Willowmere Marsh',at:[[298,286],[326,285.8],[312.9,319.9]]},
 {id:'phlox',name:'Night phlox',many:'night phlox',where:'The meadows between the ranch and the river. It opens only at night',night:true,at:[[-14,66],[24,76],[-5,99.9],[-50,112]]},
].map(h=>Object.freeze({...h,key:'herb_'+h.id,at:Object.freeze(h.at.map(p=>Object.freeze(p)))})));
/** honey is no herb of ours: Nell's hives have it, and so has every basket */
export const HONEY=Object.freeze({id:'honey',name:'Wild honey',many:'wild honey',where:'Nell’s hives at Loon Lake',key:'honey',at:Object.freeze([[40,32]])});
export const THINGS=Object.freeze([...HERBS,HONEY]);
export const herb=id=>THINGS.find(h=>h.id===id)||null;
export const HERB_IDS=Object.freeze(HERBS.map(h=>h.key));

/** The pages of the kitchen book. id: the potion (features/breeding.js POTIONS); from: herb → how many; two: colours of the brew; say: what Marta wrote beside it */
export const PAGES=Object.freeze([
 {id:'early',from:{clover:1,mint:1,honey:1},two:['#7fae3c','#f0c65a'],say:'My grandmother’s first page, and mine. Start here.'},
 {id:'lady',from:{clover:2,honey:1},two:['#d98aa4','#ffe0b0'],say:'It smells of a whole summer.'},
 {id:'lord',from:{clover:1,barley:2},two:['#4f7fae','#cfe0c0'],say:'Stir until it looks like the evening sky.'},
 {id:'clear',from:{mint:2,thyme:1},two:['#7fc6c0','#eafaf4'],say:'When it is ready you can see the bottom of the kettle.'},
 {id:'patch',from:{barley:1,hip:1,thyme:1},two:['#a4562c','#f4e6cc'],say:'Two colours that will not mix. That is how it should be.'},
 {id:'cream',from:{barley:1,honey:1,juniper:1},two:['#d9a557','#fff0cc'],say:'Pour the honey in last.'},
 {id:'dapple',from:{juniper:2,mint:1},two:['#8d97a8','#eef2f8'],say:'Little rings come up, one after the other.'},
 {id:'best',from:{barley:1,sage:1,thyme:1},two:['#5c8a4a','#d8e27a'],say:'It takes the good from both sides.'},
 {id:'leaf',from:{clover:3,phlox:1},two:['#3f9a4a','#c8f08a'],say:'Look for one with four leaves. I have never found it, and it works all the same.'},
 {id:'mirror',from:{mint:1,phlox:1,sage:1},two:['#6a7fb8','#e6ecff'],say:'You can see your face in it. Smile.'},
 {id:'hornbud',from:{juniper:1,kingcup:1,honey:1},two:['#e0a63a','#fff6c0'],say:'It turns in the kettle all by itself, always to the right.'},
 {id:'starlight',from:{phlox:2,juniper:1},two:['#3a3f8a','#c9b8ff'],say:'Cook it after dark and leave the lamp off.'},
 {id:'prestige',from:{hip:2,sage:1,kingcup:1},two:['#8a2f3c','#ffcf6a'],say:'The oldest page in the book. It takes a little of every road.'},
].map(p=>Object.freeze({...p,from:Object.freeze(p.from),two:Object.freeze(p.two)})));
/** the pictures of the book: assets/textures/kettle/book.webp, six in a row (tools/kettle/pictures.cjs). key: herb_mint, honey, pot_early … */
const SHEET=[...THINGS.map(h=>h.key),...PAGES.map(p=>'pot_'+p.id)],LINES=Math.ceil(SHEET.length/6);
export const picture=key=>{const i=Math.max(0,SHEET.indexOf(key));return 'background:url(assets/textures/kettle/book.webp?v=1) '+(i%6*20)+'% '+(Math.floor(i/6)*100/(LINES-1)).toFixed(3)+'%/600% '+LINES*100+'% no-repeat';};
export const page=id=>PAGES.find(p=>p.id===id)||null;
export const needs=id=>Object.entries(page(id)?.from||{}).map(([k,n])=>({...herb(k),n}));
export const count=(items,h)=>Math.max(0,Math.floor(+items?.[h.key]||0));
export const canCook=(items,id)=>{const l=needs(id);return l.length>0&&l.every(h=>count(items,h)>=h.n);};
/** how many of the herbs of a page are in the basket, and how many it wants */
export const basket=(items,id)=>needs(id).reduce((a,h)=>({have:a.have+Math.min(h.n,count(items,h)),want:a.want+h.n}),{have:0,want:0});
/** takes the herbs out of the basket; false = not enough, and nothing was taken */
export function take(items,id){if(!canCook(items,id))return false;for(const h of needs(id)){const left=count(items,h)-h.n;if(left>0)items[h.key]=left;else delete items[h.key];}return true;}
/** the most that a basket holds of one herb */
export const MOST=60;

/* ---- stirring ---------------------------------------------------------------------------------------------------------------- */
export const ROUNDS=7;                                        // so many times round, and the brew is ready
/** turns a second: slower than LOW hardly moves it, up to HIGH is lovely, above WILD it slops over the edge (and still nothing is lost) */
export const LOW=.12,HIGH=.62,WILD=1.15;
export const fresh=()=>({turn:0,good:0,all:0,done:false});
/** One moment of stirring. da: how far the spoon went (radians, either way round), dt: seconds. */
export function stir(S,da,dt){if(S.done||!(dt>0))return S;const v=Math.abs(da)/(2*Math.PI),speed=v/dt;S.speed=speed;if(speed<LOW*.35)return S;S.turn=Math.min(ROUNDS,S.turn+Math.min(v,WILD*dt));S.all+=dt;if(speed>=LOW&&speed<=HIGH)S.good+=dt;if(S.turn>=ROUNDS)S.done=true;return S;}
/** how lovely it was, 0 to 1 */
export const lovely=S=>S.all>0?Math.min(1,S.good/S.all):0;
/** one bottle always; a second one if most of it was calm */
export const bottles=S=>lovely(S)>=.6?2:1;
/** what is said while the spoon goes */
export function words(S,sec){if(S.done)return 'It is ready';if(S.turn<.05)return sec>1?'Move the spoon in slow circles':'';if((S.speed||0)>HIGH*1.25)return 'Slowly, slowly';if(S.turn>ROUNDS*.72)return 'Nearly there';if(S.turn>ROUNDS*.36)return 'Now it takes on its colour';return 'Just like that';}

/* ---- places -------------------------------------------------------------------------------------------------------------------- */
export const KETTLE=Object.freeze({x:-24.6,z:-37.6,turn:.55});   // beside the barn door, a few steps from Marta
export const CLUMPS=5,PATCH=2.5,REACH=1.7,GROW=150;               // plants in a patch, how far they stand out, how near one has to be, seconds until it has grown again
export const PLANTS=Object.freeze(HERBS.flatMap(h=>h.at.map((p,i)=>Object.freeze({herb:h.id,x:p[0],z:p[1],i}))));
/** where the plants of a patch stand: always the same */
export const clumps=p=>Array.from({length:CLUMPS},(_,i)=>{const s=Math.sin((p.x*12.9898+p.z*78.233+i*37.719))*43758.5453,f=s-Math.floor(s),g=(f*7.13)%1,a=i*2.39996+f*1.1,r=i?PATCH*Math.sqrt((i+.3*f)/CLUMPS):.25*f;return {x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r,turn:g*6.283,size:.86+.3*f};});
/** ground where no tree may stand (assets/shadow-clock/rules.mjs) */
export const KETTLE_GLADES=Object.freeze([{x:KETTLE.x,z:KETTLE.z,r:3.4,trees:true},...PLANTS.map(p=>({x:p.x,z:p.z,r:PATCH+1.1,trees:true}))].map(Object.freeze));
/** night phlox is open from dusk to first light */
export const isNight=t=>t>.862||t<.125;
export const open=(h,t)=>!h?.night||isNight(t);

/* ---- the book, as it is kept: s.brew ------------------------------------------------------------------------------------------- */
export const clean=b=>{const o={};if(!b||typeof b!=='object')return o;const seen={},made={};for(const h of HERBS)if(b.seen?.[h.id])seen[h.id]=1;for(const p of PAGES){const n=Math.floor(+b.made?.[p.id]||0);if(n>0)made[p.id]=Math.min(999,n);}if(Object.keys(seen).length)o.seen=seen;if(Object.keys(made).length)o.made=made;if(page(b.want))o.want=b.want;return o;};
export const LETTER=Object.freeze({id:'brew-kettle',from:'Marta',title:'The kettle is on',body:'I have hung my grandmother’s copper kettle over the fire again, right beside my barn. In her kitchen book are thirteen potions for foals, and every herb in it grows somewhere in this valley: clover at home, mint by the water, juniper up in the snow. Pick what you find on your rides and come and stir with me. The first page needs only clover, mint and a jar of honey.'});
/** is this her letter, word for word? (assets/ranch-letters.mjs) */
export const brewLetter=l=>l?.title===LETTER.title&&l.body===LETTER.body?{from:LETTER.from,title:LETTER.title,body:LETTER.body}:null;
