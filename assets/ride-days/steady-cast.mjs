/* Steady Now: nine horses that each belong to somebody of the valley, what they wear, the clues, and all the words.
   Nothing is drawn in here. */
/* `wears`: what hangs on it, `look`: what one can see, `smell`: what one finds out close by, `tip`: what somebody says to whom it does not belong */
export const HORSES={
 posy:{name:'Crumpet',breed:'haflinger',seed:3,acc:{bags:'bq_basket_orchard'},look:'Two baskets of apples hang behind the back.',smell:'There is a pea pod in the tail.',tip:'Baskets like that come from the orchard stall.',thanks:['Crumpet! And not one apple eaten. Well, only one.','There you are, Crumpet! The whole stall was looking for you.']},
 nell:{name:'Humbug',breed:'fjord',seed:4,acc:{brow:'bq_hat_sunflower'},look:'A straw hat with a sunflower sits between the ears.',smell:'The mane smells of honey, and a bee hums along.',tip:'Honey? Somebody by the lake keeps bees.',thanks:['Humbug! The bees missed you, and so did I.','Oh, Humbug. It was only a duck, you big baby.']},
 wren:{name:'Parcel',breed:'blackforest',seed:2,acc:{bags:'bq_bags_chestnut'},look:'Old leather bags hang behind the back, and they are full of letters.',smell:'It stops at every door all by itself.',tip:'That one has carried the post for years, long ago.',thanks:['Parcel, you old fool. The post round ended years ago!','My Parcel! Come along, there is mash waiting for you.']},
 bram:{name:'Thimble',breed:'welsh',seed:5,acc:{blanket:'bq_rug_patch'},look:'The rug is sewn from many little pieces.',smell:'A needle with red thread still sticks in the hem.',tip:'So many tiny stitches! Only one person has that much patience.',thanks:['Thimble! And I had only gone to look for my scissors.','There is my Thimble. The hem will wait until tomorrow.']},
 saddler:{name:'Buckle',breed:'appaloosa',seed:6,acc:{neck:'bq_neck_bells'},look:'A strap with polished bells jingles round the neck.',smell:'The strap is brand new and smells of saddle soap.',tip:'New leather, shining brass. Ask where the saddles are made.',thanks:['Buckle! I heard those bells all the way down the road.','That strap was meant to be tried on standing still, Buckle.']},
 ada:{name:'Petal',breed:'connemara',seed:7,acc:{mane:'bq_mane_blossoms',tail:'bq_tail_blossoms'},look:'There are cherry blossoms in the mane.',smell:'More petals fall off with every step.',tip:'Petals everywhere! That happens where the blossom trees stand.',thanks:['Petal! You have left a trail of blossoms through the whole valley.','Oh, thank you. Petal and thunder do not get along.']},
 stallkeep:{name:'Twinkle',breed:'black',seed:8,acc:{mane:'bq_mane_stars',tail:'bq_tail_stars'},look:'Little stars glitter in the mane.',smell:'A tiny price tag dangles from one of them.',tip:'Stars and glitter? Somebody sells those by the gate in the west.',thanks:['Twinkle! You are not for sale, and you know it.','My best customer brings back my best horse. Thank you!']},
 june:{name:'Hullabaloo',breed:'pinto',seed:1,acc:{brow:'bq_hat_birthday'},look:'A birthday hat sits between the ears.',smell:'There is confetti in the tail and cake on the nose.',tip:'A party? I know who is always having one.',thanks:['Hullabaloo! The cake was for everybody, you rascal.','Found! Now the party can go on.']},
 marta:{name:'Sniffle',breed:'knab',seed:9,acc:{legs:'bq_polo_cream'},look:'All four legs are bandaged, very neatly.',smell:'It smells of mint and warm bran.',tip:'Bandages like that? Somebody looks after sick horses.',thanks:['Sniffle! Patients stay in bed. That is the rule.','Galloping already? Then you are well again, Sniffle.']},
};
/** the nine people: a short name, and what one knows about them */
export const PEOPLE={posy:['Posy','Has the orchard stall'],nell:['Nell','Keeps bees by the lake'],wren:['Grandpa Wren','Used to carry the post'],bram:['Bram','Sews rugs, stitch by stitch'],saddler:['Bo','Makes saddles and straps'],ada:['Ada','Lives by the blossom trees'],stallkeep:['Wynn','Sells stars and glitter'],june:['Auntie June','Gives the best parties'],marta:['Marta','Looks after sick horses']};
/** their places in faces.webp, three by three */
export const FACE=id=>{const i=OWNERS.indexOf(id);return [i%3,i/3|0];};
export const OWNERS=Object.keys(HORSES);
/** where they stand when the world has not said otherwise */
export const HOME={posy:[58,-44],nell:[30,28],wren:[-11,-15.8],bram:[44,-46],saddler:[56,-42],ada:[39,-39],stallkeep:[-30,-2],june:[9,-9],marta:[-27,-33]};
/** another one than the last times: every horse comes round before one comes again */
export function draw(random=Math.random,had=[]){const left=OWNERS.filter(k=>!had.includes(k)),L=left.length?left:OWNERS.filter(k=>k!==had.at(-1));return L[Math.floor(random()*L.length)%L.length];}
/** three faces to choose from, the right one among them, in no order */
export function faces(owner,random=Math.random){const others=OWNERS.filter(k=>k!==owner),out=[owner];while(out.length<3)out.push(others.splice(Math.floor(random()*others.length)%others.length,1)[0]);for(let i=2;i>0;i--){const j=Math.floor(random()*(i+1))%(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
export const WORDS={
 title:'Steady Now',loading:'Somebody has lost a horse',runaway:'The runaway',
 start:'That horse is frightened! Ride up beside it.',beside:'Close beside it, not behind it',front:'Do not cut in front of it',heels:'Not on its heels, ride out to the side',
 hold:'Hold',go:'Let go',ride:'Ride beside it',rope:'Hold',begin:touch=>touch?'Now breathe with it. Hold the ring while it grows.':'Now breathe with it. Hold Space while the ring grows.',
 slower:{canter:'It listens to you. The gallop gets softer.',trot:'Good. Now it only trots.',walk:'Easy now. It walks beside you.',halt:'It stands. Well done!'},
 again:['Too quick. Breathe along with the ring.','Almost. Hold while it grows, let go while it shrinks.'],lost:'Stay beside it.',
 fright:{touch:'You bumped into it! It jumps away.',heels:'You were on its heels. It bolts!',front:'You cut it off. It bolts!'},shy:['A bird! It jumps aside.','A leaf! It is frightened of a leaf.','Its own shadow! Off it goes.'],
 roped:'The rope lies round its neck.',take:touch=>touch?'Stand beside it and hold the ring.':'Stand beside it and hold Space.',nearer:'A little nearer',
 who:'Who is missing this horse?',choose:'Look at it well, then choose somebody.',lead:'Lead it there. No gallop with a rope.',there:'Stop beside them',
 notMine:['That is not mine.','No, mine is at home.','A lovely horse, but not mine.'],wait:'It will find its way home.',
};
