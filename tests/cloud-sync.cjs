const assert=require('node:assert/strict');
const {mergeSyncedTrips,mergeSyncedPlaces,mergeSyncedVisits,enqueueSync,readSyncQueue,clearSyncQueue,syncWithSupabase}=require('../.test-output/cloud-sync.js');

const p1={id:'node/1',name:'Marina Beach',lat:13.05,lon:80.28,category:'Beaches',kind:'beach',distance:0,address:'Marina Rd'};
const p1Richer={...p1,photoTitle:'File:Marina.jpg',website:'https://example.org/'};
const p2={id:'mbx:2',name:'Murugan Idli',lat:13.08,lon:80.27,category:'Food',kind:'restaurant',distance:0};

const tLocal={
 id:'trip-1',name:'Chennai Weekend',destination:'Chennai',startDate:'2026-12-10',endDate:'2026-12-12',
 travellers:2,cover:'coast',bookmarked:true,
 places:[p1],stopDays:{'node/1':'2026-12-10'},
 memories:[{id:'m1',text:'Sunrise walk',createdAt:'2026-12-10T06:00:00.000Z'}],
 createdAt:'2026-12-09T10:00:00.000Z',
 updatedAt:'2026-12-10T10:00:00.000Z',
};
const tRemote={
 ...tLocal,
 name:'Chennai Food & Coast',
 places:[p1Richer,p2],
 stopDays:{'mbx:2':'2026-12-11'},
 memories:[{id:'m2',text:'Filter coffee',createdAt:'2026-12-11T08:00:00.000Z'}],
 updatedAt:'2026-12-11T12:00:00.000Z',
};

// 1. Conflict-safe trip merge unions distinct stops & memories, takes newer title, merges stopDays, and enriches matching stops.
const mergedTrips=mergeSyncedTrips([tLocal],[tRemote]);
assert.equal(mergedTrips.length,1);
assert.equal(mergedTrips[0].name,'Chennai Food & Coast');
assert.equal(mergedTrips[0].places.length,2);
assert.equal(mergedTrips[0].places[0].photoTitle,'File:Marina.jpg');
assert.equal(mergedTrips[0].memories.length,2);
assert.equal(mergedTrips[0].stopDays['node/1'],'2026-12-10');
assert.equal(mergedTrips[0].stopDays['mbx:2'],'2026-12-11');

// 2. Deleted trip tombstones remove matching trips.
assert.equal(mergeSyncedTrips([tLocal],[tRemote],new Set(['trip-1'])).length,0);

// 3. Saved places and visits merge deduplicating nearby identical entries and preserving metadata.
const mergedSaved=mergeSyncedPlaces([p1],[p1Richer,p2]);
assert.equal(mergedSaved.length,2);
assert.equal(mergedSaved[0].photoTitle,'File:Marina.jpg');
const v1={id:'node/1',name:'Marina Beach',lat:13.05,lon:80.28,category:'Beaches',kind:'beach',visitedAt:'2026-12-10T07:00:00.000Z'};
assert.equal(mergeSyncedVisits([v1],[{...v1,id:'map:dup'}]).length,1);

// 4. Offline sync queue persistence & clearing.
const mem=new Map();
const store={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
enqueueSync(store,'trips');enqueueSync(store,'saved');enqueueSync(store,'trips');
assert.equal(readSyncQueue(store).length,2);
clearSyncQueue(store);
assert.equal(readSyncQueue(store).length,0);

// 5. Bidirectional Supabase sync mock merges guest data with cloud rows and upserts cleanly.
(async()=>{
 const upserted=[];
 const mockClient={
  from(table){
   return {
    select(){
     return {
      eq:async()=>{
       if(table==='explorer_trips')return {data:[{trip_id:'trip-1',payload:tRemote,updated_at:tRemote.updatedAt,deleted_at:null}],error:null};
       if(table==='explorer_saved_places')return {data:[{place_id:'mbx:2',payload:p2,updated_at:tRemote.updatedAt,deleted_at:null}],error:null};
       return {data:[],error:null};
      },
     };
    },
    upsert:async rows=>{upserted.push({table,count:rows.length});return {error:null}},
   };
  },
 };
 const res=await syncWithSupabase(mockClient,'user-123',{trips:[tLocal],saved:[p1],visits:[v1]});
 assert.equal(res.trips[0].places.length,2);
 assert.equal(res.saved.length,2);
 assert.equal(res.visits.length,1);
 assert.equal(upserted.length,3);
 console.log('PASS: conflict-safe trip/saved/visit sync merge, tombstones, offline queue and Supabase round-trip');
})().catch(e=>{console.error(e);process.exitCode=1});
