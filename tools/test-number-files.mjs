// The patterns of the rider's clothes as compact number files (assets/number-file.mjs, tools/pack-number-files.mjs): the same data
// as the JSON files beside them, and nothing left out that the game reads.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
import {readNumberFile,lend,withChanges} from '../assets/number-file.mjs';import {packNumberFile,readPart,sameData,UNREAD} from './pack-number-files.mjs';
const dir=new URL('../assets/models/rider/connected/',import.meta.url),read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const readTables=b=>JSON.parse(b.subarray(8,8+b.readUInt32LE(4)).toString()).tables.length;
test('every pattern there is as JSON has a number file with the same data',()=>{
 const json=readdirSync(dir).filter(f=>f.endsWith('.json')),bin=new Set(readdirSync(dir).filter(f=>f.endsWith('.bin')));assert.ok(json.length>=15);
 for(const f of json){const name=f.replace('.json','.bin');if(!bin.has(name))continue;bin.delete(name);assert.ok(sameData(readFileSync(new URL(name,dir)),readPart(JSON.parse(readFileSync(new URL(f,dir),'utf8')))),f+': run node tools/pack-number-files.mjs');}
 assert.deepEqual([...bin],[],'a number file without its JSON');
});
test('what is left out is read nowhere in the game',()=>{
 const files=readdirSync(new URL('../assets/',import.meta.url)).filter(f=>/^rider.*\.m?js$/.test(f));assert.ok(files.length>30);
 for(const f of files){const code=read('assets/'+f).replace(/\/\*[^]*?\*\/|\/\/.*$/gm,'');for(const name of UNREAD)assert.doesNotMatch(code,new RegExp('[.\'"`]'+name+'\\b'),f+' reads '+name);}
});
test('tables of every shape come back as JSON.parse would have made them',()=>{
 const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)),data={numbers:many(900,i=>i),halves:many(900,i=>i/2),fine:many(900,i=>i/7),below:many(900,i=>5-i),large:many(900,i=>i*70000),triples:many(300,i=>[i,i/7,i-9]),ones:many(900,i=>[i]),deep:many(90,i=>[[i,1,2],[3,4,i/3]]),wide:many(90,i=>many(12,k=>i*k)),
  uneven:many(400,i=>many(i%4,k=>i+k)),rows:many(300,i=>many(1+i%3,k=>[i,k])),inner:{again:many(900,i=>-i-.5)},none:[],text:['x','y'],mixed:[1,'a'],few:[1,2],z:null,t:true};
 const bin=packNumberFile(data);assert.ok(sameData(bin,data));assert.equal(readTables(bin),12);
 const broken=JSON.parse(JSON.stringify(data));broken.rows[299][0][1]=9;assert.equal(sameData(bin,broken),false);
});
test('a table is made when it is read, held only while it is used, and may be replaced',()=>{
 let made=0;const h=lend({},'big',()=>{made++;return [1,2,3];});assert.equal(made,0);const a=h.big;assert.equal(h.big,a);assert.equal(made,1);
 const copy=withChanges(h,{more:5});assert.equal(made,1,'a changed copy reads nothing');assert.deepEqual(Object.keys(copy),['big','more']);copy.big=[9];assert.deepEqual(copy.big,[9]);assert.deepEqual(h.big,[1,2,3]);
 assert.throws(()=>readNumberFile(new TextEncoder().encode('{"a":1}........').buffer),/Not a number file/);
});
