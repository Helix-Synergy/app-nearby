import React, { useEffect, useState, useContext } from 'react';
import { View, Text, StyleSheet, Dimensions, ActivityIndicator, TouchableOpacity, FlatList, ScrollView } from 'react-native';
import NativeMap from '../src/components/NativeMap';
import * as Location from 'expo-location';
import { api } from '../src/api';
import { AuthContext } from '../src/context/AuthContext';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

const CATEGORIES = [
  { id: '', label: 'All' },
  { id: 'restaurant', label: 'Restaurants' },
  { id: 'tourist_attraction', label: 'Tourist Places' },
  { id: 'hindu_temple', label: 'Temples' },
  { id: 'gas_station', label: 'Filling Stations' },
  { id: 'electric vehicle charging', label: 'EV Stations' },
  { id: 'park', label: 'Parks' },
  { id: 'cafe', label: 'Cafes' },
  { id: 'shopping_mall', label: 'Malls' },
  { id: 'hospital', label: 'Hospitals' },
];

export default function HomeScreen() {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [places, setPlaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');

  const [activeFilter, setActiveFilter] = useState('');

  const { logout, user } = useContext(AuthContext);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        setLoading(false);
        return;
      }

      try {
        let currentLocation = await Location.getCurrentPositionAsync({});
        setLocation(currentLocation);
        fetchNearbyPlaces(currentLocation.coords.latitude, currentLocation.coords.longitude, activeFilter);
      } catch (err) {
        setErrorMsg('Could not fetch location');
        setLoading(false);
      }
    })();
  }, []);

  const fetchNearbyPlaces = async (lat: number, lng: number, keyword: string = '') => {
    try {
      const payload: any = { latitude: lat, longitude: lng };
      if (keyword) payload.keyword = keyword;
      const res = await api.post('/places', payload);
      setPlaces(res.data);
    } catch (err) {
      console.log('Error fetching places:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryPress = (categoryId: string) => {
    setActiveFilter(categoryId);
    if (location) {
      setLoading(true);
      fetchNearbyPlaces(location.coords.latitude, location.coords.longitude, categoryId);
    }
  };

  const renderPlaceItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.cardItem}
      onPress={() => router.push(`/place/${item.place_id}`)}
      activeOpacity={0.8}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardInfo}>
          <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
          <View style={styles.cardLocationRow}>
            <Ionicons name="location-outline" size={14} color="#6b7280" />
            <Text style={styles.cardAddress} numberOfLines={1}>{item.vicinity}</Text>
          </View>
        </View>
        <View style={styles.cardAction}>
          <Ionicons name="chevron-forward" size={20} color="#4F46E5" />
        </View>
      </View>
      
      {item.rating && (
        <View style={styles.cardFooter}>
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={14} color="#F59E0B" />
            <Text style={styles.ratingText}>{item.rating} ({item.user_ratings_total})</Text>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Discovering nearby places...</Text>
      </View>
    );
  }

  if (errorMsg) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{errorMsg}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => router.replace('/')}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greetingText}>Hello, Explorer 👋</Text>
          <Text style={styles.headerTitle}>Discover Nearby</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => router.push('/add-place')} style={styles.addPlaceBtn}>
            <Ionicons name="add-circle-outline" size={24} color="#4F46E5" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/my-places')} style={styles.myPlacesBtn}>
            <Ionicons name="bookmark-outline" size={24} color="#4F46E5" />
          </TouchableOpacity>
          {user?.isAdmin && (
            <TouchableOpacity onPress={() => router.push('/admin')} style={styles.adminBtn}>
              <Ionicons name="shield-checkmark-outline" size={24} color="#7C3AED" />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={24} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.categoriesContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.categoryChip, activeFilter === cat.id && styles.activeCategoryChip]}
              onPress={() => handleCategoryPress(cat.id)}
              activeOpacity={0.7}
            >
              <Text style={[styles.categoryChipText, activeFilter === cat.id && styles.activeCategoryChipText]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.mainContent}>
        {viewMode === 'map' && location ? (
          <NativeMap 
            location={location} 
            places={places} 
            onMarkerPress={(id: string) => router.push(`/place/${id}`)} 
          />
        ) : (
          <View style={styles.listContainer}>
            <FlatList
              data={places}
              keyExtractor={(item) => item.place_id}
              renderItem={renderPlaceItem}
              contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
              ListEmptyComponent={<Text style={styles.emptyText}>No places found nearby.</Text>}
            />
          </View>
        )}
      </View>

      {/* Floating Pill Toggle at Bottom */}
      <View style={styles.floatingToggleContainer}>
        <TouchableOpacity
          style={styles.floatingToggleBtn}
          activeOpacity={0.9}
          onPress={() => setViewMode(viewMode === 'map' ? 'list' : 'map')}
        >
          <Ionicons 
            name={viewMode === 'map' ? 'list' : 'map'} 
            size={20} 
            color="#fff" 
          />
          <Text style={styles.floatingToggleText}>
            {viewMode === 'map' ? 'Show List' : 'Show Map'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#4F46E5', // Indigo primary
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
  },
  retryText: {
    color: '#fff',
    fontWeight: '700',
  },
  header: {
    paddingTop: 65,
    paddingHorizontal: 24,
    paddingBottom: 20,
    backgroundColor: '#FAFAFA',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greetingText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.5,
  },
  logoutBtn: {
    padding: 8,
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  addPlaceBtn: {
    padding: 8,
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
  },
  myPlacesBtn: {
    padding: 8,
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
  },
  adminBtn: {
    padding: 8,
    backgroundColor: '#F5F3FF',
    borderRadius: 12,
  },
  categoriesContainer: {
    backgroundColor: '#FAFAFA',
    paddingBottom: 15,
    zIndex: 5,
  },
  categoriesScroll: {
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  categoryChip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#fff',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  activeCategoryChip: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
    shadowColor: '#4F46E5',
    shadowOpacity: 0.3,
    elevation: 4,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  activeCategoryChipText: {
    color: '#fff',
  },
  mainContent: {
    flex: 1,
    overflow: 'hidden',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 5,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  listContainer: {
    flex: 1,
    backgroundColor: '#F3F4F6', // Slight contrast for cards
  },
  cardItem: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardInfo: {
    flex: 1,
    paddingRight: 16,
  },
  cardName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  cardLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardAddress: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 4,
    flex: 1,
  },
  cardAction: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  ratingText: {
    fontSize: 13,
    color: '#B45309',
    marginLeft: 4,
    fontWeight: '700',
  },
  emptyText: {
    textAlign: 'center',
    color: '#9CA3AF',
    marginTop: 40,
    fontSize: 15,
  },
  floatingToggleContainer: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  floatingToggleBtn: {
    flexDirection: 'row',
    backgroundColor: '#111827',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  floatingToggleText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
    marginLeft: 8,
  },
});
