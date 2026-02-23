import React, { useEffect, useRef } from 'react';
import { Platform, View, StyleSheet } from 'react-native';

interface WebMapProps {
  html: string;
  onShopClick: (shopId: string) => void;
}

export const WebMap: React.FC<WebMapProps> = ({ html, onShopClick }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const htmlWrittenRef = useRef(false);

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

  // Write HTML to iframe once on mount
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (!iframeRef.current) return;
    if (htmlWrittenRef.current) return;
    
    const iframe = iframeRef.current;
    
    // Wait for iframe to be ready
    const writeHtml = () => {
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(html);
        doc.close();
        htmlWrittenRef.current = true;
      }
    };
    
    // Try immediately and also on load
    writeHtml();
    iframe.onload = writeHtml;
  }, [html]);

  if (Platform.OS !== 'web') {
    return null;
  }

  return (
    <View style={styles.container}>
      <iframe
        ref={iframeRef}
        style={{ 
          width: '100%', 
          height: '100%', 
          border: 'none',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
        title="Map"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    position: 'relative',
  },
});
