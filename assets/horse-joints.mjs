/* One name for the same joint in every horse body of the game. Things that are worn (plaits, rugs, wraps, masks, bows) were
   written for the first bodies and ask for joints by those names; the newer body calls them differently. */
const SAME={'DEF-pelvis':'pelvis_08','DEF-spine_03':'spine_04_012','DEF-neck_01':'neck_01_014','DEF-neck_02':'neck_02_015','DEF-neck_03':'neck_03_016','DEF-neck_04':'neck_04_017','DEF-neck_05':'neck_05_018','DEF-head':'head_019',
 'DEF-eyeL':'eye_l_059','DEF-eyeR':'eye_r_063','DEF-ear_01L':'ear_01_l_051','DEF-ear_01R':'ear_01_r_055',
 'DEF-tail_01':'tail_01_0367','DEF-tail_03':'tail_02_0368','DEF-tail_05':'tail_03_0369','DEF-tail_07':'tail_04_0370','DEF-tail_hair_02':'tail_05_0371','DEF-tail_hair_03':'tail_06_0372',
 'DEF-metacarpusL':'hand_l_0206','DEF-fore_pasternL':'fingers_01_l_0187','DEF-metacarpusR':'hand_r_0272','DEF-fore_pasternR':'fingers_01_r_0273',
 'DEF-metatarsusL':'foot_l_0407','DEF-hind_pasternL':'toes_01_l_0408','DEF-metatarsusR':'foot_r_0476','DEF-hind_pasternR':'toes_01_r_0477'};
/** The name by which worn things know this joint. */
export const jointLabel=name=>SAME[name]||name;
/** The joint that worn things call `name`, in whichever body. */
export const jointNamed=(bones,name)=>bones.find(b=>b.name===name)||bones.find(b=>SAME[b.name]===name);
