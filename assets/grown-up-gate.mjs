/* The grown-up check in front of every real-money button.
   One question a grown-up can answer and most children cannot, asked every single time: nothing is
   remembered, there is no "don't ask again", and "Not now" is always the easy way out. It says exactly
   what is being bought and for how much before anything opens. Used by the web store today; the iPhone
   app can put the same check in front of Apple's own purchase sheet. */
const pick=(lo,hi,random)=>lo+Math.floor(random()*(hi-lo+1));
export function grownUpQuestion(random=Math.random){const a=pick(12,19,random),b=pick(6,9,random);return{text:'What is '+a+' × '+b+'?',answer:a*b};}
export const grownUpAnswerOK=(question,value)=>/^\s*\d{1,4}\s*$/.test(String(value))&&Number(value)===question.answer;
/* product: {name, price:'$3.99', contents:['…']}; resolves true only after a right answer */
export function askGrownUp(product,{document:doc=globalThis.document,random=Math.random}={}){
 return new Promise(resolve=>{
  if(!doc||!doc.body||doc.getElementById('grown-up-gate')){resolve(false);return;}
  const el=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
  const back=doc.activeElement,d=el('dialog');d.id='grown-up-gate';d.setAttribute('aria-labelledby','gate-title');d.setAttribute('aria-describedby','gate-what');
  const form=el('form');form.method='dialog';form.noValidate=true;const title=el('h2','This part is for a grown-up');title.id='gate-title';
  const what=el('p',product.name+' costs '+product.price+' in real money.');what.id='gate-what';form.append(title,what);
  if(product.contents&&product.contents.length){const list=el('ul');for(const c of product.contents)list.append(el('li',c));form.append(list);}
  let q=grownUpQuestion(random),tries=0;const label=el('label',q.text+' '),input=el('input'),note=el('p','');input.type='text';input.inputMode='numeric';input.autocomplete='off';input.maxLength=4;input.id='gate-answer';input.style.minHeight='44px';input.style.fontSize='18px';label.htmlFor='gate-answer';note.setAttribute('role','status');
  const actions=el('div',undefined,'dialog-actions'),no=el('button','Not now','secondary'),yes=el('button','Continue');no.type='button';yes.type='submit';for(const b of[no,yes])b.style.minHeight='44px';actions.append(no,yes);form.append(label,input,note,actions);d.append(form);
  let done=false;const finish=ok=>{if(done)return;done=true;if(d.open)d.close();d.remove();if(back&&back.isConnected&&back.focus)back.focus({preventScroll:true});resolve(ok);};
  no.addEventListener('click',()=>finish(false));d.addEventListener('cancel',e=>{e.preventDefault();finish(false);});
  form.addEventListener('submit',e=>{e.preventDefault();if(grownUpAnswerOK(q,input.value)){finish(true);return;}if(++tries>=3){finish(false);return;}q=grownUpQuestion(random);label.textContent=q.text+' ';input.value='';note.textContent='That is not it. Here is another one.';input.focus();});
  doc.body.append(d);d.showModal();input.focus();
 });
}
