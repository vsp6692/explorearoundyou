'use client';
import {useEffect,useState} from 'react';
import {accountClient} from '../lib/account';
import {clearSyncQueue,readSyncMeta,syncWithSupabase,writeSyncMeta} from '../lib/cloud-sync';
import {applyDeviceChanges,DATA_EVENT,DEVICE_KEYS} from '../lib/device-data';
import type {Place} from '../lib/places';
import type {Trip} from '../lib/trips';
import type {Visit} from '../lib/adventures';
import type {useAccount} from './useAccount';
import {Button} from './ui';

export function useOnlineStatus(){
 const [online,setOnline]=useState(true);
 useEffect(()=>{
  setOnline(navigator.onLine);
  const up=()=>setOnline(true),down=()=>setOnline(false);
  window.addEventListener('online',up);window.addEventListener('offline',down);
  return()=>{window.removeEventListener('online',up);window.removeEventListener('offline',down)};
 },[]);
 return online;
}

export function OfflineBanner(){
 const online=useOnlineStatus();
 if(online)return null;
 return <div className="offline-banner" role="status">You’re offline — your saved places, trips, and journal remain available on this device.</div>;
}

export default function CloudSyncPanel({account,trips,saved,visits}:{account:ReturnType<typeof useAccount>;trips:Trip[];saved:Place[];visits:Visit[]}){
 const online=useOnlineStatus();
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[lastSyncedAt,setLastSyncedAt]=useState<string|null>(null);
 useEffect(()=>{try{setLastSyncedAt(readSyncMeta(localStorage).lastSyncedAt)}catch{}},[]);

 async function syncNow(){
  const client=accountClient();
  if(!client||!account.user||!online||busy)return;
  setBusy(true);setNotice('');
  try{
   const merged=await syncWithSupabase(client,account.user.id,{trips,saved,visits});
   applyDeviceChanges(localStorage,{
    [DEVICE_KEYS[0]]:JSON.stringify(merged.trips),
    [DEVICE_KEYS[1]]:JSON.stringify(merged.saved),
    [DEVICE_KEYS[2]]:JSON.stringify(merged.visits),
   });
   clearSyncQueue(localStorage);
   writeSyncMeta(localStorage,merged.syncedAt);
   setLastSyncedAt(merged.syncedAt);
   window.dispatchEvent(new Event(DATA_EVENT));
   setNotice(`Synced ${merged.trips.length} trips, ${merged.saved.length} saved places, and ${merged.visits.length} visits.`);
  }catch{
   setNotice('Cloud sync could not finish. Your local trips and saved places are safe on this device.');
  }finally{setBusy(false)}
 }

 return <section className="cloud-sync-card" aria-labelledby="cloud-sync-heading">
  <h2 id="cloud-sync-heading">Offline travel &amp; cloud sync</h2>
  <p><span className={`sync-badge ${online?'':'is-offline'}`}>{online?'Online · Offline shell ready':'Offline · Reading device data'}</span></p>
  <p>The app shell caches locally so your trips, saved places, and journal stay readable without a connection. Third-party map tiles and live search require internet access to respect provider licenses.</p>
  {account.configured&&account.user?<>
   <p>Signed in as <strong>{account.name||'Explorer'}</strong>. Cloud sync merges local and cloud trips safely without overwriting stops or journal memories.</p>
   {lastSyncedAt&&<p><small>Last synced {new Date(lastSyncedAt).toLocaleString()}</small></p>}
   <div className="cloud-sync-actions"><Button variant="primary" disabled={busy||!online} onClick={syncNow}>{busy?'Syncing…':'Sync trips & saved places now'}</Button></div>
  </>:<p><small>{account.configured?'Sign in above to enable optional cross-device trip & saved-place sync.':'Optional cross-device sync activates once a Supabase project is connected. Guest offline storage works right now.'}</small></p>}
  {notice&&<p role="status">{notice}</p>}
 </section>;
}
