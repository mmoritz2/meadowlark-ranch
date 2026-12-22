/* The land of the game for tests without a browser: the ground, the water, and the highest thing that stands in each
 * square metre (trees, roofs, rocks, sails). Measured once in the drawn game; see land.json. */
import fs from 'node:fs';import zlib from 'node:zlib';
const here=new URL('.',import.meta.url),I=JSON.parse(fs.readFileSync(new URL('land.json',here))),raw=zlib.inflateRawSync(fs.readFileSync(new URL('land.bin',here)));
const N=I.w*I.d,layer=k=>{const a=new Int16Array(raw.buffer.slice(raw.byteOffset+k*N*2,raw.byteOffset+(k+1)*N*2)),o=new Float32Array(N);for(let i=0;i<N;i++)o[i]=i%I.w?o[i-1]+a[i]:a[i];return o;};
const G=layer(0),T=layer(1),W=layer(2);
export const LAND=I;
const at=(x,z)=>{const i=Math.floor(x-I.x0),j=Math.floor(z-I.z0);return i<0||j<0||i>=I.w||j>=I.d?-1:j*I.w+i;};
export const inside=(x,z)=>at(x,z)>=0;
export function ground(x,z){
 const fx=Math.max(0,Math.min(I.w-1.001,x-I.x0-.5)),fz=Math.max(0,Math.min(I.d-1.001,z-I.z0-.5)),i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,k=j*I.w+i;
 return((G[k]*(1-u)+G[k+1]*u)*(1-v)+(G[k+I.w]*(1-u)+G[k+I.w+1]*u)*v)/100;
}
/* Where a flying horse has something under her: the ground or the water on it. */
export const floor=(x,z)=>{const k=at(x,z);return ground(x,z)+(k>=0?W[k]/10:0);};
export const wet=(x,z)=>{const k=at(x,z);return k>=0&&W[k]>0;};
/* The top of whatever stands here, and how much of it is not ground. */
export const thing=(x,z)=>{const k=at(x,z);return k>=0?T[k]/10:0;};
export const top=(x,z)=>Math.max(floor(x,z),ground(x,z)+thing(x,z));
