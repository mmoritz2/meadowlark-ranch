/* Fills the plug of the old horse body (assets/old-horse-kit.mjs) for tests that still measure him. Import it before the game's own modules. */
import {OLD_HORSE} from '../assets/old-horse-kit.mjs?v=1';
import {OLD_HORSE_PROFILES} from '../assets/old-horse-profiles.mjs';
import {holdNativeTerminalLocals} from '../assets/old-horse-terminals.mjs';
import {nativeRosterProfiles,applyNativeRosterShape} from '../assets/native-roster.js';
import {nativeLookCatalog,nativeLookProfiles,nativeLookProfile,loadNativeLookPictures,applyNativeHorseLook,applyNativeHorseFrame,createNativeHorseCarriage,CARRIAGE_SHARE,RUN_SHARE,PROUD_BREAST} from '../assets/native-horse-look.mjs';
import {applyNativeFjordGroom,prepareNativeFjordCrest} from '../assets/native-fjord-groom.js';
import {applyNativeEquestrianGroom,prepareNativeEquestrianGroom} from '../assets/native-equestrian-groom.js';
import {easeNativeNeck} from '../assets/native-neck-topline.mjs';
import {createNativeHorseTail} from '../assets/native-horse-tail.mjs';
import {createNativeHorseExpression} from '../assets/native-horse-expression.mjs';
import {createNativeHorseIdle} from '../assets/native-horse-idle.mjs';
import {createNativeGroomLayer} from '../assets/native-groom-layer.mjs';
import {createNativeHorseActionClips,prepareNativeHorseActionClips} from '../assets/native-horse-actions.mjs';
import {prepareNativeHoofFlex} from '../assets/native-hoof-flex.mjs';
import {createNativeRidingGroom} from '../assets/native-riding-groom.mjs';
import {createNativeDraftFeathers} from '../assets/native-draft-feathers.js';
import {createNativeFlowingGroom} from '../assets/native-flowing-groom.js';
Object.assign(OLD_HORSE,{profiles:OLD_HORSE_PROFILES,holdTerminals:holdNativeTerminalLocals,
 rosterCatalog:get=>get(new URL('../assets/models/native-roster/manifest.json',import.meta.url),{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Old horse catalog HTTP '+r.status);return r.json();}),
 rosterProfiles:nativeRosterProfiles,lookCatalog:nativeLookCatalog,lookProfiles:nativeLookProfiles,lookProfile:nativeLookProfile,lookPictures:loadNativeLookPictures,
 dressRoster({THREE,gltf,spec,binary,coat,pictures}){applyNativeRosterShape({THREE,gltf,spec,binary,coat});applyNativeHorseLook({THREE,gltf,spec,binary,pictures});prepareNativeFjordCrest({THREE,gltf,spec,binary});prepareNativeEquestrianGroom({THREE,gltf,spec,binary});},
 easeNeck:easeNativeNeck,frame:applyNativeHorseFrame,fjordGroom:applyNativeFjordGroom,equestrianGroom:applyNativeEquestrianGroom,
 actionClips:createNativeHorseActionClips,prepareActionClips:prepareNativeHorseActionClips,
 idle:createNativeHorseIdle,expression:createNativeHorseExpression,carriage:createNativeHorseCarriage,CARRIAGE_SHARE,RUN_SHARE,PROUD_BREAST,tail:createNativeHorseTail,groomLayer:createNativeGroomLayer,hoofFlex:prepareNativeHoofFlex,
 ridingGroom:createNativeRidingGroom,draftFeathers:createNativeDraftFeathers,flowingGroom:createNativeFlowingGroom});
