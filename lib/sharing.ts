import {appPath} from './app-path';
import type {Place} from './places';
import {HISTORY_CATEGORIES} from './history';
import {DISCOVERY_CATEGORIES,type DiscoveryCategoryId} from './discovery-categories';
import type {Trip} from './trips';

export type SharedArea={name:string;lat:number;lon:number;categoryId:DiscoveryCategoryId;radius:number};
export type SharedTrip={name:string;destination:string;places:Place[]};

export function formatCoords(lat:number,lon:number){
 return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}

export function placeShareUrl(origin:string,place:Place){
 const url=new URL(appPath('/'),origin);
 url.search=new URLSearchParams({lat:place.lat.toFixed(6),lon:place.lon.toFixed(6),place:place.name.slice(0,200),category:place.category}).toString();
 return url.href;
}

export function readSharedPlace(search:string):Place|null{
 const p=new URLSearchParams(search),name=p.get('place')?.trim(),latitude=p.get('lat'),longitude=p.get('lon');
 if(!name||name.length>200||!latitude?.trim()||!longitude?.trim())return null;
 const lat=Number(latitude),lon=Number(longitude);
 if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon)||Math.abs(lon)>180)return null;
 const category=HISTORY_CATEGORIES.includes(p.get('category')||'')?p.get('category')!:'Attractions';
 return {id:`map:shared:${lat}:${lon}:${name}`,lat,lon,name,category,kind:'shared location',distance:0};
}

export function areaShareUrl(origin:string,area:{name:string;lat:number;lon:number;categoryId?:string;radius?:number}){
 const url=new URL(appPath('/'),origin);
 const params=new URLSearchParams({
  area:(area.name||'Shared area').slice(0,140),
  lat:area.lat.toFixed(5),
  lon:area.lon.toFixed(5),
 });
 if(area.categoryId&&area.categoryId!=='Everything'&&DISCOVERY_CATEGORIES.some(c=>c.id===area.categoryId))params.set('cat',area.categoryId);
 if(typeof area.radius==='number'&&Number.isFinite(area.radius)&&area.radius>=0.1&&area.radius<=10)params.set('r',String(area.radius));
 url.search=params.toString();
 return url.href;
}

export function readSharedArea(search:string):SharedArea|null{
 const p=new URLSearchParams(search),name=p.get('area')?.trim(),latitude=p.get('lat'),longitude=p.get('lon');
 if(!name||name.length>140||!latitude?.trim()||!longitude?.trim())return null;
 const lat=Number(latitude),lon=Number(longitude);
 if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon)||Math.abs(lon)>180)return null;
 const rawCat=p.get('cat')||'Everything';
 const categoryId=(DISCOVERY_CATEGORIES.some(c=>c.id===rawCat)?rawCat:'Everything') as DiscoveryCategoryId;
 const rawRadius=Number(p.get('r')||'5');
 const radius=Number.isFinite(rawRadius)&&rawRadius>=0.1&&rawRadius<=10?rawRadius:5;
 return {name,lat,lon,categoryId,radius};
}

// Compact URL-safe encoding for up to 12 public trip stops (never includes personal journal notes).
export function tripShareUrl(origin:string,trip:Pick<Trip,'name'|'destination'|'places'>){
 const url=new URL(appPath('/'),origin);
 const encodedStops=trip.places.slice(0,12).map(stop=>{
  const safeName=stop.name.replace(/[|~]/g,' ').trim().slice(0,80);
  const safeCat=HISTORY_CATEGORIES.includes(stop.category)?stop.category:'Attractions';
  return `${stop.lat.toFixed(5)}~${stop.lon.toFixed(5)}~${safeCat}~${safeName}`;
 }).join('|');
 const params=new URLSearchParams({
  trip:trip.name.trim().slice(0,80),
  dest:trip.destination.trim().slice(0,120),
 });
 if(encodedStops)params.set('stops',encodedStops);
 url.search=params.toString();
 return url.href;
}

export function readSharedTrip(search:string):SharedTrip|null{
 const p=new URLSearchParams(search),name=p.get('trip')?.trim();
 if(!name||name.length>80)return null;
 const destination=(p.get('dest')||name).trim().slice(0,120);
 const rawStops=(p.get('stops')||'').trim();
 const places:Place[]=[];
 if(rawStops){
  for(const chunk of rawStops.split('|').slice(0,12)){
   const parts=chunk.split('~');
   if(parts.length<4)continue;
   const lat=Number(parts[0]),lon=Number(parts[1]),cat=parts[2],stopName=parts.slice(3).join('~').trim().slice(0,80);
   if(!stopName||!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon)||Math.abs(lon)>180)continue;
   const category=HISTORY_CATEGORIES.includes(cat)?cat:'Attractions';
   places.push({id:`map:shared-stop:${lat}:${lon}:${stopName}`,name:stopName,lat,lon,category,kind:'shared stop',distance:0});
  }
 }
 if(!places.length)return null;
 return {name,destination,places};
}

export function tripShareText(origin:string,trip:Pick<Trip,'name'|'destination'|'places'|'startDate'|'endDate'>){
 const lines=[`${trip.name} — ${trip.destination}`];
 if(trip.startDate)lines.push(trip.endDate?`Dates: ${trip.startDate} to ${trip.endDate}`:`Date: ${trip.startDate}`);
 if(trip.places.length){
  lines.push('',...trip.places.slice(0,12).map((s,i)=>`${i+1}. ${s.name} (${s.category})`));
  if(trip.places.length>12)lines.push(`…and ${trip.places.length-12} more stops`);
 }
 lines.push('',`Open on Explore Around You: ${tripShareUrl(origin,trip)}`);
 return lines.join('\n');
}
