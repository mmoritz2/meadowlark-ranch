// A phone has no keys. Every sentence that names one is said another way as soon as the ranch is played with fingers.
const NAMED=/\((?:[A-Z]|or Space|Esc[^)]*)\)|\b[Pp]ress (?:E|M|T|Space)\b|W A S D|\bEsc\b|Hold B\b|\bT (?:to go back|back to)|\b[Cc]lick (?:the ground|a piece)/;
const SAY=[
 [/walk with W A S D, hold Shift to jog/g,'steer with the stick, push it all the way to jog'],
 [/Press E at ([^.!]+?) to ride again/g,'Tap “Ride $1” to ride again'],
 [/ and use Interact \(E\)/g,' and tap the button that appears'],
 [/Hold B \(or the Breathe button\)/g,'Hold the Breathe button'],
 [/🪽 Tap 🪽 Fly \(or Space\)/g,'🪽 Tap 🪽 Fly'],
 [/press Space or Jump/g,'tap Jump'],[/Press Space or Jump/g,'Tap Jump'],[/\bPress Space\b/g,'Tap Jump'],[/\bpress Space\b/g,'tap Jump'],
 [/T back to the saddle camera/g,'tap here to go back'],[/ — T to go back/g,' — drag to look around'],
 [/Press M for the map/g,'Tap the little map to see it all'],[/Press M\b/g,'Open the map'],[/press M\b/g,'open the map'],
 [/ — Esc to leave/g,' — tap Leave to stop'],[/ — Esc to stop/g,' — tap Leave to stop'],
 [/Press E to /g,'Tap to '],[/press E to /g,'tap to '],[/Press E\b/g,'Tap the button'],[/press E\b/g,'tap the button'],
 [/ \((?:[A-Z]|Esc[^)]*)\)/g,'']];
export const touched=()=>!!globalThis.document?.body?.classList.contains('touch');
export function touchWords(text,on=touched()){
 if(!on||typeof text!=='string'||!NAMED.test(text))return text;
 for(const [from,to] of SAY)text=text.replace(from,to);
 return text;
}
/* For places whose words are written by many hands: look again whenever something in them changes. */
export function watchWords(element){
 if(!element||typeof MutationObserver!=='function')return;
 const pass=()=>{if(!touched())return;const walk=document.createTreeWalker(element,4);for(let node;node=walk.nextNode();){const said=touchWords(node.nodeValue,true);if(said!==node.nodeValue)node.nodeValue=said;}};
 new MutationObserver(pass).observe(element,{childList:true,subtree:true,characterData:true});pass();
}
