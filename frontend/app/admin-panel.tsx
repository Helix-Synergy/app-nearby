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
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { getPendingPlaces, approveUserPlace, rejectUserPlace, getAdminStats } from '../src/api/places';

const API_BASE = process.env.EXPO_PUBLIC_API_URL?.replace('/api', '') || 'http://192.168.0.129:5000';

const CATEGORY_EMOJI: Record<string, string> = {
  restaurant: '🍽️', cafe: '☕', park: '🌳', tourist_attraction: '🏛️',
  temple: '🛕', gas_station: '⛽', ev_station: '⚡', mall: '🛍️', hospital: '🏥', other: '📍',
};

export default function AdminPanelScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [places, setPlaces] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const handleLogout = () => {
    Alert.alert(
      'Admin Logout',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
              router.replace('/login');
            } catch (err) {
              console.error('Logout error:', err);
            }
          }
        }
      ]
    );
  };

  const fetchData = useCallback(async () => {
    try {
      const [pendingData, statsData] = await Promise.all([
        getPendingPlaces(),
        getAdminStats()
      ]);
      setPlaces(pendingData.places || []);
      setStats(statsData.stats);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to load data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!user?.isAdmin) return;
    fetchData();
  }, []);

  const handleApprove = (place: any) => {
    Alert.alert(
      'Approve Place',
      `Approve "${place.name}"? It will be visible to all users.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve ✓',
          onPress: async () => {
            setActionLoading(place._id);
            try {
              await approveUserPlace(place._id);
              fetchData(); // Refresh all
              Alert.alert('✅ Approved', `"${place.name}" is now live!`);
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to approve');
            } finally {
              setActionLoading(null);
            }
          },
        },
      ]
    );
  };

  const handleReject = (place: any) => {
    Alert.alert(
      'Reject Place',
      `Reject and permanently delete "${place.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject ✗',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(place._id);
            try {
              await rejectUserPlace(place._id);
              fetchData();
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to reject');
            } finally {
              setActionLoading(null);
            }
          },
        },
      ]
    );
  };

  if (!user?.isAdmin) {
    return (
      <View style={styles.centered}>
        <Ionicons name="lock-closed-outline" size={64} color="#E5E7EB" />
        <Text style={styles.guardTitle}>Admins Only</Text>
        <Text style={styles.guardSub}>You don't have permission to view this page.</Text>
        <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
          <Text style={styles.backLinkText}>← Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const renderStatsHeader = () => {
    if (!stats) return null;
    return (
      <View style={styles.statsContainer}>
        <Text style={styles.sectionTitle}>Overview</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsScroll}>
          <View style={[styles.statBox, { backgroundColor: '#F5F3FF' }]}>
            <View style={styles.statIconWrap}>
              <Ionicons name="people" size={20} color="#7C3AED" />
            </View>
            <Text style={styles.statNum}>{stats.users.total}</Text>
            <Text style={styles.statTitle}>Total Users</Text>
            <Text style={styles.statGrow}>+{stats.users.newThisWeek} Week</Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: '#F0FDF4' }]}>
            <View style={styles.statIconWrap}>
              <Ionicons name="flash" size={20} color="#10B981" />
            </View>
            <Text style={styles.statNum}>{stats.users.newToday}</Text>
            <Text style={styles.statTitle}>New Today</Text>
            <Text style={styles.statGrow}>Active Growth</Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: '#FFFBEB' }]}>
            <View style={styles.statIconWrap}>
              <Ionicons name="time" size={20} color="#F59E0B" />
            </View>
            <Text style={styles.statNum}>{stats.places.pending}</Text>
            <Text style={styles.statTitle}>Pending</Text>
            <Text style={styles.statGrow}>Needs Review</Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: '#EFF6FF' }]}>
            <View style={styles.statIconWrap}>
              <Ionicons name="checkmark-done" size={20} color="#3B82F6" />
            </View>
            <Text style={styles.statNum}>{stats.places.approved}</Text>
            <Text style={styles.statTitle}>Live Places</Text>
            <Text style={styles.statGrow}>{stats.places.approvalRate}% Rate</Text>
          </View>
        </ScrollView>
        <Text style={[styles.sectionTitle, { marginTop: 24, marginBottom: 8 }]}>Review Submissions</Text>
      </View>
    );
  };

  const renderPlaceCard = ({ item }: { item: any }) => {
    const isProcessing = actionLoading === item._id;
    return (
      <View style={styles.card}>
        {item.images?.length > 0 ? (
          <View style={styles.imageRow}>
            {item.images.slice(0, 3).map((img: string, i: number) => (
              <Image
                key={i}
                source={{ uri: `${API_BASE}${img}` }}
                style={[styles.thumb, i === 0 && styles.thumbMain]}
                resizeMode="cover"
              />
            ))}
          </View>
        ) : (
          <View style={styles.noImageBox}>
            <Text style={{ fontSize: 36 }}>{CATEGORY_EMOJI[item.category] || '📍'}</Text>
          </View>
        )}
        <View style={styles.cardBody}>
          <View style={styles.infoRow}>
            <Text style={styles.categoryBadge}>
              {CATEGORY_EMOJI[item.category]} {item.category.replace('_', ' ')}
            </Text>
          </View>
          <Text style={styles.placeName}>{item.name}</Text>
          <View style={styles.addressRow}>
            <Ionicons name="location-outline" size={14} color="#9CA3AF" />
            <Text style={styles.addressText} numberOfLines={2}>{item.address}</Text>
          </View>
          <View style={styles.submittedBy}>
            <Ionicons name="person-circle-outline" size={16} color="#6B7280" />
            <Text style={styles.submittedByText}>By {item.userId?.name || 'Explorer'}</Text>
          </View>
          <Text style={styles.dateText}>{new Date(item.createdAt).toLocaleDateString()}</Text>

          {isProcessing ? (
            <View style={styles.processingRow}>
              <ActivityIndicator color="#7C3AED" />
              <Text style={styles.processingText}>Processing...</Text>
            </View>
          ) : (
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => handleReject(item)}>
                <Ionicons name="close-circle-outline" size={18} color="#EF4444" />
                <Text style={styles.rejectBtnText}>Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={() => handleApprove(item)}>
                <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
                <Text style={styles.approveBtnText}>Approve</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Admin Dashboard</Text>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
        </TouchableOpacity>
      </View>

      {loading && !refreshing ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text style={styles.loadingText}>Syncing Dashboard...</Text>
        </View>
      ) : (
        <FlatList
          data={places}
          keyExtractor={(item) => item._id}
          renderItem={renderPlaceCard}
          ListHeaderComponent={renderStatsHeader}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchData(); }}
              tintColor="#7C3AED"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="checkmark-circle" size={64} color="#D1FAE5" />
              <Text style={styles.emptyTitle}>All caught up!</Text>
              <Text style={styles.emptySubtitle}>No pending approvals at the moment.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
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
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#111827' },
  logoutBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#FEF2F2', justifyContent: 'center', alignItems: 'center',
  },
  statsContainer: { padding: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 12 },
  statsScroll: { overflow: 'visible' },
  statBox: {
    width: 140,
    padding: 16,
    borderRadius: 20,
    marginRight: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8,
  },
  statIconWrap: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center',
    marginBottom: 8,
  },
  statNum: { fontSize: 22, fontWeight: '800', color: '#111827' },
  statTitle: { fontSize: 12, color: '#6B7280', fontWeight: '600', marginTop: 2 },
  statGrow: { fontSize: 11, color: '#111827', fontWeight: '700', marginTop: 4, opacity: 0.5 },
  listContent: { paddingBottom: 60 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    marginHorizontal: 20,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10,
    elevation: 3,
  },
  imageRow: { flexDirection: 'row', height: 160 },
  thumb: { flex: 1 },
  thumbMain: { flex: 2, borderRightWidth: 2, borderRightColor: '#fff' },
  noImageBox: {
    height: 100, backgroundColor: '#F3F4F6',
    justifyContent: 'center', alignItems: 'center',
  },
  cardBody: { padding: 16 },
  infoRow: { flexDirection: 'row', marginBottom: 8 },
  categoryBadge: {
    fontSize: 11, fontWeight: '700', color: '#7C3AED',
    backgroundColor: '#F5F3FF', paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 8, textTransform: 'uppercase',
  },
  placeName: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 4 },
  addressRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  addressText: { fontSize: 13, color: '#6B7280', marginLeft: 4, flex: 1 },
  submittedBy: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  submittedByText: { fontSize: 12, color: '#6B7280' },
  dateText: { fontSize: 11, color: '#D1D5DB', fontWeight: '600', marginBottom: 16 },
  actionRow: { flexDirection: 'row', gap: 10 },
  rejectBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  rejectBtnText: { color: '#EF4444', fontWeight: '700', fontSize: 14 },
  approveBtn: {
    flex: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 12, borderRadius: 12, backgroundColor: '#7C3AED',
  },
  approveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  processingRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    paddingVertical: 10,
  },
  processingText: { color: '#6B7280', fontWeight: '600' },
  emptyContainer: { paddingTop: 60, alignItems: 'center', gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: '#111827' },
  emptySubtitle: { fontSize: 14, color: '#9CA3AF', textAlign: 'center' },
  loadingText: { color: '#9CA3AF', fontSize: 14, fontWeight: '600' },
  guardTitle: { fontSize: 22, fontWeight: '800', color: '#111827' },
  guardSub: { fontSize: 14, color: '#9CA3AF', textAlign: 'center', marginTop: 4 },
  backLink: { marginTop: 20 },
  backLinkText: { color: '#7C3AED', fontWeight: '800', fontSize: 16 },
});
