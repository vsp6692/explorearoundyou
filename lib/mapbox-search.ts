import {distanceKm,normalizeLongitude,type Place} from './places';
import {safeWebsite} from './search-intent';
import type {SearchLocation} from './discovery-pool';

const API='https://api.mapbox.com/search/searchbox/v1';
const object=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
const str=(v:unknown)=>typeof v==='string'&&v.trim()?v.trim():undefined;
const abortError=()=>new DOMException('Aborted','AbortError');

/** Public browser tokens only (`pk.*`). Secret tokens (`sk.*`) are never accepted. */
export function mapboxToken():string|undefined{
 const token=(process.env.NEXT_PUBLIC_MAPBOX_TOKEN||process.env.EXPO_PUBLIC_MAPBOX_TOKEN)?.trim();
 return token&&token.startsWith('pk.')?token:undefined;
}
export function hasMapboxSearch(){return !!mapboxToken()}

export type MapboxSuggestion={
 mapboxId:string;
 name:string;
 subtitle:string;
 featureType:string;
 category:string;
 distanceMeters?:number;
};

export type ReverseLocation={
 name:string;
 address?:string;
 category?:string;
};

export function bboxFor(lat:number,lon:number,radiusKm:number):string{
 const dLat=radiusKm/111.32;
 const dLon=radiusKm/(111.32*Math.max(0.15,Math.cos(lat*Math.PI/180)));
 const minLon=Math.max(-180,lon-dLon),maxLon=Math.min(180,lon+dLon);
 const minLat=Math.max(-85,lat-dLat),maxLat=Math.min(85,lat+dLat);
 return `${minLon.toFixed(5)},${minLat.toFixed(5)},${maxLon.toFixed(5)},${maxLat.toFixed(5)}`;
}

function classifyMapboxCategory(categoryIds:string[],maki?:string,forcedCategory?:string):{category:string;kind:string}{
 const ids=categoryIds.map(id=>id.toLowerCase());
 const has=(pattern:RegExp)=>ids.some(id=>pattern.test(id))||(!!maki&&pattern.test(maki));
 const primaryKind=(ids.find(id=>!['food','food_and_drink','point_of_interest','poi','services'].includes(id))||maki||'place').replaceAll('_',' ');
 let category='Attractions';
 if(has(/beach/))category='Beaches';
 else if(has(/hotel|hostel|motel|lodging|resort|campground|bed_and_breakfast|vacation_rental|guest_house/))category='Stays';
 else if(has(/restaurant|cafe|coffee|bakery|fast_food|food|bar|pub|ice_cream|dessert|pizza|burger|tea|bistro|diner|brewery/))category='Food';
 else if(has(/park|garden|nature|forest|trail|waterfall|mountain|peak|viewpoint|botanical/))category='Parks';
 else if(has(/shop|mall|store|market|supermarket|boutique|bookstore|grocery|pharmacy|clothing/))category='Shopping';
 else if(has(/cinema|theater|theatre|sports|stadium|playground|water_park|amusement|theme_park|fitness|gym|bowling|golf|marina|nightclub|entertainment|arcade|climbing|escape/))category='Fun';
 else if(has(/museum|monument|memorial|castle|fort|historic|landmark|attraction|gallery|zoo|aquarium|temple|church|mosque|worship|library|lighthouse/))category='Attractions';
 if(forcedCategory&&forcedCategory!=='Everything')category=forcedCategory;
 return {category,kind:primaryKind};
}

function extractCuisine(categoryIds:string[]):string|undefined{
 const tags:string[]=[];
 for(const raw of categoryIds){
  const id=raw.toLowerCase();
  if(id.includes('south_indian'))tags.push('south_indian');
  else if(id.includes('north_indian'))tags.push('north_indian');
  else if(id.includes('indian'))tags.push('indian');
  else if(id.includes('chinese'))tags.push('chinese');
  else if(id.includes('italian'))tags.push('italian');
  else if(id.includes('pizza'))tags.push('pizza');
  else if(id.includes('burger'))tags.push('burger');
  else if(id.includes('japanese')||id.includes('sushi'))tags.push('japanese');
  else if(id.includes('cafe')||id.includes('coffee'))tags.push('coffee_shop');
  else if(id.includes('dessert')||id.includes('ice_cream')||id.includes('bakery'))tags.push('dessert');
 }
 return tags.length?[...new Set(tags)].join(', '):undefined;
}

const DAY_NAMES=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
function hhmm(value:unknown){
 const raw=str(value);
 if(!raw||!/^\d{4}$/.test(raw))return '';
 return `${raw.slice(0,2)}:${raw.slice(2)}`;
}
export function formatMapboxHours(openHours:unknown):string|undefined{
 const periods=Array.isArray(object(openHours).periods)?object(openHours).periods as unknown[]:[];
 if(!periods.length)return;
 const slots:Array<{day:number;span:string}>=[];
 for(const raw of periods.slice(0,14)){
  const p=object(raw),open=object(p.open),close=object(p.close);
  const day=typeof open.day==='number'?open.day:-1;
  const from=hhmm(open.time),to=hhmm(close.time);
  if(day<0||day>6||!from||!to)continue;
  slots.push({day,span:`${from}–${to}`});
 }
 if(!slots.length)return;
 const uniqueSpans=[...new Set(slots.map(s=>s.span))];
 if(slots.length>=7&&uniqueSpans.length===1)return `Daily ${uniqueSpans[0]}`;
 return slots.slice(0,7).map(s=>`${DAY_NAMES[s.day]} ${s.span}`).join(', ');
}

function cleanPhone(value:unknown):string|undefined{
 const raw=str(value);
 if(!raw||raw.length>40||!/^[+\d()\s.-]{5,40}$/.test(raw))return;
 return raw;
}

export function placeFromMapboxFeature(raw:unknown,centerLat?:number,centerLon?:number,forcedCategory?:string):Place|undefined{
 const feature=object(raw),geometry=object(feature.geometry),props=object(feature.properties);
 const coords=Array.isArray(geometry.coordinates)?geometry.coordinates:[];
 const rawLon=typeof coords[0]==='number'?coords[0]:typeof object(props.coordinates).longitude==='number'?object(props.coordinates).longitude as number:NaN;
 const rawLat=typeof coords[1]==='number'?coords[1]:typeof object(props.coordinates).latitude==='number'?object(props.coordinates).latitude as number:NaN;
 if(!Number.isFinite(rawLat)||Math.abs(rawLat)>90||!Number.isFinite(rawLon)||Math.abs(rawLon)>180)return;
 const lon=normalizeLongitude(rawLon),lat=rawLat;
 const name=str(props.name)||str(props.name_preferred);
 if(!name)return;
 const mapboxId=str(props.mapbox_id)||`${lat.toFixed(5)}:${lon.toFixed(5)}:${name.slice(0,40)}`;
 const categoryIds=Array.isArray(props.poi_category_ids)?props.poi_category_ids.filter((v):v is string=>typeof v==='string'):[];
 const {category,kind}=classifyMapboxCategory(categoryIds,str(props.maki),forcedCategory);
 const meta=object(props.metadata);
 const address=str(props.full_address)||str(props.place_formatted)||str(props.address);
 const distance=centerLat!==undefined&&centerLon!==undefined?distanceKm(centerLat,centerLon,lat,lon):0;
 return {
  id:`mbx:${mapboxId.slice(0,130)}`,
  name:name.slice(0,200),
  lat,lon,category,kind:kind.slice(0,80),distance,
  address:address?.slice(0,300),
  phone:cleanPhone(meta.phone),
  website:safeWebsite(str(meta.website)),
  openingHours:formatMapboxHours(meta.open_hours),
  cuisine:extractCuisine(categoryIds),
 };
}

export function searchLocationFromMapboxFeature(raw:unknown,centerLat?:number,centerLon?:number):SearchLocation|undefined{
 const feature=object(raw),props=object(feature.properties);
 const place=placeFromMapboxFeature(raw,centerLat,centerLon);
 if(!place)return;
 const featureType=str(props.feature_type)||'poi';
 const fullLabel=str(props.full_address)?`${place.name}, ${str(props.full_address)}`:str(props.place_formatted)?`${place.name}, ${str(props.place_formatted)}`:place.name;
 const isArea=['country','region','postcode','district','place','city','locality','neighborhood'].includes(featureType);
 return {
  name:fullLabel.slice(0,500),
  lat:place.lat,
  lon:place.lon,
  ...(isArea?{}:{place}),
 };
}

async function fetchMapboxJson(url:URL,signal:AbortSignal,timeoutMs=8000):Promise<unknown>{
 if(signal.aborted)throw abortError();
 const controller=new AbortController();
 let timedOut=false;
 const onAbort=()=>controller.abort();
 signal.addEventListener('abort',onAbort,{once:true});
 const timer=setTimeout(()=>{timedOut=true;controller.abort()},timeoutMs);
 try{
  const response=await fetch(url,{signal:controller.signal});
  if(!response.ok)throw Error(`Search service returned HTTP ${response.status}.`);
  const data:unknown=await response.json();
  if(signal.aborted)throw abortError();
  return data;
 }catch(error){
  if(signal.aborted)throw abortError();
  if(timedOut)throw Error('Search timed out. Try again in a moment.');
  throw error;
 }finally{
  clearTimeout(timer);
  signal.removeEventListener('abort',onAbort);
 }
}

const suggestCache=new Map<string,{at:number;items:MapboxSuggestion[]}>();
export async function suggestMapbox(query:string,proximity:{lat:number;lon:number}|null,sessionToken:string,signal:AbortSignal):Promise<MapboxSuggestion[]>{
 const token=mapboxToken();
 const q=query.trim();
 if(!token||q.length<2)return [];
 const prox=proximity&&Number.isFinite(proximity.lat)&&Number.isFinite(proximity.lon)?`${proximity.lon.toFixed(4)},${proximity.lat.toFixed(4)}`:'';
 const key=`${q.toLowerCase()}|${prox}`;
 const cached=suggestCache.get(key);
 if(cached&&Date.now()-cached.at<180000)return cached.items;
 const url=new URL(`${API}/suggest`);
 const params=new URLSearchParams({q,limit:'8',language:'en',session_token:sessionToken,access_token:token});
 if(prox)params.set('proximity',prox);
 url.search=params.toString();
 const payload=object(await fetchMapboxJson(url,signal,6000));
 const rows=Array.isArray(payload.suggestions)?payload.suggestions:[];
 const items:MapboxSuggestion[]=rows.flatMap(raw=>{
  const s=object(raw),id=str(s.mapbox_id),name=str(s.name);
  if(!id||!name)return [];
  const categoryIds=Array.isArray(s.poi_category_ids)?s.poi_category_ids.filter((v):v is string=>typeof v==='string'):[];
  const {category}=classifyMapboxCategory(categoryIds,str(s.maki));
  const subtitle=str(s.full_address)||str(s.place_formatted)||str(s.address)||'';
  const distanceMeters=typeof s.distance==='number'&&Number.isFinite(s.distance)?s.distance:undefined;
  return [{mapboxId:id,name,subtitle,featureType:str(s.feature_type)||'poi',category,distanceMeters}];
 });
 suggestCache.set(key,{at:Date.now(),items});
 if(suggestCache.size>40)suggestCache.delete(suggestCache.keys().next().value!);
 return items;
}

export async function retrieveMapbox(mapboxId:string,sessionToken:string,center:{lat:number;lon:number}|null,signal:AbortSignal):Promise<SearchLocation|null>{
 const token=mapboxToken();
 if(!token||!mapboxId)return null;
 const url=new URL(`${API}/retrieve/${encodeURIComponent(mapboxId)}`);
 url.search=new URLSearchParams({session_token:sessionToken,access_token:token}).toString();
 const payload=object(await fetchMapboxJson(url,signal,7000));
 const features=Array.isArray(payload.features)?payload.features:[];
 return features.length?searchLocationFromMapboxFeature(features[0],center?.lat,center?.lon)||null:null;
}

export async function forwardMapbox(query:string,proximity:{lat:number;lon:number}|null,radiusKm:number|undefined,signal:AbortSignal):Promise<SearchLocation[]>{
 const token=mapboxToken();
 const q=query.trim();
 if(!token||!q)return [];
 const url=new URL(`${API}/forward`);
 const params=new URLSearchParams({q,limit:'10',language:'en',access_token:token});
 if(proximity&&Number.isFinite(proximity.lat)&&Number.isFinite(proximity.lon)){
  params.set('proximity',`${proximity.lon.toFixed(4)},${proximity.lat.toFixed(4)}`);
  if(radiusKm&&radiusKm>0&&radiusKm<=10)params.set('bbox',bboxFor(proximity.lat,proximity.lon,radiusKm));
 }
 url.search=params.toString();
 const payload=object(await fetchMapboxJson(url,signal,8000));
 const features=Array.isArray(payload.features)?payload.features:[];
 return features.flatMap(raw=>{const loc=searchLocationFromMapboxFeature(raw,proximity?.lat,proximity?.lon);return loc?[loc]:[]}).slice(0,10);
}

type CategoryPlan={categories:string[];queries?:string[];forcedCategory?:string};
export function mapboxCategoryPlan(categoryId:string,cuisine='all'):CategoryPlan{
 if(categoryId==='Food'&&cuisine!=='all'){
  const cuisineMap:Record<string,CategoryPlan>={
   south_indian:{categories:['indian_restaurant'],queries:['south indian restaurant'],forcedCategory:'Food'},
   north_indian:{categories:['indian_restaurant'],queries:['north indian restaurant'],forcedCategory:'Food'},
   indian:{categories:['indian_restaurant'],forcedCategory:'Food'},
   chinese:{categories:['chinese_restaurant'],forcedCategory:'Food'},
   pizza:{categories:['pizza_restaurant','italian_restaurant'],forcedCategory:'Food'},
   burgers:{categories:['burger_restaurant'],forcedCategory:'Food'},
   japanese:{categories:['japanese_restaurant','sushi_restaurant'],forcedCategory:'Food'},
   street_food:{categories:['fast_food'],queries:['street food'],forcedCategory:'Food'},
   desserts:{categories:['dessert_shop','ice_cream','bakery'],forcedCategory:'Food'},
   cafe:{categories:['cafe','coffee_shop'],forcedCategory:'Food'},
  };
  return cuisineMap[cuisine]||{categories:['restaurant'],forcedCategory:'Food'};
 }
 const plans:Record<string,CategoryPlan>={
  Everything:{categories:['restaurant','cafe','hotel','park','tourist_attraction']},
  Food:{categories:['restaurant','cafe','fast_food'],forcedCategory:'Food'},
  Cafes:{categories:['cafe','coffee_shop'],forcedCategory:'Food'},
  Stays:{categories:['hotel','hostel','motel'],forcedCategory:'Stays'},
  Beaches:{categories:['beach'],queries:['beach'],forcedCategory:'Beaches'},
  Parks:{categories:['park','garden'],forcedCategory:'Parks'},
  Attractions:{categories:['tourist_attraction','museum','monument','place_of_worship'],forcedCategory:'Attractions'},
  Nature:{categories:['park','beach','garden','viewpoint']},
  Adventure:{categories:['water_park','theme_park','marina','sports_complex'],queries:['adventure park'],forcedCategory:'Fun'},
  Shopping:{categories:['shopping_mall','shopping','market'],forcedCategory:'Shopping'},
  Activities:{categories:['cinema','theatre','entertainment','sports_complex'],forcedCategory:'Fun'},
  Fun:{categories:['cinema','theatre','entertainment','sports_complex'],forcedCategory:'Fun'},
 };
 return plans[categoryId]||plans.Everything;
}

const discoveryCache=new Map<string,{at:number;places:Place[]}>();
export async function discoverMapbox(lat:number,lon:number,radiusKm:number,categoryId:string,signal:AbortSignal,cuisine='all',refresh=false):Promise<Place[]>{
 const token=mapboxToken();
 if(!token)throw Error('Mapbox search is not configured.');
 if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon)||Math.abs(lon)>180||!Number.isFinite(radiusKm)||radiusKm<0.1||radiusKm>10)throw Error('Invalid discovery filters');
 if(signal.aborted)throw abortError();
 const key=[lat.toFixed(3),lon.toFixed(3),radiusKm,categoryId,cuisine].join(':');
 const cached=discoveryCache.get(key);
 if(!refresh&&cached&&Date.now()-cached.at<600000)return cached.places;
 const plan=mapboxCategoryPlan(categoryId,cuisine);
 const bbox=bboxFor(lat,lon,radiusKm);
 const prox=`${lon.toFixed(5)},${lat.toFixed(5)}`;
 const tasks:Promise<Place[]>[]=[
  ...plan.categories.map(async cat=>{
   const url=new URL(`${API}/category/${encodeURIComponent(cat)}`);
   url.search=new URLSearchParams({proximity:prox,bbox,limit:'25',language:'en',access_token:token}).toString();
   try{
    const payload=object(await fetchMapboxJson(url,signal,8000));
    const features=Array.isArray(payload.features)?payload.features:[];
    return features.flatMap(raw=>{
     const p=placeFromMapboxFeature(raw,lat,lon,plan.forcedCategory);
     if(!p||p.distance>radiusKm)return [];
     if(categoryId==='Food'&&cuisine!=='all'&&!p.cuisine)return [{...p,cuisine:cuisine.replaceAll('_',' ')}];
     return [p];
    });
   }catch(error){
    if(signal.aborted)throw abortError();
    return [];
   }
  }),
  ...(plan.queries||[]).map(async q=>{
   const url=new URL(`${API}/forward`);
   url.search=new URLSearchParams({q,proximity:prox,bbox,limit:'10',types:'poi',language:'en',access_token:token}).toString();
   try{
    const payload=object(await fetchMapboxJson(url,signal,8000));
    const features=Array.isArray(payload.features)?payload.features:[];
    return features.flatMap(raw=>{
     const p=placeFromMapboxFeature(raw,lat,lon,plan.forcedCategory);
     if(!p||p.distance>radiusKm)return [];
     if(categoryId==='Food'&&cuisine!=='all'&&!p.cuisine)return [{...p,cuisine:cuisine.replaceAll('_',' ')}];
     return [p];
    });
   }catch(error){
    if(signal.aborted)throw abortError();
    return [];
   }
  }),
 ];
 const batches=await Promise.all(tasks);
 if(signal.aborted)throw abortError();
 const seenIds=new Set<string>(),places:Place[]=[];
 for(const list of batches){
  for(const place of list){
   if(seenIds.has(place.id))continue;
   if(places.some(other=>other.name.toLowerCase()===place.name.toLowerCase()&&distanceKm(other.lat,other.lon,place.lat,place.lon)<0.05))continue;
   seenIds.add(place.id);
   places.push(place);
  }
 }
 places.sort((a,b)=>a.distance-b.distance);
 discoveryCache.set(key,{at:Date.now(),places});
 if(discoveryCache.size>40)discoveryCache.delete(discoveryCache.keys().next().value!);
 return places;
}

const reverseCache=new Map<string,{at:number;value:ReverseLocation|null}>();
export async function reverseMapbox(lat:number,lon:number,signal:AbortSignal):Promise<ReverseLocation|null>{
 const token=mapboxToken();
 if(!token||!Number.isFinite(lat)||!Number.isFinite(lon))return null;
 const key=`${lat.toFixed(5)}:${lon.toFixed(5)}`;
 const cached=reverseCache.get(key);
 if(cached&&Date.now()-cached.at<900000)return cached.value;
 const url=new URL(`${API}/reverse`);
 url.search=new URLSearchParams({longitude:lon.toFixed(6),latitude:lat.toFixed(6),limit:'1',language:'en',access_token:token}).toString();
 try{
  const payload=object(await fetchMapboxJson(url,signal,6000));
  const features=Array.isArray(payload.features)?payload.features:[];
  if(!features.length){reverseCache.set(key,{at:Date.now(),value:null});return null}
  const props=object(object(features[0]).properties);
  const name=str(props.name)||str(props.address)||'Selected spot';
  const address=str(props.full_address)||str(props.place_formatted);
  const value:ReverseLocation={name,address};
  reverseCache.set(key,{at:Date.now(),value});
  if(reverseCache.size>50)reverseCache.delete(reverseCache.keys().next().value!);
  return value;
 }catch{
  return null;
 }
}
