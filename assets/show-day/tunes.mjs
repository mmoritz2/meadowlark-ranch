/* The six tunes of the show day, all of them our own. Each has three movements, one for every gait: in the walk and the trot
   two beats go with one stride, in the canter three. A tune is written in steps of its scale: 1 to 7, ' an octave higher,
   , an octave lower, - holds the note, . is silence; a bar is what stands between two lines. */
export const SCALES={major:[0,2,4,5,7,9,11],mixo:[0,2,4,5,7,9,10],dorian:[0,2,3,5,7,9,10],minor:[0,2,3,5,7,8,10]};
export const BEATS={walk:4,trot:4,canter:3},PER_STRIDE={walk:2,trot:2,canter:3};
export const TUNES={
 larkgate:{name:'Larkgate Morning',root:67,scale:'major',voice:'pluck',
  walk:['1 4 1 5 1 4 5 1',"5 3 5 1'|6 - 1' 6|5 3 1 3|2 - - 5,|3 5 1' 3'|4' - 1' 6|5 7 2' 7|1' - - -"],
  trot:['1 1 4 5 1 4 5 1',"1 3 5 3 1' 5 3 5|3 5 1' 5 3 - 1 -|4 6 1' 6 4 - 6 -|2 5 7 5 2 - 5 -|1 3 5 3 1' 5 3 5|6 1' 4' 1' 6 - 4 -|5 7 2' 7 5 4 3 2|1 - 5 - 1' - - -"],
  canter:['1 6 4 5 1 6 5 1',"5 1' 3'|3' - 1'|6 1' 4'|2' - 7|5 1' 3'|6' 5' 3'|2' 3' 2'|1' - -"]},
 kettle:{name:'Copper Kettle',root:62,scale:'mixo',voice:'reed',
  walk:['1 7 4 1 1 7 4 1',"1 - 3 5|4 - 2 -|4 6 1' 6|5 - 3 -|1' - 5 3|2 4 7 4|6 4 6 1'|1' - - -"],
  trot:['1 1 7 7 1 1 4 1',"5 - 5 6 5 3 1 3|5 - 1' - 5 - 3 -|4 - 4 5 4 2 7, 2|4 - 7 - 4 - 2 -|5 - 5 6 5 3 1 3|5 3 5 1' 3' - 1' -|6 1' 6 4 6 - 4 -|3 5 3 2 1 - - -"],
  canter:['1 4 7 1 1 4 7 1',"1 3 5|6 - 4|4 5 4|3 - 1|5 1' 5|6 1' 6|7 - 4|1' - -"]},
 snow:{name:'Snow on the Saddle',root:69,scale:'minor',voice:'bell',
  walk:['1 6 3 7 1 6 7 1',"1 - 5 3|6 - 3 1|3 5 7 5|4 - 2 -|1' - 5 3|6 1' 3' 1'|2' - 7 -|1' - - -"],
  trot:['1 1 6 7 1 3 7 1',"1 5 3 5 1' 5 3 5|1 5 3 5 1' - 5 -|6 3 1 3 6 - 3 -|7 4 2 4 7 - 4 -|1' 5 3 5 1' 2' 3' 1'|7 5 3 5 7 - 5 -|4' 2' 7 2' 4' 3' 2' 7|1' - 5 - 1 - - -"],
  canter:['1 3 6 7 1 3 7 1',"1 5 1'|7 - 5|6 1' 3'|2' - 7|1' 3' 5'|5' - 3'|4' 2' 7|1' - -"]},
 barley:{name:'Barleyfold Reel',root:65,scale:'major',voice:'reed',
  walk:['1 5 6 4 1 5 4 1',"3 - 5 1'|7 - 5 2|1 3 6 3|4 - 6 -|5 1' 3' 1'|2' - 7 5|6 1' 6 4|3 - 1 -"],
  trot:['1 5 1 5 1 4 5 1',"1' 5 3 5 1' 2' 3' 1'|2' 7 5 7 2' - 5 -|3' 1' 5 1' 3' 4' 5' 3'|2' 3' 2' 7 5 - - -|1' 5 3 5 1' 2' 3' 1'|4' 1' 6 1' 4' - 6 -|5 6 7 2' 5' 4' 3' 2'|1' - 3' - 1' - - -"],
  canter:['1 1 4 1 6 2 5 1',"1 3 5|1' - 5|6 1' 4'|3' - 1'|1' 3' 6'|4' - 2'|7 2' 5'|1' - -"]},
 coyote:{name:'Moon over Coyote',root:64,scale:'dorian',voice:'pluck',
  walk:['1 4 1 7 1 4 7 1',"5 - 3 1|4 - 6 1'|5 3 5 1'|7 - 4 2|1' - 3' 1'|6 4 6 1'|2' 7 4 7|1' - - -"],
  trot:['1 1 4 4 1 1 7 1',"1 - 3 4 5 - 3 -|5 - 1' 7 5 - 3 -|6 - 6 1' 6 - 4 -|4 5 6 5 4 - 1 -|1 - 3 4 5 - 1' -|3' 1' 5 1' 3' - 5 -|4' 2' 7 2' 4' 2' 7 4|5 3 1 3 1 - - -"],
  canter:['1 7 4 1 1 7 4 1',"1' 3' 5'|4' - 2'|1' 6 4|5 - 1'|3' 1' 5|7 2' 4'|6 1' 6|1' - -"]},
 parade:{name:'Hollowpeak Parade',root:60,scale:'major',voice:'brass',
  walk:['1 1 4 5 1 6 5 1',"1 1 3 5|1' - 5 -|4 4 6 1'|7 - 5 -|5 5 1' 3'|3' 1' 6 1'|2' 7 5 7|1' - 1' -"],
  trot:['1 4 1 5 1 4 5 1',"5 - 1' - 3' 2' 1' 5|6 - 1' - 4' 3' 1' 6|5 - 1' - 3' 4' 5' 3'|2' - 5 - 2' - - -|5 - 1' - 3' 2' 1' 5|6 1' 4' 1' 6' - 4' -|5' 4' 2' 7 5 7 2' 7|1' - 1' - 1' - - -"],
  canter:['1 5 6 4 1 4 5 1',"3' 1' 5|2' 7 5|1' 6 3|4 6 1'|3' - 5'|6' 4' 1'|2' 5' 7|1' - -"]},
};
export const KEYS=Object.keys(TUNES);
/** a step of the scale as a key of the piano */
export function note(t,step,octave=0){const S=SCALES[t.scale],i=((step-1)%7+7)%7;return t.root+S[i]+12*(octave+Math.floor((step-1)/7));}
/** [step, octave, beat, how many beats] of the voice in a bar, and the three notes under it */
export function bar(t,gait,n){
 const [chords,voice]=t[gait],C=chords.split(' ').map(Number),V=voice.split('|'),i=((n%V.length)+V.length)%V.length,slots=V[i].trim().split(/\s+/),len=BEATS[gait]/slots.length,out=[];
 slots.forEach((s,k)=>{if(s==='-'){if(out.length)out.at(-1)[3]+=len;return;}if(s==='.')return;const o=(s.match(/'/g)||[]).length-(s.match(/,/g)||[]).length;out.push([parseInt(s,10),o,k*len,len]);});
 return {chord:C[i%C.length],voice:out,bars:V.length};
}
export const triad=c=>[c,c+2,c+4];
export const hz=key=>440*2**((key-69)/12);
