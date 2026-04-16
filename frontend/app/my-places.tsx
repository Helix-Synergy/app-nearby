import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { getUserAddedPlaces } from '../src/api/places';

const API_BASE = process.env.EXPO_PUBLIC_API_URL?.replace('/api', '') || 'http://192.168.0.129:5000';

const STATUS_TABS = [
  { key: undefined, label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
] as const;

export default function MyPlacesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [places, setPlaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'approved' | 'pending' | undefined>(undefined);

  const fetchPlaces = useCallback(async (status?: 'approved' | 'pending') => {
    try {
      const data = await getUserAddedPlaces(status);
      setPlaces(data.places || []);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to load your places');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPlaces(activeTab);
  }, [activeTab]);

  const handleTabChange = (tab: typeof activeTab) => {
    setLoading(true);
    setActiveTab(tab);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchPlaces(activeTab);
  };

  const getCategoryEmoji = (cat: string) => {
    const map: Record<string, string> = {
      restaurant: '🍽️',
      cafe: '☕',
      park: '🌳',
      tourist_attraction: '🏛️',
      temple: '🛕',
      gas_station: '⛽',
      ev_station: '⚡',
      mall: '🛍️',
      hospital: '🏥',
      other: '📍',
    };
    return map[cat] || '📍';
  };

  const renderPlaceCard = ({ item }: { item: any }) => {
    const isApproved = item.approved;
    const hasImages = item.images && item.images.length > 0;

    return (
      <View style={styles.card}>
        {hasImages ? (
          <Image
            source={{ uri: `${API_BASE}${item.images[0]}` }}
            style={styles.cardImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.noImageBox}>
            <Text style={styles.noImageEmoji}>{getCategoryEmoji(item.category)}</Text>
          </View>
        )}

        <View style={styles.cardBody}>
          <View style={styles.cardTop}>
            <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
            <View style={[styles.statusBadge, isApproved ? styles.approvedBadge : styles.pendingBadge]}>
              <Text style={[styles.statusText, isApproved ? styles.approvedText : styles.pendingText]}>
                {isApproved ? '✓ Approved' : '⏳ Pending'}
              </Text>
            </View>
          </View>

          <View style={styles.categoryRow}>
            <Text style={styles.categoryEmoji}>{getCategoryEmoji(item.category)}</Text>
            <Text style={styles.categoryLabel}>{item.category.replace('_', ' ')}</Text>
          </View>

          <View style={styles.addressRow}>
            <Ionicons name="location-outline" size={14} color="#9CA3AF" />
            <Text style={styles.addressText} numberOfLines={2}>{item.address}</Text>
          </View>

          <View style={styles.coordsRow}>
            <Ionicons name="navigate-outline" size={12} color="#C4B5FD" />
            <Text style={styles.coordsText}>
              {parseFloat(item.location?.latitude).toFixed(4)}, {parseFloat(item.location?.longitude).toFixed(4)}
            </Text>
          </View>

          {hasImages && item.images.length > 1 && (
            <View style={styles.extraImagesRow}>
              {item.images.slice(1).map((img: string, i: number) => (
                <Image
                  key={i}
                  source={{ uri: `${API_BASE}${img}` }}
                  style={styles.extraThumb}
                  resizeMode="cover"
                />
              ))}
            </View>
          )}

          <Text style={styles.dateText}>
            Submitted {new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </Text>
        </View>
      </View>
    );
  };

  if (!user) {
    return (
      <View style={styles.centered}>
        <Ionicons name="person-outline" size={48} color="#D1D5DB" />
        <Text style={styles.emptyTitle}>Please log in</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>My Places</Text>
          <Text style={styles.headerSub}>{places.length} submission{places.length !== 1 ? 's' : ''}</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/add-place')} style={styles.addBtn}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Status tabs */}
      <View style={styles.tabsContainer}>
        {STATUS_TABS.map((tab) => (
          <TouchableOpacity
            key={String(tab.key)}
            style={[styles.tab, activeTab === tab.key && styles.activeTab]}
            onPress={() => handleTabChange(tab.key)}
          >
            <Text style={[styles.tabText, activeTab === tab.key && styles.activeTabText]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Loading your places...</Text>
        </View>
      ) : (
        <FlatList
          data={places}
          keyExtractor={(item) => item._id}
          renderItem={renderPlaceCard}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4F46E5" />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="map-outline" size={64} color="#E5E7EB" />
              <Text style={styles.emptyTitle}>No places yet</Text>
              <Text style={styles.emptySubtitle}>Tap the + button to add your first place!</Text>
              <TouchableOpacity style={styles.addFirstBtn} onPress={() => router.push('/add-place')}>
                <Text style={styles.addFirstBtnText}>Add a Place</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
  },
  headerSub: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 2,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
  },
  activeTab: {
    backgroundColor: '#4F46E5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#fff',
  },
  listContent: {
    padding: 16,
    paddingBottom: 60,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
  },
  cardImage: {
    width: '100%',
    height: 180,
  },
  noImageBox: {
    width: '100%',
    height: 100,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  noImageEmoji: {
    fontSize: 40,
  },
  cardBody: {
    padding: 16,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cardName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    flex: 1,
    paddingRight: 12,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  approvedBadge: {
    backgroundColor: '#D1FAE5',
  },
  pendingBadge: {
    backgroundColor: '#FEF3C7',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  approvedText: {
    color: '#065F46',
  },
  pendingText: {
    color: '#92400E',
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoryEmoji: {
    fontSize: 14,
    marginRight: 6,
  },
  categoryLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 4,
    flex: 1,
    lineHeight: 18,
  },
  coordsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  coordsText: {
    fontSize: 11,
    color: '#A78BFA',
    marginLeft: 4,
    fontWeight: '600',
  },
  extraImagesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  extraThumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  dateText: {
    fontSize: 11,
    color: '#D1D5DB',
    fontWeight: '600',
  },
  emptyContainer: {
    paddingTop: 80,
    alignItems: 'center',
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#374151',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  addFirstBtn: {
    marginTop: 8,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 999,
  },
  addFirstBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  loadingText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontWeight: '500',
  },
});
