import React, { useEffect, useRef, memo } from 'react';
import { Platform, View, StyleSheet } from 'react-native';

interface WebMapProps {
  html: string;
  onShopClick: (shopId: string) => void;
}

// Use a module-level variable to store the iframe content
// This ensures the map is only created once
let mapInitialized = false;
let storedHtml = '';

export const WebMap: React.FC<WebMapProps> = memo(({ html, onShopClick }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Store the initial HTML
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (!mapInitialized && html) {
      storedHtml = html;
      mapInitialized = true;
    }
  }, [html]);

  // Write to iframe only once
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (!iframeRef.current || !storedHtml) return;
    
    const iframe = iframeRef.current;
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    
    if (doc && doc.body && !doc.body.innerHTML.includes('leaflet')) {
      doc.open();
      doc.write(storedHtml);
      doc.close();
    }
  }, []);

  // Listen for shop clicks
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

  if (Platform.OS !== 'web') {
    return null;
  }

  return (
    <View style={styles.container}>
      <iframe
        ref={iframeRef}
        style={{ width: '100%', height: '100%', border: 'none' }}
        title="Map"
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});
