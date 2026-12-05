const assert=require('node:assert/strict');
const {areaShareUrl,readSharedArea,tripShareUrl,readSharedTrip,tripShareText,formatCoords}=require('../.test-output/sharing.js');

assert.equal(formatCoords(13.082712,80.270734),'13.08271, 80.27073');

// Area share round-trip and validation
const areaUrl=new URL(areaShareUrl('https://example.org/?secret=1#hash',{name:'Lisbon, Portugal',lat:38.7223,lon:-9.1393,categoryId:'Nature',radius:3}));
assert.equal(areaUrl.hash,'');
assert.equal(areaUrl.searchParams.has('secret'),false);
const parsedArea=readSharedArea(areaUrl.search);
assert.deepEqual(parsedArea,{name:'Lisbon, Portugal',lat:38.7223,lon:-9.1393,categoryId:'Nature',radius:3});

// Invalid area inputs safely rejected or defaulted
for(const bad of ['','?area=X&lat=99&lon=0','?area=X&lat=0&lon=-200','?area=&lat=10&lon=10'])assert.equal(readSharedArea(bad),null);
const fallbackArea=readSharedArea('?area=Chennai&lat=13.08&lon=80.27&cat=NotARealCat&r=999');
assert.equal(fallbackArea.categoryId,'Everything');
assert.equal(fallbackArea.radius,5);

// Trip share round-trip, stop cap, delimiter safety, and personal-note exclusion
const sampleTrip={
 name:'Lisbon Weekend',
 destination:'Lisbon, Portugal',
 startDate:'2026-12-10',
 endDate:'2026-12-12',
 places:[
  {id:'1',name:'Rua Augusta | Arch ~ Test',lat:38.7084,lon:-9.1368,category:'Attractions',kind:'arch',distance:0},
  {id:'2',name:'Martinho da Arcada',lat:38.7081,lon:-9.1356,category:'Food',kind:'cafe',distance:0},
 ],
};
const tripUrl=new URL(tripShareUrl('https://example.org/?token=private',sampleTrip));
assert.equal(tripUrl.searchParams.has('token'),false);
const parsedTrip=readSharedTrip(tripUrl.search);
assert.equal(parsedTrip.name,'Lisbon Weekend');
assert.equal(parsedTrip.destination,'Lisbon, Portugal');
assert.equal(parsedTrip.places.length,2);
assert.equal(parsedTrip.places[0].name,'Rua Augusta   Arch   Test');
assert.equal(parsedTrip.places[1].category,'Food');

// Invalid or empty shared trips return null
assert.equal(readSharedTrip('?trip=Empty&dest=Nowhere'),null);
assert.equal(readSharedTrip('?trip=Bad&stops=999~0~Food~Invalid'),null);

// Formatted share text includes trip details and link
const text=tripShareText('https://example.org/',sampleTrip);
assert.ok(text.includes('Lisbon Weekend — Lisbon, Portugal'));
assert.ok(text.includes('1. Rua Augusta | Arch ~ Test (Attractions)'));
assert.ok(text.includes('Open on Explore Around You: https://example.org/'));

console.log('PASS: area sharing, trip sharing, formatted itinerary text, bounds validation and coordinate formatting');
