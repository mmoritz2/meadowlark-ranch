/* The collar arithmetic on shapes whose answer is known. node tools/test-boutique-neck.mjs */
import assert from 'node:assert/strict';
import {neckCut,strapRound,outlineMiddle,outlineAt,evenSides,sideMiddle,softRound} from '../assets/boutique-neck.mjs';
const TAU=Math.PI*2;
/* an upright tube of the given outline, as loose triangles */
const tube=(at,n=64,h=1)=>{const t=[];for(let i=0;i<n;i++){const a=at(i/n*TAU),b=at((i+1)/n*TAU);t.push(a[0],-h,a[1],b[0],-h,b[1],a[0],h,a[1],a[0],h,a[1],b[0],-h,b[1],b[0],h,b[1]);}return t;};
const circle=(r,x=0,z=0)=>a=>[x+Math.cos(a)*r,z+Math.sin(a)*r],up=[0,1,0],X=[0,0,1],Y=[1,0,0],cut=(t,c,o)=>neckCut(Float32Array.from(t),c,up,X,Y,o),near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,`${m}: ${a} should be ${b}`);
{const q=cut(tube(circle(.1)),[0,.01,0]);assert.equal(q.cover,1);assert.equal(q.under,0);q.R.forEach(r=>near(r,.1,.0005,'round neck'));near(strapRound(q.R).len,TAU*.1,.003,'strap length');near(outlineAt(q.R,1.234),.1,.0005,'between two rays');}
{const q=cut(tube(circle(.1,0,.02)),[0,.01,0]),[u,v]=outlineMiddle(q.R);near(u,.02,.006,'middle ahead');near(v,0,.002,'middle across');}
{const q=cut(tube(a=>{const r=.1-.05*Math.max(0,Math.cos(a-Math.PI/2))**8;return[Math.cos(a)*r,Math.sin(a)*r];},96),[0,.01,0]),s=strapRound(q.R);near(q.R[0],.05,.002,'the hollow itself');let chord=0;for(let a=0;a<1.5;a+=.001)chord=Math.max(chord,(.1-.05*Math.cos(a)**8)*Math.cos(a));near(s.R[0],chord,.0015,'the strap runs straight across the hollow');s.R.forEach((r,k)=>assert.ok(r>=q.R[k]-1e-6,'the strap never sinks into the skin'));}
{const two=[...tube(circle(.05)),...tube(circle(.09,0,.15))],back=cut(two,[0,.01,0]),neck=cut(two,[0,.01,.15]);assert.ok(back.under>.4,'skin beyond the throat gives the back away: '+back.under);assert.equal(neck.under,0,'the neck itself is clean at the throat');}
assert.equal(cut(tube(circle(.006)),[0,.01,0],{min:.02}),null,'a pocket in a scan is not a neck');
assert.equal(cut(tube(circle(.4)),[0,.01,0],{max:.2}),null,'a belly is not a neck');
assert.equal(cut(tube(circle(.1)),[0,3,0]),null,'nothing there');
assert.equal(cut(tube(circle(.1)),[0,3,0],{loose:true}),null);
/* an ear that lies back against one side of the neck: the strap goes under it, and the middle of the neck stays where it is */
{const R=Array(48).fill(.1);for(const k of[12,13,14])R[k]=.17;const E=evenSides(R);near(Math.max(...E),.112,1e-9,'the ear is left out');near(E[36],.1,1e-9,'the other side is not touched');near(sideMiddle(R),0,1e-9,'one ear does not move the middle');}
/* a neck that is simply a little to one side is followed */
{const q=cut(tube(circle(.1,.02)),[0,.01,0]);near(sideMiddle(q.R),.02,.003,'a neck to one side');}
/* a single feather makes no corner, and rounding never cuts into the skin */
{const R=Array(48).fill(.1);R[7]=.13;const s=softRound(softRound(R),Array(48).fill(.1));assert.ok(Math.max(...s)<.112,'a feather is rounded off');assert.ok(Math.min(...s)>=.1,'never below the skin');}
console.log('boutique neck: all checks passed');
