import React, { useEffect, useRef, useCallback } from 'react';
import { Platform, View, StyleSheet } from 'react-native';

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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const isMapReadyRef = useRef(false);
  const pendingUpdatesRef = useRef<any[]>([]);
  const initialCenterRef = useRef(center);

  // Generate the initial HTML for the map
  const generateInitialHTML = useCallback(() => {
    const initCenter = initialCenterRef.current;
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          html, body { width: 100%; height: 100%; overflow: hidden; }
          #map { width: 100%; height: 100%; background: #F5F7FA; }
          .custom-marker {
            background: #1E88E5;
            border-radius: 50%;
            width: 36px;
            height: 36px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 3px solid #FFFFFF;
            box-shadow: 0 2px 10px rgba(30,136,229,0.4);
          }
          .user-marker {
            background: #10B981;
            border-radius: 50%;
            width: 20px;
            height: 20px;
            border: 4px solid #FFFFFF;
            box-shadow: 0 2px 10px rgba(16,185,129,0.5);
          }
          .custom-marker svg { width: 20px; height: 20px; fill: white; }
          .leaflet-popup-content-wrapper { background: #FFFFFF; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.15); }
          .leaflet-popup-content { margin: 0; min-width: 200px; }
          .leaflet-popup-tip { background: #FFFFFF; }
          .popup-content { padding: 12px; color: #1A1A2E; }
          .popup-name { font-size: 16px; font-weight: 600; margin-bottom: 4px; color: #1A1A2E; }
          .popup-category { font-size: 12px; color: #6B7280; margin-bottom: 8px; }
          .popup-reward { display: flex; align-items: center; gap: 4px; color: #1E88E5; font-weight: 600; }
          .popup-button { background: #1E88E5; color: #FFFFFF; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; width: 100%; margin-top: 12px; cursor: pointer; font-size: 14px; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          // Global state
          let map = null;
          let markersLayer = null;
          let userMarker = null;
          
          // Initialize map immediately
          (function initMap() {
            map = L.map('map', { zoomControl: false, attributionControl: false }).setView([${initCenter.lat}, ${initCenter.lng}], 13);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
            markersLayer = L.layerGroup().addTo(map);
            
            // Notify parent that map is ready
            window.parent.postMessage({ type: 'MAP_READY' }, '*');
          })();
          
          // Create marker icon
          function createIcon() {
            return L.divIcon({
              className: 'custom-div-icon',
              html: '<div class="custom-marker"><svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg></div>',
              iconSize: [36, 36],
              iconAnchor: [18, 36],
              popupAnchor: [0, -36]
            });
          }
          
          // Update shop markers
          function updateMarkers(markers) {
            if (!markersLayer) return;
            markersLayer.clearLayers();
            
            markers.forEach(m => {
              const marker = L.marker([m.lat, m.lng], { icon: createIcon() });
              const popupContent = '<div class="popup-content">' +
                '<div class="popup-name">' + m.name + '</div>' +
                '<div class="popup-category">' + m.category + '</div>' +
                '<div class="popup-reward"><span>Récompense variable</span></div>' +
                '<button class="popup-button" onclick="handleShopClick(\\'' + m.id + '\\')">Voir la boutique</button>' +
                '</div>';
              marker.bindPopup(popupContent);
              markersLayer.addLayer(marker);
            });
          }
          
          // Update user location marker
          function updateUserLocation(loc) {
            if (!map) return;
            
            if (userMarker) {
              map.removeLayer(userMarker);
            }
            
            if (loc) {
              const userIcon = L.divIcon({
                className: 'user-marker-wrapper',
                html: '<div class="user-marker"></div>',
                iconSize: [20, 20],
                iconAnchor: [10, 10]
              });
              userMarker = L.marker([loc.lat, loc.lng], { icon: userIcon })
                .bindPopup('<div style="padding:8px;text-align:center;font-weight:500;">Vous êtes ici</div>');
              userMarker.addTo(map);
            }
          }
          
          // Set map view
          function setView(lat, lng, zoom) {
            if (map) {
              map.setView([lat, lng], zoom || 13);
            }
          }
          
          // Handle shop click
          function handleShopClick(shopId) {
            window.parent.postMessage({ type: 'SHOP_CLICK', shopId: shopId }, '*');
          }
          
          // Listen for messages from parent
          window.addEventListener('message', function(event) {
            const data = event.data;
            if (!data || !data.type) return;
            
            switch (data.type) {
              case 'SET_VIEW':
                setView(data.lat, data.lng, data.zoom);
                break;
              case 'UPDATE_MARKERS':
                updateMarkers(data.markers || []);
                break;
              case 'UPDATE_USER_LOCATION':
                updateUserLocation(data.location);
                break;
            }
          });
        </script>
      </body>
      </html>
    `;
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
    if (Platform.OS !== 'web') return;

    const handleMessage = (event: MessageEvent) => {
      if (!event.data || !event.data.type) return;

      if (event.data.type === 'SHOP_CLICK' && event.data.shopId) {
        onShopClick(event.data.shopId);
      } else if (event.data.type === 'MAP_READY') {
        isMapReadyRef.current = true;
        // Send any pending updates
        pendingUpdatesRef.current.forEach(msg => {
          iframeRef.current?.contentWindow?.postMessage(msg, '*');
        });
        pendingUpdatesRef.current = [];
        
        // Send initial markers
        sendMessage({ type: 'UPDATE_MARKERS', markers });
        if (userLocation) {
          sendMessage({ type: 'UPDATE_USER_LOCATION', location: userLocation });
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onShopClick, markers, userLocation, sendMessage]);

  // Initialize iframe once using useEffect with DOM manipulation
  useEffect(() => {
    if (Platform.OS !== 'web' || !containerRef.current) return;
    
    // Check if iframe already exists
    let iframe = containerRef.current.querySelector('iframe') as HTMLIFrameElement;
    
    if (!iframe) {
      // Create new iframe
      iframe = document.createElement('iframe');
      iframe.style.width = '100%';
      iframe.style.height = '100%';
      iframe.style.border = 'none';
      iframe.style.position = 'absolute';
      iframe.style.top = '0';
      iframe.style.left = '0';
      iframe.title = 'Map';
      
      containerRef.current.appendChild(iframe);
      
      // Write HTML content
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(generateInitialHTML());
        doc.close();
      }
    }
    
    iframeRef.current = iframe;
  }, [generateInitialHTML]);

  // Update markers when they change
  useEffect(() => {
    if (Platform.OS !== 'web' || !isMapReadyRef.current) return;
    sendMessage({ type: 'UPDATE_MARKERS', markers });
  }, [markers, sendMessage]);

  // Update user location when it changes
  useEffect(() => {
    if (Platform.OS !== 'web' || !isMapReadyRef.current) return;
    sendMessage({ type: 'UPDATE_USER_LOCATION', location: userLocation });
  }, [userLocation, sendMessage]);

  // Update center when it changes
  const isFirstCenterRef = useRef(true);
  useEffect(() => {
    if (Platform.OS !== 'web' || !isMapReadyRef.current) return;
    
    // Skip the first update (initial render)
    if (isFirstCenterRef.current) {
      isFirstCenterRef.current = false;
      return;
    }
    
    sendMessage({ type: 'SET_VIEW', lat: center.lat, lng: center.lng, zoom: 13 });
  }, [center, sendMessage]);

  if (Platform.OS !== 'web') {
    return null;
  }

  // Use a ref callback to get the native DOM element
  return (
    <View style={styles.container}>
      <View 
        style={styles.mapWrapper}
        ref={(ref: any) => {
          if (ref) {
            // Get the native DOM element from the React Native web view
            const nativeElement = ref._nativeTag || ref;
            if (nativeElement && typeof nativeElement === 'object' && nativeElement.parentElement) {
              containerRef.current = nativeElement as HTMLDivElement;
            }
          }
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  mapWrapper: {
    flex: 1,
    width: '100%',
    height: '100%',
    position: 'relative',
  },
});

export default WebMap;
