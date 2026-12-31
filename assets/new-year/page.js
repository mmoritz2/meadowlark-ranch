/* "My year": what somebody did at the ranch, the horse that is closest to them, and one wish for the new year. Numbers and wishes: plan.mjs; what is kept: features/new-year.js. */
const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CSS=`
#yearPanel.se-fr>.ph{display:none!important}
#yearPanel .nyWrap{display:grid;grid-template-columns:minmax(250px,.9fr) minmax(0,1.5fr);gap:18px;align-items:start}
#yearPanel .nyBest{background:#fffaf0;border:1px solid #dcccae;border-radius:18px;overflow:hidden;box-shadow:0 2px 10px rgba(70,45,20,.12);text-align:center}
#yearPanel .nyPic{position:relative;aspect-ratio:1/1;display:grid;place-items:center;overflow:hidden;background:radial-gradient(circle at 50% 38%,#38456e,#1a2140 72%)}#yearPanel .nyPic>*{width:100%!important;height:100%!important;max-width:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;margin:0!important}#yearPanel .nyPic img{width:100%!important;height:100%!important;object-fit:cover;border-radius:0!important}
#yearPanel .nyPic::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 16% 20%,#ffd98a 0 1.6px,transparent 2.6px),radial-gradient(circle at 24% 12%,#ffb36b 0 1.3px,transparent 2.2px),radial-gradient(circle at 80% 16%,#a9d4ff 0 1.6px,transparent 2.6px),radial-gradient(circle at 88% 27%,#ffd98a 0 1.2px,transparent 2.1px),radial-gradient(circle at 70% 9%,#ffc0f0 0 1.2px,transparent 2px),radial-gradient(circle at 10% 34%,#a9d4ff 0 1.1px,transparent 2px)}
#yearPanel .nyBest b{display:block;margin:13px 12px 2px;font:700 23px/1.15 Georgia,"Iowan Old Style",serif;color:#33241a}#yearPanel .nyBest p{margin:0 14px 15px;font-size:15px;line-height:1.4;color:#5a4634}
#yearPanel h3{margin:0 0 11px;font:700 24px/1.15 Georgia,"Iowan Old Style",serif;color:#33241a}
#yearPanel .nySo{margin-bottom:14px}#yearPanel .nyFacts{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:10px;margin:0;padding:0;list-style:none}
#yearPanel .nyFacts li{background:#f8eed6;border:1px solid #e0d0b2;border-radius:15px;padding:12px 10px 11px;text-align:center}#yearPanel .nyFacts b{display:block;font:700 29px/1.05 Georgia,"Iowan Old Style",serif;color:#8a4a1e}#yearPanel .nyFacts span{display:block;margin-top:4px;font-size:14px;line-height:1.25;color:#5a4634}
#yearPanel .nyWish{background:#fffaf0;border:1px solid #dcccae;border-radius:18px;padding:16px 18px 18px}#yearPanel .nyWish p{margin:0 0 12px;font-size:15px;line-height:1.45;color:#5a4634}
#yearPanel .nyPick{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:9px}
:root:root #yearPanel .nyPick.nyPick button.nyOwn{min-height:48px!important;padding:9px 14px!important;border-radius:14px!important;border:1px solid #d5bf96!important;background:#f6e8c8!important;color:#33241a!important;font:700 15px/1.25 Nunito,system-ui,sans-serif!important;text-align:left!important;box-shadow:none!important}
:root:root #yearPanel .nyPick.nyPick button.nyOwn:hover{background:#ffe9ae!important}
#yearPanel .nyCount{margin-top:14px;padding:14px 16px 16px;border-radius:18px;background:linear-gradient(170deg,#2b3560,#1a2140);color:#fff3d4}#yearPanel .nyCount p{margin:0 0 11px;font-size:15px;line-height:1.4;color:#f4e6c6}#yearPanel .nyCount b{color:#ffe09a}
:root:root #yearPanel .nyCount .nyPick.nyPick button.nyOwn.nyGo{background:linear-gradient(180deg,#ffd98a,#f0b04a)!important;border-color:#ffe6b0!important;text-align:center!important;font-size:17px!important}
#yearPanel .nyBar{height:16px;border-radius:9px;background:#e6d8ba;overflow:hidden;margin:2px 0 8px}#yearPanel .nyBar i{display:block;height:100%;min-width:9px;border-radius:9px;background:linear-gradient(90deg,#d98a2c,#f4c25a)}
#yearPanel .nyGoal{font:700 20px/1.25 Georgia,"Iowan Old Style",serif!important;color:#33241a!important;margin:0 0 10px!important}
@media(max-width:700px){#yearPanel .nyWrap{grid-template-columns:minmax(0,1fr)}#yearPanel .nyPic{aspect-ratio:16/10}#yearPanel .nyPick{grid-template-columns:minmax(0,1fr)}}
@media(max-height:480px){#yearPanel .nyWrap{grid-template-columns:200px minmax(0,1fr);gap:12px}#yearPanel .nyFacts b{font-size:23px}#yearPanel .nyFacts li{padding:8px 6px}}
`;
export function createPage({G,Y,now}){
 let styled=false;const num=v=>v>=1000?String(v).replace(/\B(?=(\d{3})+$)/g,','):String(v);
 return {style(){if(styled)return;styled=true;const s=document.createElement('style');s.textContent=CSS;document.head.append(s);},
  render(){this.style();const d=now(),h=d.horse,url=h&&G.seHorses?.portrait?.(h.id),pic=h?(url?'<img src="'+esc(url)+'" alt="">':G.ui?.k?.thumb?.(h.breed,{size:300,alt:''})||''):'',w=d.wish&&Y.wish(d.wish.id);
   const best=h?'<div class="nyBest"><div class="nyPic">'+pic+'</div><b>'+esc(h.name)+'</b><p>No horse trusts you more. Trust '+Math.round(h.bond||0)+', level '+(h.level||1)+'.</p></div>':'';
   const facts='<ul class="nyFacts">'+d.facts.map(f=>'<li><b>'+num(f.value)+'</b><span>'+esc(f.text)+'</span></li>').join('')+'</ul>';
   const wish=w?'<p class="nyGoal">'+esc(w.text)+'</p><div class="nyBar"><i style="width:'+Math.max(2,Math.round(100*d.wish.have/d.wish.by))+'%"></i></div><p>'+num(d.wish.have)+' of '+num(d.wish.by)+' '+esc(w.unit)+'. When it is done, a letter with a present comes from Wick.</p><div class="nyPick"><button type="button" class="nyOwn" data-fx="year:other">Choose another wish</button></div>'
    :'<p>'+(d.done?'Wishes that came true: '+d.done+'. ':'')+'What do you wish for? Wick writes it into the almanac, and when it comes true there is a present. There is no hurry at all.</p><div class="nyPick">'+Y.WISHES.map(x=>'<button type="button" class="nyOwn" data-fx="year:wish:'+x.id+'">'+esc(x.text)+'</button>').join('')+'</div>';
   const count=d.runs?'<div class="nyCount"><p><b>Midnight is late.</b> You can count the new year in whenever you like, as often as you like.</p><div class="nyPick"><button type="button" class="nyOwn nyGo" data-fx="year:count">Count down now</button></div></div>':'';
   return '<div class="nyWrap"><div>'+best+count+'</div><div><div class="nyWish nySo"><h3>So far at Meadowlark</h3>'+facts+'</div><div class="nyWish"><h3>My wish for '+d.year+'</h3>'+wish+'</div></div></div>';}};
}
