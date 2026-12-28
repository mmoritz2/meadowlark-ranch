// The Market: words that stand on the wood are light, a price keeps its coin, and a phone held sideways shows whole horses.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');

test('a rule for the wood never asks one thing to be two places at once',()=>{
 const css=read('assets/menu-stall/theme.css').replace(/\/\*[\s\S]*?\*\//g,'');
 // `#shopPanel>:is(.crow>span)` looks right and matches nothing: the part after `>` must be the shelf's own child
 const inside=css=>[...css.matchAll(/se-mk>:is\(([^{]*)\)\{/g)].flatMap(m=>m[1].replace(/\([^)]*\)/g,'').split(',').map(s=>s.trim()).filter(s=>/\s|>/.test(s)));
 assert.deepEqual(inside('#shopPanel.se-mk>:is(.crow:not(.a)>span,b){color:red}'),['.crow:not>span']);
 assert.deepEqual(inside(css),[]);
 for(const part of ['>.crow:not(.se-mk-side,:has(>.tabbtn)) .lbl','>.mk-panel-body>.crow>:is(span,b,label)','>.mk-panel-body>:is(div:not([class]),.crow,.s2-foot)'])assert.ok(css.includes('#shopPanel.se-mk'+part),part);
});
test('only the badge itself is a badge: the coin beside a price is left alone',()=>{
 const js=read('assets/features/mastery-style.js');
 assert.match(js,/#stylePanel \.hcTile>i\{position:absolute/);assert.doesNotMatch(js,/#stylePanel \.hcTile i[.{]/);
});
test('the Market has a sideways phone layout',()=>{
 const css=read('assets/phone-landscape.css');
 assert.match(css,/@media\(min-width:600px\) and \(max-height:500px\)\{\s*body #shopPanel\.se-mk\{grid-template-columns:repeat\(auto-fill,minmax\(164px,1fr\)\)/);
});
test('a short message never lies on the prices of a phone',()=>{
 const css=read('assets/phone-landscape.css');const spots=[...css.matchAll(/html body\.se-hud\.se-market-open #toasts\{([^}]*)\}/g)].map(m=>m[1]);
 assert.equal(spots.length,2);for(const r of spots){assert.match(r,/top:\d+px!important/);assert.match(r,/bottom:auto!important/);}
});
