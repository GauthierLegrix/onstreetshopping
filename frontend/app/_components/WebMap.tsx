import React from 'react';
import { View, StyleSheet } from 'react-native';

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

// Native version - returns null as native uses react-native-maps or WebView directly
export const WebMap: React.FC<WebMapProps> = () => {
  return null;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default WebMap;
