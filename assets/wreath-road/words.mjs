/* Every sentence of the feast in one place. Short, warm, and easy to read. */
export const WORDS={
 title:'The Wreath Road',
 hint:{title:'It is snowing in the valley!',lines:['Snow has covered the paths, and the wild herd cannot find the way down to the hay.','Hang little lights along the road, and they will follow them home.'],go:'Show me',later:'Later'},
 story:'Snow has covered the paths. High up in the hills the wild herd is hungry, and it cannot find the way down to our hay. Ride out in the evening and hang a wreath with a little lantern on every post. When the whole road shines, the herd will follow it home. In these days every gate along it stands open.',
 how:'Ride past a post at a trot and press the yellow button. You cannot miss anything: a post waits until you come.',
 rideOut:'Ride out',rideOn:'Ride on',rideBack:'Ride back along the lights',bringMe:'Take me to the next road',enough:'Enough for tonight',later:'Later',
 meetHerd:'Go home and watch',again:'See the herd come home again',newWinter:'Begin again with dark posts',
 stop:'Stop for tonight',
 back:{title:'Your lights are waiting',some:(name,n,of)=>name+': '+n+' of '+of+' posts are shining.',next:name=>name+' is still dark. It comes next.',none:'The wild herd is still up on the hill. Shall we light the way?',herd:'Every post is shining. Now the wild herd wants to come home.',again:'The snow is back, and your lights from last winter still shine.'},
 goodnight:'Good night. Your lights stay on. The wreath sledge at the ranch takes you back to the road.',here:'Now!',close:'Almost there',land:'Land beside the post',metres:n=>n+' m to the next post',
 roads:{home:'From the ranch to Cottonwood',barley:'From Cottonwood to Barleyfold',pines:'From the ranch up into the pines',peak:'From the pines up to Hollowpeak',falls:'From Hollowpeak to the falls'},
 done:{
  home:{title:'The Home Lane is shining!',lines:['Cottonwood can see your lights from every window.']},
  barley:{title:'The Barley Road is shining!',lines:['Now the hay sledge can find its way from Barleyfold to us.']},
  pines:{title:'The Dark Pines are not dark any more!',lines:['Hush. Did something snort up there between the trees?']},
  peak:{title:'The Climb is shining!',lines:['Your lights go all the way up to Hollowpeak now.']},
  falls:{title:'The whole road is shining!',lines:['That was the very last post. Listen, up on the hill. Hooves in the snow!']},
 },
 gifts:{wreath:'A gift: a little wreath for your horse’s neck.',lantern:'A gift: a lantern for your saddle. It really shines.',bell:'A gift: a brass bell for your stall door.'},
 giftNames:{wreath:'Neck wreath',lantern:'Saddle lantern',bell:'Stall bell'},wear:'Put on',rest:'Take off',tooBig:'This big dragon cannot wear them. Your horses can.',
 film:['Snow is falling. The road is waiting.','There! They have seen your lights.','They are coming home.'],skip:'Skip',
 home:{title:'The herd is home',lines:['They found the way because of you. Stay with them as long as you like.']},
 friend:'She knows who lit the road.',
 calendar:{title:'The Wreath Road',when:'21 December to 6 January',on:n=>n===1?'Today is the last day':n+' days to go',before:'Snow, little lanterns, and a wild herd that needs to find the way home. Every winter.',after:'Not finished? Your lights are still there next winter.',open:'Open',gifts:'My feast gifts',wait:'Begins again with the first snow, on 21 December.'},
 people:{
  wren:['Your grandmother always hung the first wreath by the north gate. She would like to see you do it.','Look at that road. I have not seen it shine like this for a long time.'],
  june:['I tied red ribbons on the wreaths. Well, on most of them. The snow took one.','You did it! I counted the lights twice from the arena.'],
  ada:['A wreath in the dark is worth ten letters. Ride past my window, will you?','I leave the curtains open now. Your lights are better than the lamp.'],
  otto:['The hay is dry and the sledge is loaded. I only need to see the road.','I drove down between your lights last night. Did not lose one straw.'],
  ilse:['Their tracks stop above the falls. They are close, but they do not dare to come down in the dark.','They stood by the first light all morning. Now they trust the road.'],
  cw_pim:['Is that one lit? And that one? Can I count them with you?','I counted all of them! Then I counted again because it was so nice.'],
  cw_rosa:['I have hot soup on the stove for everybody who rides out tonight.','People come out just to walk along your road. I am nearly out of soup.'],
  cw_ned:['Snow on the roofs, bread in the oven. Now only the lights are missing.','Best winter for years. That is your road, that is.'],
  bf_hanne:['We made the wreaths from our own hay. It still smells of summer.','They hung all night in the wind and not one came loose. Good knots!'],
  bf_kip:['I left some hay under the fence for the hares. They cannot read a road either.','The hares use your road too. I saw their tracks.'],
  bf_lotte:['If you see the herd, ride slowly. They have had a long winter.','I heard them come down. It sounded like soft drums.'],
  hp_bjorn:['Up here the snow comes to my belt. Down there somebody should light a road.','I looked down last night and saw a string of gold in the snow. That was you.'],
 },
};
/* The gifts a rider owns, each with its button: on the feast page, and all year on the small page after it. */
export function giftRows(rec,all,fits=true){
 const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),own=all.filter(g=>rec?.gifts?.[g]),on=g=>rec.wear?.[g]!==false;if(!own.length)return '';
 return '<div style="margin-top:10px">'+(!fits&&own.some(g=>g!=='bell'&&on(g))?'<p style="margin:0 12px 6px;opacity:.85">'+esc(WORDS.tooBig)+'</p>':'')+own.map(g=>'<div style="display:flex;align-items:center;gap:10px;justify-content:space-between;padding:8px 12px;border-radius:10px;margin:5px 0;background:#f3e4c2"><span>'+esc(WORDS.giftNames[g])+'</span><button data-fx="wreath:wear:'+g+'">'+(on(g)?WORDS.rest:WORDS.wear)+'</button></div>').join('')+'</div>';
}
