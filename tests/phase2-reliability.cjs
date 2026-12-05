const assert=require('node:assert/strict');
const {discover,mapPlaceFromFeature,resetOverpassHealth}=require('../.test-output/places.js');
const {matchPlaceRecord,mappedDetails}=require('../.test-output/place-details.js');
const {discoveryCategoryIdFor,matchesDiscoveryCategory}=require('../.test-output/discovery-categories.js');
const {discoverySearch}=require('../.test-output/discovery-search.js');

// 1. Taxonomy alignment across map parser, detail matcher and discovery categories.
const supportedKinds={
 Food:['food_court','biergarten','coffee_shop'],
 Stays:['apartment','chalet','camp_site','caravan_site','resort'],
 Parks:['wood','forest','heath','grassland','national_park','picnic_site'],
 Fun:['arts_centre','amusement_arcade','adventure_park','escape_game','fitness_centre','climbing','marina'],
 Attractions:['gallery','memorial','ruins','archaeological_site','fort','aquarium','lighthouse'],
 Shopping:['marketplace'],
};
for(const [category,kinds] of Object.entries(supportedKinds)){
 for(const kind of kinds){
  const mapped=mapPlaceFromFeature({geometry:{type:'Point',coordinates:[80.27,13.08]},properties:{name:`Sample ${kind}`,class:kind}});
  assert.ok(mapped,`mapPlaceFromFeature must retain ${kind}`);
  assert.equal(mapped.category,category,`mapPlaceFromFeature category for ${kind}`);
  const matched=matchPlaceRecord(mapped,[{name:mapped.name,lat:13.08,lon:80.27,osm_type:'node',osm_id:99,type:kind,class:category==='Shopping'?'amenity':kind}]);
  assert.ok(matched,`matchPlaceRecord must accept ${kind} for ${category}`);
 }
}

// Rural village/municipality fallback in mappedDetails.
const rural=mappedDetails({id:'map:a',name:'Hill Park',lat:11,lon:76,category:'Parks',kind:'park',distance:1},{osm_type:'way',osm_id:10,address:{road:'Forest Road',village:'Coonoor'},extratags:{}});
assert.equal(rural.address,'Forest Road, Coonoor');

// Discovery category ID synchronization and subtype matching.
assert.equal(discoveryCategoryIdFor('Fun'),'Activities');
assert.equal(discoveryCategoryIdFor('Food','cafe'),'Cafes');
assert.equal(discoveryCategoryIdFor('Unknown'),'Everything');
assert.equal(matchesDiscoveryCategory({id:'1',name:'X',lat:0,lon:0,category:'Parks',kind:'national park',distance:1},'Nature'),true);
assert.equal(matchesDiscoveryCategory({id:'2',name:'Y',lat:0,lon:0,category:'Food',kind:'coffee shop',distance:1},'Cafes'),true);
assert.equal(matchesDiscoveryCategory({id:'3',name:'Z',lat:0,lon:0,category:'Fun',kind:'kayaking',distance:1},'Adventure'),true);

// Discovery phrase search routing for nature, adventure and cuisine+radius.
assert.deepEqual(discoverySearch('nature near me'),{category:'Everything',categoryId:'Nature',cuisine:'all',radius:undefined});
assert.deepEqual(discoverySearch('adventure in Lisbon'),{category:'Fun',categoryId:'Adventure',cuisine:'all',radius:undefined,destination:'lisbon'});
assert.deepEqual(discoverySearch('South Indian within 2 km'),{category:'Food',categoryId:'Food',cuisine:'south_indian',radius:2});
assert.throws(()=>discoverySearch('South Indian within 25 km'));

(async()=>{
 // 2. Overpass preserves historic kind instead of generic 'place', and supports cache refresh.
 resetOverpassHealth();
 let calls=0;
 global.fetch=async()=>{
  calls++;
  return {ok:true,json:async()=>({elements:[{type:'way',id:501,center:{lat:13.08,lon:80.27},tags:{name:'Fort St George',historic:'fort'}}]})};
 };
 const attractions=await discover(13.08,80.27,2,'Attractions',new AbortController().signal);
 assert.equal(attractions.length,1);
 assert.equal(attractions[0].kind,'fort','historic tag should be preserved as place kind');
 await discover(13.08,80.27,2,'Attractions',new AbortController().signal,'all',false);
 assert.equal(calls,1,'cached result reused when refresh=false');
 await discover(13.08,80.27,2,'Attractions',new AbortController().signal,'all',true);
 assert.equal(calls,2,'refresh=true bypasses cache');

 // 3. Endpoint cooldown deprioritizes failing endpoint on subsequent requests.
 resetOverpassHealth();
 const hitOrder=[];
 global.fetch=async url=>{
  hitOrder.push(url);
  if(url.includes('maps.mail.ru'))return {ok:false,status:504};
  return {ok:true,json:async()=>({elements:[{type:'node',id:77,lat:38.72,lon:-9.14,tags:{name:'Miradouro',tourism:'viewpoint'}}]})};
 };
 const first=await discover(38.72,-9.14,2,'Attractions',new AbortController().signal);
 assert.equal(first.length,1);
 assert.equal(hitOrder.length,2);
 assert.ok(hitOrder[0].includes('maps.mail.ru'));
 assert.ok(hitOrder[1].includes('overpass-api.de'));

 hitOrder.length=0;
 const second=await discover(38.73,-9.14,2,'Attractions',new AbortController().signal);
 assert.equal(second.length,1);
 assert.equal(hitOrder.length,1,'cooled-down endpoint is skipped while healthy endpoint succeeds');
 assert.ok(hitOrder[0].includes('overpass-api.de'));

 // 4. Network TypeError surfaces a human-readable error message.
 resetOverpassHealth();
 global.fetch=async()=>{throw new TypeError('Failed to fetch')};
 await assert.rejects(()=>discover(38.74,-9.14,1,'Parks',new AbortController().signal),/could not be reached/);

 console.log('PASS: taxonomy alignment, historic kind, phrase routing, endpoint cooldown, cache refresh and truthful errors');
})().catch(e=>{console.error(e);process.exitCode=1});
