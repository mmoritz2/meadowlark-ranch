/* One photograph of the stall for every breed, taken by the 3D stall itself (tools/stall-photos/): it stands behind the menu
 * while the living picture is being made, and for good on a weak phone. PHOTO_BREEDS is written by tools/stall-photos/finish.py. */
export const PHOTO_BUILD='1';
export const PHOTO_BREEDS=new Set('aether akhal alicorn americancream appaloosa ardennes ashwing aurora barnowl bay bay-sporthorse bay-sporthorse-native bay-western belgian black black-dragon-native blackforest boulonnais breton brumby camargue camarillo caspian cavelight celestial chameleon chestnut chincoteague cinderlark cirrus clyde connemara criollo curly dales daybreak daystar drumhorse dryadwalker duskmustang dutchwarmblood eclipse ember emberdrake emberfriesian european-dragon eventide exmoor finnhorse firefly fjord frost frostdrake glacier goldfinch goldseam gotland grey hackney haflinger hanover harvestmoon highland iceland jaywing karabakh keepsake kestrel kilnfriesian kingfisher kladruber knab koi konik larksong larkunicorn lipiz lumen lunamoth lusitano marwari meadowlight monarch moonveil morgan morpho murgese nokota noonshade noriker opaline orlov palomino pasofino peacockeye pegasus percheron petalmane phoenix pintabian pinto poa porcelain przewalski rimewalker rockymtn rosebloom rosewindow saddlebred seaglass shadowmare shire snowlark spanishmustang sport starweave stock stormglass suffolk sunflare sunset sunspear swallow swallowtail tempest tennesseewalker thoro tidewalker tigerlily twosky unicorn vanner verdant warlander welsh welshcob white-western yakut zorse'.split(' '));
/* the shape of the picture, by the same rule as the camera in stage.mjs: a phone on its side, or everything else */
export const photoShape=(w,h)=>h<=500&&w>h?'phone':'wide';
/* a breed that has no photograph yet: the horse whose colour comes nearest */
const COATS={bay:'#7a4a2a',sunset:'#a5562a',black:'#1d1a19',grey:'#c3c3c2',palomino:'#d3a25c'};
const rgb=c=>{const m=/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(c||'');return m?m.slice(1).map(x=>parseInt(x,16)):[122,74,42];};
export function nearest(colour){const a=rgb(colour);let best='bay',d=1e9;for(const k in COATS){const b=rgb(COATS[k]),e=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;if(e<d){d=e;best=k;}}return best;}
export function photoFor(h,w,tall){const k=String(h?.breed||'');
 const name=!h||h.egg?'empty':PHOTO_BREEDS.has(k)?k:h.dragon?'empty':nearest(h.colors?.body);
 return 'photos/'+photoShape(w,tall)+'/'+name+'.webp?v='+PHOTO_BUILD;}
