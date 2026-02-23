import React, { useEffect, useRef, useState } from 'react';
import { Platform, View, StyleSheet } from 'react-native';

interface WebMapProps {
  html: string;
  onShopClick: (shopId: string) => void;
}

export const WebMap: React.FC<WebMapProps> = ({ html, onShopClick }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isInitialized, setIsInitialized] = useState(false);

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

  // Initialize map only once
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (isInitialized) return;
    if (!containerRef.current) return;
    if (!html) return;
    
    // Create iframe and append to container
    const iframe = document.createElement('iframe');
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';
    iframe.style.position = 'absolute';
    iframe.style.top = '0';
    iframe.style.left = '0';
    iframe.title = 'Map';
    
    containerRef.current.appendChild(iframe);
    
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
    }
    
    setIsInitialized(true);
    
    // Cleanup
    return () => {
      // Don't remove - we want it to persist
    };
  }, [html, isInitialized]);

  if (Platform.OS !== 'web') {
    return null;
  }

  return (
    <div 
      ref={containerRef} 
      style={{ 
        width: '100%', 
        height: '100%', 
        position: 'relative',
        flex: 1,
      }} 
    />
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
