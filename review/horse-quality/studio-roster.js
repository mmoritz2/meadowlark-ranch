// Every playable horse row (breed, colours, markings) for review pages.
import {registerNewBreedPreviews} from '../../assets/features/new-breeds.js?v=horse-quality-1';
import {registerRosterPreviews} from '../../assets/features/horse-roster.js?v=natural-mane-20261009';
import {registerClubHorsePreviews} from '../../assets/features/clubs-boards.js?v=native-tack-fit-1';
import {registerMarketHorsePreviews} from '../../assets/features/market-summon-keys-pets.js?v=native-tack-fit-1';
import {EXPANSION_HORSE_BREEDS} from '../../assets/expansion-horses.js?v=horses-expansion-1';
import {registerExpansionHorseCoats} from '../../assets/expansion-horse-coats.js?v=horses-expansion-1';
export function registerStudioHorsePreviews(lib){
 registerExpansionHorseCoats();const rows=new Map();
 for(const row of [...registerNewBreedPreviews(lib),...registerRosterPreviews(lib),...registerClubHorsePreviews(lib),...registerMarketHorsePreviews(lib),...EXPANSION_HORSE_BREEDS]){rows.set(row[0],row);if(row[7]?.body)lib.alias(row[0],row[7].body,row);}
 return rows;
}
