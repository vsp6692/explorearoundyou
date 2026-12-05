'use client';
import {useEffect,useState} from 'react';
import {distanceKm,type Place} from '../lib/places';
import {loadPlaceDetails} from '../lib/place-details';
import {cuisineNames} from '../lib/cuisines';
import {placeSource,placeWebsite} from '../lib/place-sources';
import {formatCoords,placeShareUrl} from '../lib/sharing';
import type {CommonsPhoto} from '../lib/photos';
import PlacePhoto from './PlacePhoto';
import AppIcon from './AppIcon';
import {Button,IconButton} from './ui';
type Props={place:Place;center:{lat:number;lon:number};surprise:boolean;saved:boolean;visited:boolean;onClose:()=>void;onSave:(place:Place)=>void;onVisit:(place:Place)=>void;onAddToTrip?:(place:Place)=>void;onExploreHere?:()=>void;photo?:CommonsPhoto;onPhoto?:(photo:CommonsPhoto)=>void;onExpand?:(expanded:boolean)=>void;distanceLabel?:string;reason?:string};
export default function PlaceCard({place,center,surprise,saved,visited,onClose,onSave,onVisit,onAddToTrip,onExploreHere,photo,onPhoto,onExpand,distanceLabel='from map area',reason}:Props){
 const isDropped=place.kind==='dropped pin';
 const isMapbox=place.id.startsWith('mbx:');
 const [detail,setDetail]=useState(place),[status,setStatus]=useState(isDropped||isMapbox?'':'Finding mapped details…'),[retry,setRetry]=useState(0),[busy,setBusy]=useState(!isDropped&&!isMapbox),[expanded,setExpanded]=useState(false),[previewPhoto,setPreviewPhoto]=useState(photo);
 const [copiedKey,setCopiedKey]=useState<'share'|'coords'|'address'|'phone'|''>(''),[manualShare,setManualShare]=useState('');
 useEffect(()=>{setDetail(cur=>cur.id===place.id?{...cur,name:place.name,address:place.address||cur.address}:place)},[place.id,place.name,place.address]);
 useEffect(()=>{if(photo)setPreviewPhoto(photo)},[photo]);
 useEffect(()=>{
  if(isDropped||(isMapbox&&retry===0)){setBusy(false);setStatus('');return}
  const controller=new AbortController();let active=true;const timer=setTimeout(()=>controller.abort(),14000);setBusy(true);setStatus('Finding mapped details…');
  void loadPlaceDetails(place,controller.signal,retry>0).then(value=>{if(active){setDetail(value);setStatus('')}}).catch((error:unknown)=>{if(!active)return;const msg=controller.signal.aborted?'Extra details timed out. Save and directions still work.':error instanceof Error&&error.message.includes('No unambiguous')?'No additional community record matched this place. Save and directions still work.':'Extra details are unavailable right now. Save and directions still work.';setStatus(msg)}).finally(()=>{clearTimeout(timer);if(active)setBusy(false)});
  return()=>{active=false;clearTimeout(timer);controller.abort()};
 },[place.id,place.lat,place.lon,retry,isDropped,isMapbox]);
 function toggle(){const next=!expanded;setExpanded(next);onExpand?.(next)}
 function flashCopied(key:'share'|'coords'|'address'|'phone'){setCopiedKey(key);setTimeout(()=>setCopiedKey(cur=>cur===key?'':cur),2200)}
 async function sharePlace(){
  const url=placeShareUrl(window.location.origin,detail);setManualShare('');
  if(navigator.share){try{await navigator.share({title:detail.name,text:`${detail.name} on Explore Around You`,url});return}catch(error){if(error instanceof Error&&error.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(url);flashCopied('share')}catch{setManualShare(url)}
 }
 async function copyText(text:string,key:'coords'|'address'|'phone'){
  try{await navigator.clipboard.writeText(text);flashCopied(key)}catch{}
 }
 const website=placeWebsite(detail.website),descriptionSource=placeSource(detail.descriptionSource);
 const coords=formatCoords(detail.lat,detail.lon);
 const source=detail.osmRef||detail.id,osm=/^(node|way|relation)\/\d+$/.test(source)?`https://www.openstreetmap.org/${source}`:`https://www.openstreetmap.org/?mlat=${detail.lat}&mlon=${detail.lon}#map=17/${detail.lat}/${detail.lon}`;
 const appleMaps=`https://maps.apple.com/?q=${encodeURIComponent(detail.name)}&ll=${detail.lat},${detail.lon}`;
 return <aside className={`place-card detail-card ${expanded?'is-expanded':''} ${surprise?'treasure-reveal':''}`} aria-label={`About ${detail.name}`}>
  <div className="place-summary"><div className="preview-thumbnail">{previewPhoto?<img src={previewPhoto.src} alt={detail.name} width={72} height={72} referrerPolicy="no-referrer" onError={()=>setPreviewPhoto(undefined)}/>:<AppIcon name={detail.category==='Food'?'food':detail.category==='Stays'?'stay':detail.category==='Parks'?'nature':detail.category==='Beaches'?'beach':'pin'} size={26}/>}</div><div className="place-summary-copy">{surprise&&<span className="surprise-label">Your little surprise</span>}<h2>{detail.name}</h2><p>{isDropped?coords:`${detail.category} · ${distanceKm(center.lat,center.lon,detail.lat,detail.lon).toFixed(1)} km ${distanceLabel}`}</p></div><IconButton icon="close" label="Close place" className="close-card" onClick={onClose}/></div>
  <div className="preview-actions maps-quick-actions">
   <a className="ui-button ui-button-primary" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${detail.lat},${detail.lon}`}><AppIcon name="directions" size={16}/>Directions</a>
   <Button onClick={()=>onSave(detail)} aria-pressed={saved}><AppIcon name="bookmark" size={16}/>{saved?'Saved':'Save'}</Button>
   <Button onClick={sharePlace}><AppIcon name={copiedKey==='share'?'check':'share'} size={16}/>{copiedKey==='share'?'Copied':'Share'}</Button>
   <Button variant="quiet" className="expand-place" onClick={toggle} aria-expanded={expanded}>{expanded?'Less':'Details'}</Button>
  </div>
  {manualShare&&<div className="manual-share-box"><input aria-label="Place link to copy" readOnly value={manualShare} onFocus={e=>e.target.select()}/></div>}
  <div className="detail-more">
   {onExploreHere&&<Button variant="primary" className="explore-pin-button" onClick={onExploreHere}><AppIcon name="compass" size={17}/>Explore places around this pin</Button>}
   {!isDropped&&<PlacePhoto key={detail.photoTitle||'no-photo'} title={detail.photoTitle} name={detail.name} initialPhoto={previewPhoto} onPhoto={value=>{setPreviewPhoto(value);onPhoto?.(value)}}/>}
   {reason&&<p className="surprise-reason"><AppIcon name="sparkles" size={17}/>{reason}</p>}
   {!isDropped&&<><h3>About this place</h3><p>{detail.description||`Mapped as ${detail.kind}. A description hasn’t been added yet.`}</p>{descriptionSource&&<a className="source-link" href={descriptionSource} target="_blank" rel="noreferrer">Description source ↗</a>}</>}
   <div className="place-facts-list">
    {detail.address&&<div className="place-fact-row"><AppIcon name="pin" size={17}/><span>{detail.address}</span><button type="button" className="copy-fact-btn" onClick={()=>copyText(detail.address!,'address')} aria-label="Copy address"><AppIcon name={copiedKey==='address'?'check':'copy'} size={15}/></button></div>}
    {detail.phone&&<div className="place-fact-row"><AppIcon name="profile" size={17}/><span><a className="fact-tel-link" href={`tel:${detail.phone.replace(/[^\d+]/g,'')}`}>{detail.phone}</a></span><button type="button" className="copy-fact-btn" onClick={()=>copyText(detail.phone!,'phone')} aria-label="Copy phone number"><AppIcon name={copiedKey==='phone'?'check':'copy'} size={15}/></button></div>}
    <div className="place-fact-row"><AppIcon name="globe" size={17}/><span>{coords}</span><button type="button" className="copy-fact-btn" onClick={()=>copyText(coords,'coords')} aria-label="Copy coordinates"><AppIcon name={copiedKey==='coords'?'check':'copy'} size={15}/></button></div>
    {detail.category==='Food'&&<div className="place-fact-row"><AppIcon name="food" size={17}/><span>{detail.cuisine?cuisineNames(detail.cuisine).join(' · '):'Cuisine not listed in available data'}</span></div>}
    {detail.openingHours&&<div className="place-fact-row"><AppIcon name="calendar" size={17}/><span>{detail.openingHours}<small className="fact-sub">Confirm with venue before visiting.</small></span></div>}
   </div>
   <div className="place-external-links">
    {website&&website.url!==descriptionSource&&<a className="source-link" href={website.url} target="_blank" rel="noreferrer">{website.label} ↗</a>}
    <a className="source-link" href={appleMaps} target="_blank" rel="noreferrer">Apple Maps ↗</a>
    <a className="source-link" href={osm} target="_blank" rel="noreferrer">OpenStreetMap ↗</a>
   </div>
   {onAddToTrip&&<Button className="add-trip-button" onClick={()=>onAddToTrip(detail)}><AppIcon name="plus" size={18}/> Add to My Trips</Button>}
   {!isDropped&&<Button className="visit-button" aria-pressed={visited} onClick={()=>onVisit(detail)}><AppIcon name="check" size={18}/>{visited?'Marked visited · Undo':'I visited this place'}</Button>}
   {status&&<div className="detail-status" role="status"><p>{status}</p>{!busy&&<Button variant="quiet" onClick={()=>setRetry(n=>n+1)}>Retry details</Button>}</div>}
   {!isDropped&&!busy&&!status&&(!detail.description||!detail.photoTitle)&&<Button variant="quiet" onClick={()=>setRetry(n=>n+1)}>Check for more details</Button>}
   <p className="data-note">{detail.kind==='shared location'?'Name and category supplied by the sender.':isDropped?'Exact map coordinates selected by you.':'Community information may be incomplete or outdated.'} Prices and opening status are not verified.</p>
  </div>
  {!expanded&&previewPhoto&&<a className="preview-photo-credit" href={previewPhoto.page} target="_blank" rel="noreferrer">Photo: {previewPhoto.author} · {previewPhoto.license}</a>}
 </aside>;
}
