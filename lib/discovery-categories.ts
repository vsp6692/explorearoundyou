import type {Place} from './places';
export const DISCOVERY_CATEGORIES=[
 {id:'Everything',label:'All places',base:'Everything',icon:'globe'},
 {id:'Food',label:'Food',base:'Food',icon:'food'},
 {id:'Cafes',label:'Cafés',base:'Food',icon:'food'},
 {id:'Stays',label:'Hotels & stays',base:'Stays',icon:'stay'},
 {id:'Beaches',label:'Beaches',base:'Beaches',icon:'beach'},
 {id:'Parks',label:'Parks',base:'Parks',icon:'nature'},
 {id:'Attractions',label:'Attractions',base:'Attractions',icon:'pin'},
 {id:'Nature',label:'Nature',base:'Everything',icon:'nature'},
 {id:'Adventure',label:'Adventure',base:'Fun',icon:'compass'},
 {id:'Shopping',label:'Shopping',base:'Shopping',icon:'bookmark'},
 {id:'Activities',label:'Activities',base:'Fun',icon:'sparkles'},
] as const;
export type DiscoveryCategoryId=typeof DISCOVERY_CATEGORIES[number]['id'];
export function discoveryCategoryIdFor(baseCategory?:string,kind?:string):DiscoveryCategoryId{
 if(kind==='cafe')return 'Cafes';
 if(baseCategory==='Fun')return 'Activities';
 return DISCOVERY_CATEGORIES.some(c=>c.id===baseCategory)?baseCategory as DiscoveryCategoryId:'Everything';
}
export function matchesDiscoveryCategory(place:Place,id:string){
 const kind=place.kind.toLowerCase().replaceAll(' ','_');
 if(id==='Cafes')return place.category==='Food'&&['cafe','coffee_shop','coffee','tea'].includes(kind);
 if(id==='Nature')return place.category==='Parks'||place.category==='Beaches'||['nature_reserve','national_park','forest','wood','viewpoint','picnic_site','waterfall','peak','garden','park'].includes(kind);
 if(id==='Adventure')return ['water_park','adventure_park','theme_park','amusement_park','marina','sports_complex','climbing','hiking','via_ferrata','kayaking','surfing','scuba_diving','sailing'].includes(kind)||place.id.startsWith('mbx:')&&place.category==='Fun';
 return true;
}
