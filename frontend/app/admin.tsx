import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  Dimensions,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { getAdminStats } from '../src/api/places';

const { width } = Dimensions.get('window');

export default function AdminDashboardMobile() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert(
      'Admin Logout',
      'Are you sure you want to sign out? You will need to login again to access the Admin Hub.',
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

  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const data = await getAdminStats();
      setStats(data.stats);
    } catch (err) {
      console.error('Error fetching admin stats:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (user?.isAdmin) {
      fetchStats();
    }
  }, [user, authLoading]);

  if (authLoading || (loading && !stats)) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#7C3AED" />
        <Text style={styles.loadingText}>Syncing Admin Hub...</Text>
      </View>
    );
  }

  const StatCard = ({ title, value, sub, icon, color, trend }: any) => (
    <View style={styles.statCard}>
      <View style={[styles.iconCircle, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <View style={styles.statContent}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
        {trend && <Text style={[styles.statTrend, { color }]}>{trend}</Text>}
        {sub && <Text style={styles.statSub}>{sub}</Text>}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Admin Hub</Text>
          <Text style={styles.headerSub}>Management & Insights</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={22} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchStats(); }} tintColor="#7C3AED" />
        }
      >
        <Text style={styles.sectionTitle}>Performance Overview</Text>
        
        <View style={styles.statsGrid}>
          <StatCard 
            title="Total Users" 
            value={stats.users.total} 
            trend={`+${stats.users.newThisWeek} this week`}
            icon="people" 
            color="#7C3AED" 
          />
          <StatCard 
            title="New Today" 
            value={stats.users.newToday} 
            sub="Since 12:00 AM"
            icon="flash" 
            color="#10B981" 
          />
          <StatCard 
            title="Pending Review" 
            value={stats.places.pending} 
            sub="Needs action"
            icon="time" 
            color="#F59E0B" 
          />
          <StatCard 
            title="Live Places" 
            value={stats.places.approved} 
            trend={`${stats.places.approvalRate}% Rate`}
            icon="checkmark-done" 
            color="#3B82F6" 
          />
        </View>

        <Text style={styles.sectionTitle}>Main Actions</Text>
        
        <TouchableOpacity style={[styles.actionTile, { backgroundColor: '#7C3AED' }]} onPress={() => router.push('/add-place')}>
          <View style={[styles.tileIcon, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
            <Ionicons name="add-circle" size={28} color="#fff" />
          </View>
          <View style={styles.tileContent}>
            <Text style={[styles.tileTitle, { color: '#fff' }]}>Add New Place</Text>
            <Text style={[styles.tileSub, { color: 'rgba(255,255,255,0.8)' }]}>Directly create a verified location</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionTile} onPress={() => router.push('/admin-panel')}>
          <View style={[styles.tileIcon, { backgroundColor: '#F5F3FF' }]}>
            <Ionicons name="clipboard-outline" size={28} color="#7C3AED" />
          </View>
          <View style={styles.tileContent}>
            <Text style={styles.tileTitle}>Submission Queue</Text>
            <Text style={styles.tileSub}>Approve or reject community places</Text>
          </View>
          <View style={styles.tileCount}>
            <Text style={styles.tileCountText}>{stats.places.pending}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionTile}>
          <View style={[styles.tileIcon, { backgroundColor: '#F0FDF4' }]}>
            <Ionicons name="people-outline" size={28} color="#10B981" />
          </View>
          <View style={styles.tileContent}>
            <Text style={styles.tileTitle}>User Directory</Text>
            <Text style={styles.tileSub}>View and manage explorers</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />
        </TouchableOpacity>

        <View style={styles.footerNote}>
          <Ionicons name="shield-checkmark" size={16} color="#9CA3AF" />
          <Text style={styles.footerText}>Secure Admin Access Only</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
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
  },
  loadingText: {
    marginTop: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  headerSub: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 16,
    marginTop: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    width: (width - 52) / 2,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statContent: {},
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
  },
  statTitle: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    marginTop: 2,
  },
  statTrend: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
  },
  statSub: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 4,
  },
  actionTile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  tileIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  tileContent: {
    flex: 1,
  },
  tileTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  tileSub: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  tileCount: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    marginRight: 8,
  },
  tileCountText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    opacity: 0.5,
  },
  footerText: {
    marginLeft: 6,
    fontSize: 13,
    color: '#9CA3AF',
    fontWeight: '600',
  },
});
