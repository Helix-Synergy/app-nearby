import React, { useEffect, useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { AuthContext } from '../src/context/AuthContext';
import { getAdminStats, getAdminUsers, getPendingPlaces, approveUserPlace, rejectUserPlace } from '../src/api/places';

const API_BASE = process.env.EXPO_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';

export default function AdminDashboardWeb() {
  const { user, logout, loading: authLoading } = useContext(AuthContext);
  const router = useRouter();

  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [pendingPlaces, setPendingPlaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'users' | 'approvals'>('dashboard');

  useEffect(() => {
    if (!authLoading && (!user || !user.isAdmin)) {
      router.replace('/');
      return;
    }
    fetchData();
  }, [user, authLoading]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsData, usersData, pendingData] = await Promise.all([
        getAdminStats(),
        getAdminUsers(),
        getPendingPlaces()
      ]);
      setStats(statsData.stats);
      setUsers(usersData.users);
      setPendingPlaces(pendingData.places);
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await approveUserPlace(id);
      fetchData(); // Refresh all data
    } catch (error) {
      alert('Failed to approve place');
    }
  };

  const handleReject = async (id: string) => {
    if (!window.confirm('Are you sure you want to reject this place?')) return;
    try {
      await rejectUserPlace(id);
      fetchData();
    } catch (error) {
      alert('Failed to reject place');
    }
  };

  if (authLoading || (loading && !stats)) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#7C3AED" />
        <Text style={styles.loadingText}>Loading Admin Experience...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Sidebar */}
      <View style={styles.sidebar}>
        <View style={styles.sidebarHeader}>
          <View style={styles.logoCircle}>
            <Ionicons name="shield-checkmark" size={24} color="#fff" />
          </View>
          <Text style={styles.sidebarTitle}>NearbyAdmin</Text>
        </View>

        <View style={styles.navGroup}>
          <TouchableOpacity 
            style={[styles.navItem, activeTab === 'dashboard' && styles.navItemActive]} 
            onPress={() => setActiveTab('dashboard')}
          >
            <Ionicons name="apps-outline" size={20} color={activeTab === 'dashboard' ? '#7C3AED' : '#6B7280'} />
            <Text style={[styles.navText, activeTab === 'dashboard' && styles.navTextActive]}>Dashboard</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.navItem, activeTab === 'approvals' && styles.navItemActive]} 
            onPress={() => setActiveTab('approvals')}
          >
            <View style={styles.navLabelRow}>
              <Ionicons name="checkmark-circle-outline" size={20} color={activeTab === 'approvals' ? '#7C3AED' : '#6B7280'} />
              <Text style={[styles.navText, activeTab === 'approvals' && styles.navTextActive]}>Approvals</Text>
              {pendingPlaces.length > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{pendingPlaces.length}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.navItem, activeTab === 'users' && styles.navItemActive]} 
            onPress={() => setActiveTab('users')}
          >
            <Ionicons name="people-outline" size={20} color={activeTab === 'users' ? '#7C3AED' : '#6B7280'} />
            <Text style={[styles.navText, activeTab === 'users' && styles.navTextActive]}>Users</Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity 
            style={styles.navItem} 
            onPress={() => router.push('/add-place')}
          >
            <Ionicons name="add-circle-outline" size={20} color="#6B7280" />
            <Text style={styles.navText}>Add New Place</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sidebarFooter}>
          <TouchableOpacity style={styles.logoutBtn} onPress={() => { logout(); router.replace('/login'); }}>
            <Ionicons name="log-out-outline" size={20} color="#EF4444" />
            <Text style={styles.logoutText}>Exit Admin</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
        <View style={styles.topBar}>
          <View>
            <Text style={styles.greeting}>Welcome back, Admin</Text>
            <Text style={styles.date}>{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</Text>
          </View>
          <TouchableOpacity style={styles.refreshBtn} onPress={fetchData}>
            <Ionicons name="refresh-outline" size={20} color="#7C3AED" />
            <Text style={styles.refreshText}>Sync Data</Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'dashboard' && (
          <View>
            <View style={styles.statsGrid}>
              <View style={[styles.statCard, { borderLeftColor: '#7C3AED' }]}>
                <Text style={styles.statLabel}>Total Users</Text>
                <Text style={styles.statValue}>{stats.users.total}</Text>
                <View style={styles.statFooter}>
                  <Ionicons name="trending-up" size={14} color="#10B981" />
                  <Text style={styles.statTrend}>+{stats.users.newThisWeek} this week</Text>
                </View>
              </View>

              <View style={[styles.statCard, { borderLeftColor: '#10B981' }]}>
                <Text style={styles.statLabel}>New Today</Text>
                <Text style={styles.statValue}>{stats.users.newToday}</Text>
                <Text style={styles.statSub}>Registered since 12:00 AM</Text>
              </View>

              <View style={[styles.statCard, { borderLeftColor: '#F59E0B' }]}>
                <Text style={styles.statLabel}>Pending Places</Text>
                <Text style={styles.statValue}>{stats.places.pending}</Text>
                <Text style={styles.statSub}>Awaiting verification</Text>
              </View>

              <View style={[styles.statCard, { borderLeftColor: '#3B82F6' }]}>
                <Text style={styles.statLabel}>Approved Places</Text>
                <Text style={styles.statValue}>{stats.places.approved}</Text>
                <View style={styles.progressBarBg}>
                  <View style={[styles.progressBarFill, { width: `${stats.places.approvalRate}%` }]} />
                </View>
              </View>
            </View>

            <View style={styles.sectionsRow}>
              {/* Recent Users */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Recent Registrations</Text>
                {stats.recentUsers.map((u: any) => (
                  <View key={u._id} style={styles.userRow}>
                    <View style={styles.userAvatar}>
                      <Text style={styles.userAvatarText}>{u.name.charAt(0)}</Text>
                    </View>
                    <View style={styles.userInfo}>
                      <Text style={styles.userName}>{u.name}</Text>
                      <Text style={styles.userEmail}>{u.email}</Text>
                    </View>
                    <Text style={styles.userTime}>{new Date(u.createdAt).toLocaleDateString()}</Text>
                  </View>
                ))}
              </View>

              {/* Approval Glimpse */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Latest Submissions</Text>
                {pendingPlaces.slice(0, 3).map((p: any) => (
                  <View key={p._id} style={styles.placeRow}>
                    <Image source={{ uri: `${API_BASE}${p.images[0]}` }} style={styles.placeThumb} />
                    <View style={styles.placeInfo}>
                      <Text style={styles.placeName}>{p.name}</Text>
                      <Text style={styles.placeCat}>{p.category}</Text>
                    </View>
                    <TouchableOpacity style={styles.viewBtn} onPress={() => setActiveTab('approvals')}>
                      <Text style={styles.viewBtnText}>View</Text>
                    </TouchableOpacity>
                  </View>
                ))}
                {pendingPlaces.length === 0 && (
                  <View style={styles.emptyState}>
                    <Ionicons name="checkmark-done" size={40} color="#D1D5DB" />
                    <Text style={styles.emptyText}>Nothing to review</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        )}

        {activeTab === 'users' && (
          <View style={styles.tableCard}>
            <Text style={styles.sectionTitle}>User Management</Text>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHead, { flex: 2 }]}>Name</Text>
              <Text style={[styles.tableHead, { flex: 2 }]}>Email</Text>
              <Text style={[styles.tableHead, { flex: 1 }]}>Registered At</Text>
              <Text style={[styles.tableHead, { flex: 1 }]}>Status</Text>
            </View>
            {users.map((u: any) => (
              <View key={u._id} style={styles.tableRow}>
                <Text style={[styles.tableCell, { flex: 2, fontWeight: '700' }]}>{u.name}</Text>
                <Text style={[styles.tableCell, { flex: 2 }]}>{u.email}</Text>
                <Text style={[styles.tableCell, { flex: 1 }]}>{new Date(u.createdAt).toLocaleDateString()}</Text>
                <View style={[styles.statusBadge, u.isAdmin ? styles.statusAdmin : styles.statusUser]}>
                  <Text style={styles.statusText}>{u.isAdmin ? 'Admin' : 'Explorer'}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {activeTab === 'approvals' && (
          <View>
            <Text style={styles.sectionTitle}>Pending Approvals</Text>
            <View style={styles.approvalsGrid}>
              {pendingPlaces.map((p: any) => (
                <View key={p._id} style={styles.approvalCard}>
                  <Image source={{ uri: `${API_BASE}${p.images[0]}` }} style={styles.approvalImg} />
                  <View style={styles.approvalBody}>
                    <Text style={styles.approvalName}>{p.name}</Text>
                    <Text style={styles.approvalAddr}>{p.address}</Text>
                    <View style={styles.approvalMeta}>
                      <Ionicons name="person-outline" size={14} color="#6B7280" />
                      <Text style={styles.approvalBy}>By {p.userId.name}</Text>
                    </View>
                    <View style={styles.approvalActions}>
                      <TouchableOpacity style={styles.rejectBtnSmall} onPress={() => handleReject(p._id)}>
                        <Text style={styles.rejectBtnText}>Reject</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.approveBtnSmall} onPress={() => handleApprove(p._id)}>
                        <Text style={styles.approveBtnText}>Approve</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
              {pendingPlaces.length === 0 && (
                <View style={styles.emptyFull}>
                  <Text style={{ fontSize: 60 }}>🎉</Text>
                  <Text style={styles.emptyFullTitle}>Zero Pending Requests</Text>
                  <Text style={styles.emptyFullSub}>You're all caught up with community submissions!</Text>
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    marginTop: 16,
    color: '#4B5563',
    fontWeight: '600',
  },
  sidebar: {
    width: 260,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderRightColor: '#E5E7EB',
    paddingVertical: 24,
    justifyContent: 'space-between',
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 40,
  },
  logoCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sidebarTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  navGroup: {
    paddingHorizontal: 12,
    flex: 1,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 4,
  },
  navItemActive: {
    backgroundColor: '#F5F3FF',
  },
  navText: {
    marginLeft: 12,
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
  navTextActive: {
    color: '#7C3AED',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 12,
    marginHorizontal: 16,
  },
  navLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  badge: {
    backgroundColor: '#EF4444',
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 'auto',
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  sidebarFooter: {
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 16,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  logoutText: {
    marginLeft: 12,
    fontSize: 15,
    fontWeight: '700',
    color: '#EF4444',
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 32,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '800',
    color: '#111827',
  },
  date: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  refreshText: {
    marginLeft: 8,
    color: '#7C3AED',
    fontWeight: '700',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 32,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '700',
  },
  statValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#111827',
    marginVertical: 8,
  },
  statFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statTrend: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '700',
  },
  statSub: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  progressBarBg: {
    height: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 3,
    marginTop: 10,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#3B82F6',
    borderRadius: 3,
  },
  sectionsRow: {
    flexDirection: 'row',
    gap: 32,
  },
  sectionCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 20,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  userAvatarText: {
    color: '#4F46E5',
    fontWeight: '800',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontWeight: '700',
    color: '#111827',
  },
  userEmail: {
    fontSize: 12,
    color: '#6B7280',
  },
  userTime: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 12,
  },
  placeThumb: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
  },
  placeInfo: {
    flex: 1,
  },
  placeCat: {
    fontSize: 12,
    color: '#7C3AED',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  viewBtn: {
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  viewBtnText: {
    color: '#7C3AED',
    fontSize: 12,
    fontWeight: '700',
  },
  tableCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#F3F4F6',
  },
  tableHead: {
    color: '#6B7280',
    fontWeight: '800',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tableCell: {
    fontSize: 14,
    color: '#374151',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusAdmin: {
    backgroundColor: '#F5F3FF',
  },
  statusUser: {
    backgroundColor: '#F3F4F6',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
  },
  approvalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
  },
  approvalCard: {
    width: '31%',
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  approvalImg: {
    width: '100%',
    height: 180,
  },
  approvalBody: {
    padding: 16,
  },
  approvalName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  approvalAddr: {
    fontSize: 13,
    color: '#6B7280',
    marginVertical: 8,
  },
  approvalMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  approvalBy: {
    fontSize: 12,
    color: '#6B7280',
  },
  approvalActions: {
    flexDirection: 'row',
    gap: 8,
  },
  rejectBtnSmall: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    alignItems: 'center',
  },
  rejectBtnText: {
    color: '#EF4444',
    fontWeight: '700',
    fontSize: 13,
  },
  approveBtnSmall: {
    flex: 1,
    backgroundColor: '#7C3AED',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  approveBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  emptyFull: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 100,
    width: '100%',
  },
  emptyFullTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    marginTop: 20,
  },
  emptyFullSub: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 8,
  },
});
