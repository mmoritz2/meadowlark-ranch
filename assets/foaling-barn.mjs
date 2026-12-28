/* The page of Marta's foaling barn: father and mother with their pictures, what their foal can grow into, and what it costs.
 * Only the look lives here; the rules, the prices and every button's work are in assets/features/breeding.js. */
const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const hex=c=>/^#[\da-f]{3,8}$/i.test(c||'')?c:'#8a5a2b';

/* no rule here may name a plain `i`: the signs for coins and gems are <i class="noe"> */
export const BARN_CSS=`
.fb{container:fb/inline-size;grid-column:1/-1;font-family:"Nun",Nunito,system-ui,sans-serif;color:#3c2c20}
.fb *{box-sizing:border-box}.fb-in{display:grid;gap:12px;grid-template-columns:1fr 1fr}.fb-in>*{min-width:0}
.fb-top,.fb-pots,.fb-pay,.fb-wide{grid-column:1/-1}
.fb-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:9px 14px;border-radius:14px;background:#f7efe0;font-size:13px}.fb-top b{font-weight:800}.fb-top>span:nth-of-type(2){margin-right:auto}
.fb-card{border-radius:18px;background:#fffaf0;box-shadow:0 1px 0 rgba(255,255,255,.8) inset,0 6px 22px rgba(44,26,12,.16);overflow:hidden}
.fb-horse{position:relative;display:flex;flex-direction:column;overflow:visible}.fb-horse>.fb-pic{border-radius:18px 18px 0 0;overflow:hidden}
.fb-pic{position:relative;aspect-ratio:4/3;background:linear-gradient(#dfe6e2,#efe9dc)}
.fb-pic .mk-thumb{position:absolute!important;inset:0;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:none!important;overflow:hidden}
.fb-pic .mk-thumb-img{position:absolute!important;inset:0;width:100%!important;height:100%!important;object-fit:cover!important;object-position:50% 40%!important;border-radius:0!important;transform:none!important}
.fb-role{position:absolute;left:10px;top:10px;padding:4px 11px;border-radius:99px;background:rgba(38,26,17,.78);color:#fbf2df;font-size:12px;font-weight:800;letter-spacing:.02em}
.fb-say{padding:10px 14px 13px;display:grid;gap:3px}.fb-name{font:400 23px/1.15 "Stix",Georgia,serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fb-breed{font-size:12.5px;color:#6d5844;font-weight:700}
.fb .fb-say select{width:100%;min-height:44px;margin-top:7px;padding:0 34px 0 13px;border-radius:12px;font-size:13px;text-overflow:ellipsis}
.fb-heart{position:absolute;z-index:2;right:-6px;top:0;transform:translate(50%,-50%);top:calc((100cqw - 12px)*.1875);width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:#fffaf0;box-shadow:0 4px 14px rgba(44,26,12,.28)}.fb-heart svg{width:24px;height:24px;fill:#c8564f}
.fb-foal{grid-column:1/-1;padding:14px 16px 15px;display:grid;gap:11px;align-content:start}.fb-foal h4{margin:0;font:400 23px/1.2 "Stix",Georgia,serif}.fb-foal h4 small{display:block;margin-top:2px;font:700 12.5px/1.4 "Nun",Nunito,system-ui,sans-serif;color:#6d5844}
.fb-kids{display:flex;gap:10px}.fb-kid{position:relative;flex:1 1 0;max-width:270px;border-radius:14px;overflow:hidden;background:#f1ead9}.fb-kid .fb-pic{aspect-ratio:16/10}.fb-kid b{display:block;padding:7px 11px 9px;font-size:13px;line-height:1.25}.fb-kid em{position:absolute;left:8px;top:8px;padding:3px 9px;border-radius:99px;background:#2f5d46;color:#fff;font:800 12px/1.35 "Nun",Nunito,system-ui,sans-serif}
.fb-stats{display:grid;gap:5px 16px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}.fb-stats>div{font-size:12.5px;font-weight:700;color:#5a4636}.fb-stats u{display:block;position:relative;height:7px;margin-top:3px;border-radius:9px;background:#e8dfcb;text-decoration:none;overflow:hidden}.fb-stats u>s{position:absolute;inset:0 auto 0 0;border-radius:9px;background:#7f9f6d;text-decoration:none}.fb-stats u>s:last-child{background:#4d7a55}
.fb-horse .fb-stats{display:none;grid-template-columns:1fr;gap:4px;margin-top:10px}.fb-kid.veiled .mk-thumb-img{filter:blur(11px) saturate(.75)}.fb-kid.veiled .fb-pic::after{content:'?';position:absolute;inset:0;display:grid;place-items:center;font:400 54px/1 "Stix",Georgia,serif;color:#fffaf0;text-shadow:0 2px 14px rgba(44,26,12,.65)}
.fb-lines{display:grid;gap:7px;font-size:13px;line-height:1.45}.fb-lines>div{display:flex;flex-wrap:wrap;gap:2px 8px;align-items:center}.fb-lines>div>span:first-child{font-weight:800;color:#6d5844}
.fb-coat{display:inline-flex;align-items:center;gap:6px;padding:2px 10px 2px 3px;border-radius:99px;background:#f1ead9}.fb-coat u{width:22px;height:22px;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 3px rgba(44,26,12,.35)}
.fb-pots{display:grid;gap:9px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}.fb .fb-pot{position:relative;display:grid;grid-template-columns:auto 1fr;gap:1px 9px;align-items:center;padding:9px 12px;border-radius:14px;background:#fffaf0;font-size:13px;color:#3c2c20;cursor:pointer;min-height:52px}
.fb-pot input{width:20px;height:20px;margin:0;accent-color:#2f5d46}.fb-pot b{font-weight:800}.fb-pot small{grid-column:2;font-size:11.5px;line-height:1.35;color:#6d5844}.fb-pot.none{background:#ece3d0;cursor:default}.fb-pot.none input{visibility:hidden}.fb-pot.on{box-shadow:0 0 0 2px #2f5d46}
.fb-pay{display:flex;flex-wrap:wrap;gap:9px;align-items:center;padding:13px 16px}.fb-pay>span{flex:1 1 210px;font-size:13px;line-height:1.4;color:#5a4636}.fb-pay>span b{display:block;font:400 20px/1.2 "Stix",Georgia,serif;color:#3c2c20}
.fb .fb-pay button{min-height:48px;padding:0 20px;border-radius:14px;font-weight:800;font-size:15px}.fb .fb-pay button.fb-yes{background:#2f5d46!important;color:#fff!important;border-color:transparent!important}
.fb-bar{height:12px;border-radius:9px;background:#e8dfcb;overflow:hidden;margin:9px 0 6px}.fb-bar u{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#c9973f,#e4bd67)}
.fb-trust{display:grid;gap:9px;grid-template-columns:repeat(auto-fill,minmax(225px,1fr))}.fb .fb-trust .mk-thumb-img{object-position:74% 40%!important}.fb-trust .fb-card{display:grid;grid-template-columns:92px 1fr;align-items:center}.fb-trust .fb-pic{aspect-ratio:auto;width:92px;height:100%;min-height:96px}.fb-trust .fb-say{padding:9px 12px}.fb-trust .fb-name{font-size:18px}.fb-trust .fb-bar{height:8px;margin:5px 0 2px}
.fb-tell{grid-column:1/-1;padding:14px 16px;font-size:14px;line-height:1.5}.fb-tell b.fb-name{white-space:normal;display:block;margin-bottom:3px}
.fb-list{grid-column:1/-1;display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(clamp(150px,22cqw,240px),1fr))}.fb-recipe{display:flex;flex-direction:column}.fb-recipe .fb-pic{aspect-ratio:16/10}.fb-recipe .fb-say{flex:1;align-content:start}.fb-recipe .fb-name{font-size:19px;white-space:normal}.fb-recipe .fb-role{background:#2f5d46}
.fb-from{display:flex;flex-wrap:wrap;gap:7px;margin-top:6px;align-items:center}.fb-from .fb-pic{width:58px;flex:none;aspect-ratio:4/3;border-radius:9px;overflow:hidden}.fb-from .fb-pic.no{filter:grayscale(1) opacity(.5)}.fb-from>span{flex:1 1 90px;font-size:12px;line-height:1.35;font-weight:700;color:#5a4636}
.fb-stock{display:grid;grid-template-columns:auto 1fr auto;gap:2px 14px;align-items:center;padding:13px 16px}.fb-stock>svg{grid-row:1/3;width:34px;height:34px}.fb-pot b svg{width:20px;height:20px;vertical-align:-4px;margin-right:3px}.fb-stock b{font:400 20px/1.2 "Stix",Georgia,serif}.fb-stock small{grid-column:2;font-size:12.5px;line-height:1.4;color:#6d5844}.fb .fb-stock button{grid-column:3;grid-row:1/3;min-height:46px;padding:0 17px;border-radius:13px;font-weight:800}
@container fb (min-width:600px){.fb-in{grid-template-columns:1fr 1fr 1.35fr}.fb-foal{grid-column:auto}.fb-heart{top:calc((100cqw - 24px)*.112)}}
@container fb (min-width:600px) and (max-width:819px){.fb-foal{padding:11px 13px 12px;gap:8px}.fb-foal h4{font-size:20px}.fb-lines{gap:4px;font-size:12.5px}.fb-kid .fb-pic{aspect-ratio:2/1}.fb-heart{width:38px;height:38px}}
@container fb (min-width:820px){.fb-horse .fb-stats{display:grid}}
@container fb (max-width:460px){.fb-in{gap:9px}.fb-say{padding:8px 10px 10px}.fb-name{font-size:19px}.fb .fb-say select{padding-left:9px;font-size:12px}.fb-heart{width:38px;height:38px}.fb-kid b{font-size:12px}}
`;
/* a potion in its bottle, each in a colour of its own */
const JUICE={mirror:'#7fa9c9',hornbud:'#c79bd6',starlight:'#e6b84a',prestige:'#b5473f'};
export const bottle=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2.5h6v2h-1v4.4l4.9 8.3A2.9 2.9 0 0 1 16.4 21.5H7.6a2.9 2.9 0 0 1-2.5-4.3L10 8.9V4.5H9z" fill="#f4f7f5" stroke="#5a4636" stroke-width="1.3" stroke-linejoin="round"/><path d="M8.6 13.2h6.8l2.4 4.2a1.7 1.7 0 0 1-1.5 2.6H7.7a1.7 1.7 0 0 1-1.5-2.6z" fill="'+(JUICE[k]||'#7f9f6d')+'"/></svg>';
const HEART='<span class="fb-heart" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 20.5C5.6 15.9 2.6 12.4 2.6 8.7 2.6 5.9 4.8 3.8 7.4 3.8c1.8 0 3.5 1 4.6 2.7 1.1-1.7 2.8-2.7 4.6-2.7 2.6 0 4.8 2.1 4.8 4.9 0 3.7-3 7.2-9.4 11.8z"/></svg></span>';
export const page=inner=>'<div class="fb"><div class="fb-in">'+inner+'</div></div>';

const bars=list=>'<div class="fb-stats">'+list.map(([n,lo,hi])=>'<div>'+esc(n)+' '+lo+(hi==null?'':'–'+hi)+'<u><s style="width:'+(hi??lo)*10+'%"></s><s style="width:'+lo*10+'%"></s></u></div>').join('')+'</div>';
const kid=k=>'<div class="fb-kid'+(k.veiled?' veiled':'')+'"><div class="fb-pic">'+k.thumb+'</div>'+(k.pct<100?'<em>'+k.pct+'%</em>':'')+'<b>'+esc(k.name)+(k.egg?' 🥚':'')+'</b></div>';
export const kidsRow=kids=>'<div class="fb-kids">'+kids.map(kid).join('')+'</div>';
/* father or mother: {side:'a'|'b',role,name,breed,bond,thumb,options,stats:[[name,value]]} */
export const parentCard=p=>'<section class="fb-card fb-horse"><div class="fb-pic">'+p.thumb+'<span class="fb-role">'+p.role+'</span></div>'+(p.side==='a'?HEART:'')
 +'<div class="fb-say"><span class="fb-name">'+esc(p.name)+'</span><span class="fb-breed">'+esc(p.breed)+' · ❤️ '+Math.round(p.bond||0)+'</span>'
 +(p.options?'<select data-fxin="breed:pick:'+p.side+'" aria-label="'+esc(p.label||'Parent')+'">'+p.options+'</select>':'')+(p.stats?bars(p.stats):'')+'</div></section>';

/* what the foal can be: {title,kids:[{name,pct,thumb,egg}],stats:[[name,low]],lines:[[name,html]],coats:[{label,pct,body}]} */
export const foalCard=f=>'<section class="fb-card fb-foal" id="breedPreview"><h4>'+f.title+(f.note?'<small>'+f.note+'</small>':'')+'</h4>'
 +kidsRow(f.kids)+bars(f.stats.map(([n,lo])=>[n,lo,Math.min(10,lo+1)]))
 +'<div class="fb-lines">'+f.lines.map(([n,html])=>'<div><span>'+esc(n)+'</span>'+html+'</div>').join('')+'</div></section>';
export const coatChips=list=>list.map(c=>'<span class="fb-coat"><u style="background:linear-gradient(115deg,'+hex(c.body)+' 58%,'+hex(c.mane)+' 59%)"></u>'+esc(c.label)+' '+c.pct+'%</span>').join('');

/* a potion: {k,label,desc,n,on} */
export const potionTile=p=>'<label class="fb-pot'+(p.n?'':' none')+(p.on?' on':'')+'"><input type="checkbox" data-fxin="breed:pot:'+p.k+'" '+(p.on?'checked':'')+(p.n?'':' disabled')+'><b>'+bottle(p.k)+esc(p.label)+' ×'+p.n+'</b><small>'+esc(p.desc)+'</small></label>';

/* a horse that does not trust you enough yet: {name,breed,bond,need,thumb} */
export const trustCard=h=>{const part=Math.max(0,Math.min(100,Math.round(100*(h.bond||0)/h.need)));
 return '<div class="fb-card"><div class="fb-pic">'+h.thumb+'</div><div class="fb-say"><span class="fb-name">'+esc(h.name)+'</span><span class="fb-breed">'+esc(h.breed)+'</span><div class="fb-bar"><u style="width:'+part+'%"></u></div><span class="fb-breed">'+(part>=100?'✅ ready':'❤️ '+Math.round(h.bond||0)+' of '+h.need)+'</span></div></div>';};

/* one magic foal of the recipe book: {name,have,stars,thumb,needs,chance,egg,parents:[{thumb,own}]} */
export const recipeCard=r=>'<div class="fb-card fb-recipe"><div class="fb-pic">'+r.thumb+(r.chance>=1?'':'<span class="fb-role">'+Math.round(r.chance*100)+'%</span>')+'</div><div class="fb-say"><b class="fb-name">'+(r.have?'✅ ':'')+esc(r.name)+'</b>'
 +'<span class="fb-breed">'+'⭐'.repeat(r.stars)+' '+esc(r.rarity)+(r.egg?' · 🥚 hatches from an egg':'')+'</span><div class="fb-from">'+r.parents.map(p=>'<div class="fb-pic'+(p.own?'':' no')+'">'+p.thumb+'</div>').join('')+'<span>'+r.needs+'</span></div></div></div>';
/* a bottle on Marta's shelf: {k,label,desc,n,button} */
export const stockRow=p=>'<div class="fb-card fb-wide fb-stock">'+bottle(p.k)+'<b>'+esc(p.label)+' ×'+p.n+'</b><small>'+esc(p.desc)+'</small>'+p.button+'</div>';
