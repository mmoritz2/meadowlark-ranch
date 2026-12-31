/* Natural coats. A horse from the shop has one of the natural colours of his breed, a foal those of its parents, a dye pot may hold a
 * brown too. All breeds share one layout of the picture, so each of them can wear a coat that was painted for another: such a colour
 * is shown as the painted coat that is nearest to it, a shade lighter or darker as the colour asks, and not as one flat dye.
 * What is near no natural coat, pink or blue, stays a dye (akhal-looks.js).
 *
 * `coat:NAME` = models/akhal/breeds/coat-NAME.webp, painted by tools/akhal/breed_coat.py (NATURAL); `breed:KEY` = the coat of that breed. */
const BLACK=[.0125,.0112,.0106],WHITE=[.62,.585,.52],kind=(paint,group,mane,colors,leg,near=36,mark=null)=>({paint,group,mane,leg,near,mark,colors:colors.map(v=>[parseInt(v.slice(0,2),16),parseInt(v.slice(2,4),16),parseInt(v.slice(4,6),16)])});
/** group: the marking that is part of the picture; mane: which manes grow with it; leg: the long hair over the hooves; near: how far off a
 * colour may be (little for the greys: a breath of pink or blue is no grey); mark: only with this marking. */
export const NATURAL=[
 kind('coat:bay','plain','dark',['8a5a2b','9a6a3a','a06a3a'],BLACK),
 kind('coat:darkbay','plain','dark',['7a4a28','5a3a24','6b3f1f'],BLACK),
 kind('coat:chestnut','plain','own',['9c4f23','a85a2a','8a4a25'],[.150,.064,.029]),
 kind('coat:flax','plain','light',['a85a2a','a8562a','9c4f23'],[.42,.31,.185]),
 kind('coat:liver','plain','light',['7a4a2a','5a3a24','614737'],[.36,.28,.185]),
 kind('breed:palomino','plain','light',['d9a85c','d8a868','c9a24a','c98643'],[.60,.52,.38]),
 kind('coat:buckskin','plain','dark',['c2a06a','d9a85c','c89a4a','b88a3a'],BLACK),
 kind('coat:champagne','plain','light',['c9a97a','b89a6a'],[.52,.43,.30]),
 kind('coat:cream','plain','light',['d7caa6','d6cdb8','efe0b8','f2e8d0'],[.60,.55,.45],26),
 kind('breed:grey','plain',null,['b9bec6','c9ccd2','a8adb4','8a8e96'],[.10,.104,.115],24,'dapple'),
 kind('breed:connemara','plain',null,['7a828c','565a63','66707a'],[.030,.031,.036],24),
 kind('breed:lipiz','plain',null,['d3d1cb','d6d3cc','e8e6df','cfcec9'],[.60,.585,.55],13),
 kind('coat:rosegrey','plain',null,['c9b3ad'],[.17,.125,.11],24,'dapple'),
 kind('coat:grulla','plain','dark',['6f6a66','7d7a70'],[.020,.018,.017],24),
 kind('breed:iceland','plain','light',['5a4a48','6a4a32'],[.45,.38,.27]),
 kind('breed:iceland','roan','light',['6a4a32'],[.45,.38,.27]),
 kind('coat:blueroan','roan',null,['4a4e58','3a3c44'],BLACK),
 kind('coat:redroan','roan',null,['9c4f23','a85a3a','9a6a3a'],[.115,.045,.020]),
 kind('coat:fleabitten','roan',null,['cacccb','d8dad8','c9ccd2'],[.56,.54,.50]),
 kind('coat:snowflake','roan',null,['5a4a3a','5a3a24'],[.030,.020,.015]),
 kind('breed:shire','roan','dark',['3a3530'],WHITE),
 kind('breed:fjord','dun',null,['c2a06a','b89a6a','a08a5a','d2c8b0'],[.05,.040,.032]),
 kind('coat:grulla','dun',null,['7d7a70','b8b4a8','8d897e'],[.020,.018,.017]),
 kind('coat:reddun','dun',null,['c48a5a','d8a878'],[.165,.070,.033]),
 kind('coat:leopard','leopard',null,['d6cec2','efe6d8','cfc7bb'],WHITE),
 kind('coat:fewspot','appaloosa',null,['d5cec5','efe8dc','cfc7bb'],WHITE),
 kind('breed:appaloosa','appaloosa',null,['8a6a4a','8a5a2b','6a4a32','5a4a3a'],BLACK),
 kind('breed:pinto','pinto',null,['7d4f24','8a5a2b','5a3a24','7a4526'],WHITE),
 kind('coat:pinto-black','pinto',null,['26262e','2a2a30','2e2a2a'],WHITE),
 kind('coat:pinto-gold','pinto',null,['d9a85c','c2a06a','c98643'],WHITE),
 kind('coat:pinto-red','pinto',null,['a85a2a','9c4f23'],WHITE),
 kind('coat:pinto-grey','pinto',null,['4a4e58','a8adb4','c9ccd2','8a8e96'],WHITE,26),
];
/** Markings that say no more than how the light lies on a coat of one colour. */
const PLAIN=new Set(['none','dapple','sooty','metal','points','']),FAR=36;
const bytes=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)),apart=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;},bright=c=>.2126*linear(c[0])+.7152*linear(c[1])+.0722*linear(c[2]);
/** How a painted coat of the colour `from` is shaded to stand for the colour `to`. */
const shade=(from,to)=>from.map((v,i)=>+Math.min(1.24,Math.max(.80,(linear(to[i])+.004)/(linear(v)+.004))).toFixed(3));
const maneOf=v=>{const m=bright(bytes(v));return m>.17?'light':m<.022?'dark':'own';};
/** Is this the colour of the horse's own breed, give or take the little that nature varies? {shade, far: 0 the same .. 1 hardly}, or null. */
export function ownShade(own,body,ownMane=null,mane=null){
 const a=bytes(own),b=bytes(body),p=ownMane&&mane?maneOf(ownMane):'',q=p?maneOf(mane):'',far=(apart(a,b)+(p===q?0:p==='light'||q==='light'?30:9))/FAR;return far<=1?{shade:shade(a,b),far}:null;
}
/** A pattern that belongs to the breed itself, the stripes of a zorse or a coat as thick as a bear's: it stays under every colour. */
export const laidOver=(own,body)=>{const a=bytes(own).map(linear),[r,g,b]=bytes(body).map(linear),brown=r>g&&g>b&&r<g*5,   // a brown in nature is less red than its swatch,
  green=Math.min(.47,a[1]/a[0]),blue=Math.min(.19,a[2]/a[0]);   // but a breed that is redder than that itself stays as red as it is
 return [r,brown?Math.max(g,r*green):g,brown?Math.max(b,r*blue):b].map((v,i)=>+Math.min(6,Math.max(.03,(v+.001)/(a[i]+.001))).toFixed(3));};
/** The painted coat for these colours (#rrggbb) and this marking: {paint, tint, leg, far}, or null. */
export function naturalCoat({body,mane,mark='none',markColor=null}){
 const group=PLAIN.has(mark||'none')?'plain':mark,b=bytes(body),hue=maneOf(mane);let best=null,far=1;
 if(group!=='plain'&&group!=='dun'&&markColor&&group!=='leopard'&&!(group==='roan'&&bright(b)>.4)&&bright(bytes(markColor))<.55)return null;   // patches in a colour of his own choice
 for(const n of NATURAL){if(n.group!==group||n.mark&&n.mark!==mark)continue;
  // The mane tells a flaxen chestnut from a red one and a buckskin from a palomino.
  const away=!n.mane||n.mane===hue?0:n.mane==='light'||hue==='light'?30:9;
  for(const c of n.colors){const d=(apart(b,c)+away)/n.near;if(d<far){far=d;best={paint:n.paint,tint:shade(c,b),leg:n.leg,far};}}}
 return best;
}
/** A mane that grew this colour. Browns and blonds in nature hold more green and blue than the swatch of a list does. */
export function grownHair(hex){
 const [r,g,b]=bytes(hex).map(linear);if(r<.02||r<g||g<b*.98)return [r,g,b];
 const t=Math.min(1,Math.max(0,(r-.13)/.67)),s=t*t*(3-2*t);return [r,Math.max(g,r*(.46+.41*s)),Math.max(b,r*(.21+.43*s))];
}
