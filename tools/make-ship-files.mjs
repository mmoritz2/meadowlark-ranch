// node tools/make-ship-files.mjs [--check] — THE LAST STEP BEFORE A BUILD IS SHIPPED, after every merge:
// packs the game's code (tools/make-start-pack.mjs) and then writes the list of all files (tools/make-file-list.mjs).
// When files.json or assets/start/ collide in a merge, take either side and run this.
import {spawnSync} from 'node:child_process';import {join,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));let bad=0;
for(const t of ['make-start-pack.mjs','make-file-list.mjs']){const r=spawnSync(process.execPath,[join(here,t),...process.argv.slice(2)],{stdio:'inherit'});bad||=r.status;if(bad&&!process.argv.includes('--check'))break;}
process.exit(bad||0);
