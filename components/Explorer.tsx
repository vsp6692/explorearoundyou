'use client';
import dynamic from 'next/dynamic';
import {useState,useCallback,useRef,useEffect,useMemo} from 'react';
import {discover, distanceKm, type Place} from '../lib/places';
import AccountPanel from './AccountPanel';
import PlaceCard from './PlaceCard';
import {CUISINES} from '../lib/cuisines';
import {discoverySearch} from '../lib/discovery-search';
import {DATA_EVENT,writeDeviceCollection} from '../lib/device-data';
import {createLocationRequest,INITIAL_AREA,FALLBACK_AREA,type LocationFix} from '../lib/location';
import {geocodeJson} from '../lib/geocoding';
import {discoverMapbox,forwardMapbox,hasMapboxSearch,retrieveMapbox,reverseMapbox,suggestMapbox,type MapboxSuggestion} from '../lib/mapbox-search';
import {discoveryPool,searchLocations,type SearchLocation} from '../lib/discovery-pool';
import {readBookmarks} from '../lib/bookmarks';
import {areaShareUrl,readSharedArea,readSharedPlace,readSharedTrip} from '../lib/sharing';
import {pixelIcon} from '../lib/pixel-icons';
import {visitedPlaceIds} from '../lib/exploration';
import {selectDiscoveries} from '../lib/interests';
import {chooseSurprise,rankDiscoveries,surpriseReason} from '../lib/discovery-engagement';
import type {useAccount} from './useAccount';
import AppIcon from './AppIcon';
import {Button,IconButton} from './ui';
import {DISCOVERY_CATEGORIES,discoveryCategoryIdFor,matchesDiscoveryCategory,type DiscoveryCategoryId} from '../lib/discovery-categories';
import DiscoveryCards from './DiscoveryCards';
import {discoverPhotoPlaces,loadMappedPhotoPlaces,type NearbyPhotoPlace} from '../lib/nearby-photos';
import {type CommonsPhoto} from '../lib/photos';
import {defaultPhotoPlaces} from '../lib/default-photo-places';
import JourneyPanel from './JourneyPanel';
import {readVisits,samePlace,type Visit} from '../lib/adventures';
import AdventureSearch from './AdventureSearch';
import {type SearchIntent} from '../lib/search-intent';
import type {Destination} from './WorldMap';
const WorldMap=dynamic(()=>import('./WorldMap'),{ssr:false,loading:()=> <div className="map-loading">Unfolding your world…</div>});

export default function Explorer({account,requestedPlace,requestedCategory,requestVersion,onSavedChange,onVisitsChange,onAddToTrip,onProfileRequest,darkTheme,active=true,savedPlaces,visitMarks,viewMode='explore',itinerary=[],itineraryName='',itineraryVersion=0,onClearItinerary,sharedTripAction}:{account:ReturnType<typeof useAccount>;requestedPlace?:Place|null;requestedCategory?:string;requestVersion?:number;onSavedChange:(places:Place[])=>void;onVisitsChange:(visits:Visit[])=>void;onAddToTrip:(place:Place)=>void;onProfileRequest:()=>void;darkTheme:boolean;active?:boolean;savedPlaces?:Place[];visitMarks?:Visit[];itineraryName?:string;onClearItinerary?:()=>void;viewMode?:'explore'|'map';itinerary?:Place[];itineraryVersion?:number;sharedTripAction?:{label:string;onSave:()=>void}}){
 const gpsRequest=useRef(createLocationRequest()),startupChecked=useRef(false),cameraTarget=useRef<Destination|null>(null),userPanned=useRef(false);
 const [locationStatus,setLocationStatus]=useState('idle');
 const recentSurprises=useRef<Place[]>([]);
 const [welcome,setWelcome]=useState(false);
 useEffect(()=>{try{setWelcome(localStorage.getItem('explorearoundyou-welcome')!=='dismissed')}catch{}},[]);
 function dismissWelcome(){setWelcome(false);try{localStorage.setItem('explorearoundyou-welcome','dismissed')}catch{}}
 const [searchRefresh,setSearchRefresh]=useState(0);const handledSearchRefresh=useRef(0);const autoDiscoveryKey=useRef('');
 const mapboxEnabled=hasMapboxSearch();
 const sessionToken=useRef(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`s-${Date.now()}`);
 const [suggestions,setSuggestions]=useState<MapboxSuggestion[]>([]),[searchFocused,setSearchFocused]=useState(false),[recentSearches,setRecentSearches]=useState<string[]>([]);
 const suggestRequest=useRef<AbortController|null>(null);const reverseRequest=useRef<AbortController|null>(null);const blurTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>{try{const raw=JSON.parse(localStorage.getItem('explorearoundyou-recent-searches')||'[]');if(Array.isArray(raw))setRecentSearches(raw.filter((v):v is string=>typeof v==='string'&&v.trim().length>0).slice(0,6))}catch{}},[]);
 function pushRecentSearch(term:string){
  const clean=term.trim().slice(0,120);if(!clean)return;
  setRecentSearches(prev=>{
   const next=[clean,...prev.filter(item=>item.toLowerCase()!==clean.toLowerCase())].slice(0,6);
   try{localStorage.setItem('explorearoundyou-recent-searches',JSON.stringify(next))}catch{}
   return next;
  });
 }
 function clearRecentSearches(){setRecentSearches([]);try{localStorage.removeItem('explorearoundyou-recent-searches')}catch{}}
 const [searchFilters,setSearchFilters]=useState<ReturnType<typeof discoverySearch>>(null);
 const [profileOpen,setProfileOpen]=useState(false),[categoryId,setCategoryId]=useState<DiscoveryCategoryId>('Everything'),[optionsOpen,setOptionsOpen]=useState(false),[detailExpanded,setDetailExpanded]=useState(false),[gpsOrigin,setGpsOrigin]=useState<LocationFix|null>(null);
 const [sortBy,setSortBy]=useState<'recommended'|'nearest'>('recommended'),[photosOnly,setPhotosOnly]=useState(false),[areaPanned,setAreaPanned]=useState(false);
 const [flat,setFlat]=useState(true);const [cuisine,setCuisine]=useState('all');const [group,setGroup]=useState<Place[]|null>(null);const [preferredOnly,setPreferredOnly]=useState(false);const [resultOrigin,setResultOrigin]=useState<'map'|'network'>('map');
 const [mapCenter,setMapCenter]=useState<Destination>(INITIAL_AREA);const receiveViewport=useCallback((value:Destination)=>{if(cameraTarget.current&&distanceKm(value.lat,value.lon,cameraTarget.current.lat,cameraTarget.current.lon)<.05)cameraTarget.current=null;setMapCenter(value);if(userPanned.current){userPanned.current=false;setAreaPanned(true)}},[]);
 const [mist,setMist]=useState(false);
 useEffect(()=>{try{setMist(localStorage.getItem('explorearoundyou-mist')==='on')}catch{}},[]);
 function toggleMist(){const next=!mist;setMist(next);try{localStorage.setItem('explorearoundyou-mist',next?'on':'off')}catch{setMessage('Mist mode is changed for this session; your browser could not save the setting.')}}
 const [mystery,setMystery]=useState(false);const [revealed,setRevealed]=useState<string[]>([]);
 const [journal,setJournal]=useState(false);const [visits,setVisits]=useState<Visit[]>([]);
 useEffect(()=>{try{setVisits(readVisits(localStorage.getItem('explorearoundyou-visits')))}catch{}},[]);
 function updateVisits(next:Visit[]){try{writeDeviceCollection(localStorage,'explorearoundyou-visits',next);setVisits(next);onVisitsChange(next)}catch(error){setMessage(error instanceof Error?error.message:'Visit marks could not be saved. Your previous progress is kept.')}}
 function toggleVisit(p:Place){updateVisits(visits.some(v=>samePlace(v,p))?visits.filter(v=>!samePlace(v,p)):[...visits,{id:p.id,name:p.name,lat:p.lat,lon:p.lon,category:p.category,kind:p.kind,visitedAt:new Date().toISOString()}])}
 const [intent,setIntent]=useState<SearchIntent|null>(null);
 const [mapVersion,setMapVersion]=useState(0);const visiblePlaces=useRef<Place[]>([]);const receiveVisiblePlaces=useCallback((p:Place[])=>{const signature=(items:Place[])=>items.map(v=>v.id).sort().join('|');if(signature(p)!==signature(visiblePlaces.current)){visiblePlaces.current=p;setMapVersion(v=>v+1)}},[]);
 const [center,setCenter]=useState<Destination>(INITIAL_AREA);const [listOpen,setListOpen]=useState(false);
 const [photoPlaces,setPhotoPlaces]=useState<NearbyPhotoPlace[]>([]),[photoBusy,setPhotoBusy]=useState(true),[cuisinePending,setCuisinePending]=useState(false),[placePhotos,setPlacePhotos]=useState<Record<string,CommonsPhoto>>({});
 const [widerPlaces,setWiderPlaces]=useState<Place[]>([]);const [discoveryError,setDiscoveryError]=useState('');
 const [places,setPlaces]=useState<Place[]>([]);const [selected,setSelected]=useState<Place|null>(null);const [radius,setRadius]=useState(5);const [finding,setFinding]=useState(false);const [pixel,setPixel]=useState(false);const [saved,setSaved]=useState<Place[]>([]);const [collection,setCollection]=useState(false);const [surprise,setSurprise]=useState(false);const request=useRef<AbortController|null>(null);const searchRequest=useRef<AbortController|null>(null);const discoveryCooldown=useRef(0);
 const selectPlace=useCallback((p:Place)=>{setRevealed(ids=>ids.includes(p.id)?ids:[...ids,p.id].slice(-1000));setProfileOpen(false);setJournal(false);setCollection(false);setListOpen(false);setSelected(p);setDetailExpanded(false);setGroup(null);setSurprise(false)},[]);
 useEffect(()=>{try{setSaved(readBookmarks(localStorage.getItem('explorearoundyou-saved')));setPixel(localStorage.getItem('explorearoundyou-style')==='pixel')}catch{}return()=>{request.current?.abort();searchRequest.current?.abort();suggestRequest.current?.abort();reverseRequest.current?.abort()}},[]);
 useEffect(()=>{if(savedPlaces)setSaved(savedPlaces)},[savedPlaces]);
 useEffect(()=>{if(visitMarks)setVisits(visitMarks)},[visitMarks]);
 useEffect(()=>{const refresh=()=>{try{setPixel(localStorage.getItem('explorearoundyou-style')==='pixel');setMist(localStorage.getItem('explorearoundyou-mist')==='on');const raw=JSON.parse(localStorage.getItem('explorearoundyou-recent-searches')||'[]');setRecentSearches(Array.isArray(raw)?raw.filter((v):v is string=>typeof v==='string'&&v.trim().length>0).slice(0,6):[])}catch{setRecentSearches([])}setRevealed([]);setSelected(null);recentSurprises.current=[]};window.addEventListener(DATA_EVENT,refresh);return()=>window.removeEventListener(DATA_EVENT,refresh)},[]);
 function bookmark(p:Place){const next=saved.some(x=>samePlace(x,p))?saved.filter(x=>!samePlace(x,p)):[...saved,p];try{writeDeviceCollection(localStorage,'explorearoundyou-saved',next);setSaved(next);onSavedChange(next)}catch(error){setMessage(error instanceof Error?error.message:'Saved places could not be updated. Your previous collection is kept.')}}
 function useVisiblePlaces(random=false){
  const found=selectDiscoveries(discoveryPool(discoveryPool(visiblePlaces.current,photoPlaces.map(p=>p.place)),widerPlaces),center,radius,category,intent,account.interests,preferredOnly,cuisine).filter(p=>matchesDiscoveryCategory(p,categoryId));
  setGroup(null);setPlaces(found);setSelected(null);setProfileOpen(false);setJournal(false);setCollection(false);setListOpen(!random||!found.length);
  if(found.length){
   if(random){const pick=chooseSurprise(found,recentSurprises.current,selected,account.interests);if(pick){recentSurprises.current=[...recentSurprises.current,pick].slice(-180);selectPlace(pick);moveToDestination(pick);setSurprise(true)}}
   setMessage('');
  }else setMessage(random?'No mapped places match this filter here yet. Try all places, a wider distance, or Search a wider area.':'');
  return found.length;
 }
 async function nearby(random=false,network=false,quiet=false,refresh=false){
  if(!network){request.current?.abort();request.current=null;setFinding(false);useVisiblePlaces(random);return}
  if(request.current&&!mapboxEnabled)return;
  if(!mapboxEnabled){
   const remainingMs=5000-(Date.now()-discoveryCooldown.current);
   if(remainingMs>0){setDiscoveryError(`Please wait ${Math.ceil(remainingMs/1000)}s before another online search.`);return}
   discoveryCooldown.current=Date.now();
  }
  request.current?.abort();const controller=new AbortController();request.current=controller;const timer=setTimeout(()=>controller.abort(),20000);
  setFinding(true);setDiscoveryError('');setMessage(quiet?'':'Searching nearby places…');if(!quiet){setGroup(null);setProfileOpen(false);setJournal(false);setSelected(null);setCollection(false)};
  try{
   let returned:Place[];
   if(mapboxEnabled){
    try{returned=await discoverMapbox(center.lat,center.lon,radius,categoryId,controller.signal,cuisine,refresh)}
    catch(mbxErr){if(controller.signal.aborted)throw mbxErr;returned=await discover(center.lat,center.lon,radius,category,controller.signal,cuisine,refresh)}
   }else{
    returned=await discover(center.lat,center.lon,radius,category,controller.signal,cuisine,refresh);
   }
   const found=selectDiscoveries(returned,center,radius,category,intent,account.interests,preferredOnly,cuisine).filter(p=>matchesDiscoveryCategory(p,categoryId));
   if(request.current!==controller)return;
   if(returned.length)setWiderPlaces(previous=>discoveryPool(previous,returned));
   if(!quiet)setListOpen(true);setMessage('');
   if(found.length||returned.length)setDiscoveryError('');
   else setDiscoveryError('No new matches returned. Previously loaded discoveries remain available. Try another cuisine, distance or area.');
  }catch(error){if(request.current===controller){setMessage('');setDiscoveryError(controller.signal.aborted?'The online search timed out. Loaded discoveries are still available.':error instanceof Error?error.message:'Online discovery is unavailable. Loaded map places still work.');if(!quiet)setListOpen(true)}}
  finally{clearTimeout(timer);if(request.current===controller){setFinding(false);request.current=null}}
 }
 const [destination,setDestination]=useState<Destination>(INITIAL_AREA);const [query,setQuery]=useState('');const [results,setResults]=useState<SearchLocation[]>([]);const [category,setCategory]=useState('Everything');const [dark,setDark]=useState(false);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const error=useCallback((m:string)=>setMessage(m),[]);
 function moveToDestination(next:Destination){cameraTarget.current=next;setDestination(next)}
 function cancelLocation(){gpsRequest.current.cancel();setLocationStatus(s=>s==='requesting'?'idle':s)}
 const userMapMove=useCallback(()=>{gpsRequest.current.cancel();cameraTarget.current=null;userPanned.current=true;setLocationStatus(s=>s==='requesting'?'idle':s)},[]);
 useEffect(()=>{request.current?.abort();request.current=null;setFinding(false);setDiscoveryError('');setGroup(null)},[center.lat,center.lon,radius,category,cuisine,intent,preferredOnly,account.interests]);
 useEffect(()=>{setWiderPlaces([])},[center.lat,center.lon]);
 useEffect(()=>{setPlaces(selectDiscoveries(discoveryPool(discoveryPool(visiblePlaces.current,photoPlaces.map(p=>p.place)),widerPlaces),center,radius,category,intent,account.interests,preferredOnly,cuisine).filter(p=>matchesDiscoveryCategory(p,categoryId)));setResultOrigin(widerPlaces.length?'network':'map')},[mapVersion,center.lat,center.lon,radius,category,intent,account.interests,preferredOnly,cuisine,widerPlaces,photoPlaces,categoryId]);
 useEffect(()=>{if(center.name==='Choose an area')return;const controller=new AbortController();let active=true;const timer=setTimeout(()=>controller.abort(),18000);setPhotoBusy(true);const initial=defaultPhotoPlaces(center.lat,center.lon,radius);setPhotoPlaces(initial);setPlacePhotos(old=>({...old,...Object.fromEntries(initial.map(item=>[item.place.id,item.photo]))}));void discoverPhotoPlaces(center.lat,center.lon,radius,controller.signal).then(items=>{if(!controller.signal.aborted){const merged=[...initial,...items.filter(item=>!initial.some(p=>p.place.id===item.place.id))];setPhotoPlaces(merged);setPlacePhotos(old=>Object.fromEntries(Object.entries({...old,...Object.fromEntries(merged.map(item=>[item.place.id,item.photo]))}).slice(-200)))}}).catch(()=>{}).finally(()=>{clearTimeout(timer);if(active)setPhotoBusy(false)});return()=>{active=false;clearTimeout(timer);controller.abort()}},[center.lat,center.lon,radius]);
  useEffect(()=>{if(locationStatus==='requesting'||center.name==='Choose an area'||cameraTarget.current||selected||distanceKm(center.lat,center.lon,mapCenter.lat,mapCenter.lon)<.65)return;const timer=setTimeout(()=>setCenter(mapCenter),1200);return()=>clearTimeout(timer)},[mapCenter.lat,mapCenter.lon,center.lat,center.lon,selected?.id,locationStatus]);
 const attemptedPhotos=useRef(new Set<string>());const mappedPhotoKey=places.filter(p=>(p.photoTitle||p.wikidata)&&!placePhotos[p.id]&&!attemptedPhotos.current.has(p.id)).slice(0,8).map(p=>p.id);const mappedPhotoKeyJson=JSON.stringify(mappedPhotoKey);
 useEffect(()=>{if(!mappedPhotoKey.length)return;const wanted=places.filter(p=>mappedPhotoKey.includes(p.id));const controller=new AbortController();let active=true;const timer=setTimeout(()=>controller.abort(),12000);void loadMappedPhotoPlaces(wanted,controller.signal).then(items=>{if(active){for(const p of wanted)attemptedPhotos.current.add(p.id);setPlacePhotos(old=>({...old,...Object.fromEntries(items.map(item=>[item.place.id,item.photo]))}))}}).catch(()=>{}).finally(()=>{clearTimeout(timer)});return()=>{active=false;clearTimeout(timer);controller.abort()}},[mappedPhotoKeyJson]);
  useEffect(()=>{if(!account.interests.length)setPreferredOnly(false)},[account.interests]);
 useEffect(()=>{const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!document.querySelector('[aria-modal="true"]')){setOptionsOpen(false);setDetailExpanded(false);setProfileOpen(false);setJournal(false);setSelected(null);setCollection(false);setListOpen(false);setResults([]);setSuggestions([]);setSearchFocused(false);setMessage('')}};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape)},[]);
 useEffect(()=>{try{setDark(localStorage.getItem('explorearoundyou-theme')==='dark')}catch{}},[]);
 useEffect(()=>{
  const place=readSharedPlace(window.location.search);
  if(place){setCenter(place);moveToDestination(place);setSelected(place);setMessage('A shared location. Its name and category were provided by the sender.');return}
  const area=readSharedArea(window.location.search);
  if(area){
   const option=DISCOVERY_CATEGORIES.find(c=>c.id===area.categoryId);
   setCategoryId(area.categoryId);setCategory(option?.base||'Everything');setCuisine(area.categoryId==='Cafes'?'cafe':'all');setRadius(area.radius);
   const dest={name:area.name,lat:area.lat,lon:area.lon};
   setCenter(dest);setMapCenter(dest);moveToDestination(dest);setMessage(`Viewing shared area: ${area.name}`);
  }
 },[]);
 useEffect(()=>{if(!profileOpen&&!journal&&!collection&&!listOpen&&!selected)return;const previous=document.activeElement;const frame=requestAnimationFrame(()=>{const panel=document.querySelector<HTMLElement>('.place-card');if(panel){panel.tabIndex=-1;panel.focus({preventScroll:true})}});return()=>{cancelAnimationFrame(frame);if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true})}},[profileOpen,journal,collection,listOpen,selected?.id]);

 useEffect(()=>{setDark(darkTheme)},[darkTheme]);
 useEffect(()=>{if(requestVersion===undefined)return;if(requestVersion===0&&!requestedPlace&&readSharedPlace(window.location.search))return;setCategory(requestedCategory||'Everything');setCategoryId(discoveryCategoryIdFor(requestedCategory));setCuisine('all');setIntent(null);setListOpen(itinerary.length>0);setCollection(false);setJournal(false);setSelected(requestedPlace||null);if(requestedPlace){cancelLocation();setCenter(requestedPlace);moveToDestination(requestedPlace)}},[requestVersion,requestedPlace,requestedCategory]);
  const selectGroup=useCallback((items:Place[])=>{setGroup(items);setListOpen(true);setSelected(null);setProfileOpen(false);setCollection(false);setJournal(false)},[]);
 useEffect(()=>{
  if(!mapboxEnabled||!searchFocused||query.trim().length<2){suggestRequest.current?.abort();setSuggestions([]);return}
  const controller=new AbortController();suggestRequest.current?.abort();suggestRequest.current=controller;
  const timer=setTimeout(()=>{
   const prox=center.name==='Choose an area'?null:center;
   void suggestMapbox(query,prox,sessionToken.current,controller.signal).then(items=>{if(!controller.signal.aborted)setSuggestions(items)}).catch(()=>{});
  },220);
  return()=>{clearTimeout(timer);controller.abort()};
 },[query,searchFocused,mapboxEnabled,center.lat,center.lon,center.name]);
 useEffect(()=>{
  if(!active||itinerary.length||center.name==='Choose an area'||locationStatus==='requesting'){setCuisinePending(false);return}
  const explicitPhrase=searchRefresh!==handledSearchRefresh.current;
  const needsCuisine=category==='Food'&&cuisine!=='all';
  const localMatches=selectDiscoveries(discoveryPool(visiblePlaces.current,photoPlaces.map(p=>p.place)),center,radius,category,intent,account.interests,preferredOnly,cuisine).filter(p=>matchesDiscoveryCategory(p,categoryId)).length;
  const key=[center.lat.toFixed(3),center.lon.toFixed(3),radius,category,categoryId,cuisine].join(':');
  const needsAuto=mapboxEnabled?autoDiscoveryKey.current!==key||explicitPhrase:explicitPhrase||needsCuisine||(category!=='Everything'&&localMatches<6&&autoDiscoveryKey.current!==key);
  if(!needsAuto){setCuisinePending(false);return}
  if(explicitPhrase)handledSearchRefresh.current=searchRefresh;
  autoDiscoveryKey.current=key;
  setCuisinePending(true);
  const wait=mapboxEnabled?350:Math.max(450,5000-(Date.now()-discoveryCooldown.current));
  const timer=setTimeout(()=>{setCuisinePending(false);void nearby(false,true,true)},wait);
  return()=>{clearTimeout(timer);setCuisinePending(false)};
 },[category,categoryId,cuisine,center.lat,center.lon,radius,searchRefresh,active,locationStatus,mapboxEnabled]);
 function chooseCard(p:Place){selectPlace(p);moveToDestination(p)}
 async function pickSuggestion(item:MapboxSuggestion){
  setSuggestions([]);setSearchFocused(false);setResults([]);setQuery(item.name);pushRecentSearch(item.name);
  cancelLocation();onClearItinerary?.();setAreaPanned(false);
  searchRequest.current?.abort();const controller=new AbortController();searchRequest.current=controller;
  setBusy(true);setMessage('');
  try{
   const prox=center.name==='Choose an area'?null:center;
   const loc=await retrieveMapbox(item.mapboxId,sessionToken.current,prox,controller.signal);
   sessionToken.current=typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`s-${Date.now()}`;
   if(searchRequest.current!==controller||!loc)return;
   if(loc.place){
    setWiderPlaces(prev=>discoveryPool(prev,[loc.place!]));
    setCenter(loc);moveToDestination(loc);selectPlace(loc.place);
   }else{
    setCenter(loc);moveToDestination(loc);setSelected(null);
   }
  }catch{if(searchRequest.current===controller)setMessage('Could not load that location right now. Try pressing Find.')}
  finally{if(searchRequest.current===controller){searchRequest.current=null;setBusy(false)}}
 }
 async function runSearch(rawQuery:string){
  const q=rawQuery.trim();if(!q||busy)return;void account.record(q);pushRecentSearch(q);
  setSuggestions([]);setSearchFocused(false);
  let locationQuery=q;
  try{const parsed=discoverySearch(q);if(parsed&&!parsed.destination&&/\bnear me\b/i.test(q)){const fix=await locate();if(!fix)return}if(parsed?.destination){locationQuery=parsed.destination;setSearchFilters(parsed)}else if(parsed){onClearItinerary?.();setCategory(parsed.category);setCategoryId(parsed.categoryId as DiscoveryCategoryId);setCuisine(parsed.cuisine);if(parsed.radius!==undefined)setRadius(parsed.radius);setIntent(null);setPreferredOnly(false);setGroup(null);setSelected(null);setListOpen(true);setResults([]);setSearchRefresh(n=>n+1);return}else setSearchFilters(null)}catch(error){setMessage(error instanceof Error?error.message:'Try a distance up to 10 km.');return}
  cancelLocation();setSelected(null);setProfileOpen(false);setCollection(false);setJournal(false);setListOpen(false);
  searchRequest.current?.abort();const controller=new AbortController();searchRequest.current=controller;
  const timer=setTimeout(()=>controller.abort(),12000);setBusy(true);setResults([]);setMessage('');
  try{
   let found:SearchLocation[]=[];
   if(mapboxEnabled){
    const prox=center.name==='Choose an area'?null:center;
    try{found=await forwardMapbox(locationQuery,prox,undefined,controller.signal)}catch{}
   }
   if(!found.length&&!controller.signal.aborted){
    const url=new URL(process.env.NEXT_PUBLIC_GEOCODER_URL||'https://nominatim.openstreetmap.org/search');url.search=new URLSearchParams({q:locationQuery,format:'json',limit:'20',extratags:'1'}).toString();
    found=searchLocations(await geocodeJson(url,controller.signal));
   }
   if(searchRequest.current!==controller)return;
   const matchedPlaces=found.flatMap(item=>item.place?[item.place]:[]);
   if(matchedPlaces.length)setWiderPlaces(prev=>discoveryPool(prev,matchedPlaces));
   setResults(found);if(!found.length)setMessage('No places found. Try a nearby town or a different spelling.');
  }catch{if(searchRequest.current===controller)setMessage(controller.signal.aborted?'Location search timed out. You can retry or explore the map.':'Location search is unavailable right now. You can retry or explore the map.')}
  finally{clearTimeout(timer);if(searchRequest.current===controller){searchRequest.current=null;setBusy(false)}}
 }
 async function search(e:React.FormEvent){e.preventDefault();await runSearch(query)}
 function cancelSearch(){searchRequest.current?.abort();searchRequest.current=null;setBusy(false);setResults([]);setMessage('Location search cancelled.')}
 function cancelDiscovery(){request.current?.abort();request.current=null;setFinding(false);setMessage('');setDiscoveryError('Online search cancelled. Loaded discoveries are still available.')}
 function clearFilters(){setSelected(null);setCategoryId('Everything');setCuisine('all');setCategory('Everything');setIntent(null);setPreferredOnly(false);setPhotosOnly(false);setSortBy('recommended');setDiscoveryError('');setGroup(null)}
 async function shareArea(){
  if(center.name==='Choose an area')return;
  const url=areaShareUrl(window.location.origin,{name:areaName,lat:center.lat,lon:center.lon,categoryId,radius});
  if(navigator.share){try{await navigator.share({title:`${discoveryTitle} in ${areaName}`,text:'Explore this area on Explore Around You',url});return}catch(err){if(err instanceof Error&&err.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(url);setMessage('Area link copied to clipboard.')}catch{setMessage(url)}
 }
 const dropPin=useCallback((coords:{lat:number;lon:number})=>{
  const id=`map:pin:${coords.lat.toFixed(5)}:${coords.lon.toFixed(5)}`;
  const pin:Place={id,name:'Dropped pin',lat:coords.lat,lon:coords.lon,category:'Attractions',kind:'dropped pin',distance:0};
  selectPlace(pin);
  if(hasMapboxSearch()){
   reverseRequest.current?.abort();const controller=new AbortController();reverseRequest.current=controller;
   void reverseMapbox(coords.lat,coords.lon,controller.signal).then(resolved=>{
    if(!controller.signal.aborted&&resolved)setSelected(cur=>cur&&cur.id===id?{...cur,name:resolved.name,address:resolved.address}:cur);
   }).catch(()=>{});
  }
 },[selectPlace]);
 function searchThisArea(){
  setAreaPanned(false);setSelected(null);setGroup(null);setCenter(mapCenter);setSearchRefresh(n=>n+1);
 }

 async function locate(startup=false){
  if(!window.isSecureContext){setLocationStatus('unavailable');setMessage('Location needs HTTPS. Search for a city instead.');if(startup){setCenter(FALLBACK_AREA);moveToDestination(FALLBACK_AREA)}return null}
  setLocationStatus('requesting');setMessage('Finding your current location…');
  const result=await gpsRequest.current.request(navigator.geolocation);
  if(result.status==='cancelled')return null;
  setLocationStatus(result.status);
  if(result.status==='located'){
   const here={name:result.fix.accuracy>1000?'Your approximate location':'Your location',lat:result.fix.lat,lon:result.fix.lon};
   setGpsOrigin(result.fix);setSelected(null);setCenter(here);setMapCenter(here);moveToDestination(here);
   setMessage(result.fix.accuracy>1000?`Approximate location (accuracy about ${Math.round(result.fix.accuracy/1000)} km). You can search for a more precise area.`:'Exploring near your current location.');return result.fix;
  }
  setMessage(result.message+(startup?' Showing Chennai as an example area.':''));
  if(startup){setCenter(FALLBACK_AREA);setMapCenter(FALLBACK_AREA);moveToDestination(FALLBACK_AREA)}return null;
 }
 useEffect(()=>{
  if(!active){cancelLocation();return}
  const view=new URLSearchParams(window.location.search).get('view');
  if(startupChecked.current||requestedPlace||itinerary.length||readSharedPlace(window.location.search)||readSharedArea(window.location.search)||readSharedTrip(window.location.search)||(view&&!['explore','map'].includes(view)))return;
  startupChecked.current=true;let completed=false;
  void locate(true).finally(()=>{completed=true});
  return()=>{gpsRequest.current.cancel();if(!completed)startupChecked.current=false};
 },[active]);
 function chooseCategory(id:DiscoveryCategoryId){onClearItinerary?.();const option=DISCOVERY_CATEGORIES.find(c=>c.id===id)!;setCategoryId(id);setCategory(option.base);setCuisine(id==='Cafes'?'cafe':'all');setIntent(null);setSelected(null);setDetailExpanded(false);setListOpen(false)}
 const areaName=center.name==='This map area'?'This map area':center.name.split(',').slice(0,2).join(',');
 const distanceLabel=gpsOrigin?gpsOrigin.accuracy>1000?'from your approximate location':'from you':'from map area';
 const photoCount=useMemo(()=>places.filter(p=>!!placePhotos[p.id]).length,[places,placePhotos]);
 const visualPlaces=useMemo(()=>{
  const source=itinerary.length?itinerary:group||places;
  const filtered=!itinerary.length&&photosOnly?source.filter(p=>!!placePhotos[p.id]):source;
  const ordered=itinerary.length?filtered:sortBy==='nearest'?[...filtered].sort((a,b)=>a.distance-b.distance):rankDiscoveries(filtered,placePhotos,account.interests);
  return gpsOrigin?ordered.map(p=>({...p,distance:distanceKm(gpsOrigin.lat,gpsOrigin.lon,p.lat,p.lon)})):ordered;
 },[group,places,placePhotos,account.interests,itinerary,gpsOrigin,photosOnly,sortBy]);
 const showSearchHere=areaPanned&&!selected&&center.name!=='Choose an area'&&locationStatus!=='requesting'&&distanceKm(center.lat,center.lon,mapCenter.lat,mapCenter.lon)>=.5;
 const panelOpen=!!selected||listOpen||collection||journal||profileOpen;
 const discoveryTitle=DISCOVERY_CATEGORIES.find(c=>c.id===categoryId)?.label||'Nearby places';
 return <main id="explore-main" tabIndex={-1} className={`explorer discovery premium-explorer clean-maps-layout mode-${viewMode} ${dark?'dark':''} ${pixel?'pixel-world':''} ${panelOpen?'panel-open':''} ${detailExpanded?'detail-expanded':''}`}>
  <section className="canvas">
   <div className="explore-workspace">
    <div className="map-pane">
     <WorldMap destination={destination} onError={error} places={itinerary.length?itinerary:places} photos={placePhotos} selectedId={selected?.id} selectedPlace={selected} onUserMapMove={userMapMove} onDropPin={dropPin} onSelect={selectPlace} onGroup={selectGroup} pixel={pixel} onVisiblePlaces={receiveVisiblePlaces} mystery={mystery} revealed={revealed} flat={flat} dark={dark} onViewportChange={receiveViewport} mist={mist} visits={visits} itinerary={itinerary} itineraryVersion={itineraryVersion}/>
     <div className="floating-map-top">
      <nav className="categories floating-categories" aria-label="Explore categories">{DISCOVERY_CATEGORIES.map(option=><button key={option.id} className={categoryId===option.id?'active':''} aria-pressed={categoryId===option.id} onClick={()=>chooseCategory(option.id)}><AppIcon name={option.icon} size={16}/>{option.label}</button>)}</nav>
      {categoryId==='Food'&&<div className="cuisine-picker simple-cuisines floating-cuisines" aria-label="Choose a cuisine"><div>{CUISINES.map(c=><button key={c.id} aria-pressed={cuisine===c.id} onClick={()=>{setSelected(null);setCuisine(c.id);setListOpen(false)}}>{c.label}</button>)}</div>{(finding||cuisinePending)&&<span className="cuisine-loading" role="status">Searching nearby places…</span>}</div>}
      {showSearchHere&&<button className="search-this-area-pill" onClick={searchThisArea}><AppIcon name="search" size={14}/>Search this area</button>}
     </div>
     <div className="map-action-bar"><Button className="surprise-fab" onClick={()=>nearby(true)}><AppIcon name="sparkles" size={16}/>Surprise me</Button><IconButton icon="layers" label="Map layers and options" aria-expanded={optionsOpen} onClick={()=>setOptionsOpen(!optionsOpen)}/></div>
     <div className="map-location-control"><IconButton icon="locate" label="Find my location" onClick={()=>locate()}/></div>
     {optionsOpen&&<aside className="map-options-panel" aria-label="Map layers and options"><div className="options-heading"><h2>Map layers &amp; filters</h2><IconButton icon="close" label="Close map options" onClick={()=>setOptionsOpen(false)}/></div>
      <div className="options-group"><span className="options-label">Map style</span><div className="segmented-pills"><button aria-pressed={!pixel} onClick={()=>{setPixel(false);try{localStorage.setItem('explorearoundyou-style','classic')}catch{}}}>Nature</button><button aria-pressed={pixel} onClick={()=>{setPixel(true);try{localStorage.setItem('explorearoundyou-style','pixel')}catch{}}}>Pixel World</button></div></div>
      <div className="options-group"><span className="options-label">Perspective</span><div className="segmented-pills"><button aria-pressed={flat} onClick={()=>setFlat(true)}>2D Flat</button><button aria-pressed={!flat} onClick={()=>setFlat(false)}>3D Buildings</button></div></div>
      <div className="options-group"><span className="options-label">Search radius</span><div className="segmented-pills">{[1,3,5,10].map(n=><button key={n} aria-pressed={radius===n} onClick={()=>{setSelected(null);setRadius(n)}}>{n} km</button>)}</div></div>
      <div className="option-buttons"><Button disabled={!account.interests.length} aria-pressed={preferredOnly} onClick={()=>setPreferredOnly(!preferredOnly)}>For you {preferredOnly?'on':'off'}</Button><Button onClick={onProfileRequest}>Interests</Button></div>
      <details className="optional-adventures"><summary>More ways to explore</summary><Button aria-pressed={mist} onClick={toggleMist}>Exploration mist {mist?'on':'off'}</Button><Button aria-pressed={mystery} onClick={()=>setMystery(!mystery)}>Mystery pins {mystery?'on':'off'}</Button><Button onClick={()=>{setJournal(true);setSelected(null);setOptionsOpen(false)}}>Three-stop ideas &amp; badges</Button><AdventureSearch onApply={parsed=>{void account.record(`${parsed.category} within ${parsed.radius??radius} km`,parsed.category);setCategory(parsed.category);setCategoryId(discoveryCategoryIdFor(parsed.category,parsed.kind));setCuisine(parsed.kind==='cafe'?'cafe':'all');if(parsed.radius!==undefined)setRadius(parsed.radius);setIntent(parsed);setSelected(null);setOptionsOpen(false)}}/></details>{finding?<Button onClick={cancelDiscovery}>Cancel online search</Button>:<Button onClick={()=>nearby(false,true,false,!!discoveryError)}>Search a wider area</Button>}{discoveryError&&<div className="discovery-error" role="status"><span>{discoveryError}</span>{!finding&&<Button variant="quiet" onClick={()=>nearby(false,true,false,true)}>Retry</Button>}</div>}</aside>}
    </div>
    <div className="explore-search-dock">
     <div className="explore-bar-row">
      <form onSubmit={search} className="search maps-search-pill">
       <AppIcon name="search" size={18}/>
       <input aria-label="Search for a city, town or place" placeholder="Search places, restaurants, or cities" maxLength={200} value={query} onFocus={()=>{if(blurTimer.current){clearTimeout(blurTimer.current);blurTimer.current=null}setSearchFocused(true)}} onBlur={()=>{blurTimer.current=setTimeout(()=>setSearchFocused(false),180)}} onChange={e=>{if(blurTimer.current){clearTimeout(blurTimer.current);blurTimer.current=null}setSearchFocused(true);setQuery(e.target.value);if(results.length)setResults([])}}/>
       {query&&<IconButton icon="close" label="Clear search" className="clear-search-btn" onClick={()=>{setQuery('');setResults([]);setSuggestions([])}}/>}
       {busy?<Button variant="quiet" type="button" onClick={cancelSearch}>Cancel</Button>:<Button variant="primary" disabled={!query.trim()}>Find</Button>}
      </form>
      <div className="explore-header-actions">
       <IconButton icon="share" label="Share this map area" disabled={center.name==='Choose an area'} onClick={shareArea}/>
       <IconButton icon="profile" label="Preferences and profile" className="mobile-profile-btn" onClick={onProfileRequest}/>
      </div>
     </div>
     <div className="explore-location-strip">
      <AppIcon name="pin" size={13}/>
      <h1>{locationStatus==='requesting'?'Finding your location…':areaName}</h1>
      <small>{gpsOrigin&&distanceKm(center.lat,center.lon,gpsOrigin.lat,gpsOrigin.lon)<.05?'Near your location':'Selected area'}</small>
     </div>
     {searchFocused&&suggestions.length>0&&!results.length&&<div className="results suggest-results" role="listbox" aria-label="Search suggestions">{suggestions.map(item=><button key={item.mapboxId} type="button" onMouseDown={e=>{e.preventDefault();void pickSuggestion(item)}}><AppIcon name={item.category==='Food'?'food':item.category==='Stays'?'stay':item.category==='Parks'?'nature':item.category==='Beaches'?'beach':'pin'} size={17}/><span className="suggest-copy"><strong>{item.name}</strong>{item.subtitle&&<small>{item.subtitle}</small>}</span>{item.distanceMeters!==undefined&&<em className="suggest-dist">{item.distanceMeters<1000?`${Math.round(item.distanceMeters)} m`:`${(item.distanceMeters/1000).toFixed(1)} km`}</em>}</button>)}</div>}
     {searchFocused&&!query.trim()&&recentSearches.length>0&&!results.length&&<div className="results recent-results"><div className="recent-header"><span>Recent searches</span><button type="button" onMouseDown={e=>{e.preventDefault();clearRecentSearches()}}>Clear</button></div>{recentSearches.map(term=><button key={term} type="button" onMouseDown={e=>{e.preventDefault();setQuery(term);void runSearch(term)}}><AppIcon name="search" size={16}/><span>{term}</span></button>)}</div>}
     {results.length>0&&<div className="results">{results.map((r,i)=><button key={i} onClick={()=>{cancelLocation();onClearItinerary?.();setAreaPanned(false);if(searchFilters){setCategory(searchFilters.category);setCategoryId(searchFilters.categoryId as DiscoveryCategoryId);setCuisine(searchFilters.cuisine);if(searchFilters.radius!==undefined)setRadius(searchFilters.radius);setIntent(null);setPreferredOnly(false);setSearchRefresh(n=>n+1)}setSearchFilters(null);setCenter(r);moveToDestination(r);if(r.place){setWiderPlaces(prev=>discoveryPool(prev,[r.place!]));selectPlace(r.place)}else setSelected(null);setResults([]);setMessage('')}}><AppIcon name={r.place?.category==='Food'?'food':r.place?.category==='Stays'?'stay':'pin'} size={18}/><span className="suggest-copy"><strong>{r.place?r.place.name:r.name.split(',')[0]}</strong><small>{r.place?.address||r.name}</small></span></button>)}<Button variant="quiet" onClick={()=>setResults([])}>Close results</Button></div>}
    </div>
    <div className={`discovery-panel ${listOpen||journal||collection||detailExpanded?'panel-expanded':''} ${selected?'has-selection':''}`}>
     {selected&&!listOpen&&!journal&&!collection&&<PlaceCard key={selected.id} place={selected} center={gpsOrigin||center} surprise={surprise} saved={saved.some(p=>samePlace(p,selected))} visited={visits.some(v=>samePlace(v,selected))} onClose={()=>{setSelected(null);setDetailExpanded(false)}} onSave={bookmark} onVisit={toggleVisit} onAddToTrip={onAddToTrip} onExploreHere={selected.kind==='dropped pin'?()=>{const next={name:`Near ${selected.lat.toFixed(3)}, ${selected.lon.toFixed(3)}`,lat:selected.lat,lon:selected.lon};setAreaPanned(false);setCenter(next);setMapCenter(next);moveToDestination(next);setSelected(null);setSearchRefresh(n=>n+1)}:undefined} photo={placePhotos[selected.id]} onPhoto={photo=>setPlacePhotos(old=>({...old,[selected.id]:photo}))} onExpand={setDetailExpanded} distanceLabel={distanceLabel} reason={surprise?surpriseReason(selected,account.interests):undefined}/>}
     {journal&&<JourneyPanel places={places.length?places:visiblePlaces.current} center={center} radius={radius} visits={visits} onSelect={p=>{selectPlace(p);moveToDestination(p)}} onClose={()=>setJournal(false)} mist={mist} onToggleMist={toggleMist} onReset={()=>{updateVisits([]);setRevealed([]);setMessage('Visit progress cleared. Saved places are kept.')}}/>}
     {collection&&<aside className="place-card"><IconButton icon="close" label="Close saved places" onClick={()=>setCollection(false)}/><h2>Places worth keeping</h2><DiscoveryCards expanded places={saved} photos={placePhotos} saved={saved} onSave={bookmark} distanceLabel={distanceLabel} busy={false} category="Saved places" onSelect={chooseCard} onBrowse={()=>{}} onClear={clearFilters}/></aside>}
     {!selected&&!journal&&!collection&&<><div className="panel-handle"/><div className="discovery-panel-heading"><div><h2>{itineraryName?itineraryName:listOpen?'Places to explore':viewMode==='map'?'Around this area':discoveryTitle==='All places'?'Explore nearby':discoveryTitle}</h2><p>{itinerary.length||visualPlaces.length} {itinerary.length?'trip stops':resultOrigin==='network'?'places':'map places'} · {radius} km · {distanceLabel}</p></div><div className="panel-heading-actions">{sharedTripAction&&<Button variant="primary" onClick={sharedTripAction.onSave}>{sharedTripAction.label}</Button>}{itinerary.length>0&&<Button variant="quiet" onClick={onClearItinerary}>Exit trip</Button>}<Button variant="quiet" aria-expanded={listOpen} onClick={()=>{setGroup(null);setListOpen(!listOpen)}}>{listOpen?'Less':'See all'}<AppIcon name={listOpen?'close':'arrow'} size={15}/></Button></div></div>{!itinerary.length&&places.length>1&&<div className="panel-filter-chips" role="group" aria-label="Sort and filter results"><button aria-pressed={sortBy==='recommended'} onClick={()=>setSortBy('recommended')}>Recommended</button><button aria-pressed={sortBy==='nearest'} onClick={()=>setSortBy('nearest')}>Nearest</button>{photoCount>0&&<button aria-pressed={photosOnly} onClick={()=>setPhotosOnly(!photosOnly)}>Photos ({photoCount})</button>}</div>}{finding&&listOpen&&<div className="discovery-progress" role="status">Finding more places…<Button variant="quiet" onClick={cancelDiscovery}>Cancel</Button></div>}{welcome&&!account.interests.length&&!listOpen&&viewMode==='explore'&&<div className="welcome-preferences slim-welcome"><button onClick={()=>{dismissWelcome();onProfileRequest()}}><AppIcon name="heart" size={15}/><span>Personalize with your interests</span></button><button className="skip-welcome" onClick={dismissWelcome} aria-label="Dismiss interests suggestion"><AppIcon name="close" size={14}/></button></div>}<DiscoveryCards expanded={listOpen} places={visualPlaces} photos={placePhotos} saved={saved} onSave={bookmark} distanceLabel={distanceLabel} busy={photoBusy||finding||cuisinePending} category={discoveryTitle} onSelect={chooseCard} onBrowse={()=>setListOpen(true)} onClear={photosOnly?()=>setPhotosOnly(false):category==='Food'&&cuisine!=='all'?()=>setCuisine('all'):clearFilters} resetLabel={photosOnly?'Show all matches':category==='Food'&&cuisine!=='all'?'Show all food':'Show all places'} onSearchWider={!itinerary.length&&center.name!=='Choose an area'?()=>nearby(false,true,false,!!discoveryError):undefined}/>{discoveryError&&<div className="discovery-error" role="status"><span>{listOpen?discoveryError:'Online search unavailable. Showing loaded map places.'}</span>{!finding&&<Button variant="quiet" onClick={()=>nearby(false,true,false,true)}>Retry</Button>}</div>}</>}
    </div>
   </div>
   {message&&<div className="toast" role="status"><span>{message}</span><IconButton icon="close" label="Dismiss notification" onClick={()=>setMessage('')}/></div>}
  </section>
 </main>;
}
