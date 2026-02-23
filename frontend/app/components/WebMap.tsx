import React, { useEffect, useRef } from 'react';
import { Platform, View, StyleSheet } from 'react-native';

interface WebMapProps {
  html: string;
  onShopClick: (shopId: string) => void;
}

// Global map container ID
const MAP_CONTAINER_ID = 'onstreet-map-container';
const MAP_IFRAME_ID = 'onstreet-map-iframe';

export const WebMap: React.FC<WebMapProps> = ({ html, onShopClick }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Listen for shop clicks - always set up
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'SHOP_CLICK' && event.data?.shopId) {
        onShopClick(event.data.shopId);
      }
    };
    
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onShopClick]);

  // Mount: move existing map or create new one
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (!containerRef.current) return;
    
    // Check if map iframe already exists in the DOM (from previous mount)
    let iframe = document.getElementById(MAP_IFRAME_ID) as HTMLIFrameElement;
    
    if (iframe) {
      // Move existing iframe to this container
      containerRef.current.appendChild(iframe);
    } else {
      // Create new iframe
      iframe = document.createElement('iframe');
      iframe.id = MAP_IFRAME_ID;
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
        doc.write(html);
        doc.close();
      }
    }
    
    // Unmount: move iframe to body to preserve it
    return () => {
      if (iframe && iframe.parentNode) {
        // Move iframe to a hidden container in body instead of removing
        let hiddenContainer = document.getElementById('map-preservation-container');
        if (!hiddenContainer) {
          hiddenContainer = document.createElement('div');
          hiddenContainer.id = 'map-preservation-container';
          hiddenContainer.style.display = 'none';
          document.body.appendChild(hiddenContainer);
        }
        hiddenContainer.appendChild(iframe);
      }
    };
  }, [html]);

  if (Platform.OS !== 'web') {
    return null;
  }

  return (
    <div 
      ref={containerRef}
      id={MAP_CONTAINER_ID}
      style={{ 
        width: '100%', 
        height: '100%', 
        position: 'relative',
        flex: 1,
      }} 
    />
  );
};
