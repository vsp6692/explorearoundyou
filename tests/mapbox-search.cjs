const assert=require('node:assert/strict');
const {
 mapboxToken,
 hasMapboxSearch,
 bboxFor,
 formatMapboxHours,
 placeFromMapboxFeature,
 searchLocationFromMapboxFeature,
 mapboxCategoryPlan,
 suggestMapbox,
 retrieveMapbox,
 forwardMapbox,
 discoverMapbox,
 reverseMapbox,
}=require('../.test-output/mapbox-search.js');

const previousToken=process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
try{
 delete process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
 assert.equal(hasMapboxSearch(),false);
 process.env.NEXT_PUBLIC_MAPBOX_TOKEN='sk.secret_token_never_allowed';
 assert.equal(mapboxToken(),undefined,'secret sk.* tokens must be rejected');
 process.env.NEXT_PUBLIC_MAPBOX_TOKEN='pk.test_public_token';
 assert.equal(hasMapboxSearch(),true);

 assert.match(bboxFor(13.0827,80.2707,5),/^\d+\.\d+,\d+\.\d+,\d+\.\d+,\d+\.\d+$/);

 // Structured opening hours formatting
 const daily=formatMapboxHours({periods:[0,1,2,3,4,5,6].map(day=>({open:{day,time:'1045'},close:{day,time:'2300'}}))});
 assert.equal(daily,'Daily 10:45–23:00');

 // Feature parsing (POI with phone, website, hours, cuisine)
 const poiFeature={
  type:'Feature',
  geometry:{type:'Point',coordinates:[80.2707,13.0819]},
  properties:{
   name:'Buhari Hotel',
   mapbox_id:'poi-1',
   feature_type:'poi',
   full_address:'41 Raja Muthiah Rd, Chennai',
   poi_category_ids:['food','indian_restaurant','restaurant'],
   metadata:{phone:'+91 89390 83399',website:'https://example.org',open_hours:{periods:[0,1,2,3,4,5,6].map(day=>({open:{day,time:'1045'},close:{day,time:'2300'}}))}},
  },
 };
 const place=placeFromMapboxFeature(poiFeature,13.0827,80.2707);
 assert.equal(place.id,'mbx:poi-1');
 assert.equal(place.category,'Food');
 assert.equal(place.phone,'+91 89390 83399');
 assert.equal(place.website,'https://example.org/');
 assert.equal(place.openingHours,'Daily 10:45–23:00');
 assert.equal(place.cuisine,'indian');

 // City vs POI search location classification
 const cityLoc=searchLocationFromMapboxFeature({
  type:'Feature',
  geometry:{type:'Point',coordinates:[-9.1393,38.7223]},
  properties:{name:'Lisbon',mapbox_id:'city-1',feature_type:'place',place_formatted:'Portugal'},
 });
 assert.equal(cityLoc.place,undefined);
 assert.ok(cityLoc.name.includes('Lisbon'));
 assert.ok(searchLocationFromMapboxFeature(poiFeature).place);

 // Category plans
 assert.ok(mapboxCategoryPlan('Everything').categories.includes('restaurant'));
 assert.ok(mapboxCategoryPlan('Food','south_indian').queries.includes('south indian restaurant'));

 (async()=>{
  let calls=0;
  global.fetch=async url=>{
   calls++;
   const href=String(url);
   if(href.includes('/suggest'))return {ok:true,json:async()=>({suggestions:[{mapbox_id:'poi-1',name:'Murugan Idli Shop',full_address:'Chennai',feature_type:'poi',poi_category_ids:['restaurant'],distance:250}]})};
   if(href.includes('/retrieve/'))return {ok:true,json:async()=>({features:[poiFeature]})};
   if(href.includes('/reverse'))return {ok:true,json:async()=>({features:[{geometry:{type:'Point',coordinates:[80.28,13.05]},properties:{name:'Marina Promenade',full_address:'Marina Beach Rd, Chennai'}}]})};
   return {ok:true,json:async()=>({features:[poiFeature,{...poiFeature,geometry:{type:'Point',coordinates:[80.2707,13.0819]},properties:{...poiFeature.properties,mapbox_id:'poi-dup'}}]})};
  };

  const suggestions=await suggestMapbox('Murugan',{lat:13.0827,lon:80.2707},'sess-1',new AbortController().signal);
  assert.equal(suggestions.length,1);assert.equal(suggestions[0].name,'Murugan Idli Shop');
  const beforeCache=calls;
  await suggestMapbox('Murugan',{lat:13.0827,lon:80.2707},'sess-1',new AbortController().signal);
  assert.equal(calls,beforeCache,'suggest uses cache');

  const retrieved=await retrieveMapbox('poi-1','sess-1',{lat:13.0827,lon:80.2707},new AbortController().signal);
  assert.equal(retrieved.place.name,'Buhari Hotel');

  const fwd=await forwardMapbox('Buhari',{lat:13.0827,lon:80.2707},5,new AbortController().signal);
  assert.ok(fwd.length>=1);

  const discovered=await discoverMapbox(13.0827,80.2707,5,'Food',new AbortController().signal,'all');
  assert.equal(discovered.length,1,'deduplicates nearby identical names across categories');

  const rev=await reverseMapbox(13.05,80.28,new AbortController().signal);
  assert.equal(rev.name,'Marina Promenade');

  const aborted=new AbortController();aborted.abort();
  await assert.rejects(()=>discoverMapbox(13.08,80.27,2,'Parks',aborted.signal),{name:'AbortError'});

  console.log('PASS: Mapbox Search Box token guard, feature/hours/phone parsing, suggest/retrieve/forward/category/reverse and abort');
 })().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
  if(previousToken===undefined)delete process.env.NEXT_PUBLIC_MAPBOX_TOKEN;else process.env.NEXT_PUBLIC_MAPBOX_TOKEN=previousToken;
 });
}catch(e){
 if(previousToken===undefined)delete process.env.NEXT_PUBLIC_MAPBOX_TOKEN;else process.env.NEXT_PUBLIC_MAPBOX_TOKEN=previousToken;
 throw e;
}
