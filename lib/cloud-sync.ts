import type {SupabaseClient} from '@supabase/supabase-js';
import {samePlace,type Visit} from './adventures';
import type {Place} from './places';
import {readTrips,type Trip} from './trips';
import {readBookmarks} from './bookmarks';
import {readVisits} from './adventures';

export type SyncQueueItem={kind:'trips'|'saved'|'visits';at:string};
export type SyncMeta={lastSyncedAt:string|null;pending:number};

export const SYNC_QUEUE_KEY='explorearoundyou-sync-queue';
export const SYNC_META_KEY='explorearoundyou-sync-meta';

type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;

function newerIso(a?:string,b?:string){
 const ta=a?Date.parse(a):0,tb=b?Date.parse(b):0;
 return (Number.isFinite(tb)?tb:0)>(Number.isFinite(ta)?ta:0);
}

function mergePlaceFields(primary:Place,secondary:Place):Place{
 return {
  ...secondary,
  ...primary,
  description:primary.description||secondary.description,
  address:primary.address||secondary.address,
  phone:primary.phone||secondary.phone,
  openingHours:primary.openingHours||secondary.openingHours,
  website:primary.website||secondary.website,
  cuisine:primary.cuisine||secondary.cuisine,
  photoTitle:primary.photoTitle||secondary.photoTitle,
  osmRef:primary.osmRef||secondary.osmRef,
  wikidata:primary.wikidata||secondary.wikidata,
  descriptionSource:primary.descriptionSource||secondary.descriptionSource,
 };
}

/** Deterministic conflict-safe trip merge: unions distinct stops & memories and keeps newer trip metadata. */
export function mergeSyncedTrips(localTrips:Trip[],remoteTrips:Trip[],deletedIds:ReadonlySet<string>=new Set()):Trip[]{
 const byId=new Map<string,Trip>();
 for(const trip of localTrips)if(!deletedIds.has(trip.id))byId.set(trip.id,trip);
 for(const remote of remoteTrips){
  if(deletedIds.has(remote.id))continue;
  const local=byId.get(remote.id);
  if(!local){byId.set(remote.id,remote);continue}
  const remoteWins=newerIso(local.updatedAt||local.createdAt,remote.updatedAt||remote.createdAt);
  const head=remoteWins?remote:local;
  const tail=remoteWins?local:remote;
  const places=[...head.places];
  for(const stop of tail.places){
   const idx=places.findIndex(p=>samePlace(p,stop));
   if(idx>=0)places[idx]=mergePlaceFields(places[idx],stop);
   else if(places.length<100)places.push(stop);
  }
  const memories=[...head.memories];
  for(const note of tail.memories){
   if(!memories.some(m=>m.id===note.id)&&memories.length<100)memories.push(note);
  }
  memories.sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
  const stopDays={...tail.stopDays,...head.stopDays};
  const updatedAt=remoteWins?(remote.updatedAt||remote.createdAt):(local.updatedAt||local.createdAt);
  const merged=readTrips(JSON.stringify([{...head,places,memories,stopDays,updatedAt}]))[0];
  if(merged)byId.set(remote.id,merged);
 }
 return [...byId.values()].slice(0,100);
}

/** Conflict-safe saved places merge preserving richer metadata without duplicating nearby identical places. */
export function mergeSyncedPlaces(localPlaces:Place[],remotePlaces:Place[],deletedIds:ReadonlySet<string>=new Set()):Place[]{
 const result:Place[]=[];
 for(const place of [...localPlaces,...remotePlaces]){
  if(deletedIds.has(place.id))continue;
  const idx=result.findIndex(existing=>samePlace(existing,place));
  if(idx>=0)result[idx]=mergePlaceFields(result[idx],place);
  else if(result.length<2000)result.push(place);
 }
 return result;
}

/** Conflict-safe visit marks merge deduplicated by canonical place identity. */
export function mergeSyncedVisits(localVisits:Visit[],remoteVisits:Visit[],deletedIds:ReadonlySet<string>=new Set()):Visit[]{
 const result:Visit[]=[];
 for(const visit of [...localVisits,...remoteVisits]){
  if(deletedIds.has(visit.id))continue;
  if(!result.some(existing=>samePlace(existing,visit))&&result.length<2000)result.push(visit);
 }
 return result;
}

export function readSyncQueue(store:Store):SyncQueueItem[]{
 try{
  const raw=JSON.parse(store.getItem(SYNC_QUEUE_KEY)||'[]');
  if(!Array.isArray(raw))return [];
  return raw.filter((v):v is SyncQueueItem=>!!v&&['trips','saved','visits'].includes(v.kind)&&typeof v.at==='string').slice(-50);
 }catch{return []}
}

export function enqueueSync(store:Store,kind:SyncQueueItem['kind']){
 const current=readSyncQueue(store);
 const next=[...current.filter(i=>i.kind!==kind),{kind,at:new Date().toISOString()}];
 store.setItem(SYNC_QUEUE_KEY,JSON.stringify(next));
 return next;
}

export function clearSyncQueue(store:Store){
 store.removeItem(SYNC_QUEUE_KEY);
}

export function readSyncMeta(store:Store):SyncMeta{
 try{
  const parsed=JSON.parse(store.getItem(SYNC_META_KEY)||'{}');
  return {lastSyncedAt:typeof parsed.lastSyncedAt==='string'?parsed.lastSyncedAt:null,pending:readSyncQueue(store).length};
 }catch{return {lastSyncedAt:null,pending:0}}
}

export function writeSyncMeta(store:Store,lastSyncedAt:string){
 store.setItem(SYNC_META_KEY,JSON.stringify({lastSyncedAt}));
}

export type CloudSyncResult={
 trips:Trip[];
 saved:Place[];
 visits:Visit[];
 syncedAt:string;
};

/** Bidirectional conflict-safe sync between local device collections and user's Supabase RLS tables. */
export async function syncWithSupabase(
 client:SupabaseClient,
 userId:string,
 local:{trips:Trip[];saved:Place[];visits:Visit[]},
):Promise<CloudSyncResult>{
 const [tripsRes,savedRes,visitsRes]=await Promise.all([
  client.from('explorer_trips').select('trip_id,payload,updated_at,deleted_at').eq('user_id',userId),
  client.from('explorer_saved_places').select('place_id,payload,updated_at,deleted_at').eq('user_id',userId),
  client.from('explorer_visits').select('place_id,payload,updated_at,deleted_at').eq('user_id',userId),
 ]);
 if(tripsRes.error)throw tripsRes.error;
 if(savedRes.error)throw savedRes.error;
 if(visitsRes.error)throw visitsRes.error;

 const deletedTrips=new Set((tripsRes.data||[]).filter(r=>r.deleted_at).map(r=>String(r.trip_id)));
 const deletedSaved=new Set((savedRes.data||[]).filter(r=>r.deleted_at).map(r=>String(r.place_id)));
 const deletedVisits=new Set((visitsRes.data||[]).filter(r=>r.deleted_at).map(r=>String(r.place_id)));

 const remoteTrips=readTrips(JSON.stringify((tripsRes.data||[]).filter(r=>!r.deleted_at).map(r=>r.payload)));
 const remoteSaved=readBookmarks(JSON.stringify((savedRes.data||[]).filter(r=>!r.deleted_at).map(r=>r.payload)));
 const remoteVisits=readVisits(JSON.stringify((visitsRes.data||[]).filter(r=>!r.deleted_at).map(r=>r.payload)));

 const trips=mergeSyncedTrips(local.trips,remoteTrips,deletedTrips);
 const saved=mergeSyncedPlaces(local.saved,remoteSaved,deletedSaved);
 const visits=mergeSyncedVisits(local.visits,remoteVisits,deletedVisits);
 const syncedAt=new Date().toISOString();

 const upserts:PromiseLike<{error:unknown}>[]=[];
 if(trips.length){
  upserts.push(client.from('explorer_trips').upsert(trips.map(t=>({user_id:userId,trip_id:t.id,payload:t,updated_at:t.updatedAt||t.createdAt||syncedAt,deleted_at:null})),{onConflict:'user_id,trip_id'}));
 }
 if(saved.length){
  upserts.push(client.from('explorer_saved_places').upsert(saved.map(p=>({user_id:userId,place_id:p.id,payload:p,updated_at:syncedAt,deleted_at:null})),{onConflict:'user_id,place_id'}));
 }
 if(visits.length){
  upserts.push(client.from('explorer_visits').upsert(visits.map(v=>({user_id:userId,place_id:v.id,payload:v,updated_at:v.visitedAt||syncedAt,deleted_at:null})),{onConflict:'user_id,place_id'}));
 }
 const results=await Promise.all(upserts);
 for(const res of results)if(res.error)throw res.error;
 return {trips,saved,visits,syncedAt};
}
