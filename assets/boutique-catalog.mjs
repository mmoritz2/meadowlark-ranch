/* New arrivals: everything the boutique sells, in one shared data file.
   No code, no account data and no payment connection lives here, so the game, the web store and a
   future iPhone app can all read the same list. Prices are coins or gems EARNED IN PLAY.
   Nothing here has a real-money price, and no real-money product contains any of it.

   Every row: id, kind, cat (shelf), name, desc (one line), rarity, coins (a few also have a price in
   gems, [coins, gems]: the player picks which to pay, and nothing needs gems), pic (a photo of the
   real model), and `holiday:true` for the winter collection, which stays on sale all year.
   kind says how it is owned and used:
     decor     placed on the ranch, any number of times     save.decor[]
     building  built on a land plot                         save.land.b
     horse     worn by one horse at a time                  save.accInv / horse.acc[slot]
     outfit    a whole riding outfit in its own colours     save.boutique.own
     gear      hat covers, scarves, bags                    save.boutique.own / wear[slot]
     jumps     new fences for the riding arena              save.boutique.own / wear.jumps
     trail     what drifts behind you as you ride           save.boutique.own / wear.trail
     frame     printed round your photos                    save.boutique.own / wear.frame
     collar    worn by your pets                            save.boutique.own / wear.collar
   The arithmetic behind the prices is in docs/new-arrivals.md. */
const C=(id,kind,cat,name,desc,rarity,price,more={})=>Object.freeze({id,kind,cat,name,desc,rarity,...(Array.isArray(price)?{coins:price[0],gems:price[1]}:{coins:price}),pic:'assets/boutique/'+id+'.webp?v='+(/^bq_(back|fit|frame|trail)_/.test(id)?3:2),...more});
const H={holiday:true};
const tack=(leather,cloth,metal,accent,pattern,trim,ornament,profile)=>Object.freeze({leather,cloth,metal,accent,lining:'#e2d9c6',pattern,trim,ornament,profile,variant:0});
export const BOUTIQUE_CATS=Object.freeze([
 ['all','Everything'],['holiday','Winter holiday'],['horse','Horse wear'],['head','Hats & ears'],['neck','Neck & chest'],['legs','Legs'],['back','Bags & rugs'],['plaits','Mane & tail'],['rider','Rider'],['lights','Lanterns & lights'],['garden','Yard & garden'],
 ['buildings','Buildings'],['pets','Pets'],['jumps','Jump sets'],['magic','Magic trails'],['photo','Photo frames'],
].map(Object.freeze));
export const BOUTIQUE=Object.freeze([
 /* ---- lanterns and fairy lights ---- */
 C('bq_jar_lights','decor','lights','Jam-jar lights','Three glass jars of warm light on a weathered board.','Common',110,{r:.45}),
 C('bq_crook_lantern','decor','lights','Shepherd\'s-hook lantern','A forged iron hook with one old lantern swinging from it.','Common',120,{r:.3}),
 C('bq_path_lanterns','decor','lights','Path lanterns','Three low lanterns to line the way to the barn.','Common',180,{r:.5}),
 C('bq_oil_lamp','decor','lights','Old oil lamp','A brass oil lamp on an upturned crate.','Common',150,{r:.4}),
 C('bq_fairy_posts','decor','lights','Fairy-light posts','Two oak posts with a string of tiny bulbs between them.','Uncommon',260,{r:.35,len:4}),
 C('bq_paper_lanterns','decor','lights','Paper lantern string','Five round paper lanterns glowing on a line.','Uncommon',340,{r:.35,len:4}),
 C('bq_street_lamp','decor','lights','Stable-yard lamp','A tall iron lamp that lights the yard after sunset.','Uncommon',650,{r:.35}),
 C('bq_fairy_canopy','decor','lights','Fairy-light canopy','Four posts and a whole ceiling of little lights to ride under.','Rare',1200,{r:.4}),
 C('bq_rose_arch','decor','lights','Lit rose arch','Climbing roses and small lights over a wooden arch you can ride through.','Rare',900,{r:.5}),
 /* ---- yard and garden ---- */
 C('bq_gnome','decor','garden','Garden gnome','He keeps an eye on the vegetable patch.','Common',130,{r:.3}),
 C('bq_cat_statue','decor','garden','Stone cat','A sleepy stone cat for the doorstep.','Common',160,{r:.3}),
 C('bq_herb_pots','decor','garden','Herb pots','Clay pots of mint, thyme and lavender.','Common',140,{r:.5}),
 C('bq_mounting_block','decor','garden','Mounting block','Three solid oak steps for getting on a tall horse.','Common',150,{r:.6}),
 C('bq_painted_bench','decor','garden','Painted bench','A well-worn barn-red bench for watching the horses.','Common',190,{r:.7}),
 C('bq_bird_bath','decor','garden','Bird bath','A carved stone bowl, filled to the brim.','Uncommon',240,{r:.45}),
 C('bq_rocking_chair','decor','garden','Porch rocking chair','Somewhere to sit when the chores are done.','Uncommon',280,{r:.55}),
 C('bq_saddle_rack','decor','garden','Saddle rack','A saddle, a folded blanket and a coiled rope on an oak stand.','Uncommon',320,{r:.6}),
 C('bq_hay_feeder','decor','garden','Slatted hay feeder','An oak hay rack with a tin roof to keep it dry.','Uncommon',360,{r:.9}),
 C('bq_garden_set','decor','garden','Garden table and chairs','A small table and two chairs for lemonade in the sun.','Uncommon',520,{r:.9}),
 C('bq_fire_circle','decor','garden','Campfire circle','A stone fire pit with split-log seats and a real flicker.','Rare',780,{r:1.1}),
 C('bq_music_box','decor','garden','Music box','Six small tunes on a steel comb, and a little horse that turns to them.','Rare',740,{r:.4}),
 C('bq_porch_swing','decor','garden','Garden swing seat','A cushioned swing seat hung from an oak frame.','Rare',880,{r:1.0}),
 C('bq_fountain','decor','garden','Lion fountain','Water runs from a stone lion into a deep basin.','Epic',3200,{r:1.1}),
 C('bq_horse_statue','decor','garden','Grand horse statue','A tall bronze horse on a stone plinth. The one everybody saves for.','Legendary',9000,{r:.95}),
 /* ---- buildings: put them on a land plot in the Build panel ---- */
 C('bq_gazebo','building','buildings','Rose gazebo','An eight-sided summerhouse with a cedar roof and climbing roses.','Rare',2600,{pts:150}),
 C('bq_greenhouse','building','buildings','Glass greenhouse','White timber and glass, with benches of seedlings inside.','Epic',4200,{pts:240}),
 C('bq_windmill','building','buildings','Working windmill','A timber mill with sails that turn in the wind.','Epic',7500,{pts:420}),
 C('bq_treehouse','building','buildings','Lookout treehouse','A plank hideaway built round an old oak, with a rope ladder.','Legendary',9500,{pts:520}),
 C('bq_lodge','building','buildings','Winter lodge','A log cabin with a stone chimney, snow on the roof and lights in the windows.','Legendary',11000,{pts:600,...H}),
 /* ---- pets ---- */
 C('bq_pet_cushion','decor','pets','Pet cushion','A round, buttoned cushion with a hollow the right size.','Common',120,{r:.45,flat:true}),
 C('bq_pet_basket','decor','pets','Wicker pet basket','A woven basket with a soft wool liner.','Common',170,{r:.4}),
 C('bq_pet_tent','decor','pets','Canvas pet tent','A little striped tent with a rug inside.','Uncommon',420,{r:.6}),
 C('bq_pet_house','decor','pets','Pet house','A small timber house with a shingle roof and a bowl by the door.','Uncommon',480,{r:.75}),
 C('bq_collar_leather','collar','pets','Leather collar','Plain bridle leather with a brass tag.','Common',90,{make:'leather',col:'#6b4128',col2:'#c9a55c'}),
 C('bq_collar_bell','collar','pets','Bell collar','A red collar with one small round bell.','Common',120,{make:'bell',col:'#8f3733',col2:'#d3b063'}),
 C('bq_collar_tartan','collar','pets','Tartan bandana','A folded check bandana, tied at the back.','Common',140,{make:'bandana',fabric:'tartan',col:'#7d2f2f',col2:'#24402f'}),
 C('bq_collar_bow','collar','pets','Bow tie','A neat navy bow tie for best.','Common',150,{make:'bow',col:'#2d3b58',col2:'#e8dfca'}),
 C('bq_collar_daisy','collar','pets','Daisy chain','Fresh daisies threaded on a stem.','Uncommon',160,{make:'flowers',col:'#eee9dc',col2:'#d8ab42'}),
 C('bq_collar_star','collar','pets','Star tag collar','Dark leather with a polished silver star.','Uncommon',260,{make:'star',col:'#2f3037',col2:'#cfd5da'}),
 C('bq_collar_scarf','collar','pets','Winter pet scarf','A striped knitted scarf with a fringe.','Uncommon',180,{make:'scarf',fabric:'knitstripe',col:'#9c3a35',col2:'#efe6d3',...H}),
 /* ---- horse wear: blankets and sheets ---- */
 C('bq_rug_quilt','horse','horse','Quilted stable rug','Navy diamond quilting with cream binding.','Uncommon',480,{slot:'blanket',make:'rug',fabric:'quilt',col:'#2f4060',col2:'#e6dcc6'}),
 C('bq_rug_tartan','horse','horse','Highland tartan cooler','Brushed wool in green and navy check.','Uncommon',620,{slot:'blanket',make:'rug',fabric:'tartan',col:'#2c4a3a',col2:'#1f2c47'}),
 C('bq_rug_show','horse','horse','Cream show sheet','Light wool with gold piping and a tasselled cord.','Rare',780,{slot:'blanket',make:'rug',fabric:'wool',col:'#e9e0cd',col2:'#b8954e'}),
 C('bq_rug_patch','horse','horse','Patchwork quilt','Scraps of cotton stitched into one warm blanket.','Rare',900,{slot:'blanket',make:'rug',fabric:'patchwork',col:'#b9836a',col2:'#e9dfc9'}),
 C('bq_rug_stars','horse','horse','Night-sky rug','Midnight velvet embroidered with silver stars.','Epic',1800,{slot:'blanket',make:'rug',fabric:'stars',col:'#1f2745',col2:'#cdd3dc'}),
 C('bq_rug_holiday','horse','horse','Winter berry rug','Deep red wool with a knitted snowflake border.','Rare',760,{slot:'blanket',make:'rug',fabric:'snowflake',col:'#7e2a2c',col2:'#eee6d6',...H}),
 /* leg wraps */
 C('bq_polo_cream','horse','horse','Cream polo wraps','Soft fleece bandages for all four legs.','Common',180,{slot:'legs',make:'wraps',fabric:'fleece',col:'#e8dfcb',col2:'#cfc3aa'}),
 C('bq_polo_forest','horse','horse','Forest polo wraps','Fleece wraps in deep pine green.','Common',200,{slot:'legs',make:'wraps',fabric:'fleece',col:'#33513f',col2:'#24392d'}),
 C('bq_polo_berry','horse','horse','Berry polo wraps','Fleece wraps the colour of ripe raspberries.','Common',200,{slot:'legs',make:'wraps',fabric:'fleece',col:'#83384a',col2:'#602635'}),
 C('bq_polo_sky','horse','horse','Sky polo wraps','Fleece wraps in washed blue.','Common',200,{slot:'legs',make:'wraps',fabric:'fleece',col:'#6f8fa8',col2:'#55728a'}),
 C('bq_polo_candy','horse','horse','Candy-stripe wraps','Red and cream stripes, wound on a slant.','Uncommon',260,{slot:'legs',make:'wraps',fabric:'candy',col:'#a5383a',col2:'#f0e8da',...H}),
 /* manes */
 C('bq_mane_plaits','horse','horse','Ribbon plaits','Hanging plaits, each tied off with a satin bow.','Uncommon',320,{slot:'mane',make:'plaits',col:'#b9566f',col2:'#e9d9c4'}),
 C('bq_mane_buttons','horse','horse','Show buttons','A row of tight button braids along the crest.','Uncommon',380,{slot:'mane',make:'buttons',col:'#efe7d6'}),
 C('bq_mane_running','horse','horse','Running braid','One long braid that follows the curve of the neck.','Uncommon',420,{slot:'mane',make:'running',col:'#c9a55c'}),
 C('bq_mane_roses','horse','horse','Rosebud buttons','Button braids with a silk rosebud in every one.','Rare',520,{slot:'mane',make:'rosebuds',col:'#c98a90',col2:'#5b7350'}),
 C('bq_mane_garland','horse','horse','Wildflower garland','Meadow flowers and ivy woven along the mane.','Rare',640,{slot:'mane',make:'garland',col:'#d9b8c4',col2:'#e0c06a'}),
 C('bq_mane_holly','horse','horse','Holly plaits','Hanging plaits tied with red ribbon and holly.','Rare',480,{slot:'mane',make:'plaits',holly:true,col:'#8e2c30',col2:'#e8dcc3',...H}),
 C('bq_mane_waterfall','horse','horse','Waterfall braid','A slim braid along the crest, and the whole mane falling loose below it.','Uncommon',460,{slot:'mane',make:'waterfall',loose:true,col:'#e6c9cf'}),
 C('bq_mane_net','horse','horse','Pearl net','The mane drawn into little diamonds, with a pearl on every knot.','Rare',680,{slot:'mane',make:'net',up:true,col:'#f1e8da'}),
 C('bq_mane_beads','horse','horse','Beaded plaits','Long thin plaits that end in beads of turquoise, silver and wood.','Uncommon',420,{slot:'mane',make:'beads',up:true,col:'#3f9a98',cols:['#3f9a98','#cfd4da','#8a5432']}),
 C('bq_mane_rope','horse','horse','Pearl rope','Two thick strands twisted round each other, with pearls in the twists.','Rare',560,{slot:'mane',make:'rope',up:true,col:'#f1e8da',col2:'#c9a55c'}),
 C('bq_mane_loops','horse','horse','Looped plaits','Plaits folded back up to the crest, each with a small bow.','Uncommon',440,{slot:'mane',make:'loops',up:true,col:'#5d7fae'}),
 C('bq_mane_stars','horse','horse','Star pins','Gold and silver stars scattered through a loose mane.','Uncommon',380,{slot:'mane',make:'manepins',pin:'star',loose:true,col:'#e3b64c',cols:['#e3b64c','#dfe5ec']}),
 C('bq_mane_butterflies','horse','horse','Butterfly pins','Butterflies that have settled on the mane, and stay there at a gallop.','Rare',540,{slot:'mane',make:'manepins',pin:'butterfly',loose:true,col:'#4f86c6',cols:['#4f86c6','#d9862f','#8d6bb8'],cols2:['#25508c','#8f3f17','#4d3478']}),
 C('bq_mane_snowflakes','horse','horse','Snowflake pins','Six-armed flakes of polished silver that glitter in the sun.','Rare',520,{slot:'mane',make:'manepins',pin:'snow',loose:true,col:'#e6f1fa'}),
 C('bq_mane_pearls','horse','horse','Strewn pearls','More than thirty small pearls, strewn from ears to withers.','Rare',580,{slot:'mane',make:'manepins',pin:'pearl',loose:true,col:'#f5ede1'}),
 C('bq_mane_leaves','horse','horse','Autumn leaf pins','Beech leaves in rust, amber and gold, as if he had come through a wood.','Uncommon',360,{slot:'mane',make:'manepins',pin:'leaf',loose:true,col:'#b7532a',cols:['#b7532a','#d2912f','#96352a','#c7a53c'],cols2:['#7d2c1a','#9a5a1c','#5c1f1c','#8f6d22']}),
 C('bq_mane_blossoms','horse','horse','Cherry blossom pins','Pink blossoms from the first warm week of spring.','Uncommon',400,{slot:'mane',make:'manepins',pin:'blossom',loose:true,col:'#f3c6d2',col2:'#cf6484'}),
 /* tails */
 C('bq_tail_bow','horse','horse','Silk tail bow','A wide silk bow with long trailing ends.','Common',220,{slot:'tail',make:'bow',col:'#4d6386',col2:'#e9dfcb'}),
 C('bq_tail_plait','horse','horse','Plaited tail','Three strands plaited to the hock and tied with ribbon.','Uncommon',340,{slot:'tail',make:'tailplait',col:'#b9566f'}),
 C('bq_tail_flowers','horse','horse','Tail flowers','A spray of meadow flowers at the top of the tail.','Uncommon',460,{slot:'tail',make:'tailflowers',col:'#d9b8c4',col2:'#e0c06a'}),
 C('bq_tail_bells','horse','horse','Ribbon and bells','A red bow with three brass bells.','Uncommon',380,{slot:'tail',make:'bow',bells:true,col:'#8e2c30',col2:'#e8dcc3',...H}),
 C('bq_tail_fishtail','horse','horse','Fishtail plait','Many thin strands laid over each other like the scales of a fish.','Rare',520,{slot:'tail',make:'fishtail',up:true,col:'#7a9e8c'}),
 C('bq_tail_lace','horse','horse','Laced tail','Two satin ribbons laced crosswise down a loose tail.','Uncommon',340,{slot:'tail',make:'taillace',loose:true,col:'#a94c63'}),
 C('bq_tail_twins','horse','horse','Twin plaits','The tail parted into two plaits, a bow on each.','Uncommon',380,{slot:'tail',make:'twinplaits',up:true,col:'#5d7fae'}),
 C('bq_tail_rope','horse','horse','Pearl rope tail','A heavy twisted rope of tail hair set with pearls.','Rare',540,{slot:'tail',make:'tailrope',up:true,col:'#c9a55c',col2:'#f1e8da'}),
 C('bq_tail_stars','horse','horse','Tail stars','Gold and silver stars down the length of the tail.','Uncommon',300,{slot:'tail',make:'tailpins',pin:'star',loose:true,col:'#e3b64c',cols:['#e3b64c','#dfe5ec']}),
 C('bq_tail_butterflies','horse','horse','Tail butterflies','A few more butterflies, resting where the tail is fullest.','Rare',440,{slot:'tail',make:'tailpins',pin:'butterfly',loose:true,col:'#4f86c6',cols:['#4f86c6','#d9862f','#8d6bb8'],cols2:['#25508c','#8f3f17','#4d3478']}),
 C('bq_tail_snowflakes','horse','horse','Tail snowflakes','Silver flakes drifting down the tail.','Rare',420,{slot:'tail',make:'tailpins',pin:'snow',loose:true,col:'#e6f1fa'}),
 C('bq_tail_pearls','horse','horse','Tail pearls','Small pearls strewn from the dock downwards.','Rare',460,{slot:'tail',make:'tailpins',pin:'pearl',loose:true,col:'#f5ede1'}),
 C('bq_tail_leaves','horse','horse','Tail leaves','Rust and amber leaves caught in the tail.','Uncommon',280,{slot:'tail',make:'tailpins',pin:'leaf',loose:true,col:'#b7532a',cols:['#b7532a','#d2912f','#96352a','#c7a53c'],cols2:['#7d2c1a','#9a5a1c','#5c1f1c','#8f6d22']}),
 C('bq_tail_blossoms','horse','horse','Tail blossoms','Pink blossoms to match the ones in the mane.','Uncommon',320,{slot:'tail',make:'tailpins',pin:'blossom',loose:true,col:'#f3c6d2',col2:'#cf6484'}),
 /* neck and brow */
 C('bq_neck_roses','horse','horse','Winner\'s rose garland','A thick garland of roses, the kind laid over a champion.','Epic',1600,{slot:'neck',make:'rosegarland',col:'#97383f',col2:'#4d6845'}),
 C('bq_neck_bells','horse','horse','Jingle-bell collar','A wide leather strap of polished brass bells.','Rare',520,{slot:'neck',make:'bells',col:'#5b2f24',col2:'#d0ab5a',...H}),
 /* hats with room for the ears, and what sparkles between them */
 C('bq_hat_daisy','horse','horse','Daisy straw hat','Braided straw with two bound holes for the ears and a ring of daisies.','Uncommon',420,{slot:'brow',make:'hat',hat:'straw',col:'#d9b46a',col2:'#c49a50',col3:'#5d7fae',deco:'daisies'}),
 C('bq_hat_sunflower','horse','horse','Sunflower straw hat','A sun hat with one big sunflower tucked into the ribbon.','Uncommon',460,{slot:'brow',make:'hat',hat:'straw',col:'#e2c27e',col2:'#c49a50',col3:'#f2ead8',deco:'sunflower'}),
 C('bq_hat_cherry','horse','horse','Cherry picnic hat','Straw with a red checked ribbon and four shiny cherries.','Uncommon',460,{slot:'brow',make:'hat',hat:'straw',col:'#d9b46a',col2:'#c49a50',col3:'#b3202c',check:true,deco:'cherries'}),
 C('bq_hat_birthday','horse','horse','Birthday cone','A striped paper cone with a woolly pompom, for the best day of the year.','Common',160,{slot:'brow',make:'hat',hat:'cone',fabric:'paperstripe',col:'#d9728f',col2:'#fff4e0',top:'pom',band:'#f4efe4'}),
 C('bq_hat_moon','horse','horse','Stargazer hat','Midnight blue with gold stars, and a little bent at the tip.','Rare',900,{slot:'brow',make:'hat',hat:'cone',fabric:'stars',tile:.2,tall:.24,bend:.09,brim:true,col:'#2a2d5e',col2:'#e3c96a',band:'#c9a045'}),
 C('bq_hat_bobble','horse','horse','Red bobble hat','Warm red wool with a fluffy white rim, made for snowy mornings.','Uncommon',320,{slot:'brow',make:'hat',hat:'cone',fabric:'wool',tall:.20,bend:.10,col:'#a3282c',col2:'#7c1c20',band:'fur',top:'pom',...H}),
 C('bq_tiara_gold','horse','horse','Golden tiara','A fine gold arch set with blue stones and pearls.','Epic',1700,{slot:'brow',make:'tiara',col:'#d8b24a',col2:'#5f9fd8'}),
 C('bq_tiara_rose','horse','horse','Rose stone tiara','Silver points with stones the colour of rose hips.','Epic',1700,{slot:'brow',make:'tiara',col:'#d5dade',col2:'#c43d5e'}),
 /* crocheted bonnets for the ears */
 C('bq_bonnet_navy','horse','horse','Navy ear bonnet','Crocheted cotton with a cream cord, for a calm horse at a loud show.','Uncommon',340,{slot:'mask',make:'bonnet',col:'#26375c',col2:'#f0e8da'}),
 C('bq_bonnet_wine','horse','horse','Wine red ear bonnet','Deep red crochet, a gold cord and a drop of amber glass.','Rare',560,{slot:'mask',make:'bonnet',col:'#7a2433',col2:'#e3c070',gem:'#f2c25a'}),
 C('bq_bonnet_sage','horse','horse','Sage ear bonnet','Soft green cotton with a little tassel on the forehead.','Uncommon',340,{slot:'mask',make:'bonnet',col:'#7c9474',col2:'#f4efe0'}),
 C('bq_bonnet_lilac','horse','horse','Lilac ear bonnet','Pale lilac crochet with a violet stone.','Rare',540,{slot:'mask',make:'bonnet',col:'#b49ccb',col2:'#fbf6ff',gem:'#7a4fb0'}),
 C('bq_bonnet_berry','horse','horse','Winter berry bonnet','Red crochet with a snow white edge and tassel.','Uncommon',360,{slot:'mask',make:'bonnet',col:'#9c2b30',col2:'#fbf8f1',...H}),
 /* round the neck and over the chest */
 C('bq_bandana_red','horse','horse','Red bandana','A big printed cloth with a knot behind the shoulder.','Common',180,{slot:'neck',make:'bandana',fabric:'paisley',col:'#a3262b',col2:'#f7f1e6'}),
 C('bq_bandana_blue','horse','horse','Blue bandana','The same bold print in faded trail blue.','Common',180,{slot:'neck',make:'bandana',fabric:'paisley',col:'#2f5484',col2:'#f1f0ea'}),
 C('bq_bandana_dots','horse','horse','Pink dotted bandana','Pink cotton with little cream dots.','Common',180,{slot:'neck',make:'bandana',fabric:'dots',col:'#d8809a',col2:'#fff6ee'}),
 C('bq_bandana_check','horse','horse','Sunny checked bandana','Yellow and white checks that smell of lemonade.','Common',180,{slot:'neck',make:'bandana',fabric:'gingham',col:'#d79a22',col2:'#fffaf0'}),
 C('bq_muffler_forest','horse','horse','Forest horse scarf','A very long scarf in green and cream, with fringes.','Uncommon',360,{slot:'neck',make:'scarf',fabric:'knitstripe',col:'#2f5d4a',col2:'#efe5cf'}),
 C('bq_muffler_dusk','horse','horse','Dusk horse scarf','Plum and apricot stripes, knitted by the fire.','Uncommon',360,{slot:'neck',make:'scarf',fabric:'knitstripe',col:'#6a3f63',col2:'#e3a878'}),
 C('bq_muffler_candy','horse','horse','Candy cane horse scarf','Red and white stripes to match your own.','Uncommon',360,{slot:'neck',make:'scarf',fabric:'knitstripe',col:'#a5282d',col2:'#f7f1e6',...H}),
 C('bq_breast_heart','horse','horse','Silver heart breastplate','Chestnut leather with cream stitching and a silver heart.','Uncommon',460,{slot:'neck',make:'breast',col:'#6b3f24',col2:'#e9dfc9',metal:'#d5dade',deco:'heart'}),
 C('bq_breast_star','horse','horse','Star breastplate','Dark leather with a brass star on the chest.','Uncommon',460,{slot:'neck',make:'breast',col:'#2f221b',col2:'#b9a27c',metal:'#c9a045',metal2:'#f0e2b8'}),
 C('bq_breast_rope','horse','horse','Braided cotton collar','Thick braided cotton with tassels at the shoulders.','Rare',620,{slot:'neck',make:'breast',rope:true,col:'#e9dfc9',col2:'#7a4a2c',deco:'tassels'}),
 C('bq_breast_fringe','horse','horse','Fringed bead collar','Beads of turquoise and clay over a long leather fringe.','Rare',720,{slot:'neck',make:'breast',col:'#4a2c1c',col2:'#d9c7a2',col3:'#2f8f8c',metal:'#d5dade',deco:'beads',fringe:'#6b4429'}),
 /* legs and hooves */
 C('bq_socks_berry','horse','horse','Berry striped socks','Four knitted socks with turned-down tops.','Common',200,{slot:'legs',make:'socks',col:'#a5324a',col2:'#f4efe4'}),
 C('bq_socks_sky','horse','horse','Sky striped socks','Blue and cream stripes from the knee to the fetlock.','Common',200,{slot:'legs',make:'socks',col:'#4f7fa8',col2:'#f4efe4'}),
 C('bq_socks_pompom','horse','horse','Pompom socks','Pine green socks, each with a berry red pompom.','Uncommon',300,{slot:'legs',make:'socks',pom:'#b3262e',col:'#2e5a44',col2:'#f4efe4',deco:'pom',...H}),
 C('bq_boots_dark','horse','horse','Dark tendon boots','Smooth guards with a soft lining and three straps.','Uncommon',420,{slot:'legs',make:'tendonboots',col:'#26262b',col2:'#4a3020',col3:'#3a3a42'}),
 C('bq_boots_chestnut','horse','horse','Chestnut tendon boots','Warm brown guards lined with fleece.','Uncommon',420,{slot:'legs',make:'tendonboots',col:'#6b3f24',col2:'#3a2216',col3:'#8a5a34',metal:'#c9a045'}),
 C('bq_boots_white','horse','horse','White show boots','Snow white guards for the big ring.','Rare',560,{slot:'legs',make:'tendonboots',col:'#ece8de',col2:'#2c3a55',col3:'#ffffff',fleece:'#ffffff'}),
 C('bq_bells_rose','horse','horse','Rose bell boots','Pink cups over the hooves with a fluffy rim.','Common',240,{slot:'legs',make:'bellboots',col:'#c4536f',col2:'#f7f1ea'}),
 C('bq_bells_star','horse','horse','Starry bell boots','Night blue cups with three gold stars on each.','Uncommon',320,{slot:'legs',make:'bellboots',col:'#27345e',col2:'#e9e2d2',deco:'stars'}),
 C('bq_anklet_daisy','horse','horse','Daisy anklets','A ring of white and pink daisies above every hoof.','Uncommon',340,{slot:'legs',make:'anklets',col:'#fdf9f0',col2:'#f2a8bd'}),
 C('bq_anklet_rose','horse','horse','Rosebud anklets','Tiny roses in cream and apricot.','Uncommon',360,{slot:'legs',make:'anklets',flower:'rose',col:'#f1dcc4',col2:'#e2946c'}),
 C('bq_anklet_bells','horse','horse','Little bell anklets','Soft leather with nine brass bells to each leg.','Uncommon',340,{slot:'legs',make:'anklets',deco:'bells',col:'#5b2f24',col2:'#d0ab5a'}),
 /* behind the saddle */
 C('bq_bags_chestnut','horse','horse','Chestnut saddlebags','Two roomy leather bags with brass buckles.','Uncommon',520,{slot:'bags',make:'saddlebags',wide:true,col:'#6f4226',col2:'#432818',metal:'#c5a25a'}),
 C('bq_bags_trail','horse','horse','Long trail bags','Black bags with silver stars, and a bright blanket rolled on top.','Epic',1500,{slot:'bags',make:'saddlebags',wide:true,col:'#2b2320',col2:'#181412',metal:'#c9ccd0',deco:'star',roll:{fabric:'serape',col:'#a8432e',col2:'#e2c792'}}),
 C('bq_roll_tartan','horse','horse','Tartan bedroll','A wool blanket rolled up tight, for a night under the stars.','Uncommon',380,{slot:'bags',make:'bedroll',fabric:'tartan',col:'#2c4a3a',col2:'#1f2c47'}),
 C('bq_roll_canyon','horse','horse','Canyon bedroll','Bands of rust, turquoise and gold, held by two straps.','Uncommon',380,{slot:'bags',make:'bedroll',fabric:'serape',col:'#a8432e',col2:'#e2c792'}),
 C('bq_basket_flowers','horse','horse','Flower baskets','Two willow baskets heaped with meadow flowers.','Rare',880,{slot:'bags',make:'baskets',wide:true,col:'#b98a4e',fill:'flowers',cols:['#f2a8bd','#fdf9f0','#e7b93a','#c98a90','#9c86c9']}),
 C('bq_basket_orchard','horse','horse','Orchard baskets','Apples and carrots on a checked cloth. No nibbling!','Rare',820,{slot:'bags',make:'baskets',wide:true,col:'#a87a44',fill:'apples',cloth:'#b3262b'}),
 C('bq_brow_flowers','horse','horse','Flower crown','Small roses and leaves across the forehead.','Uncommon',360,{slot:'brow',make:'crown',col:'#e2c3c6',col2:'#dbb85e'}),
 /* ---- saddle pads and bridles: the look of the tack only. The saddle room's own piece stays on
    underneath with its bonus, and choosing another one there shows that one again. ---- */
 C('bq_pad_show','horse','horse','Cream show pad','Diamond-quilted cream with a fine navy edge.','Common',260,{slot:'pad',make:'tack',design:tack('#2f3a4c','#e4dcc8','#b9a273','#33466a','quilt','piping','none','square')}),
 C('bq_pad_forest','horse','horse','Forest quilted pad','Moss green quilting, double bound.','Common',280,{slot:'pad',make:'tack',design:tack('#3c3226','#566a4b','#a99a6c','#c8b88c','quilt','double','leaf','round')}),
 C('bq_pad_harvest','horse','horse','Harvest swallowtail pad','Warm wheat cloth cut to two long points.','Uncommon',380,{slot:'pad',make:'tack',design:tack('#5a3a24','#a87a44','#b8965a','#e2cd98','herringbone','braid','wheat','swallowtail')}),
 C('bq_pad_heather','horse','horse','Heather trail pad','Soft purple weave with thistle corners.','Uncommon',420,{slot:'pad',make:'tack',design:tack('#40343f','#83728f','#a8a08a','#cdbfd4','lattice','piping','thistle','shield')}),
 C('bq_pad_midnight','horse','horse','Midnight scalloped pad','Deep blue with stars and an old-gold edge.','Rare',680,{slot:'pad',make:'tack',design:tack('#1f2433','#2c3a5c','#c2a052','#d9c382','quilt','scallop','star','scallop')}),
 C('bq_pad_berry','horse','horse','Winter berry pad','Berry red wool with a snowflake in each corner.','Uncommon',420,{slot:'pad',make:'tack',design:tack('#3a2420','#83343a','#c8bda0','#e9e0cb','lattice','braid','snowflake','square'),...H}),
 C('bq_bridle_dark','horse','horse','Dark show bridle','Nearly black leather with quiet silver fittings.','Common',320,{slot:'bridle',make:'tack',design:tack('#2a2019','#d8cfba','#b5b2a8','#8b6f52','plain','piping','none','classic')}),
 C('bq_bridle_plaited','horse','horse','Plaited chestnut bridle','Warm chestnut leather, plaited by hand.','Uncommon',420,{slot:'bridle',make:'tack',design:tack('#7a4628','#d9c7a2','#b8975a','#c08a55','plain','braid','none','plaited')}),
 C('bq_bridle_rose','horse','horse','Rose browband bridle','A little rose worked into the browband.','Uncommon',480,{slot:'bridle',make:'tack',design:tack('#4c3026','#c99a9c','#c4a77c','#c98a90','scroll','piping','rose','browband')}),
 C('bq_bridle_crown','horse','horse','Gilded crown bridle','Dark leather under a small gold crown.','Epic',1500,{slot:'bridle',make:'tack',design:tack('#35231a','#d9c28a','#c9a045','#e0c77e','scroll','studded','laurel','crown')}),
 C('bq_bridle_frost','horse','horse','Frosted bridle','Slate leather with silver snowflakes.','Rare',620,{slot:'bridle',make:'tack',design:tack('#454d5a','#b9c8d2','#cfd6da','#dfe8ec','lattice','piping','snowflake','crescent'),...H}),
 C('bq_brow_antlers','horse','horse','Reindeer antlers','Soft felt antlers on a red band.','Uncommon',300,{slot:'brow',make:'antlers',col:'#8a6242',col2:'#8e2c30',...H}),
 /* ---- rider ---- */
 C('bq_fit_harvest','outfit','rider','Harvest field outfit','Orchard checks in wheat and rust, with brown boots.','Uncommon',480,{look:{outfit:'orchard',shirt:'#9c5a34',pants:'#5a4a36',boots:'#4a2f1e',helmet:'#4d3a2a'}}),
 C('bq_fit_mist','outfit','rider','Sea mist outfit','A soft mariner knit in sea greens and driftwood.','Uncommon',520,{look:{outfit:'mariner',shirt:'#6f9391',pants:'#b9ad98',boots:'#46382c',helmet:'#39504f'}}),
 C('bq_fit_forest','outfit','rider','Forest hacking outfit','Herringbone in deep moss for long rides under the trees.','Uncommon',560,{look:{outfit:'tweed',shirt:'#4c5a3e',pants:'#c7b997',boots:'#3d2a1c',helmet:'#2f3a2a'}}),
 C('bq_fit_rose','outfit','rider','Wild rose outfit','A floral blouse in dusty rose with cream breeches.','Rare',700,{look:{outfit:'floral',shirt:'#b86f7c',pants:'#ece2cf',boots:'#5a3526',helmet:'#5c3a41'}}),
 C('bq_fit_plum','outfit','rider','Royal plum outfit','A fitted jacket in deep plum with pale grey breeches.','Rare',1100,{look:{outfit:'show',shirt:'#4b2d4a',pants:'#d3cfc9',boots:'#1f1a1e',helmet:'#352136'}}),
 C('bq_fit_gala','outfit','rider','Midnight gala outfit','Black-blue dressage tailoring for the biggest shows.','Epic',2000,{look:{outfit:'dressage',shirt:'#171d30',pants:'#f0e9da',boots:'#14161c',helmet:'#141a2a'}}),
 C('bq_fit_berry','outfit','rider','Winter berry outfit','A Fair Isle sweater in berry red with warm brown boots.','Rare',640,{look:{outfit:'fairisle',shirt:'#7d2b30',pants:'#e4d8c2',boots:'#3f2a1c',helmet:'#4c2326'},...H}),
 C('bq_fit_snow','outfit','rider','First snow outfit','An alpine knit in snow white and frost blue.','Rare',900,{look:{outfit:'alpine',shirt:'#d9dfe2',pants:'#5b7186',boots:'#33404c',helmet:'#c9d2d8'},...H}),
 C('bq_cover_rose','gear','rider','Rosebud hat cover','A quilted silk cover for your riding hat, with a rose on the side.','Uncommon',220,{slot:'head',make:'cover',fabric:'quilt',col:'#a96a76',col2:'#e6d7c8',top:'rose'}),
 C('bq_cover_star','gear','rider','Starry hat cover','Midnight silk with silver stars and a silver pompom.','Uncommon',320,{slot:'head',make:'cover',fabric:'stars',col:'#1f2745',col2:'#cdd3dc',top:'pom'}),
 C('bq_cover_bobble','gear','rider','Bobble hat cover','A knitted winter cover with a big wool bobble.','Uncommon',260,{slot:'head',make:'cover',fabric:'snowflake',col:'#8a3032',col2:'#efe7d8',top:'bobble',...H}),
 C('bq_scarf_cream','gear','rider','Cream knitted scarf','Chunky ribbed wool with a fringe.','Common',160,{slot:'neck',make:'scarf',fabric:'knit',col:'#e4d9c4',col2:'#cdbfa5'}),
 C('bq_scarf_tartan','gear','rider','Highland scarf','Green and navy tartan to match the cooler.','Uncommon',240,{slot:'neck',make:'scarf',fabric:'tartan',col:'#2c4a3a',col2:'#1f2c47'}),
 C('bq_scarf_candy','gear','rider','Candy-stripe scarf','Red and cream stripes that stream out behind you.','Uncommon',220,{slot:'neck',make:'scarf',fabric:'knitstripe',col:'#9c3335',col2:'#f0e8da',...H}),
 C('bq_back_satchel','gear','rider','Explorer\'s satchel','A leather satchel with brass buckles, worn across the back.','Uncommon',380,{slot:'back',make:'satchel',col:'#7a4a2c',col2:'#c5a25a'}),
 C('bq_back_number','gear','rider','Show number','Your own competition number, tied on with ribbon.','Common',140,{slot:'back',make:'number',col:'#f3eee2',col2:'#2c2c32'}),
 C('bq_back_cape','gear','rider','Velvet riding cape','A short cape in bottle green, lined with cream wool.','Epic',2200,{slot:'back',make:'cape',fabric:'velvet',col:'#22443a',col2:'#e3d9c3'}),
 /* ---- jump sets: the fences in the riding arena ---- */
 C('bq_jump_rustic','jumps','jumps','Rustic log fences','Peeled logs on rough posts, with ferns at the feet.','Uncommon',600,{make:'rustic'}),
 C('bq_jump_roses','jumps','jumps','Rose garden fences','White rails over a hedge full of roses.','Rare',1100,{make:'roses'}),
 C('bq_jump_ocean','jumps','jumps','Ocean wave fences','Carved wave planks in three blues with rope and shells.','Rare',1300,{make:'ocean'}),
 C('bq_jump_brick','jumps','jumps','Old wall fences','A mossy stone wall with a coping you can knock.','Rare',1500,{make:'brick'}),
 C('bq_jump_moon','jumps','jumps','Moon and star fences','Crescent-moon uprights with brass stars on midnight rails.','Epic',[3100,12],{make:'moon'}),
 C('bq_jump_candy','jumps','jumps','Candy-cane fences','Striped poles, evergreen garlands and wrapped presents.','Rare',1200,{make:'candy',...H}),
 /* ---- trails ---- */
 C('bq_trail_petals','trail','magic','Rose petal trail','Petals lift off the ground and settle behind you.','Rare',900,{make:'petals'}),
 C('bq_trail_leaves','trail','magic','Autumn leaf trail','Copper and gold leaves tumble after your horse.','Rare',900,{make:'leaves'}),
 C('bq_trail_fluff','trail','magic','Dandelion trail','Seed heads drift up and float away.','Rare',1100,{make:'fluff'}),
 C('bq_trail_fireflies','trail','magic','Firefly trail','A few warm lights follow you, brighter at dusk.','Epic',1800,{make:'fireflies'}),
 C('bq_trail_gold','trail','magic','Gold dust trail','Fine golden dust that catches the sun.','Epic',2400,{make:'gold'}),
 C('bq_trail_butterfly','trail','magic','Butterfly trail','Small meadow butterflies flutter along beside you.','Epic',[3600,14],{make:'butterflies'}),
 C('bq_trail_moon','trail','magic','Moonlight trail','Cool silver sparkles that linger like moonlight on water.','Legendary',[6200,24],{make:'moon'}),
 C('bq_trail_cloud','trail','magic','Cloud trail','A little of the high white sky that comes along with you, over the grass and through the air.','Legendary',0,{make:'cloud',gift:'for all six flights above the clouds'}),
 C('bq_trail_snow','trail','magic','Snowfall trail','Big soft flakes swirl up from every stride.','Rare',1200,{make:'snow',...H}),
 /* ---- photo frames ---- */
 C('bq_frame_instant','frame','photo','Instant photo','A plain white print with room for the date.','Common',60,{make:'instant'}),
 C('bq_frame_oak','frame','photo','Oak frame','A simple oak frame with a cream mount.','Common',120,{make:'oak'}),
 C('bq_frame_postcard','frame','photo','Ranch postcard','A deckled postcard with a stamp and your ranch name.','Common',150,{make:'postcard'}),
 C('bq_frame_film','frame','photo','Film strip','Black film edges with frame numbers.','Common',180,{make:'film'}),
 C('bq_frame_ribbon','frame','photo','Show day frame','A navy mount with a champion\'s rosette in the corner.','Uncommon',240,{make:'ribbon'}),
 C('bq_frame_flowers','frame','photo','Pressed flowers','Meadow flowers pressed round the edge of the page.','Uncommon',320,{make:'flowers'}),
 C('bq_frame_gallery','frame','photo','Gilded gallery frame','Carved gold for the picture you are proudest of.','Rare',900,{make:'gallery'}),
 C('bq_frame_cabin','frame','photo','Cabin window','Your photo through a frosty cabin window with a garland on top.','Uncommon',260,{make:'cabin',...H}),
 /* ---- winter holiday pieces for the ranch ---- */
 C('bq_candy_posts','decor','holiday','Candy-cane posts','A pair of tall striped canes with ribbon bows.','Uncommon',220,{r:.4,...H}),
 C('bq_presents','decor','holiday','Pile of presents','Boxes in printed paper, tied with real-looking ribbon.','Uncommon',240,{r:.6,...H}),
 C('bq_snowy_logs','decor','holiday','Snowy log stack','Split logs under fresh snow, with a lantern on top.','Uncommon',260,{r:.8,...H}),
 C('bq_garland_arch','decor','holiday','Evergreen garland arch','A timber arch wrapped in fir, berries and lights.','Rare',950,{r:.5,...H}),
 C('bq_holiday_tree','decor','holiday','Decorated fir','A tall fir with glass baubles, lights and a brass star.','Epic',1800,{r:.95,...H}),
 C('bq_cocoa_cart','decor','holiday','Hot cocoa cart','A little cart with a striped roof, mugs and a steaming urn.','Epic',2200,{r:1.2,...H}),
 C('bq_sleigh','decor','holiday','Gift sleigh','A red painted sleigh full of presents.','Epic',2600,{r:1.3,...H}),
 C('bq_snow_pony','decor','holiday','Snow pony','A pony sculpted out of packed snow. It never melts.','Epic',[3100,12],{r:.7,...H}),
]);
/* Given, never sold: these are worn like everything else, but no shelf of the shop holds them. from: how one gets it. */
export const GIFT_WEAR=Object.freeze([
 C('bq_hat_fair','horse','horse','Poppy straw hat','A fine pale straw hat with five red poppies and a green ribbon. Won with a steady hand, never bought.','Epic',0,{slot:'brow',make:'hat',hat:'straw',col:'#e6cb8c',col2:'#cda55a',col3:'#3c6b52',deco:'poppies',gift:'four red rosettes at the little fair in Cottonwood'}),
 C('bq_bags_post','horse','horse','Red post bag','Ada\'s own post bag, red leather with a brass star. For the kindest letters in the valley.','Rare',0,{slot:'bags',make:'saddlebags',wide:true,col:'#8e2f27',col2:'#4d1512',metal:'#d0a550',deco:'star',gift:'a gift on Letter Day'}),
 C('bq_bags_tallpost','horse','horse','The tall post','Two canvas bags and three small parcels, tied so well that they never fall off again. For the best post riders of the valley.','Epic',0,{slot:'bags',make:'saddlebags',wide:true,fabric:'canvas',col:'#b9a47a',col2:'#5b3a22',flap:'#7a4a2b',metal:'#d0a550',gift:'the last of the forty gifts on Ride days',
  parcels:[{w:.27,h:.115,d:.20,col:'#b98d5c',turn:.10},{w:.215,h:.092,d:.165,col:'#4f7fa8',turn:-.16,ribbon:'#f3e4c2',x:.008},{w:.135,h:.075,d:.115,col:'#f4ecdc',turn:.28,ribbon:'#b8322f',x:-.006}]}),
]);
const byId=new Map([...BOUTIQUE,...GIFT_WEAR].map(i=>[i.id,i]));
export const boutiqueItem=id=>byId.get(id)||null;
/* the shelves of the horse wear: every piece stands on "Horse wear" and on the shelf of the place where it is worn */
const SHELF={head:['brow','mask'],neck:['neck'],legs:['legs'],back:['bags','blanket','pad','bridle'],plaits:['mane','tail']};
export const inBoutiqueCat=(item,cat)=>cat==='all'||(cat==='holiday'?!!item.holiday:SHELF[cat]?item.kind==='horse'&&SHELF[cat].includes(item.slot):item.cat===cat);
/* wear[slot] in the save, for the kinds that are worn or switched on */
export const wearSlot=item=>item.kind==='gear'?item.slot:['trail','frame','collar','jumps'].includes(item.kind)?item.kind:null;
