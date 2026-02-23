import React, { useEffect, useRef, memo, useState } from 'react';
import { Platform, View, StyleSheet } from 'react-native';

interface WebMapProps {
  html: string;
  onShopClick: (shopId: string) => void;
}

export const WebMap: React.FC<WebMapProps> = memo(({ html, onShopClick }) => {
  const [iframeSrc, setIframeSrc] = useState<string>('');
  const initializedRef = useRef(false);

  // Initialize iframe only once
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (initializedRef.current) return;
    
    initializedRef.current = true;
    setIframeSrc(html);
  }, []);

  // Update iframe content when html changes significantly (new shops)
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (!initializedRef.current) return;
    
    // Only update if it's a significant change (shops changed)
    // We detect this by checking if the markers data changed
    if (html !== iframeSrc && html.includes('markers')) {
      setIframeSrc(html);
    }
  }, [html]);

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

  if (!iframeSrc) {
    return <View style={styles.loading} />;
  }

  return (
    <iframe
      srcDoc={iframeSrc}
      style={{ width: '100%', height: '100%', border: 'none' }}
      title="Map"
      sandbox="allow-scripts allow-same-origin"
    />
  );
}, (prevProps, nextProps) => {
  // Only re-render if html changed
  return prevProps.html === nextProps.html;
});

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: '#f0f0f0',
  },
});
