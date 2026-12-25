// The lookouts got real materials (assets/landmark-dress.mjs). Older checks measure world-vistas.js as it was before that; they get
// that text back, but only while everything they are about - the skyline, the choice of sites, the scarp - is still the same today.
import fs from 'node:fs';import assert from 'node:assert/strict';
const before=fs.readFileSync(new URL('./fixtures/landmark-dress-1/world-vistas.js',import.meta.url),'utf8');
export const SAME=[[' const COMPASS=',' /* ============================================================================\n    0.'],[' /* Somewhere with room.',' const LAND=[];\n'],[' /* ---- 2b. the Chalk Mare',"   blurb:'Twenty-three metres"],[" UI.questTab({id:'vistalog'",' G.on(\'state\'']];
export function undoLandmarkDress(source){
 for(const [from,to]of SAME){const cut=s=>{const a=s.indexOf(from),b=s.indexOf(to,a);assert.ok(a>=0&&b>a,'marker moved: '+from);return s.slice(a,b);};assert.equal(cut(source),cut(before),'changed since the lookouts were dressed: '+from);}
 return before;
}
