// The one house nameplate: a dark saddle-leather tag with a pale edge and cream letters.
//
// It used to be a cream tag with brown letters. Over snow, a white wall or a bright cloud the tag had
// no edge, and as it faded with distance the letters went with it. Dark leather keeps its shape on
// anything pale, the cream letters keep theirs inside it, and at night it does not glow.
export const PLATE_INK={leather:'#2a1c12',edge:'#d8b98a',letters:'#fff8ea',shade:'#120a05'};
export function paintNamePlate(c,text,{x,y=12,width,height=104,radius=44,size,centre,baseline,ink=null}){
 c.fillStyle=PLATE_INK.leather;c.beginPath();c.roundRect(x,y,width,height,radius);c.fill();
 c.lineWidth=4;c.strokeStyle=ink?.edge||PLATE_INK.edge;c.beginPath();c.roundRect(x+6,y+6,width-12,height-12,radius-6);c.stroke();
 c.textAlign='center';c.lineJoin='round';c.lineWidth=Math.max(5,size*.16);c.strokeStyle=PLATE_INK.shade;c.strokeText(text,centre,baseline);
 c.fillStyle=ink?.ink||PLATE_INK.letters;c.fillText(text,centre,baseline);
}
