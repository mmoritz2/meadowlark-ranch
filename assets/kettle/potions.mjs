/* What the potions of the foaling barn do. Four of them Marta sells; all of them can be cooked at her kettle. Pure rules, no drawing:
   the barn (features/breeding.js) asks here which bottle fits which pair, and what it changes in the foal. */
const p=(label,desc,price=0,emoji='🧪')=>Object.freeze({emoji,label,desc,price});
/** price 0: not for sale, only from the kettle (and now and then as a prize) */
export const POTIONS=Object.freeze({
 mirror:p('Mirror Draught','The foal copies one parent\'s coat, colours and markings exactly',600),
 hornbud:p('Hornbud Tonic','The foal is born with a horn',900,'🦄'),
 starlight:p('Starlight Elixir','A glow and a rainbow flourish',750,'✨'),
 prestige:p('Prestige Essence','Guarantees a Prestige trait, or raises the inherited one a level',1500,'👑'),
 early:p('Early Bird','The foal comes in half the time'),
 lady:p('Little Lady','The foal is a filly, a girl'),
 lord:p('Little Lord','The foal is a colt, a boy'),
 clear:p('Clear Water','A plain coat: no patches, no spots, no roan and no grey'),
 patch:p('Patchwork','A coat with patches, spots or roan'),
 cream:p('Cream Tea','A cream coat: palomino, buckskin or paler still'),
 dapple:p('Dapple Milk','A dappled grey coat'),
 best:p('Best of Both','In every stat the foal starts like the better parent'),
 leaf:p('Lucky Leaf','A magic pairing that needs luck works for certain'),
});
export const POT_KEYS=Object.freeze(Object.keys(POTIONS));
/** these four paint the coat with what is in the genes */
export const COATS=Object.freeze(['clear','patch','cream','dapple']);
/** two bottles that want opposite things: ticking one puts the other back */
const AGAINST=[['mirror','clear'],['mirror','patch'],['mirror','cream'],['mirror','dapple'],['clear','patch'],['cream','dapple'],['dapple','patch'],['clear','dapple'],['lady','lord']];
export const against=k=>AGAINST.filter(q=>q.includes(k)).map(([a,b])=>a===k?b:a);
/** ticks a bottle: gives back what is ticked now */
export function tick(on,k,yes){const o={...on};if(!yes){delete o[k];return o;}o[k]=true;for(const q of against(k))delete o[q];return o;}

/** Why a bottle is of no use for this pair; '' = it works.
    w: {magic: one of them is a magic horse, sure: the pair always gives the same foal, luck: a pairing with a chance, first: the very first foal} */
export function whyNot(k,w){
 if(COATS.includes(k)&&w.kin)return 'Stripes and long ears keep their own colours';
 if(COATS.includes(k)&&(w.magic||w.sure))return 'Magic coats do as they like';
 if(k==='leaf'&&w.sure)return 'These two need no luck';
 if(k==='leaf'&&!w.luck)return 'For a pairing with a chance, see the recipes';
 if(k==='early'&&w.first)return 'Your first foal hurries by itself';
 return '';}

const dom=(g,L,D)=>!!g[L]?.includes(D),put=(g,L,D)=>{const r=(g[L]||['n','n']).slice();if(!r.includes(D))r[0]=D;g[L]=[D,r.find((x,i)=>i!==r.indexOf(D))??'n'];},none=(g,L)=>{g[L]=['n','n'];};
/** The genes of the foal after the coat potions. pots: what was poured in; ga, gb: the genes of the parents; pick: 0..1 which pattern, if neither parent has one */
export function tint(genes,pots,ga={},gb={},pick=0){const on=k=>pots.includes(k);if(!COATS.some(on))return genes;const g=Object.fromEntries(Object.entries(genes).map(([k,v])=>[k,v.slice()]));
 if(on('clear'))for(const L of ['To','Lp','Rn','G'])none(g,L);
 if(on('patch')&&!['To','Lp','Rn'].some(L=>dom(g,L,L))){const from=['To','Lp','Rn'].filter(L=>dom(ga,L,L)||dom(gb,L,L)),L=from.length?from[0]:['To','Lp','Rn'][Math.min(2,Math.floor(pick*3))];put(g,L,L);}
 if(on('dapple')){for(const L of ['To','Lp','Rn'])none(g,L);put(g,'G','G');}
 if(on('cream')){none(g,'G');if(!dom(g,'Cr','Cr'))put(g,'Cr','Cr');if(dom(g,'E','E')&&!dom(g,'A','A'))g.A=['A','a'];}   // black hides one cream: then it becomes a buckskin
 return g;}

/** Magic foals that need luck: the two strongest bloodlines, and the chance. (Those that always work: features/horse-roster.js) */
export const PAIRINGS=Object.freeze([
 ['celestial','unicorn','aether',.5],['aurora','pegasus','meadowlight',.5],['phoenix','pegasus','sunspear',.5],['ember','sunspear','thoro',.45],['frost','glacier','iceland',.45],
 ['shadowmare','tempest','black',.45],['emberdrake','phoenix','tempest',.3],['verdant','meadowlight','aurora',.3],
 // since Marta's kettle
 ['firefly','sunset','starweave',.4],['lumen','grey','cavelight',.4],['tidewalker','seaglass','sunset',.4],['opaline','unicorn','boulonnais',.35],['petalmane','meadowlight','vanner',.4],['dryadwalker','meadowlight','gotland',.4],
 ['sunflare','sunspear','akhal',.35],['noonshade','eclipse','spanishmustang',.35],['harvestmoon','lumen','fjord',.4],['cinderlark','ember','morgan',.4],['snowlark','frost','iceland',.4],['rimewalker','glacier','percheron',.35],
 ['ashwing','pegasus','shadowmare',.3],['blossomdrake','verdant','petalmane',.25],['polarisdrake','frostdrake','aether',.25],['heliosdrake','phoenix','sunflare',.25],
].map(([child,a,b,chance])=>Object.freeze({child,parents:Object.freeze([a,b]),chance})));
