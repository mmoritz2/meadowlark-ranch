import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {EXPANSION_HORSE_DETAILS as D} from '../assets/expansion-horses.js';
// The coat genes of features/breeding.js, run as they stand there.
const src=fs.readFileSync(new URL('../assets/features/breeding.js',import.meta.url),'utf8');
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j);};
const lab=new Function('R','jitterHex','lcg',part("const LOCI=","const WILD_COATS=").replace(/\/\*[^]*?\*\//g,'')+part(' function pair(str)',' /* The odds of the coats')+'return {BREED_GENES,COAT_LABELS,genesOf,mixGenes,phenotype,LOCI};')(()=>null,h=>h,seed=>{let x=seed>>>0;return()=>((x=(x*1664525+1013904223)>>>0)/4294967296);});
for(const [k,d] of Object.entries(D))if(d.genes&&!lab.BREED_GENES[k])lab.BREED_GENES[k]={...d.genes};
const foals=(a,b,n=300)=>{const t={};for(let i=0;i<n;i++){const p=lab.phenotype(lab.mixGenes(a,b),i+1);t[p.label]=(t[p.label]||0)+1;}return t;};
const horse=(breed,id=1)=>({breed,id});

test('foals of light-maned breeds keep the light mane',()=>{
 for(const k of ['haflinger','belgian','blackforest','finnhorse','comtois','frederiksborg']){
  const t=foals(lab.genesOf(horse(k,3)),lab.genesOf(horse(k,8)));assert.deepEqual(Object.keys(t),['Flaxen Chestnut'],k+' '+JSON.stringify(t));
 }
 assert.equal(lab.phenotype(lab.genesOf(horse('comtois')),5).mane,'#e8d6ae');
 assert.deepEqual(Object.keys(foals(lab.genesOf(horse('americancream',3)),lab.genesOf(horse('americancream',4)))),['Cremello']);
});
test('a dark partner hides the light mane, and it can come back in the grandchildren',()=>{
 const first=lab.mixGenes(lab.genesOf(horse('haflinger')),lab.genesOf(horse('black')));
 assert.doesNotMatch(lab.phenotype(first,1).label,/Flaxen/);
 const t=foals(first,lab.genesOf(horse('haflinger',4)),600);assert.ok(t['Flaxen Chestnut']>150&&t['Flaxen Chestnut']<450,JSON.stringify(t));
});
test('horses from before the blond mane learn it from their breed; foals born before keep their coat',()=>{
 const old={breed:'haflinger',id:7,genes:{E:['e','e'],A:['A','A'],Cr:['n','n'],D:['n','n'],G:['n','n'],Rn:['n','n'],To:['n','n'],Lp:['n','n'],Z:['n','n']}};
 assert.deepEqual(lab.genesOf(structuredClone(old)).Fl,['Fl','Fl']);
 const born=structuredClone({...old,coatHow:'genes'});lab.genesOf(born);assert.equal(born.genes.Fl,undefined);
 assert.equal(lab.phenotype(born.genes,7).label,'Chestnut');
 assert.ok(lab.COAT_LABELS.includes('Flaxen Chestnut Tobiano'));assert.equal(lab.LOCI.length,10);
});
