import React, { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

interface WebMapProps {
  html: string;
  onShopClick: (shopId: string) => void;
}

export const WebMap: React.FC<WebMapProps> = ({ html, onShopClick }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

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

  useEffect(() => {
    if (Platform.OS !== 'web' || !iframeRef.current) return;
    
    const doc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
    }
  }, [html]);

  if (Platform.OS !== 'web') {
    return null;
  }

  return (
    <iframe
      ref={iframeRef}
      style={{ width: '100%', height: '100%', border: 'none' }}
      title="Map"
    />
  );
};
