import {parseSearchIntent} from './search-intent';
import {CUISINES} from './cuisines';
/** Only unambiguous category phrases bypass worldwide name/location search. */
export type DiscoveryRequest={category:string;categoryId:string;cuisine:string;radius?:number;destination?:string};
export function discoverySearch(input:string):DiscoveryRequest|null{
 const text=input.trim().toLowerCase().replace(/\s+/g,' ');
 const area=text.match(/^(.+?)\s+in\s+(.+)$/);
 if(area){const filter=discoverySearch(area[1]);if(filter)return {...filter,destination:area[2]}}
 const radiusMatch=text.match(/\s+within\s+(\d+(?:\.\d+)?)\s*(km|m)$/);
 const core=radiusMatch?text.slice(0,radiusMatch.index):text;
 const cuisine=CUISINES.find(c=>c.id!=='all'&&core.replace(/\s+(?:food|restaurants?)\b/,'').replace(/\s+(near me|nearby)$/,'')===c.label.toLowerCase());
 if(cuisine){
  let radius:number|undefined;
  if(radiusMatch){
   radius=Number(radiusMatch[1])/(radiusMatch[2]==='m'?1000:1);
   if(radius<0.1||radius>10)throw Error('Choose a distance between 100 metres and 10 km.');
  }
  return {category:'Food',categoryId:cuisine.id==='cafe'?'Cafes':'Food',cuisine:cuisine.id,radius};
 }
 if(!/^(caf[eé]s?|coffee shops?|restaurants?|food|hotels?|hostels?|stays|parks?|nature|beach(?:es)?|museums?|attractions?|shopping|shops?|activities|fun|adventure)(?:\s+(?:near me|nearby))?(?:\s+within\s+\d+(?:\.\d+)?\s*(?:km|m))?$/.test(text))return null;
 const normalized=text.replace('coffee shops','cafes').replace('activities','fun').replace(/\badventure\b/,'fun');
 const parsed=parseSearchIntent(normalized);
 if(/^nature\b/.test(core))return {category:'Everything',categoryId:'Nature',cuisine:'all',radius:parsed.radius};
 if(/^adventure\b/.test(core))return {category:'Fun',categoryId:'Adventure',cuisine:'all',radius:parsed.radius};
 return {category:parsed.category,categoryId:parsed.kind==='cafe'?'Cafes':parsed.category==='Fun'?'Activities':parsed.category,cuisine:parsed.kind==='cafe'?'cafe':'all',radius:parsed.radius};
}
