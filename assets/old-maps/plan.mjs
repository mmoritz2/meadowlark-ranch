/* Hob's old maps: eight papers that a mail rider drew a hundred years ago, seven chests that his little mare dug in, and what the
   last paper leads to. Every paper is a view of the land with a cross in it, drawn where he stood (tools/old-maps/). Plain numbers and
   words only: nothing here touches the scene, so the tests read the same file as the game. */
/** x, z: where the horse has to dig. from: where he stood when he drew it. c, g: coins and gems, more: what else lies in the chest */
export const MAPS=Object.freeze([
 {id:'bridge',x:12,z:105,region:'the bridge, south of the ranch',c:200,g:3,more:{carrot:5},title:'Before the bridge',
  ask:'A bridge, a path, and a cross in the grass. He crossed that river twice a day.',
  letter:['If you can read this, your horse has good hooves and you have good eyes.','I am Hob. I ride the post round this valley. My mare Pipit dug this hole. She likes digging better than letters.']},
 {id:'oak',x:-20,z:-211,region:'the north meadow',c:250,g:3,more:{keys:1},title:'The tree that was hit',
  ask:'One tree on a hill, all by itself, and split by lightning.',
  letter:['Pipit is small. People laugh when we ride in: a grown man on a horse no higher than the gate.','Then they try to keep up with us.']},
 {id:'chalk',x:-36,z:145,region:'the south, over the river',c:300,g:4,more:{bag2:1},title:'The white horse',
  ask:'A white horse on a hillside. Somebody must have needed a lot of chalk.',
  letter:['I asked an old rider from across the sea what kind of horse she is. He went very quiet.','He said there were none left. Not one, for a thousand years.']},
 {id:'ruin',x:-272,z:-110,region:'the far west',c:350,g:4,more:{kit2:1},title:'Nobody lives here',
  ask:'A tower with half a top. It was a ruin even then.',
  letter:['Fog today, so thick that I could not see her ears. I fell asleep in the saddle, right here.','She found every house by herself. The post was on time.']},
 {id:'falls',x:328,z:96,region:'the far east, where the water falls',c:400,g:5,more:{keys:1,dust:8},title:'Where the water jumps',
  ask:'Water that falls out of a rock, and he stood on the other side of the stream.',
  letter:['There is a second one! It came to drink this morning, dark as a plum and no higher than my belt.','Pipit sang to it. I did not know that she could.']},
 {id:'sisters',x:-37,z:329,region:'the tall stones in the far south',c:450,g:5,more:{bag3:1},title:'Nine who never move',
  ask:'Tall stones in a ring. He counted nine, and so should you.',
  letter:['Five of them now. The smallest is the colour of honey and is afraid of nothing.','I have told nobody. If people hear of it, they will come with ropes.']},
 {id:'arch',x:-326,z:262,soil:'red',region:'the red land in the south-west',c:600,g:6,more:{kit3:1,keys:1},title:'The door without a house',
  ask:'A gate of red stone, with nothing behind it but sky.',
  letter:['My knees are too old for the round. So today I took off her halter, here, and told her to go.','She looked back once. This is my last chest. What I love best is not in a chest at all.']},
 {id:'herd',x:-4,z:-338,region:'the north, where you see the white mountain from the side of the morning sun',c:1000,g:10,more:{},title:'What I love best',herd:true,
  ask:'There is no cross on this one. He has drawn horses instead, very small ones, and a white mountain.',
  letter:['Go quietly, and ask nothing of them.']},
]);
export const COUNT=MAPS.length,LAST=MAPS[COUNT-1];
/** how near is near: the horse pricks its ears, it smells the ground, it can dig */
export const EARS=34,NOSE=13,DIG=3.6;
/** the little horses, who were never gone */
export const BREED='caspian';
export const HERD=Object.freeze({id:'hob',region:'hob',x:LAST.x,z:LAST.z,r:15,n:4,label:'Hob’s little herd',
 own:[['Golden Bay','#9a5a2c','#1d1613'],['Honey','#b9793c','#e2c79a'],['Dark Plum','#33222a','#171114'],['Morning Grey','#a7a49e','#d9d6cf']].map(([variant,body,mane])=>({breed:'caspian',variant,body,mane,base:7}))});
const flag=v=>v?1:0;
/** what is kept: how many are found, whether the map is held, and whether somebody asked for help with this one */
export const clean=r=>({n:Math.max(0,Math.min(COUNT,Math.floor(+r?.n||0))),seen:flag(r?.seen),held:flag(r?.held),help:flag(r?.help)});
export const open=r=>MAPS[clean(r).n]||null;
/** one map further. fresh = it had not been found before */
export function found(r,id){const s=clean(r),m=MAPS[s.n];if(!m||m.id!==id)return {rec:s,fresh:false};return {rec:{...s,n:s.n+1,seen:1,help:0},fresh:true,map:m,next:MAPS[s.n+1]||null};}
const WHAT={carrot:n=>n+' carrots',keys:n=>n===1?'a Brass Key':n+' Brass Keys',dust:n=>n+' dust',bag2:()=>'a feed bag',bag3:()=>'a big feed bag',kit2:()=>'Tack Toolkit II',kit3:()=>'Tack Toolkit III'};
export const giftWords=m=>['+'+m.c.toLocaleString('en-US')+' coins','+'+m.g+' gems',...Object.entries(m.more||{}).map(([k,n])=>WHAT[k](n))].join(' · ');
/** puts what is in the chest into the save */
export function give(s,m,pay){pay(s,{c:m.c,g:m.g});for(const [k,n] of Object.entries(m.more||{})){if(k==='keys')s.keys=(s.keys||0)+n;else if(k==='dust')s.dust=(s.dust||0)+n;else{s.items=s.items||{};s.items[k]=(s.items[k]||0)+n;}}}
/** the grass is short round the three stones, and no tree grows there: the horses of the valley have always liked these places */
/** and no rock lies there (features/shadow-clock.js hands the list to make-room.mjs) */
export const HOB_GLADES=MAPS.map(m=>({x:m.x,z:m.z,r:m.herd?14:5,trees:true}));
export const HOB_TRACKS=MAPS.filter(m=>!m.herd).map(m=>[[m.x-.3,m.z],[m.x+.3,m.z]]);
