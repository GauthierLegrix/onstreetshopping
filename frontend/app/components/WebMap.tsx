import React, { useEffect } from 'react';
import { Platform, View, StyleSheet } from 'react-native';

interface WebMapProps {
  html: string;
  onShopClick: (shopId: string) => void;
}

// Global state stored on window to survive React unmounts
declare global {
  interface Window {
    __mapIframe?: HTMLIFrameElement;
    __mapInitialized?: boolean;
  }
}

export const WebMap: React.FC<WebMapProps> = ({ html, onShopClick }) => {
  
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

  // Initialize map iframe once and keep it forever
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    
    // Find container
    const container = document.getElementById('map-container-slot');
    if (!container) return;
    
    // If iframe already exists, just move it to this container
    if (window.__mapIframe) {
      if (window.__mapIframe.parentNode !== container) {
        container.appendChild(window.__mapIframe);
      }
      return;
    }
    
    // Create new iframe (only once ever)
    const iframe = document.createElement('iframe');
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';
    iframe.style.position = 'absolute';
    iframe.style.top = '0';
    iframe.style.left = '0';
    iframe.title = 'Map';
    
    container.appendChild(iframe);
    window.__mapIframe = iframe;
    
    // Write HTML content
    setTimeout(() => {
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc && !window.__mapInitialized) {
        doc.open();
        doc.write(html);
        doc.close();
        window.__mapInitialized = true;
      }
    }, 50);
    
  }, [html]);

  if (Platform.OS !== 'web') {
    return null;
  }

  return (
    <View style={styles.container}>
      <div 
        id="map-container-slot" 
        style={{ 
          width: '100%', 
          height: '100%', 
          position: 'relative',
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
});
