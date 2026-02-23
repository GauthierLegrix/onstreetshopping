import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import ReactDOM from 'react-dom';

interface WebMapProps {
  html: string;
  onShopClick: (shopId: string) => void;
}

const MAP_ROOT_ID = 'onstreet-map-root';

export const WebMap: React.FC<WebMapProps> = ({ html, onShopClick }) => {
  const [mapRoot, setMapRoot] = useState<HTMLElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const htmlWrittenRef = useRef(false);
  const containerRef = useRef<View>(null);

  // Create or get the map root element
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    
    let root = document.getElementById(MAP_ROOT_ID);
    if (!root) {
      root = document.createElement('div');
      root.id = MAP_ROOT_ID;
      root.style.position = 'fixed';
      root.style.top = '0';
      root.style.left = '0';
      root.style.width = '100%';
      root.style.height = '100%';
      root.style.pointerEvents = 'none';
      root.style.zIndex = '0';
      document.body.appendChild(root);
    }
    setMapRoot(root);
    
    return () => {
      // Don't remove - persist across re-renders
    };
  }, []);

  // Listen for messages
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

  // Create iframe and position it
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (!mapRoot) return;
    if (htmlWrittenRef.current) return;
    
    // Create iframe
    const iframe = document.createElement('iframe');
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';
    iframe.style.pointerEvents = 'auto';
    iframe.title = 'Map';
    
    mapRoot.appendChild(iframe);
    iframeRef.current = iframe;
    
    // Write HTML
    setTimeout(() => {
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(html);
        doc.close();
        htmlWrittenRef.current = true;
      }
    }, 100);
  }, [mapRoot, html]);

  // Update position based on container position
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (!mapRoot) return;
    
    const updatePosition = () => {
      const container = document.querySelector('[data-map-container="true"]');
      if (container) {
        const rect = container.getBoundingClientRect();
        mapRoot.style.top = `${rect.top}px`;
        mapRoot.style.left = `${rect.left}px`;
        mapRoot.style.width = `${rect.width}px`;
        mapRoot.style.height = `${rect.height}px`;
      }
    };
    
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition);
    
    // Update periodically
    const interval = setInterval(updatePosition, 500);
    
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
      clearInterval(interval);
    };
  }, [mapRoot]);

  if (Platform.OS !== 'web') {
    return null;
  }

  // Return a placeholder that we can position against
  return (
    <View 
      ref={containerRef}
      style={{ flex: 1, width: '100%', height: '100%' }}
      // @ts-ignore
      dataSet={{ mapContainer: 'true' }}
    />
  );
};
