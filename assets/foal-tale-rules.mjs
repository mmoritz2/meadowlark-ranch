/* The rules of the tale: what comes after what, what is kept in the save, and how she comes into the stable at the
 * end. No drawing, no window, no luck, no clock. Whatever the player reached stays reached. */
export const TALE=Object.freeze([
 {ch:1,id:'reeds',title:'Something in the reeds',minutes:5,steps:['rook','print','feather','reeds','found','dawn'],line:'You found her before anybody else did.',release:'A'},
 {ch:2,id:'still',title:'Be still',minutes:5,steps:['sit','near1','near2','near3','hand','sleep'],line:'You did nothing at all, and she came.',release:'A'},
 {ch:3,id:'home',title:'The long way home',minutes:6,steps:['heron','washing','door','straw','notch1'],line:'No rope. She walked beside you.',release:'A'},
 {ch:4,id:'feathers',title:'First feathers',minutes:5,steps:['down','tickle','scarf','dawn','notch2'],line:'Under the grey down something shone.',release:'A'},
 {ch:5,id:'arms',title:'Arms like wings',minutes:6,steps:['run1','run2','run3'],line:'She thought you were a very strange bird.',release:'A'},
 {ch:6,id:'bale',title:'The jump from the bale',minutes:5,steps:['you','bale','catch','beat1','beat2','note'],line:'One small note, and she was more surprised than you.',release:'A'},
 {ch:7,id:'splash',title:'The big splash',minutes:5,steps:['jump','splash','over','dry','notch3'],line:'She forgot to be afraid.',release:'A'},
 {ch:8,id:'water',title:'Across the water',minutes:6,steps:['round','wind','across','answer'],line:'Her shadow ran over the lake, and did not touch her feet.',release:'A'},
 {ch:9,id:'rain',title:'The wind comes back',minutes:6,steps:['high','gone','search','sit','tell','wing'],line:'A wing opened over you.',release:'B'},
 {ch:10,id:'hill',title:'The white mare on the hill',minutes:7,steps:['follow','climb','mother','chalk','wait'],line:'It was always them.',release:'B'},
 {ch:11,id:'edge',title:'The edge',minutes:6,steps:['look','gallop','edge','tilt','letgo','feather'],line:'She looked back once.',release:'B'},
 {ch:12,id:'back',title:'The one who came back',minutes:9,steps:['hang','dawns','water','turn','coat','name','notch4','ride','home'],line:'You opened your arms. She opened her wings.',release:'B'}
].map(c=>Object.freeze({...c,steps:Object.freeze(c.steps)})));
export const CHAPTERS=TALE.length,DONE=CHAPTERS+1;
export const SCARVES=Object.freeze(['blue','red','yellow','green']),COATS=Object.freeze(['moon','rain','night']),FEARS=Object.freeze(['storm','fence','dark']);
export const NAME_MAX=14;
export const chapterOf=ch=>TALE[ch-1]||null;
const finite=Number.isFinite,obj=o=>o&&typeof o==='object'&&!Array.isArray(o),pick=(v,list)=>list.includes(v)?v:null;
const place=p=>obj(p)&&finite(p.x)&&finite(p.z)&&Math.hypot(p.x,p.z)<460?{x:+p.x.toFixed(2),z:+p.z.toFixed(2)}:null;
/** ch: the chapter she is in, 0 before it began, 13 when all is told. done: a time stamp, only for the card. */
export const emptyTale=()=>({v:1,opened:0,ch:0,step:'',body:1,scarf:null,fear:null,coat:null,name:'',horseId:null,notches:0,at:null,book:[],done:0,waits:0});
/* How grown she is at a place in the tale: she only changes over a night. */
export function bodyAt(ch,step=''){
 if(ch>12)return 4;const i=chapterOf(ch)?.steps.indexOf(step)??-1,s=n=>i>=chapterOf(ch).steps.indexOf(n);
 if(ch<4||ch===4&&!s('notch2'))return 1;if(ch<7||ch===7&&!s('notch3'))return 2;if(ch<12||!s('water'))return 3;return 4;
}
export function notchesAt(ch,step=''){
 if(ch>12)return 4;const i=chapterOf(ch)?.steps.indexOf(step)??-1,after=n=>i>chapterOf(ch).steps.indexOf(n);
 return [[3,'notch1'],[4,'notch2'],[7,'notch3'],[12,'notch4']].reduce((n,[c,s])=>n+(ch>c||ch===c&&after(s)?1:0),0);
}
/** Whatever is in the save becomes a tale that can be told. Never throws; a finished chapter is never lost; what this
 *  build does not know is left as it is. */
export function sanitizeTale(raw){
 const t=obj(raw)?raw:{},o=emptyTale(),n=(v,a,b,d)=>finite(v)?Math.max(a,Math.min(b,Math.floor(v))):d;
 const book=[...new Set((Array.isArray(t.book)?t.book:[]).filter(c=>Number.isInteger(c)&&c>=1&&c<=CHAPTERS))].sort((a,b)=>a-b);
 let ch=n(t.ch,0,DONE,0);const told=book.length?book.at(-1):0;ch=Math.max(ch,Math.min(DONE,told+(told?1:0)));
 if(t.done&&finite(t.done)&&t.done>0)ch=DONE;
 const steps=chapterOf(ch)?.steps,step=steps?(steps.includes(t.step)?t.step:steps[0]):'';
 for(let c=1;c<ch;c++)if(!book.includes(c))book.push(c);book.sort((a,b)=>a-b);
 return {...t,v:1,opened:n(t.opened,0,9e15,0),ch,step,body:bodyAt(ch,step),scarf:pick(t.scarf,SCARVES)||(ch>4||ch===4&&steps.indexOf(step)>2?'blue':null),fear:pick(t.fear,FEARS),coat:pick(t.coat,COATS),
  name:typeof t.name==='string'?cleanName(t.name):'',horseId:t.horseId??null,notches:notchesAt(ch,step),at:place(t.at),book,done:ch===DONE?n(t.done,1,9e15,1):0,waits:n(t.waits,0,99,0),...(typeof t.v==='number'&&t.v>1?{v:t.v}:{})};
}
export const cleanName=n=>String(n??'').replace(/[<>&"'`\\{}\u0000-\u001f\u007f]|\p{Extended_Pictographic}|\uFE0F|\u200D/gu,'').replace(/\s+/g,' ').trim().slice(0,NAME_MAX).trim();
/** May she be found yet? After the ride to the lake in the main story, after six kilometres, or in any older save. */
export function taleOpen(save,rows=[],idx=null){
 if(!save)return false;if(save.foalTale?.ch>0||save.foalTale?.opened>0)return true;
 const row=rows.findIndex(r=>r?.label==='Visit Loon Lake'),at=finite(idx)?idx:save.story?.idx||0;
 if(row>=0&&at>row)return true;if((save.stats?.dist||0)>=6000)return true;
 return !save.story?.era||save.story.era===2&&!!save.mig&&!save.mig['sq-prologue']&&!!save.mig['sq-init'];
}
export const lastPart=(built=CHAPTERS)=>built>=CHAPTERS?CHAPTERS:8;
export const taleBegin=(t,now=1)=>t.ch>0?t:sanitizeTale({...t,opened:t.opened||now,ch:1,step:TALE[0].steps[0]});
/** One step on, never back. The last step of a chapter leads into the next one. */
export function nextStep(t,now=1){
 const c=chapterOf(t.ch);if(!c)return t;const i=c.steps.indexOf(t.step);
 return i<c.steps.length-1?sanitizeTale({...t,step:c.steps[Math.max(0,i)+1],waits:0}):finishChapter(t,now);
}
export function finishChapter(t,now=1){
 const c=chapterOf(t.ch);if(!c)return t;const ch=t.ch+1;
 return sanitizeTale({...t,ch,step:chapterOf(ch)?.steps[0]||'',book:[...new Set([...(t.book||[]),c.ch])],waits:0,done:ch>CHAPTERS?now:0});
}
export const progress=t=>{const all=TALE.reduce((n,c)=>n+c.steps.length,0);let n=0;for(const c of TALE){if(c.ch<t.ch)n+=c.steps.length;else if(c.ch===t.ch)n+=Math.max(0,c.steps.indexOf(t.step));}return n/all;};
/** Her coat as the game's own horses wear it. */
const TRAITS={moon:{colors:{body:'#f2f5fb',mane:'#dfe7f4'},mark:'none'},rain:{colors:{body:'#b9bec6',mane:'#787f8a'},mark:'dapple'},night:{colors:{body:'#2a2a3a',mane:'#14141c'},mark:'none'}};
export const coatTraits=id=>TRAITS[id]||TRAITS.moon;
/** She comes into the stable, once. `save` is changed in place, horse and note in one go; whoever writes it reads it
 *  back. Asked again it only finds her. Nothing is paid and nothing is drawn by lot. */
export function adoptTale(save,grant,choice={}){
 const t=save.foalTale=sanitizeTale(save.foalTale),horses=save.horses||(save.horses=[]);
 const mine=horses.find(h=>h&&t.horseId!=null&&h.id===t.horseId)||horses.find(h=>h?.taleFoal);
 if(mine){t.horseId=mine.id;return {horse:mine,already:true};}
 const coat=pick(choice.coat,COATS)||t.coat||'moon',name=cleanName(choice.name)||t.name||'Lark',look=coatTraits(coat);
 const horse=grant(save,'pegasus',{name,noName:true,silent:true,src:'tale',bond:80,colors:{...look.colors},preserveWildAppearance:true,
  stats:{speed:8,stamina:8,jump:8,accel:7,agility:8},extra:{taleFoal:true,sex:'f',scarf:t.scarf||null,mark:look.mark,mark2:null,traits:[],variant:null}});
 if(!horse)return {horse:null,already:false};
 t.horseId=horse.id;t.coat=coat;t.name=name;return {horse,already:false};
}
/** True when the save that was read back really has her. */
export const adopted=save=>{const t=save?.foalTale;return !!(t&&t.horseId!=null&&(save.horses||[]).some(h=>h.id===t.horseId&&h.taleFoal));};
