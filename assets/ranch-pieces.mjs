/* The pictures of everything that can be placed at the ranch, all on one sheet (assets/ranch-pieces.webp), taken from the real pieces
   by tools/ranch-pieces/shoot.cjs, which writes the row below. A piece that is not on it shows its little sign instead. */
export const ROW=[/*row*//*end*/];
export const COLS=8,BUILD='1',ASPECT=5/4;
const at=new Map(ROW.map((k,i)=>[k,i])),rows=Math.max(1,Math.ceil(ROW.length/COLS));
/** The place of a picture on the sheet as CSS, or '' when there is none. */
export function pictureOf(key){const i=at.get(key);if(i===undefined)return '';const x=i%COLS,y=Math.floor(i/COLS);return 'background-image:url(assets/ranch-pieces.webp?v='+BUILD+');background-size:'+COLS*100+'% '+rows*100+'%;background-position:'+(x*100/(COLS-1)).toFixed(3)+'% '+(rows>1?(y*100/(rows-1)).toFixed(3):0)+'%';}
/** One card on the shelf of the build panel. `c` is the row of the piece, `more` what is written under its name. */
export function pieceCard(key,c,{price,more='',placed=0,place=true}){const p=pictureOf(key);
 return '<div class="rbPiece'+(placed?' has':'')+'"><i class="rbPic'+(p?'':' none')+'"'+(p?' style="'+p+'"':'')+' aria-hidden="true">'+(p?'':c.emoji)+(placed?'<em>'+placed+' placed</em>':'')+'</i><b>'+c.label+'</b><span class="rbPrice">'+price+'</span>'+(more?'<span class="rbMore">'+more+'</span>':'')+(place?'<button class="rbPut" data-fx="ranch:place:'+key+'" aria-label="Place '+c.label+'">Place</button>':'<span class="rbNo">A present</span>')+'</div>';}
export const CSS=`
#buildPanel .rbShelf{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px;margin:8px 0 4px}
#buildPanel .rbPiece{display:flex;flex-direction:column;align-items:stretch;gap:2px;min-width:0;padding:7px 7px 9px;border-radius:14px;background:#fffaf0;border:1px solid #e1d6bd;text-align:center;color:#33241a}
#buildPanel .rbPiece.has{border-color:#b9cf98}
#buildPanel .rbPic{position:relative;display:grid;place-items:center;width:100%;aspect-ratio:5/4;border-radius:9px;background-color:#d9dfc4;background-repeat:no-repeat;font-style:normal;font-size:40px;overflow:hidden}
#buildPanel .rbPic em{position:absolute;left:6px;bottom:6px;padding:2px 8px;border-radius:9px;background:#fffaf0;color:#33502a;font:800 13px/1.35 Nunito,system-ui,sans-serif}
#buildPanel .rbPiece b{margin-top:4px;font-size:15.5px;line-height:1.2;font-weight:800}
#buildPanel .rbPiece span{font-size:14px;line-height:1.3;color:#5a4634;font-weight:600}#buildPanel .rbPiece .rbMore{font-size:13px;color:#75624d}
:root:root #buildPanel .rbPiece .rbPut.rbPut{margin:auto 0 0!important;width:100%!important;min-height:36px!important;border-radius:10px!important;font-size:15px!important;font-weight:800!important}
#buildPanel .rbNo{margin-top:auto}
body.touch #buildPanel .rbShelf{grid-template-columns:repeat(auto-fill,minmax(132px,1fr))}:root:root body.touch #buildPanel .rbPiece .rbPut.rbPut{min-height:44px!important}`;
