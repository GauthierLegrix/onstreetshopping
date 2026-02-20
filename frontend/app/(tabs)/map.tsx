import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import { shopAPI } from '../../lib/api';
import { COLORS, SHADOWS } from '../../lib/theme';

interface Shop {
  id: string;
  name: string;
  description: string;
  categories: string[];
  address: string;
  latitude: number;
  longitude: number;
  reward_amount: number;
}

const { width, height } = Dimensions.get('window');

export default function MapScreen() {
  const router = useRouter();
  const [shops, setShops] = useState<Shop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const webViewRef = useRef<WebView>(null);

  const fetchShops = async () => {
    try {
      const data = await shopAPI.getAll();
      setShops(data);
    } catch (error) {
      console.error('Error fetching shops:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchShops();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchShops();
  };

  // Generate OpenStreetMap HTML with markers - LIGHT THEME
  const generateMapHTML = () => {
    const markers = shops.map(shop => ({
      lat: shop.latitude,
      lng: shop.longitude,
      name: shop.name,
      id: shop.id,
      reward: shop.reward_amount,
      category: shop.categories?.[0] || 'Commerce',
    }));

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
          .custom-marker svg {
            width: 20px;
            height: 20px;
            fill: white;
          }
          .leaflet-popup-content-wrapper {
            background: #FFFFFF;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.15);
          }
          .leaflet-popup-content {
            margin: 0;
            min-width: 200px;
          }
          .leaflet-popup-tip {
            background: #FFFFFF;
          }
          .popup-content {
            padding: 12px;
            color: #1A1A2E;
          }
          .popup-name {
            font-size: 16px;
            font-weight: 600;
            margin-bottom: 4px;
            color: #1A1A2E;
          }
          .popup-category {
            font-size: 12px;
            color: #6B7280;
            margin-bottom: 8px;
          }
          .popup-reward {
            display: flex;
            align-items: center;
            gap: 4px;
            color: #1E88E5;
            font-weight: 600;
          }
          .popup-button {
            background: #1E88E5;
            color: #FFFFFF;
            border: none;
            padding: 10px 16px;
            border-radius: 8px;
            font-weight: 600;
            width: 100%;
            margin-top: 12px;
            cursor: pointer;
            font-size: 14px;
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          const markers = ${JSON.stringify(markers)};
          
          const map = L.map('map', {
            zoomControl: false,
            attributionControl: false
          }).setView([48.8566, 2.3522], 13);
          
          // Light tile layer
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19
          }).addTo(map);
          
          const createIcon = () => {
            return L.divIcon({
              className: 'custom-div-icon',
              html: '<div class="custom-marker"><svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg></div>',
              iconSize: [36, 36],
              iconAnchor: [18, 36],
              popupAnchor: [0, -36]
            });
          };
          
          markers.forEach(m => {
            const marker = L.marker([m.lat, m.lng], { icon: createIcon() }).addTo(map);
            
            const popupContent = \`
              <div class="popup-content">
                <div class="popup-name">\${m.name}</div>
                <div class="popup-category">\${m.category}</div>
                <div class="popup-reward">
                  <span>+\${m.reward.toFixed(2)}€ par visite</span>
                </div>
                <button class="popup-button" onclick="window.ReactNativeWebView.postMessage('\${m.id}')">
                  Voir la boutique
                </button>
              </div>
            \`;
            
            marker.bindPopup(popupContent);
          });
        </script>
      </body>
      </html>
    `;
  };

  const handleMessage = (event: any) => {
    const shopId = event.nativeEvent.data;
    router.push(`/shop/${shopId}`);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Chargement de la carte...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoMini}>
            <Ionicons name="walk" size={20} color={COLORS.white} />
          </View>
          <Text style={styles.headerTitle}>On Street Shopping</Text>
        </View>
        <View style={styles.shopCount}>
          <Ionicons name="storefront" size={16} color={COLORS.primary} />
          <Text style={styles.shopCountText}>{shops.length} commerces</Text>
        </View>
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        {shops.length > 0 ? (
          <WebView
            ref={webViewRef}
            source={{ html: generateMapHTML() }}
            style={styles.map}
            onMessage={handleMessage}
            scrollEnabled={false}
            javaScriptEnabled={true}
            domStorageEnabled={true}
          />
        ) : (
          <View style={styles.emptyMap}>
            <Ionicons name="map-outline" size={64} color={COLORS.textLight} />
            <Text style={styles.emptyMapText}>Aucun commerce disponible</Text>
            <Text style={styles.emptyMapSubtext}>Tirez vers le bas pour actualiser</Text>
          </View>
        )}
      </View>

      {/* Shop List */}
      {shops.length > 0 && (
        <View style={styles.shopListContainer}>
          <Text style={styles.sectionTitle}>Commerces partenaires</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.shopList}
          >
            {shops.map((shop) => (
              <TouchableOpacity
                key={shop.id}
                style={styles.shopCard}
                onPress={() => router.push(`/shop/${shop.id}`)}
              >
                <View style={styles.shopCardIcon}>
                  <Ionicons name="storefront" size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.shopCardName} numberOfLines={1}>{shop.name}</Text>
                <Text style={styles.shopCardCategory} numberOfLines={1}>
                  {shop.categories?.[0] || 'Commerce'}
                </Text>
                <View style={styles.shopCardReward}>
                  <Text style={styles.shopCardRewardText}>+{shop.reward_amount.toFixed(2)}€</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.textSecondary,
    marginTop: 16,
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMini: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  shopCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.backgroundSecondary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  shopCountText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '500',
  },
  mapContainer: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
  map: {
    flex: 1,
  },
  emptyMap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyMapText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 16,
  },
  emptyMapSubtext: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  shopListContainer: {
    backgroundColor: COLORS.white,
    paddingTop: 16,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  shopList: {
    paddingHorizontal: 12,
    gap: 12,
  },
  shopCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    width: 140,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  shopCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  shopCardName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  shopCardCategory: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  shopCardReward: {
    backgroundColor: COLORS.backgroundSecondary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  shopCardRewardText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
});
