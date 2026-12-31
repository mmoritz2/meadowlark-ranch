/* The round of The Tall Post through the home valley: who waits for a parcel, the way from one to the next, and the logs
   that lie across it. Plain numbers, so that the woods can keep the way free (W.riddenTracks in ranch3d.html). */
/* a name is somebody of the valley (world npc), a pair is a point of the way */
export const LOOP=[[-7,-12],[2,-9.5],'june',[5.5,-5],[5,6],[0,15],[0,22],[9,27],[24,29.5],'nell',[44,28],[52.6,20.4],[53,5],[57.5,-14],[59,-27],[62,-37],[61,-41.3],'posy',[59.9,-45.3],[57,-47.2],[53.5,-45.6],
 'saddler',[50.5,-43.8],[45.5,-42.5],'bram',[41,-38],'ada',[36,-34.5],[27,-31],[2,-31.5],[-12,-32],[-22,-33.5],'marta',[-14,-29],[-7,-23.6],[-3,-21],[-3,-15.5],[-8,-6],[-16,1.5],[-23,3],[-27,2],'stallkeep',[-22,3],[-14,-2],[-8,-10],'wren'];
/* where they stand when the world has not said otherwise */
export const HOME={june:[9,-9],nell:[30,28],posy:[58,-44],saddler:[56,-42],bram:[44,-46],ada:[39,-39],marta:[-27,-33],stallkeep:[-30,-2],wren:[-11,-15.8]};
export const START={x:-7,z:-12.4,heading:1.35};
/* fallen trunks across the way; rotY is the way one rides over them */
export const LOGS=[{x:16.5,z:28.2,rotY:1.41},{x:55.6,z:-6,rotY:2.91},{x:14,z:-31.2,rotY:4.69}];
/** the way as metres in a row, for the woods: the parts that lead through open land */
export const POST_TRACKS=[LOOP.slice(4,17).filter(Array.isArray),LOOP.slice(26,40).filter(Array.isArray)];
/** the stops of a round in their order, each with the way that leads to it. back: the other way round */
export function legsOf(back=false,where=id=>HOME[id]){
 let list=[...LOOP];if(back){list=list.slice(0,-1).reverse();const w=list.findIndex(q=>Array.isArray(q));list=[...list.slice(w),'wren'];}
 const legs=[];let way=[];for(const q of list){if(Array.isArray(q))way.push(q);else{const p=where(q)||HOME[q];legs.push({who:q,x:p[0],z:p[1],way:[...way,[p[0],p[1]]]});way=[];}}
 /* each leg begins where the last one ended */
 legs.forEach((l,i)=>{const from=i?legs[i-1].way.at(-2)||legs[i-1].way[0]:[START.x,START.z];l.way.unshift(from);});return legs;
}
/** the point `ahead` metres further along the way than the rider is, and how far it still is. shut(ax,az,bx,bz): a fence stands
    between the two, so that part of the way is not the near one it seems to be */
export function along(way,x,z,ahead=9,shut=null){
 let best=1e9,at=0,s=0;const L=[0];for(let i=1;i<way.length;i++){const [ax,az]=way[i-1],[bx,bz]=way[i],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz)||1e-6,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(l*l))),near=Math.hypot(x-ax-dx*t,z-az-dz*t),d=near<best&&shut?.(x,z,ax+dx*t,az+dz*t)?near+30:near;if(d<best-.001){best=d;at=s+l*t;}s+=l;L.push(s);}
 const point=m=>{m=Math.max(0,Math.min(s,m));let i=1;while(i<L.length-1&&L[i]<m)i++;const k=(m-L[i-1])/((L[i]-L[i-1])||1e-6),a=way[i-1],b=way[i];return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,Math.atan2(b[0]-a[0],b[1]-a[1])];};
 return {off:best,at,left:s-at,to:point(at+ahead),point,length:s};
}
/* ---- what is said ---- three for each parcel, so that a second and third round sound different */
export const THANKS={
 cheese:['A whole wheel of it! Stay for supper.','I could smell it from the gate. Wonderful.','That is not a parcel, that is a holiday.'],
 books:['My books! I have read nothing but seed packets all week.','Eleven books. That should last until Thursday.','Oh, the one about the lighthouse! At last.'],
 crate:['That will be Henrietta. She does not care for the post.','Did she cluck all the way? She did, did she.','One hen, not even ruffled. You ride well.'],
 quilt:['It still smells of the old house. Thank you.','Just in time. The nights are getting cold.','Look at the little stitches. Two winters, that took.'],
 hat:['My hat! Do not look, it is for the show.','Not even a dent. You are a marvel.','Is it too big? It is a little big. I love it.'],
 teapot:['It is a teapot, is it not. It is definitely a teapot.','I would never have guessed. What can it be?','Still in one piece! I will put the kettle on.'],
 cake:['Shh. Nobody tell the birthday child.','And the candles are still standing. How?','There will be a slice for you, and a carrot for your horse.'],
 jam:['Six jars, and not one of them open. Well ridden!','Plum, cherry and something nobody can read.','Toast for everybody, then!'],
 letterbox:['So small! And it took a whole horse to bring it.','I have waited for this one. Thank you, truly.','I will open it tonight, by the lamp.'],
};
export const NONE=['No parcel for me? Then it is lying in the grass somewhere.','Never mind. The valley is kind, it will turn up.','Lost one? It happens to every post rider.'];
export const HOMECOMING=[g=>g>=9?'All nine! That has not happened since I carried the post myself.':g>=6?g+' parcels brought. That is a proper post round.':g>0?'You came back with a smile, that counts. Ride a little softer, and give the tower time to come to rest.':'An empty board, and a good story. Shall we try again?'];
export const WORDS={
 title:'The Tall Post',loading:'Nine parcels go up behind the saddle',ride:'Ride softly, and slow down beside the person.',
 tip:'Soft turns. Let the tower come to rest.',windTip:'At a walk the wind can do little.',
 lying:n=>n===1?'One parcel lies in the grass':n+' parcels lie in the grass',fetch:'Ride over it slowly',home:'Home to Wren',slow:'Slow down, and it flies over',
};
