import {appPath} from '../lib/app-path';
import './globals.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import './trips.css';
import './app-design.css';
import './foundation.css';
import './explore.css';
import './shell.css';
import './trip-polish.css';
import './preferences.css';
import type {Metadata,Viewport} from 'next';
export const metadata:Metadata={
 metadataBase:new URL('https://vsp6692.github.io'),
 title:'Explore Around You — Every place has a story.',
 description:'Discover places around you on a clean interactive map, plan local trips, and share spots with friends.',
 applicationName:'Explore Around You',
 manifest:appPath('/manifest.webmanifest'),
 icons:{icon:appPath('/app-icon.svg'),apple:appPath('/apple-touch-icon.png')},
 appleWebApp:{capable:true,title:'Explore Around You',statusBarStyle:'default'},
 openGraph:{
  title:'Explore Around You',
  description:'Discover places around you on a clean interactive map, save favourites, and share trips.',
  type:'website',
  siteName:'Explore Around You',
  images:[{url:appPath('/images/journey-coast.jpg'),alt:'Explore Around You interactive travel map'}],
 },
 twitter:{
  card:'summary_large_image',
  title:'Explore Around You',
  description:'Discover places around you on a clean interactive map, save favourites, and share trips.',
  images:[appPath('/images/journey-coast.jpg')],
 },
};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#ffffff'};
export default function Layout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html> }
