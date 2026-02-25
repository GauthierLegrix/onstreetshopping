import React, { useEffect, useRef, useCallback } from 'react';

interface ShopMarker {
  id: string;
  lat: number;
  lng: number;
  name: string;
  category: string;
  reward: number;
}

interface WebMapProps {
  markers: ShopMarker[];
  center: { lat: number; lng: number };
  userLocation: { lat: number; lng: number } | null;
  onShopClick: (shopId: string) => void;
}

export const WebMap: React.FC<WebMapProps> = ({ markers, center, userLocation, onShopClick }) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const isMapReadyRef = useRef(false);
  const pendingUpdatesRef = useRef<any[]>([]);
  const initialCenterRef = useRef(center);
  const hasInitializedRef = useRef(false);

  // Generate the initial HTML for the map
  const generateInitialHTML = useCallback(() => {
    const initCenter = initialCenterRef.current;
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<link rel="stylesheet" href="https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css" />
<link rel="stylesheet" href="https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script src="https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js"></script>
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%;overflow:hidden}
#map{width:100%;height:100%;background:#F5F7FA}
.custom-marker{background:#f22a81;border-radius:50%;width:36px;height:36px;display:flex;align-items:center;justify-content:center;border:3px solid #FFF;box-shadow:0 2px 10px rgba(242,42,129,0.4)}
.user-marker{background:#10B981;border-radius:50%;width:20px;height:20px;border:4px solid #FFF;box-shadow:0 2px 10px rgba(16,185,129,0.5)}
.custom-marker svg{width:20px;height:20px;fill:white}
.leaflet-popup-content-wrapper{background:#FFF;border-radius:12px;box-shadow:0 4px 20px rgba(0,0,0,0.15)}
.leaflet-popup-content{margin:0;min-width:200px}
.leaflet-popup-tip{background:#FFF}
.popup-content{padding:12px;color:#1A1A2E;font-family:'Poppins',sans-serif}
.popup-name{font-size:16px;font-weight:600;margin-bottom:4px;color:#1A1A2E}
.popup-category{font-size:12px;color:#6B7280;margin-bottom:8px}
.popup-reward{display:flex;align-items:center;gap:4px;color:#f22a81;font-weight:600}
.popup-button{background:#f22a81;color:#FFF;border:none;padding:10px 16px;border-radius:8px;font-weight:600;width:100%;margin-top:12px;cursor:pointer;font-size:14px;font-family:'Poppins',sans-serif}
.marker-cluster{background:rgba(242,42,129,0.3);border-radius:50%}
.marker-cluster div{background:#f22a81;color:#fff;border-radius:50%;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px rgba(242,42,129,0.4);font-family:'Poppins',sans-serif}
.marker-cluster-small{width:40px;height:40px}
.marker-cluster-small div{width:32px;height:32px;margin:4px}
.marker-cluster-medium{width:50px;height:50px}
.marker-cluster-medium div{width:40px;height:40px;margin:5px}
.marker-cluster-large{width:60px;height:60px}
.marker-cluster-large div{width:48px;height:48px;margin:6px}
</style>
</head>
<body>
<div id="map"></div>
<script>
var map=null,markersCluster=null,userMarker=null;
(function(){
map=L.map('map',{zoomControl:false,attributionControl:false}).setView([${initCenter.lat},${initCenter.lng}],13);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(map);
markersCluster=L.markerClusterGroup({
  chunkedLoading: true,
  spiderfyOnMaxZoom: true,
  showCoverageOnHover: false,
  zoomToBoundsOnClick: true,
  maxClusterRadius: 50,
  disableClusteringAtZoom: 18
});
map.addLayer(markersCluster);
window.parent.postMessage({type:'MAP_READY'},'*');
})();
function createIcon(){
return L.divIcon({className:'custom-div-icon',html:'<div class="custom-marker"><svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg></div>',iconSize:[36,36],iconAnchor:[18,36],popupAnchor:[0,-36]});
}
function updateMarkers(m){
if(!markersCluster)return;
markersCluster.clearLayers();
console.log('Clustering markers, count:', m.length);
var markers = [];
m.forEach(function(x){
if(!x.lat || !x.lng) return;
var mk=L.marker([x.lat,x.lng],{icon:createIcon()});
mk.bindPopup('<div class="popup-content"><div class="popup-name">'+x.name+'</div><div class="popup-category">'+x.category+'</div><div class="popup-reward"><span>Récompense variable</span></div><button class="popup-button" onclick="handleShopClick(\\''+x.id+'\\')">Voir la boutique</button></div>');
markers.push(mk);
});
markersCluster.addLayers(markers);
console.log('Markers clustered:', markers.length);
}
function updateUserLocation(loc){
if(!map)return;
if(userMarker)map.removeLayer(userMarker);
if(loc){
var ui=L.divIcon({className:'user-marker-wrapper',html:'<div class="user-marker"></div>',iconSize:[20,20],iconAnchor:[10,10]});
userMarker=L.marker([loc.lat,loc.lng],{icon:ui}).bindPopup('<div style="padding:8px;text-align:center;font-weight:500;">Vous êtes ici</div>');
userMarker.addTo(map);
}
}
function setView(lat,lng,zoom){if(map)map.setView([lat,lng],zoom||13);}
function handleShopClick(id){window.parent.postMessage({type:'SHOP_CLICK',shopId:id},'*');}
window.addEventListener('message',function(e){
var d=e.data;
if(!d||!d.type)return;
if(d.type==='SET_VIEW')setView(d.lat,d.lng,d.zoom);
else if(d.type==='UPDATE_MARKERS')updateMarkers(d.markers||[]);
else if(d.type==='UPDATE_USER_LOCATION')updateUserLocation(d.location);
});
</script>
</body>
</html>`;
  }, []);

  // Send message to iframe
  const sendMessage = useCallback((message: any) => {
    if (iframeRef.current?.contentWindow) {
      if (isMapReadyRef.current) {
        iframeRef.current.contentWindow.postMessage(message, '*');
      } else {
        pendingUpdatesRef.current.push(message);
      }
    }
  }, []);

  // Listen for messages from iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!event.data || !event.data.type) return;

      if (event.data.type === 'SHOP_CLICK' && event.data.shopId) {
        onShopClick(event.data.shopId);
      } else if (event.data.type === 'MAP_READY') {
        console.log('Map ready, sending markers:', markers.length);
        isMapReadyRef.current = true;
        pendingUpdatesRef.current.forEach(msg => {
          iframeRef.current?.contentWindow?.postMessage(msg, '*');
        });
        pendingUpdatesRef.current = [];
        // Send markers immediately when map is ready
        if (iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage({ type: 'UPDATE_MARKERS', markers }, '*');
        }
        if (userLocation) {
          sendMessage({ type: 'UPDATE_USER_LOCATION', location: userLocation });
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onShopClick, userLocation, sendMessage]); // Removed markers from dependencies

  // Initialize iframe
  const iframeRefCallback = useCallback((node: HTMLIFrameElement | null) => {
    if (node && !hasInitializedRef.current) {
      hasInitializedRef.current = true;
      iframeRef.current = node;
      
      // Use srcDoc to load content
      node.srcdoc = generateInitialHTML();
    }
  }, [generateInitialHTML]);

  // Update markers when they change - this is the main update mechanism
  useEffect(() => {
    if (!isMapReadyRef.current || !iframeRef.current?.contentWindow) return;
    console.log('Updating markers in iframe:', markers.length);
    iframeRef.current.contentWindow.postMessage({ type: 'UPDATE_MARKERS', markers }, '*');
  }, [markers, sendMessage]);

  // Update user location when it changes
  useEffect(() => {
    if (!isMapReadyRef.current) return;
    sendMessage({ type: 'UPDATE_USER_LOCATION', location: userLocation });
  }, [userLocation, sendMessage]);

  // Update center when it changes
  const isFirstCenterRef = useRef(true);
  useEffect(() => {
    if (!isMapReadyRef.current) return;
    if (isFirstCenterRef.current) {
      isFirstCenterRef.current = false;
      return;
    }
    sendMessage({ type: 'SET_VIEW', lat: center.lat, lng: center.lng, zoom: 13 });
  }, [center, sendMessage]);

  return (
    <iframe
      ref={iframeRefCallback}
      title="Map"
      style={{
        width: '100%',
        height: '100%',
        border: 'none',
        position: 'absolute',
        top: 0,
        left: 0,
      }}
    />
  );
};

export default WebMap;
