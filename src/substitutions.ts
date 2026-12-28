import {key,ownValue,type Need} from './model.ts';
import {avoidedNames,avoidsName} from './recommendationPolicy.ts';
const choices:Record<string,string[]>={onion:['shallot','scallion'],scallion:['onion','chives'],spinach:['bok choy','kale'],kale:['spinach','bok choy'],broccoli:['cauliflower'],cauliflower:['broccoli'],bell:['pepper'],zucchini:['eggplant'],chickpeas:['cooked lentils','cooked beans'],beans:['cooked chickpeas','cooked lentils'],carrot:['parsnip']};
export function substitutes(n:Need,avoid:string){
 const excluded=avoidedNames(avoid);
 // Advice, not a conversion: user supplies actual quantity and checks the
 // recipe and food labels; no automatic substitution or allergen guarantee.
 return (ownValue(choices,key(n.name))||[]).filter(x=>!avoidsName(x,excluded));
}
