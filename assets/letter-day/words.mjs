/* Every sentence of Letter Day in one place: the letters people wrote, what they say, what the page tells.
   Short, warm, easy to read. Nothing here is typed by a player and nothing is ever sent to anybody. */
export const WORDS={
 title:'Letter Day',
 when:'7 to 21 February',
 calendar:{on:n=>n===1?'Today is the last day':n+' days to go',text:'Once a year everybody in the Basin writes one kind letter. You ride them round, and one of them is for you.',open:'Open',early:'You can ride it on any other day too.'},
 hint:{title:'It is Letter Day!',lines:['Everybody has written one kind letter, and Ada’s post house is full to the roof.','Will you ride them round?'],go:'Show me',later:'Later'},
 story:'Once a year the people of the Basin write one kind letter. Not to ask for something. Only to say what they have wanted to say for a long time. For these days everybody has put a letterbox out by the road, and every box has its own picture.',
 how:'Look at the picture on the box. Take the letter with the same seal out of your bag and press the yellow button as you ride past. You cannot miss anything: a box waits until you come.',
 out:'Ride out',on:'Ride on',take:'Take me there',enough:'Enough for today',later:'Later',again:'Ride the letters round again',stop:'Stop for today',read:'Read the letters',close:'Close',
 back:{title:'The post bag is waiting',some:(n,of)=>n+' of '+of+' letters are in their boxes.',hand:who=>'There is still a letter for '+who+' in your bag.',bench:'One letter is left. It has no name on it, only a drawing.',next:road=>'The next letters go '+road+'.'},
 bye:'The bag hangs in the tack room. The letters wait for you.',
 sign:{post:'Post it!',near:'Which picture?',metres:n=>n+' m to the next box',land:'Land beside the box',hand:who=>'A letter for '+who,give:'Give the letter',bench:'Who sits by a lake?',lay:'Lay it on the bench',left:n=>n===1?'1 letter in the bag':n+' letters in the bag'},
 carried:(to,from)=>'For '+to+', from '+from,holding:key=>'The letter with the '+key,
 wrong:['Not mine! That is for the {held}.','The box hands it back. It wants the {box}.','Hop, back in the bag. Look at the seal again.'],
 roads:{home:'from the ranch to Cottonwood',barley:'from Cottonwood to Barleyfold',peak:'from the pines up to Hollowpeak',pines:'through the pines and home'},
 rounds:{home:'The Home Lane',barley:'The Barley Road',peak:'The Climb',pines:'The Dark Pines'},
 done:{
  home:{title:'Five letters, five boxes!',lines:['One more is in the bag. It is too thick for a box. It is for Ada herself.']},
  barley:{title:'The Barley Road has its post!',lines:['There is one left with a drawing of a hat on it. That can only be Farmer Otto.']},
  peak:{title:'Post for the mountains!',lines:['The last one is as thin as a snowflake. It is for Ilse.']},
  pines:{title:'Every box is full!',lines:['And there, at the bottom of the bag, is one empty sheet of paper. Ada must have put it in for you. Grandpa Wren never gets a letter.']},
 },
 clean:'Every letter was right the first time. Ada ties a blue ribbon round your bag.',
 people:{ada:'Ada',otto:'Farmer Otto',ilse:'Ilse',wren:'Grandpa Wren'},
 /* what they say when the letter is in their hands */
 hands:{
  ada:'For me? … Twenty-six years, and now somebody … No, no. I have something in my eye. It must be the wind.',
  otto:'Find her when she hides! Ha! She always hides in the same barrel. Do not tell her that I know.',
  ilse:'… I thought nobody saw that. Well. Tonight I will go round once more, and I will walk a little more loudly.',
 },
 /* the one letter a player writes: a sentence is picked, never typed */
 write:{title:'What do you want to write to Grandpa Wren?',from:'From: you',sign:'Your post rider',
  lines:['Thank you for every single morning.','You always know which horse needs a friend. Me too.','Your jokes about hay are the best in the valley.','I like it here. I wanted you to know.'],
  says:['Every single … Well, kiddo. Then I will be up early tomorrow as well.','That is because I have needed one myself. And then you came riding up.','I have a new one! What does a horse say when the hay is all gone? … Nothing. It looks at you.','Now you have made an old man very happy, and he has no hanky.'],
  bench:'You found the one with the bench on it, then. That letter is mine. I write it every year, and every year I take it out of the bag again. Would you ride it down to the lake for me? My knees, you know.'},
 benchDone:{title:'The letter lies on the bench',lines:['It is very quiet here. Only the water says something now and then.','Wait. There is another letter on the bench already. It has a hoof print on it, and your name.'],go:'Open it'},
 yours:{title:'For you',end:'You are the best post rider we have ever had. Come and have soup.'},
 bed:{title:'Letter Day is done',lines:['Twenty-eight letters. Twenty-eight people who will sleep well tonight. Twenty-nine, with you.']},
 gifts:{bag:'A gift from Ada: the red post bag. It is yours now.',box:'A gift from everybody: your own letterbox, by the ranch gate. Look inside whenever the flag is up!'},
 giftNames:{bag:'Red post bag',box:'Your letterbox'},wear:'Put on',rest:'Take off',putUp:'Put up',putAway:'Put away',tooBig:'This big dragon cannot carry the bag. Your horses can.',
 homeBox:{label:'Your letterbox (E)',empty:'Nothing today. Tomorrow the flag is up again.',treat:'An apple was in it, too.'},
 album:{title:'The letters',none:'The letters you have carried are kept here.',mine:'What you wrote to Grandpa Wren'},
};
/* The names of the pictures, as a child would call them. */
export const PICTURE={acorn:'acorn',fish:'fish',apple:'apple',heart:'heart',bell:'bell',wheat:'wheat',pumpkin:'pumpkin',bee:'bee',horseshoe:'horseshoe',corn:'corn',carrot:'carrot',mountain:'mountain',fox:'fox',cactus:'cactus',sun:'sun',soup:'soup bowl',badge:'sheriff’s badge',mushroom:'mushroom',star:'star',moon:'moon',hedgehog:'hedgehog',owl:'owl',goose:'goose',bench:'bench',hoof:'hoof print'};
/* to, from, text. The key is the picture on the box and on the seal. */
export const LETTERS={
 acorn:['Bram the Saddler','Mia','You mended Comet’s girth and said it was nothing. It was not nothing. He breathes better now, and I sit better. Also I ate one of your mints. That is the other thing I wanted to say.'],
 fish:['Old Rook','Nell','For forty years you have told me that the big one got away. I saw you let it go. I have never told anybody. I think more of you for that than for any fish.'],
 apple:['Posy','Hollis','We both sell fruit, and people think we must be cross with each other. I tell everybody that your strawberries are better than mine. Please never try my pears. Then you would have to be polite too.'],
 heart:['Auntie June','Old Ned','When my Clara was ill, you sang under her window in the rain. All five verses, and every one out of tune. She laughed so much that she was nearly well again. I never said thank you. Thank you.'],
 bell:['Theo','Auntie June','You asked me why nobody bids for a small pony. People look at the top of a horse first. You looked Pepper in the eye. Go on doing that. With people as well.'],
 wheat:['Hanne','Farmer Otto','Last summer somebody finished my last row in the dark, so that I could sleep. There was a scarf on the fence, so I know it was you. The scarf is washed. The row was very straight.'],
 pumpkin:['Lotte','Kip','You asked me if a pumpkin is lonely when it is the last one in the field. I went and looked. I have turned it round. Now it can see the farm.'],
 bee:['Nell','Tomas','Your honey came up the mountain and my cough went down it. The empty jar stands on my window. When the sun shines there is still a bit of summer in it.'],
 horseshoe:['Hesper','Marta','Do you remember the night with the little bay foal, when we both said we were not afraid? I was. I could only be brave because you held the lamp so still.'],
 corn:['Hollis','Rosa of the canyon','I always said that nothing grows here but prickles. Then your seeds came with the post. Three of them came up! I say good morning to them. Do not tell the Sheriff.'],
 carrot:['Kip','Theo','I heard that you are scared of the big jump. Pepper is scared of buckets. Every day we walk past one bucket, and then we have a carrot. You could start with a very small jump. And a carrot.'],
 mountain:['Bjørn','Sol','You have never seen the desert and I have never seen snow. So I am sending you a spoonful of sand. Please do not send anything back. It would only be water when it gets here.'],
 fox:['Tamsin','Bjørn','A fox walks behind you when you count the trails. Always twenty steps back. I did not tell you, because I thought you would turn round and then it would stop. It is still there.'],
 cactus:['Rosa of the canyon','Sheriff Bea','A sheriff has to look stern. That is hard work. So when I come to buy prickly pears on Thursdays, it is not really about the pears.'],
 sun:['Sol','Dusty','When I was lost in the dust storm, somebody banged on a pot all night long. Next day you said you had been cooking. Nobody cooks that badly. Thank you.'],
 soup:['Rosa of Cottonwood','Bo the Saddler','Every evening you put one more plate on the table, just in case. I have been “just in case” for three weeks now. Nobody has asked me why. That was the best part of the soup.'],
 badge:['Sheriff Bea','somebody in Barleyfold','The goat you locked up was let out by me. Two times. I am sorry. She only wanted to see the town. The goat says she is sorry as well, but I do not think it is true.'],
 mushroom:['Tomas','Pim','Your map to the good mushrooms was wrong. I walked for two hours and did not find one. I found a waterfall, a deer and a very good mood. Please draw me another map.'],
 star:['Wick the Almanac-Keeper','Posy','Your almanac said it would rain on my birthday. It rained. It also said: a good day for puddles. So I went out. It was my best birthday since I was six.'],
 moon:['Marta','Ada','At three in the morning there is one light in the valley, and it is yours. When I cannot sleep I look at it and think: good, somebody is awake who knows what to do.'],
 hedgehog:['Mia','Bram the Saddler','There is a hedgehog asleep in Comet’s old blanket, here in my shop. So the blanket is not mended yet. I tell people that good work takes time.'],
 owl:['Old Ned','Rosa of Cottonwood','You tell the same three stories every evening, and I know them by heart. Last week you were away, so I told them to the cat. It was not the same. Come for soup.'],
 goose:['the geese by the pond','Lotte','I am not afraid of you any more. That is not quite true yet. But I hope it will be true by the time you read this.'],
};
/* The letters given by hand. */
export const BY_HAND={
 home:['Ada','Grandpa Wren','You have brought us the post for twenty-six years, in snow and in high water. Everybody thanks you for their letters. But nobody has ever written you one. So here it is.'],
 barley:['Farmer Otto','Lotte','You always say you are only an old farmer. So I made a list of what you can do. Whistle. Bake. Mend a cart. Sleep standing up. Find me when I hide. It is a long list.'],
 peak:['Ilse','Tamsin','You read all the tracks and tell us who came by. Nobody reads yours, but I do. Every evening they go round every house, to see if the lamps are lit. We all sleep better because of your boots.'],
};
export const BENCH=['','Grandpa Wren','The lake is still here. So is the bench. I have not painted it, because you liked it like this. The kiddo is a good one. Rides like you, a bit too fast. The mares came back early this year. I wanted you to know.'];
/* The letter for the player: made of what was really done. Each line has somebody who says it. n is a true number. */
export const FOR_YOU=[
 {who:'Hesper',if:f=>f.horses>1,text:f=>'You have '+f.horses+' horses, and you know what every one of them is afraid of.'},
 {who:'Marta',if:f=>f.foals>0,text:f=>f.foals===1?'I still think of the morning when your foal stood up for the first time. You held your breath. So did I.':'You sat up with '+f.foals+' foals. You held your breath every time. So did I.'},
 {who:'Lotte',if:f=>!!f.pet,text:f=>f.pet+' came to our gate, and I was allowed to say hello. Best day of the week.'},
 {who:'Ilse',if:f=>f.wild>0,text:f=>'You came home with a wild horse beside you, and it was not even on a rope.'},
 {who:'Bjørn',if:f=>f.lights>=10,text:()=>'In winter I looked down and saw your lights on the road. I left my curtains open all night.'},
 {who:'Auntie June',if:f=>f.jumps>=20,text:f=>'I have counted your jumps from my tent. '+(f.jumps>=1000?'I stopped at a thousand.':f.jumps+'.')+' My favourite is the one where you laughed.'},
 {who:'Wick',if:f=>f.shoes>0,text:f=>f.shoes===1?'You found a lost horseshoe and did not keep the luck for yourself.':'You found '+f.shoes+' lost horseshoes. That is a lot of luck to give back.'},
 {who:'Otto',if:f=>f.built>=10,text:()=>'I rode past your ranch and stopped. I only wanted to look. It is a place where one wants to stop.'},
 {who:'Kip',if:()=>true,text:()=>'You always go slowly past our washing. Nobody else does that.'},
 {who:'Pim',if:()=>true,text:()=>'You wave. Even when you are late.'},
 {who:'Old Ned',if:()=>true,text:()=>'You listened to all three of my stories. Twice.'},
];
export const FOR_YOU_START='This letter took us a long time, because everybody wanted to write a bit of it.';
export const signedBy=horse=>horse+' cannot write. So '+horse+' stood on it.';
/* One kind line a day for the letterbox at home. */
export const NOTES=[
 ['Grandpa Wren','There is fresh straw in the stable. I did the corners too.'],['Mia','Comet looked over the wall for you this morning. I think he was looking for you, not for carrots. Maybe both.'],['Ada','No letter today, only this one, to say that there is no letter.'],
 ['Farmer Otto','If you find an apple in here, it fell in. By itself. From very high up.'],['Lotte','I can whistle now! You cannot hear it in a letter. It was very good.'],['Auntie June','A man asked me today who the best rider in the valley is. I pointed. You were not there, but I pointed.'],
 ['Pim','I painted a fence. If you lean on it today you will be green.'],['Nell','The bees flew out for the first time this year. They came back with yellow socks.'],['Bjørn','Snow here. Three hares went by. They send their greetings, I think.'],
 ['Old Rook','Did not catch anything. Very good day.'],['Theo','Pepper walked past TWO buckets.'],['Hesper','The old mare put her head on my shoulder and slept. I could not move for an hour. I did not mind.'],
 ['Marta','Everybody in the barn is well. I only wanted to write that down once.'],['Rosa of Cottonwood','It is pea soup today. The window is open so that you can smell it.'],['Kip','I jumped it. It was a very small one. I had a carrot.'],
 ['Tamsin','I counted eleven eagles today, or one eagle eleven times.'],['Ilse','I found a track that I do not know. That does not happen often. I am quite happy.'],['Sheriff Bea','Nothing to report. That is the best report there is.'],
 ['Posy','I kept the reddest strawberry for your horse. Then I ate it. I will keep the next one.'],['Hollis','One of my carrots has two legs. I called it Gustav and I cannot sell it.'],['Tomas','The moss is so soft up here that I sat down for a minute. It is evening now.'],
 ['Bram the Saddler','The hedgehog has moved out. It left the blanket nice and tidy.'],['Sol','There was a cloud today! It was small, but we all went out to look at it.'],['Dusty','I found my hat. It was on my head.'],
 ['Wick the Almanac-Keeper','The almanac says: a good day to do one thing slowly.'],['Old Ned','I have a fourth story now. Come soon, before I tell it to somebody else.'],['Hanne','The first green is showing in the wheat. You have to kneel down to see it.'],
 ['Rosa of the canyon','One of the three corn plants has a leaf as long as my hand. I measured it. Twice.'],
];
