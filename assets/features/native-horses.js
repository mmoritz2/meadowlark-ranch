import {NATIVE_BREED_PROFILES} from '../native-breed-profiles.js?v=dragon-acting-1';

export const id='native-horses';
export const NATIVE_MODEL_CHOICES=Object.freeze({
 'bay-sporthorse-native':{body:'#805638',mane:'#241b18',description:'A brown sport horse, calm and willing. It looks good in western tack too.'},
 'white-western':{body:'#f0eee5',mane:'#e7ded1',description:'A white horse that loves to be ridden with western tack.'},
 'bay-western':{body:'#815638',mane:'#241b18',description:'A brown horse that loves to be ridden with western tack.'},
 'black-dragon-native':{body:'#24242a',mane:'#24242a',description:'A long black dragon. It shakes its neck and bows when it rests. It flies, hovers and breathes fire.'},
 'european-dragon':{body:'#665f52',mane:'#665f52',description:'A stone-grey dragon that sits up like a dog. It flies, hovers and breathes fire.'}
});

export function install(G){
 const H=G.horse,keys=Object.keys(NATIVE_MODEL_CHOICES);
 const esc=value=>String(value??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 for(const key of keys){
  const profile=NATIVE_BREED_PROFILES[key],choice=NATIVE_MODEL_CHOICES[key];
  const row=[key,profile.name,'Common',0,0,choice.body,choice.mane,{nativeModelChoice:true,src:'native-models'}];
  H.registerBreed(row);
 }
 H.sourceRule((context,row)=>keys.includes(row?.[0])?false:undefined);
 if(H.roster?.SRC_LABEL)H.roster.SRC_LABEL['native-models']='Free in the shop';
 const owned=(save,key)=>(save.horses||[]).some(h=>h.breed===key&&!h.foal);
 G.ui.shopTab({id:'native-models',label:'Free horses',pos:1,render(save){
  return '<p>These cost nothing. Take one, or all of them.</p>'+keys.map(key=>{
   const profile=NATIVE_BREED_PROFILES[key],choice=NATIVE_MODEL_CHOICES[key];
   return '<div class="evrow" data-native-choice="'+key+'"><b>'+esc(profile.name)+'</b><span>'+esc(choice.description)+' <a href="breeds.html?horse='+key+'&amp;v=horse-art-20261009b" target="_blank" rel="noopener">Look at it closely</a></span><button data-fx="native-horses:add:'+key+'"'+(owned(save,key)?' disabled':'')+'>'+(owned(save,key)?'In your stable':'Take it home · Free')+'</button></div>';
  }).join('')+'<p>You find them under My Horses. Choose Ride when you are ready.</p>';
 }});
 G.ui.action('native-horses',args=>{
  if(args[0]==='open'){G.ui.openShop('native-models');return;}
  const key=args[1];if(args[0]!=='add'||!NATIVE_MODEL_CHOICES[key])return;
  let added=false;
  G.save.sync(save=>{if(owned(save,key))return;H.grantHorse(save,key,{src:'native-models',name:NATIVE_BREED_PROFILES[key].name});added=true;});
  if(added){H.reloadHorses();G.toast(NATIVE_BREED_PROFILES[key].name+' is in your stable.');}
  G.ui.openShop('native-models');
 });
 G.ui.stableHeader(()=>'<div class="evrow"><b>New horses and dragons</b><span>'+keys.length+' that cost nothing</span><button data-fx="native-horses:open">Free horses</button></div>');
 G.ui.section('shopHorseRow',row=>keys.includes(row?.[0])?' · Free':'');
 G.on('state',state=>{state.nativeModels=keys.map(key=>({key,name:NATIVE_BREED_PROFILES[key].name,gaits:Object.keys(NATIVE_BREED_PROFILES[key].nativeGaits||{}),price:0}));});
}
