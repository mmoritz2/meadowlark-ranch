/* Everything one rider can say to another.

   Nobody types here. A rider picks a sentence, and only its number travels: {ph:12}. The other side looks
   the number up in this same list. A number that is not in the list says nothing at all, so there is no way
   to send words of your own, and nothing to filter afterwards.

   A number belongs to one sentence for ever: riders with yesterday's game must still read the right one.
   To drop a sentence, take it out of its group and leave its number unused. */
export const PHRASE_GROUPS=[
 {id:'hello',label:'Hello',icon:'wave',phrases:[
  [1,'Hello!'],[2,'Nice to see you!'],[3,'Good morning!'],[4,'Good evening!'],[5,'What a lovely horse!'],[6,'Welcome to our club!'],[7,'I am back!']]},
 {id:'ride',label:'Riding',icon:'horse',phrases:[
  [10,'Shall we ride together?'],[11,'Follow me!'],[12,'I will follow you.'],[13,'Wait for me, please!'],[14,'Shall we race?'],[15,'Shall we ride a trail?'],[16,'Ready when you are!']]},
 {id:'praise',label:'Well done',icon:'rosette',phrases:[
  [20,'Well done!'],[21,'What a jump!'],[22,'So fast!'],[23,'That was close!'],[24,'Good try!'],[25,'Beautiful riding!'],[26,'You did it!']]},
 {id:'help',label:'Help',icon:'hand',phrases:[
  [30,'Can you help me, please?'],[31,'I can help you!'],[32,'I am lost.'],[33,'Look at the map!'],[34,'One moment, please.'],[35,'Yes, please!'],[36,'No, thank you.']]},
 {id:'feel',label:'Feelings',icon:'heart',phrases:[
  [40,'This is fun!'],[41,'I am so happy!'],[42,'I love my horse!'],[43,'Oh no!'],[44,'That was exciting!'],[45,'I am sorry!'],[46,'No problem!']]},
 {id:'bye',label:'Goodbye',icon:'moon',phrases:[
  [50,'Goodbye!'],[51,'See you soon!'],[52,'Thank you for riding with me!'],[53,'Thank you for your help!'],[54,'My horse needs a rest.'],[55,'I have to go now.'],[56,'Good night!']]},
];
/* The four quick signs. They stay the small pictures they always were; the feed says them in words. */
export const SIGNS=[[90,'👋','Wave','wave'],[91,'❤️','Heart','heart'],[92,'😂','Laugh','laugh'],[93,'🎉','Cheer','cheer']];

const TEXT=new Map();
for(const g of PHRASE_GROUPS)for(const [n,t] of g.phrases)TEXT.set(n,t);
for(const [n,t] of SIGNS)TEXT.set(n,t);
const NUMBER=new Map([...TEXT].map(([n,t])=>[t,n]));
export const phraseText=n=>Number.isInteger(n)?TEXT.get(n)||'':'';
export const phraseNumber=t=>NUMBER.get(String(t??''))||0;
export const PHRASE_COUNT=PHRASE_GROUPS.reduce((n,g)=>n+g.phrases.length,0);

/* What a club may pin on its board, and what a planned ride may be called. Same rule: chosen, never typed. */
export const NOTICES=[[1,'Welcome to our club! Happy riding.'],[2,'Shall we ride together this weekend?'],[3,'Let us fill the club basket this week.'],[4,'A club ride is planned. Come and join!'],
 [5,'Well done, everybody! What a week.'],[6,'Be kind to each other and to every horse.'],[7,'New riders are welcome here.'],[8,'Practice day: bring your favourite horse.'],[9,'Try the club rally this week!'],[10,'Thank you all for riding with us.']];
const NOTICE_TEXT=new Map(NOTICES),NOTICE_NUMBER=new Map(NOTICES.map(([n,t])=>[t,n]));
export const noticeText=n=>Number.isInteger(n)?NOTICE_TEXT.get(n)||'':'';
export const noticeNumber=t=>NOTICE_NUMBER.get(String(t??''))||0;
/* The line under a club's name. A sentence that everybody who joins can read, so it is chosen as well. */
export const MOTTOS=[[1,'We ride together.'],[2,'Kind to every horse.'],[3,'Nobody rides alone.'],[4,'Slow or fast, we wait for each other.'],[5,'Every trail is an adventure.'],
 [6,'Muddy boots, happy horses.'],[7,'We love a good gallop.'],[8,'Up before the birds.'],[9,'One more jump!'],[10,'Carrots for everybody.'],[11,'We help each other.'],[12,'Rain or shine, we ride.']];
const MOTTO_TEXT=new Map(MOTTOS),MOTTO_NUMBER=new Map(MOTTOS.map(([n,t])=>[t,n]));
export const mottoText=n=>Number.isInteger(n)?MOTTO_TEXT.get(n)||'':'';
export const mottoNumber=t=>MOTTO_NUMBER.get(String(t??''))||0;
export const RIDE_NAMES=['Trail ride','Club ride','Sunrise ride','Sunset ride','Weekend ride','Moonlight ride','Forest ride','Lake ride','Mountain ride','Picnic ride','Ride with friends','First ride together','Practice ride'];
export const RIDE_NOTES=['Everyone is welcome.','We ride slowly and wait for each other.','Bring your fastest horse!','Bring a carrot for your horse.','New riders are welcome.','We take photos on the way.'];
