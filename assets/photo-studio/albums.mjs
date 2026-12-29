/* Six albums with ten pictures each. Every picture asks for something the game can really see: what stands in the picture,
   how large, what it does, which way it looks, the hour, the weather and the place. No three.js and no game in here: look()
   gets a plain report of the picture (see report.js) and says yes or no.
   report: {see:[{kind,id,breed,name,x,y,tall,far,front,does,gait,air,fly,wet,mine,magic,wings,dragon,foal}], cam:{high,down,lens},
   day, elev, rain, snow, bow, stars, region, places:[ids in the picture], shape, look, frame, soft, foot, sun:{x,y}|null}
   x, y: the middle of the thing, −1 to 1; tall: its height as a share of the picture's; front: 1 looks into the lens, −1 away. */
const R=o=>o.see||[],of=(o,k)=>R(o).filter(s=>s.kind===k),mine=o=>R(o).find(s=>s.kind==='horse'&&s.mine)||null,horses=o=>R(o).filter(s=>s.kind==='horse'),
 any=(o,k,tall=.05)=>R(o).some(s=>(s.kind===k||s.id===k)&&s.tall>=tall),place=(o,id)=>(o.places||[]).includes(id),
 my=(o,f,tall=.12)=>{const h=mine(o);return !!h&&h.tall>=tall&&!!f(h);},low=o=>o.elev>-3&&o.elev<13,night=o=>o.elev<-6;
export const ALBUMS=Object.freeze([
 {id:'horse',name:'My horse',about:'Ten pictures of the one you love most.',tasks:[
  ['portrait','A portrait','Go close to the head. It fills half of the picture.',o=>my(o,h=>h.head>=.42&&h.front>-.2,.3)],
  ['look','Eye to eye','Your horse looks right at you.',o=>my(o,h=>h.front>.9,.35)],
  ['side','From the side','The whole horse, from its nose to its tail.',o=>my(o,h=>Math.abs(h.front)<.3&&h.whole&&h.tall>=.35&&!/rear|bow|graze/.test(h.does))],
  ['rear','Up on two legs','Catch your horse as it rises.',o=>my(o,h=>h.does==='rear')],
  ['bow','A bow','Catch your horse as it bows.',o=>my(o,h=>h.does==='bow')],
  ['around','What was that?','Your horse looks round at something you cannot see.',o=>my(o,h=>h.does==='look')],
  ['graze','Lunch','Your horse with its nose in the grass.',o=>my(o,h=>h.does==='graze')],
  ['gallop','Full gallop','As fast as it goes, and still in the picture.',o=>my(o,h=>h.gait==='gallop')],
  ['jump','In the air','All four hooves off the ground, over a fence or a log.',o=>my(o,h=>h.air>.25&&!h.fly)],
  ['two','You two','You on foot beside your horse, both from head to toe.',o=>o.foot&&my(o,h=>h.whole,.2)&&of(o,'rider').some(r=>r.whole)],
 ]},
 {id:'light',name:'Light and weather',about:'The same valley, ten times quite different.',tasks:[
  ['dawn','First light','Your horse while the sun comes up.',o=>low(o)&&o.day<.4&&my(o,()=>true)],
  ['golden','Golden hour','Your horse while the sun goes down.',o=>low(o)&&o.day>.6&&my(o,()=>true)],
  ['moon','Under the stars','Your horse by night, with the sky above it.',o=>night(o)&&o.stars&&my(o,h=>h.y<.3)],
  ['rain','Rain','Do not wait until it stops.',o=>o.rain&&my(o,()=>true,.1)],
  ['bow','A rainbow','It stands in the sky for a while after the rain.',o=>o.bow],
  ['snow','Snow','A horse in the white hills.',o=>o.snow&&horses(o).some(h=>h.tall>.1)],
  ['against','Against the sun','The low sun stands behind your horse.',o=>o.sun&&low(o)&&my(o,h=>Math.hypot(h.x-o.sun.x,h.y-o.sun.y)<.55,.2)],
  ['shadow','A long shadow','The low sun behind you, the shadow ahead.',o=>low(o)&&!o.sun&&o.cam.down>.12&&my(o,h=>h.tall<.6)],
  ['sea','From high above','Fly high, and look down on the valley.',o=>o.cam.high>30&&o.cam.down>.2],
  ['ink','Black and white','A picture without a colour.',o=>o.look==='noir'&&my(o,()=>true,.2)],
 ]},
 {id:'places',name:'Around the valley',about:'Ten places to bring home.',tasks:[
  ['lake','Loon Lake','The jetty and the water.',o=>place(o,'lake')],
  ['mill','The windmill','With its sails from tip to tip.',o=>place(o,'mill')],
  ['bridge','The river bridge','From the bank, not from the middle.',o=>place(o,'bridge')],
  ['village','Cottonwood Village','The houses with their red roofs.',o=>place(o,'village')],
  ['canyon','Coyote Canyon','Red rock as high as houses.',o=>place(o,'canyon')],
  ['falls','Hollowpeak Falls','Close enough to get wet.',o=>place(o,'falls')],
  ['white','The white horse','It gallops on a green hill, and is made of chalk.',o=>place(o,'chalk')],
  ['larkgate','Larkgate','The valley behind Willowmere.',o=>place(o,'larkgate')],
  ['balloon','The balloon','Striped, round, and as tall as a house.',o=>place(o,'balloon')],
  ['home','Home','Your barn, from far away.',o=>place(o,'barn')&&o.cam.far>45],
 ]},
 {id:'friends',name:'Friends',about:'Nobody rides alone.',tasks:[
  ['foal','A foal','They never stand still for long.',o=>horses(o).some(h=>h.foal&&h.tall>=.12)],
  ['pair','Two horses','Both of them, side by side.',o=>horses(o).filter(h=>h.tall>=.18).length>=2],
  ['five','Five at once','Five horses in one picture.',o=>horses(o).filter(h=>h.tall>=.05).length>=5],
  ['wild','Wild ones','A wild herd, and nobody runs away.',o=>horses(o).filter(h=>h.wild&&h.tall>=.06).length>=2],
  ['pet','A small friend','Your pet, as large as it can be.',o=>of(o,'pet').some(p=>p.tall>=.3)],
  ['petride','Three of us','You, your horse and your pet.',o=>any(o,'pet',.05)&&any(o,'rider',.1)&&my(o,()=>true)],
  ['wren','Grandpa Wren','He says he does not like pictures.',o=>any(o,'wren',.3)],
  ['june','Auntie June','She has put on her red jacket for it.',o=>any(o,'june',.3)],
  ['crowd','Company','Three people from the valley together.',o=>of(o,'person').filter(p=>p.tall>=.12).length>=3],
  ['ride','Somebody rides by','Another rider on another horse.',o=>of(o,'person').some(p=>p.rides&&p.tall>=.1)],
 ]},
 {id:'small',name:'Small things',about:'Go down on your knees for these.',tasks:[
  ['flower','A flower','So close that you could smell it.',o=>o.flower>=.12],
  ['hoof','Hooves','Only hooves and ground.',o=>o.cam.high<.8&&my(o,h=>h.tall>1.1&&h.y>.35,.6)],
  ['bunny','A rabbit','Slowly. Then slower than that.',o=>any(o,'bunny',.05)],
  ['deer','A deer','They come out when the light goes.',o=>any(o,'deer',.08)],
  ['duck','A duck','Swimming, of course.',o=>any(o,'duck',.05)],
  ['sheep','A sheep','It looks at you as if you were the sheep.',o=>any(o,'sheep',.1)],
  ['turtle','A turtle','You have all the time in the world.',o=>any(o,'turtle',.05)],
  ['bird','A blue bird','Look up.',o=>any(o,'bluebird',.012)],
  ['chicken','Three chickens','All three in one picture.',o=>R(o).filter(s=>s.id==='chicken'&&s.tall>=.04).length>=3],
  ['tack','Dressed up','Close to the saddle, so that one sees the stitches.',o=>o.saddle>=.5],
 ]},
 {id:'art',name:'Like a painter',about:'Same horse, new eyes.',tasks:[
  ['ant','Like an ant','The camera nearly lies on the ground, and the horse stands tall.',o=>o.cam.high<.6&&my(o,h=>h.tall>.45)],
  ['eagle','Like an eagle','Right from above.',o=>o.cam.down>.8&&my(o,()=>true,.05)],
  ['tiny','A small horse in a big world','Leave a lot of sky.',o=>my(o,h=>h.tall<.13&&h.y>.05,.03)&&o.cam.down<.1],
  ['third','Not in the middle','Your horse on one side, looking into the picture.',o=>my(o,h=>Math.abs(h.x)>.25&&Math.abs(h.x)<.72&&Math.sign(h.x)===-Math.sign(h.goes||0)&&h.whole,.2)],
  ['soft','A soft background','The horse is sharp, the world behind it a dream.',o=>o.soft>=.5&&my(o,()=>true,.4)],
  ['frame','In a frame','Choose one that suits your horse.',o=>!!o.frame&&my(o,()=>true,.2)],
  ['tall','A tall picture','Upright, for the wall beside the door.',o=>o.shape==='tall'&&my(o,h=>h.whole,.3)],
  ['wings','Wings','Open, from tip to tip.',o=>horses(o).some(h=>h.wings&&h.fly>1&&h.tall>=.12)],
  ['glow','Magic by night','A horse from a fairy tale, long after bedtime.',o=>night(o)&&horses(o).some(h=>h.magic&&h.tall>=.25)],
  ['together','Four in one line','Four horses, none hiding behind another.',o=>{let n=0,last=-9;for(const h of horses(o).filter(h=>h.tall>=.1).sort((a,b)=>a.x-b.x))if(h.x-last>.12){n++;last=h.x;}return n>=4;}],
 ]},
].map(a=>Object.freeze({...a,tasks:Object.freeze(a.tasks.map(([id,name,hint,look])=>Object.freeze({id:a.id+'_'+id,name,hint,look})))})));
export const TASKS=ALBUMS.flatMap(a=>a.tasks.map(t=>({...t,album:a.id})));
/** which open tasks a picture fulfils; at most `most`, the rarest first (albums further back are harder) */
export function finds(report,done={},most=3){return TASKS.filter(t=>{if(done[t.id])return false;try{return !!t.look(report);}catch(e){return false;}}).slice(0,most);}
/** every picture brings coins; a full half and a full album bring more */
export const PAY={task:60,half:{g:4},album:{g:10}};
export function progress(done={}){return ALBUMS.map(a=>({id:a.id,name:a.name,got:a.tasks.filter(t=>done[t.id]).length,of:a.tasks.length}));}
