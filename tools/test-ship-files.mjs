// SHIP-TIME TEST. Between two ships it may fail: any change of the game makes the list and the pack old.
// Before a build goes live it must pass; `node tools/make-ship-files.mjs` puts it right.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {join} from 'node:path';
import {makeFileList,compareLists} from './make-file-list.mjs';import {checkStartPack} from './make-start-pack.mjs';
const root=new URL('../',import.meta.url).pathname,fix='run: node tools/make-ship-files.mjs';
test('files.json names every file of this build with its true content (else returning players keep old files or load all again)',()=>{
 assert.deepEqual(compareLists(JSON.parse(readFileSync(join(root,'files.json'),'utf8')),makeFileList(root)).map(String),[],fix);
});
test('the code pack in assets/start was made from this build (else every new visitor loads 570 single files)',()=>{assert.deepEqual(checkStartPack(root),[],fix);});
