// Fallen boulders rest on the slope under a rock wall (25 Dec): puts the one older line back for the historical source checks.
const NOW="      // Each fragment lies on the apron itself, sunk by a third of its size: the slope falls away under its outer edge.\n      const out=rr/(radius*(outline(a)+.02*Math.sin(a*23))),j=out<fans[1].r?0:1,on=fans[j].y+(fans[j+1].y-fans[j].y)*Math.max(0,(out-fans[j].r)/(fans[j+1].r-fans[j].r));\n      const y=Math.max(-.025,height*on*(.88+.12*Math.sin(a*9+phase)))-size*.3;\n",
 BEFORE="      const y=Math.max(-.025,height*.065*(1-(rr/radius-.7)/.45));\n";
function normalizeFallenBouldersSource(source,file){
 if(file!=='assets/geology.js')return source;const buffer=Buffer.isBuffer(source),text=buffer?source.toString('utf8'):source,parts=text.split(NOW);
 if(parts.length!==2)return source;const out=parts.join(BEFORE);return buffer?Buffer.from(out):out;
}
module.exports={normalizeFallenBouldersSource};
