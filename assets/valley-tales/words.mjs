/* Every word of the valley tales. Short sentences that a child can read alone and that sound like the person who
   says them. A talk is a card: what is said, and what may be answered. A line in a scene is [who, words]. */
export const NAMES={bf_lotte:'Lotte',otto:'Farmer Otto',almanac:'Wick',june:'Auntie June',rook:'Old Rook'};
export const TITLE='Valley Tales';
export const ABOUT={
 gate:{title:'The gate that stays open',little:'Lotte in Barleyfold has a question about a gate.',where:'Barleyfold',
  steps:{'':'Talk to Lotte in Barleyfold.',shut:'Shut the north gate of Barleyfold.',hook:'Look for the lamp hook near the gate.',glass:'Look on the side of the gate that the hook points to.',lantern:'The glass lies under a tree. Look up.',hang:'Hang the lantern on the gate post.'},
  sign:{'':'Lotte',shut:'The north gate',hook:'Somewhere by the gate',glass:'Somewhere in the grass',lantern:'Somewhere near the tree',hang:'The gate post'},
  page:'The gate stands open. The lantern burns every night.'},
 letter:{title:'The letter June never sent',little:'Auntie June keeps a letter that never got there.',where:'Loon Lake',
  steps:{'':'Talk to Auntie June in the riding ring.',rook:'Ride past the jetty and see how Old Rook is.',tell:'Tell Auntie June what Rook said.',walk:'Walk with June to the jetty. Slowly!'},
  sign:{'':'Auntie June',rook:'Old Rook on the jetty',tell:'Auntie June',walk:'To the jetty, at a walk'},
  page:'There are two buckets on the jetty again. Both are for sitting on.'}
};
export const UI={go:'Go on',later:'Later',show:'Show me the way',rest:'Not now',again:'See it again',near:'Look around here',done:'told',reward:'For your ranch',keep:'Close',on:'under way',waits:'waits for you',
 metres:n=>n+' m',tab:'Valley Tales',intro:'Small stories about the people who live here. Every one of them changes something in the valley, and it stays that way.',
 all:'You know all the tales that have been told so far. More people are thinking about whether to tell you theirs.',ask:{gate:'What is the matter with the gate?',letter:'What have you got there?'}};

export const GATE={
 ask:['The north gate is open again. I shut it every evening, and every morning it is open.','Will you shut it for me? The bolt is so stiff.'],
 askYes:'I will shut it',askWho:'Who opens it?',
 wind:'I think it is the wind. But the wind cannot lift a bolt. … Will you shut it? Then we will see.',
 thanks:'If somebody comes, stay and look who it is! And then tell me.',
 shut:'Shut the gate (E)',
 light:['','Far out at the edge of the wood, a small light stops. Then it goes out.'],
 who:'Who shut my gate?',whoMe:'I did',whoLotte:'Lotte asked me to',
 meAnswer:'Good. People who say "I did" are rare. Stay a minute.',
 lotteAnswer:'Ha! So there are two of you now. She is right, you know. A gate should be shut. Only not this one.',
 why:'Why not this one?',
 old:'When I was as old as Lotte, I was out there one night with my pony. Snow up to the knee. The gate was shut, and the wind was louder than I was. I knocked until it got light.',
 oldAsk:'Were you angry?',
 sorry:'With whom? Nobody had done anything wrong. They were asleep. But I said to myself: when this farm is mine, nobody will ever knock at that gate.',
 open:'Open the gate again',
 lamp:'There used to be a lantern up there, so that you could see from the wood that it is open. The last storm took it, hook and all.',
 lampAsk:'I will look for it',
 dark:'Not now. In the dark you only find thistles. Come, there is soup, and hay enough for two horses.',
 morning:['','The next morning.'],
 seek:['otto','The storm came out of the wood. So look on this side of the wall.'],
 take:{hook:'Pick it up (E)',glass:'Look closer (E)',lantern:'Reach up (E)',lanternFoot:'Too high. From a saddle you could reach it.'},
 found:{hook:['','The lamp hook. The storm has bent it like a finger, and it points to the farm.'],
  glass:['','Old glass. The sun has found it before you did. The pieces lie in a row, and the row leads to the tree.'],
  lantern:['','There it hangs, high in the branches. Nobody on foot would ever have seen it.']},
 hints:{hook:'It must be lying near the posts. Iron does not fly far.',glass:'Follow the hook. It saw where the lamp went.',lantern:'My grandmother used to say: what the wind takes, it hangs up somewhere.',hang:'You found it! Well, up with it. My arms are not what they were.'},
 hintBye:'I will look',
 hang:'Hang up the lantern (E)',
 night:[['bf_lotte','One pane is missing.'],['otto','The light does not mind.']],
 come:['','And out there, at the edge of the wood, the small light starts to move.'],
 wick:[['almanac','An open gate! I have walked past here for nineteen years, and I always thought you were asleep.'],
  ['almanac','When a gate is shut, I put out my light. So that I do not wake anybody.'],
  ['otto','Nineteen years. … There is soup on the stove.']],
 lotte:[['bf_lotte','I will still look every evening whether it is shut.'],['bf_lotte','And if it is, I will open it.']],
 idle:{bf_lotte:'I looked last night. It was open. Wick had two plates of soup, and Uncle Otto told the one about the pony.',otto:'The lantern burns until morning. Costs me a candle a night. Cheapest thing I ever bought.'},
 lookLantern:'The lantern on Otto\u2019s gate'
};
export const LETTER={
 hail:'Talk to Old Rook (E)',
 ask:['Do you know what this is? A letter. It is thirty years old, and it has only ever been to the letterbox and back.'],
 who:'Who is it for?',
 rook:'For Rook. I bought his grey pony once, in a winter when he could not pay for the hay. Tinker, she was called. And then I sold her on. That is my trade, kiddo. But I never told him that I was sorry.',
 whyNot:'Why did you never send it?',
 drop:'You can never take a letter out again, once it has dropped.',
 take:'Shall I take it to him?',
 no:'No! … But you could ride past the jetty and see how he looks. Do not tell him that I asked.',
 will:'I will ride past',
 bucket:'June? Is she well? … I saw her this morning in her red jacket. You can see that jacket all the way from here.',
 cross:'Are you cross with her?',
 tinker:'Cross? With June? She sold Tinker to a family with three children. I went to look, once, over the hedge. They had plaited her tail.',
 whyNever:'Then why do you never talk?',
 shame:'I was ashamed, kiddo. A grown man who cannot feed his pony. So I went fishing. And then it was Thursday, and then it was thirty years.',
 two:'Why do you have two buckets?',
 seat:'One is for sitting on. … And the other one, too. Always was.',
 bye:'I have to go!',
 back:['Well? How does he look? No, do not say it. … Say it.'],
 notCross:'He is not cross',kept:'He has kept you a bucket',
 plaited:'And Tinker? … They plaited her tail? Oh. Oh, that is good. I have wondered about that for thirty years.',
 aBucket:'A bucket. … He has kept me a bucket.',
 come:'Will you come with me? But at a walk, please. If you trot, I shall turn round.',
 yes:'At a walk',
 way:['What does one say after thirty years?','Perhaps I will say that the weather is nice.','The weather is not even that nice.','Is my hair all right? Do not answer that.','There he sits. He has not changed his hat, either.'],
 fast:['Slower. My heart is trotting already.','Whoa, both of you. I said a walk.','Not so fast. I am still thinking.'],
 lost:['Kiddo? Do not leave me standing here.'],
 meet:[['rook','You are late.'],['june','Thirty years.'],['rook','They are just starting to bite.']],
 boat:[['rook','What was that?'],['june','Nothing. An old letter.']],
 end:['','And then nobody said anything for a long time. It was the good kind of quiet.'],
 idle:{june:'I am at the jetty in the evenings now. He talks to the fish and I talk to him. One of us always answers.',rook:'She talks the whole time. The fish have never bitten so well.'},
 look:'Two buckets'
};
/** How long a line stays when nobody touches anything: long enough to be read aloud. */
export const readTime=s=>Math.max(2.8,1.7+String(s).length*.078);
