/* What the pieces on the ranch can do: where one sits on them, which of them give light. Only numbers
   here; the doing is in features/ranch-use.js. All places are in the piece's own measure: x to its side, z to
   its front, h the way one looks from the seat (0 = to the front). Every height is measured on the piece itself
   when somebody sits down, so a scan that arrives late is sat on as high as it is. */
const H=Math.PI/2;
/* wide: how far to the side one has to go round it. move: a seat that rocks or swings. feet: how far they are stretched
   forward (radians). apart: the seats stand by themselves round something else one can use. */
export const SEATS={
 bed:{at:[{x:0,z:.50,h:0}],wide:1.1},
 bench:{at:[{x:0,z:-.03,h:0}],wide:.95},
 stump:{at:[{x:0,z:0}],wide:.8,round:.13,feet:.5},
 haybale:{at:[{x:0,z:.08,h:0},{x:0,z:-.08,h:Math.PI}],wide:.75},
 chair:{at:[{x:0,z:.0,h:0}],wide:.45},
 picnic_table:{at:[{x:1.02,z:-.6,h:H},{x:1.02,z:.6,h:H},{x:-1.02,z:-.6,h:-H},{x:-1.02,z:.6,h:-H}],wide:1.5},
 sled:{at:[{x:-.1,z:.06,h:0},{x:-.1,z:-.06,h:Math.PI}],wide:1.0},
 bq_painted_bench:{at:[{x:0,z:.06,h:0}],wide:.95},
 bq_rocking_chair:{at:[{x:0,z:.08,h:0}],wide:.6,move:{kind:'rock',r:1.25,by:.085,s:2.7}},
 bq_porch_swing:{at:[{x:0,z:.05,h:0}],wide:1.5,move:{kind:'swing',y:2.08,by:.15,s:2.9,part:'Boutique | swing seat'}},
 bq_garden_set:{at:[{x:-.02,z:-.60,h:0},{x:.04,z:.60,h:Math.PI}],wide:.8},
 bq_fire_circle:{at:[.6,2.7,4.8].map(a=>({x:Math.cos(a)*1.43,z:Math.sin(a)*1.43,h:Math.atan2(-Math.cos(a),-Math.sin(a))})),wide:.5,look:2.2,apart:true},
};
/* What the other pieces do for whoever comes to them (ranch-rest.mjs). horse: he eats or drinks there, his feet that far
   in front of the middle; pet: one of the pets lies down in it, that high; cup: she takes one; opens: a screen. */
export const RESTS={
 bed:{sleep:true},
 trough:{horse:'drink',lip:.587,at:.02,far:1.42},bq_hay_feeder:{horse:'eat',lip:.86,at:.50,far:1.62,view:.02},pond:{horse:'drink',lip:.045,at:1.02,far:2.35},   // lip: how high the water or the hay is; at: how far from the middle
 bq_pet_cushion:{pet:'lie',y:.068},bq_pet_basket:{pet:'nest',y:.15},bq_pet_tent:{pet:'lie',y:.070,door:1.05},bq_pet_house:{pet:'lie',y:.125,door:1.05},
 bq_cocoa_cart:{cup:'cocoa',front:.98},lemonade_stand:{cup:'lemonade',front:.92},
 wardrobe:{opens:'clothes'},tack_hook:{opens:'tack'},feed_bin:{opens:'feed'},
};
/* light: how strong (1 = a lantern) and how far it shines at night; fire: it flickers. */
export const LAMPS={
 lantern:{light:1,far:9},lamp:{light:.8,far:7},ice_lantern:{light:.5,far:5,color:'#ffd9a8'},fireplace:{light:1.3,far:9,fire:1,word:'fire'},ember_brazier:{light:1.4,far:10,fire:1,word:'fire'},
 bq_jar_lights:{light:.6,far:5},bq_crook_lantern:{light:.9,far:8},bq_path_lanterns:{light:.8,far:7},bq_oil_lamp:{light:.8,far:7},bq_fairy_posts:{light:.9,far:9},bq_paper_lanterns:{light:.9,far:9},
 bq_street_lamp:{light:1.6,far:13},bq_fairy_canopy:{light:1.2,far:11},bq_rose_arch:{light:.9,far:9},bq_pet_tent:{light:.3,far:4},bq_garland_arch:{light:.8,far:8},bq_holiday_tree:{light:1,far:10},
 bq_fire_circle:{light:1.7,far:12,fire:1,word:'fire'},
};
/* Pieces with a floor of their own: no grass grows through them. */
export const FLOORS=new Set(['wash_rack','floor','rug','stall','shelter','bed','fireplace','bq_pet_cushion','bq_pet_basket','bq_pet_house','bq_pet_tent','bq_sleigh','bq_snowy_logs','paddling_pool','pond','fountain','bq_fountain']);
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** The seat of a piece that is nearest to somebody, in the world. piece {t,x,z,ry}, who {x,z} */
export function seatOf(piece,who){
 const S=SEATS[piece.t];if(!S)return null;const r=piece.ry||0,c=Math.cos(r),s=Math.sin(r);let best=null;
 for(const q of S.at){let x=piece.x+q.x*c+q.z*s,z=piece.z-q.x*s+q.z*c;const h=S.round?Math.atan2(who.x-x,who.z-z):turn(r+q.h);if(S.round){x+=Math.sin(h)*S.round;z+=Math.cos(h)*S.round;}   // round: one sits towards where one came from
  const d=Math.hypot(who.x-x-Math.sin(h)*.4,who.z-z-Math.cos(h)*.4);if(!best||d<best.d)best={x,z,h,d,wide:S.wide,move:S.move||null,look:S.look||null,feet:S.feet||0,local:q};}
 return best;
}
/** How a moving seat stands at a moment: ph seconds since it began, amt 0..1 how far it has got going. */
export function sway(move,ph,amt){
 const w=Math.PI*2/move.s,a=Math.sin(ph*w)*move.by*amt;
 return move.kind==='swing'?{pitch:-a,y:move.y,z:0,slide:0,feet:Math.max(-.12,Math.cos(ph*w)*.34*amt)}:{pitch:-a,y:move.r,z:0,slide:-a*move.r,feet:0};
}
/** Where the moved part's own middle goes for it. */
export const swayed=m=>({y:m.y-m.y*Math.cos(m.pitch),z:m.z-m.y*Math.sin(m.pitch)+m.slide,pitch:m.pitch});
/** The way round a seat to its front, for somebody who may stand behind it. Points in the world, the last is where the turning starts. */
export function wayTo(seat,who,front=.285){
 const sh=Math.sin(seat.h),ch=Math.cos(seat.h),dx=who.x-seat.x,dz=who.z-seat.z,lx=dx*ch-dz*sh,lz=dx*sh+dz*ch,w=(x,z)=>({x:seat.x+x*ch+z*sh,z:seat.z-x*sh+z*ch}),out=[];
 if(lz<.35){const side=lx<0?-1:1,W=seat.wide+.4;if(lz<-.1&&Math.abs(lx)<W)out.push(w(side*W,Math.min(lz,-.2)));if(Math.abs(lx)>.35||lz<-.1)out.push(w(side*Math.min(W,Math.max(Math.abs(lx),seat.wide*.6)),.62));}
 out.push(w(0,front));return out;
}
