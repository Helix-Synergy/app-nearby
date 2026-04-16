import React, { useEffect, useState, useContext, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Image,
} from 'react-native';
import * as Location from 'expo-location';
import { api } from '../src/api';
import { AuthContext } from '../src/context/AuthContext';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { createUserPlace, getUserAddedPlaces, getPendingPlaces, approveUserPlace, rejectUserPlace } from '../src/api/places';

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

const PLACE_CATEGORIES = [
  'restaurant', 'cafe', 'park', 'tourist_attraction',
  'hindu_temple', 'gas_station', 'electric vehicle charging', 'shopping_mall', 'hospital', 'other',
];

const API_BASE = process.env.EXPO_PUBLIC_API_URL?.replace('/api', '') || 'http://192.168.0.129:5000';

const CATEGORY_EMOJI: Record<string, string> = {
  restaurant: '🍽️', cafe: '☕', park: '🌳', tourist_attraction: '🏛️',
  hindu_temple: '🛕', gas_station: '⛽', 'electric vehicle charging': '⚡', shopping_mall: '🛍️', hospital: '🏥', other: '📍',
};

// ─── Admin Panel (Web Side Panel) ────────────────────────────────
function AdminPanel({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [pending, setPending] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (visible) fetchPending();
  }, [visible]);

  const fetchPending = async () => {
    setLoading(true);
    try {
      const data = await getPendingPlaces();
      setPending(data.places || []);
    } catch (e) { setPending([]); }
    finally { setLoading(false); }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const handleApprove = async (place: any) => {
    if (!window.confirm(`Approve "${place.name}"? It will go live immediately.`)) return;
    setActionId(place._id);
    try {
      await approveUserPlace(place._id);
      setPending((prev) => prev.filter((p) => p._id !== place._id));
      showToast(`✅ "${place.name}" approved and is now live!`);
    } catch (e: any) {
      showToast('❌ ' + (e?.response?.data?.message || 'Failed to approve'));
    } finally { setActionId(null); }
  };

  const handleReject = async (place: any) => {
    if (!window.confirm(`Reject and permanently delete "${place.name}"? This cannot be undone.`)) return;
    setActionId(place._id);
    try {
      await rejectUserPlace(place._id);
      setPending((prev) => prev.filter((p) => p._id !== place._id));
      showToast(`🗑️ "${place.name}" rejected and deleted.`);
    } catch (e: any) {
      showToast('❌ ' + (e?.response?.data?.message || 'Failed to reject'));
    } finally { setActionId(null); }
  };

  if (!visible) return null;

  return (
    <View style={adminStyles.overlay}>
      {/* Toast */}
      {toast !== '' && (
        <View style={adminStyles.toast}>
          <Text style={adminStyles.toastText}>{toast}</Text>
        </View>
      )}

      <View style={adminStyles.panel}>
        {/* Header */}
        <View style={adminStyles.panelHeader}>
          <View style={adminStyles.panelTitleRow}>
            <View style={adminStyles.shieldIcon}>
              <Ionicons name="shield-checkmark" size={18} color="#7C3AED" />
            </View>
            <View>
              <Text style={adminStyles.panelTitle}>Admin Panel</Text>
              <Text style={adminStyles.panelSub}>{pending.length} pending review</Text>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={adminStyles.closeBtn}>
            <Ionicons name="close" size={20} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView style={adminStyles.list}>
          {loading ? (
            <View style={adminStyles.centered}>
              <ActivityIndicator color="#7C3AED" />
              <Text style={adminStyles.loadingText}>Loading submissions...</Text>
            </View>
          ) : pending.length === 0 ? (
            <View style={adminStyles.centered}>
              <Text style={{ fontSize: 40, marginBottom: 12 }}>🎉</Text>
              <Text style={adminStyles.emptyTitle}>All clear!</Text>
              <Text style={adminStyles.emptySub}>No places pending approval.</Text>
            </View>
          ) : (
            pending.map((place) => {
              const isProcessing = actionId === place._id;
              return (
                <View key={place._id} style={adminStyles.card}>
                  {/* Image strip */}
                  {place.images?.length > 0 && (
                    <View style={adminStyles.imageStrip}>
                      {place.images.slice(0, 3).map((img: string, i: number) => (
                        <Image
                          key={i}
                          source={{ uri: `${API_BASE}${img}` }}
                          style={[adminStyles.stripImg, i === 0 && { flex: 2 }]}
                          resizeMode="cover"
                        />
                      ))}
                    </View>
                  )}

                  <View style={adminStyles.cardBody}>
                    {/* Category tag */}
                    <Text style={adminStyles.catTag}>
                      {CATEGORY_EMOJI[place.category] || '📍'} {place.category.replace('_', ' ')}
                    </Text>

                    <Text style={adminStyles.placeName}>{place.name}</Text>

                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4 }}>
                      <Ionicons name="location-outline" size={13} color="#9CA3AF" />
                      <Text style={adminStyles.placeAddr} numberOfLines={2}>{place.address}</Text>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                      <Ionicons name="person-circle-outline" size={13} color="#C4B5FD" />
                      <Text style={adminStyles.submitterText}>
                        {place.userId?.name} • {place.userId?.email}
                      </Text>
                    </View>

                    <Text style={adminStyles.dateText}>
                      {new Date(place.createdAt).toLocaleString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric',
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </Text>

                    {/* Actions */}
                    {isProcessing ? (
                      <View style={adminStyles.processingRow}>
                        <ActivityIndicator size="small" color="#7C3AED" />
                        <Text style={adminStyles.processingText}>Processing...</Text>
                      </View>
                    ) : (
                      <View style={adminStyles.actionRow}>
                        <TouchableOpacity
                          style={adminStyles.rejectBtn}
                          onPress={() => handleReject(place)}
                        >
                          <Ionicons name="close-circle-outline" size={16} color="#EF4444" />
                          <Text style={adminStyles.rejectText}>Reject</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={adminStyles.approveBtn}
                          onPress={() => handleApprove(place)}
                        >
                          <Ionicons name="checkmark-circle-outline" size={16} color="#fff" />
                          <Text style={adminStyles.approveText}>Approve & Go Live</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      </View>
    </View>
  );
}

// ─── Add Place Modal (Web) ────────────────────────────────────────
function AddPlaceModal({ visible, onClose, onSuccess }: { visible: boolean; onClose: () => void; onSuccess: () => void }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('restaurant');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setName(''); setCategory('restaurant'); setAddress('');
    setLatitude(''); setLongitude('');
    setSelectedFiles([]); setPreviews([]);
    setError(''); setSuccess(false);
  };

  const handleClose = () => { reset(); onClose(); };

  const handleGetLocation = async () => {
    setLocLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { setError('Location permission denied'); return; }
      const loc = await Location.getCurrentPositionAsync({});
      setLatitude(loc.coords.latitude.toFixed(6));
      setLongitude(loc.coords.longitude.toFixed(6));
      try {
        const result = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
        if (result.length > 0) {
          const a = result[0];
          setAddress(`${a.street || ''}, ${a.city || ''}, ${a.region || ''}`.replace(/,\s*,/g, ',').trim());
        }
      } catch (e) {}
    } catch (e) {
      setError('Could not get location');
    } finally {
      setLocLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 5 - selectedFiles.length);
    if (selectedFiles.length >= 5) { setError('Max 5 images allowed'); return; }
    const newFiles = [...selectedFiles, ...files].slice(0, 5);
    setSelectedFiles(newFiles);
    const newPreviews = newFiles.map((f) => URL.createObjectURL(f));
    setPreviews(newPreviews);
    setError('');
  };

  const removeImage = (index: number) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    setPreviews(newPreviews);
  };

  const handleSubmit = async () => {
    setError('');
    if (!name.trim()) { setError('Place name is required'); return; }
    if (!address.trim()) { setError('Address is required'); return; }
    if (!latitude || !longitude) { setError('Please provide location coordinates'); return; }
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    if (isNaN(lat) || isNaN(lng)) { setError('Invalid coordinates'); return; }

    setLoading(true);
    try {
      await createUserPlace(name.trim(), category, address.trim(), lat, lng, selectedFiles);
      setSuccess(true);
      setTimeout(() => { reset(); onSuccess(); onClose(); }, 1600);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to submit place. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <View style={modalStyles.overlay}>
      <View style={modalStyles.modal}>
        {/* Modal Header */}
        <View style={modalStyles.modalHeader}>
          <View>
            <Text style={modalStyles.modalTitle}>Add New Place</Text>
            <Text style={modalStyles.modalSubtitle}>Share a hidden gem with the community</Text>
          </View>
          <TouchableOpacity onPress={handleClose} style={modalStyles.closeBtn}>
            <Ionicons name="close" size={20} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView style={modalStyles.scrollArea} showsVerticalScrollIndicator={false}>
          {/* Success State */}
          {success && (
            <View style={modalStyles.successBox}>
              <Text style={modalStyles.successIcon}>🎉</Text>
              <Text style={modalStyles.successTitle}>Submitted!</Text>
              <Text style={modalStyles.successText}>Your place is pending admin approval.</Text>
            </View>
          )}

          {!success && (
            <>
              {/* Error */}
              {error && (
                <View style={modalStyles.errorBox}>
                  <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
                  <Text style={modalStyles.errorText}>{error}</Text>
                </View>
              )}

              {/* Place Name */}
              <View style={modalStyles.field}>
                <Text style={modalStyles.label}>Place Name <Text style={modalStyles.required}>*</Text></Text>
                <TextInput
                  style={modalStyles.input}
                  placeholder="e.g. Green Garden Café"
                  placeholderTextColor="#9CA3AF"
                  value={name}
                  onChangeText={setName}
                />
              </View>

              {/* Category */}
              <View style={modalStyles.field}>
                <Text style={modalStyles.label}>Category <Text style={modalStyles.required}>*</Text></Text>
                {/* Native select via HTML for web */}
                <View style={modalStyles.selectWrapper}>
                  <select
                    value={category}
                    onChange={(e: any) => setCategory(e.target.value)}
                    style={{
                      width: '100%', padding: '10px 12px', fontSize: 14,
                      borderRadius: 8, border: '1px solid #E5E7EB',
                      backgroundColor: '#F9FAFB', color: '#374151',
                      outline: 'none', cursor: 'pointer',
                    } as any}
                  >
                    {PLACE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}</option>
                    ))}
                  </select>
                </View>
              </View>

              {/* Address */}
              <View style={modalStyles.field}>
                <Text style={modalStyles.label}>Address <Text style={modalStyles.required}>*</Text></Text>
                <TextInput
                  style={[modalStyles.input, { height: 70, textAlignVertical: 'top', paddingTop: 10 }]}
                  placeholder="Full address of the place"
                  placeholderTextColor="#9CA3AF"
                  value={address}
                  onChangeText={setAddress}
                  multiline
                />
              </View>

              {/* Coordinates */}
              <View style={modalStyles.field}>
                <View style={modalStyles.labelRow}>
                  <Text style={modalStyles.label}>Location Coordinates <Text style={modalStyles.required}>*</Text></Text>
                  <TouchableOpacity
                    onPress={handleGetLocation}
                    disabled={locLoading}
                    style={modalStyles.locBtn}
                  >
                    {locLoading
                      ? <ActivityIndicator size="small" color="#fff" />
                      : <><Ionicons name="locate" size={14} color="#fff" /><Text style={modalStyles.locBtnText}> Use My Location</Text></>
                    }
                  </TouchableOpacity>
                </View>
                <View style={modalStyles.coordRow}>
                  <TextInput
                    style={[modalStyles.input, { flex: 1, marginRight: 8 }]}
                    placeholder="Latitude"
                    placeholderTextColor="#9CA3AF"
                    value={latitude}
                    onChangeText={setLatitude}
                    keyboardType="decimal-pad"
                  />
                  <TextInput
                    style={[modalStyles.input, { flex: 1 }]}
                    placeholder="Longitude"
                    placeholderTextColor="#9CA3AF"
                    value={longitude}
                    onChangeText={setLongitude}
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>

              {/* Images */}
              <View style={modalStyles.field}>
                <View style={modalStyles.labelRow}>
                  <Text style={modalStyles.label}>Photos ({selectedFiles.length}/5)</Text>
                  {selectedFiles.length < 5 && (
                    <TouchableOpacity
                      style={modalStyles.uploadBtn}
                      onPress={() => fileInputRef.current?.click()}
                    >
                      <Ionicons name="camera-outline" size={14} color="#4F46E5" />
                      <Text style={modalStyles.uploadBtnText}> Upload Images</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Hidden file input */}
                <input
                  ref={fileInputRef as any}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={handleFileChange as any}
                />

                {previews.length > 0 && (
                  <View style={modalStyles.previewsGrid}>
                    {previews.map((uri, i) => (
                      <View key={i} style={modalStyles.previewWrapper}>
                        <Image source={{ uri }} style={modalStyles.previewImg} />
                        <TouchableOpacity
                          style={modalStyles.removeImg}
                          onPress={() => removeImage(i)}
                        >
                          <Ionicons name="close" size={14} color="#fff" />
                        </TouchableOpacity>
                      </View>
                    ))}
                    {selectedFiles.length < 5 && (
                      <TouchableOpacity
                        style={modalStyles.addMoreBox}
                        onPress={() => fileInputRef.current?.click()}
                      >
                        <Ionicons name="add" size={28} color="#9CA3AF" />
                        <Text style={modalStyles.addMoreText}>Add more</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                {previews.length === 0 && (
                  <TouchableOpacity
                    style={modalStyles.dropZone}
                    onPress={() => fileInputRef.current?.click()}
                  >
                    <Ionicons name="cloud-upload-outline" size={32} color="#9CA3AF" />
                    <Text style={modalStyles.dropZoneText}>Click to upload photos</Text>
                    <Text style={modalStyles.dropZoneHint}>JPG, PNG up to 5MB each • max 5 images</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Submit */}
              <TouchableOpacity
                style={[modalStyles.submitBtn, loading && { opacity: 0.65 }]}
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <><Ionicons name="checkmark-circle-outline" size={20} color="#fff" /><Text style={modalStyles.submitBtnText}> Submit Place</Text></>
                }
              </TouchableOpacity>

              <Text style={modalStyles.noteText}>
                📌 Your submission will be reviewed by an admin before going live.
              </Text>
            </>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

// ─── My Places Side Panel (Web) ──────────────────────────────────
function MyPlacesPanel({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [places, setPlaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'all' | 'pending' | 'approved'>('all');
  const { user } = useContext(AuthContext);
  const router = useRouter();

  useEffect(() => {
    if (user?.isAdmin) {
      router.replace('/admin');
      return;
    }
  }, [user]);

  useEffect(() => {
    if (visible) fetchPlaces();
  }, [visible, tab]);

  const fetchPlaces = async () => {
    setLoading(true);
    try {
      const status = tab === 'all' ? undefined : (tab as 'pending' | 'approved');
      const data = await getUserAddedPlaces(status);
      setPlaces(data.places || []);
    } catch (e) {
      setPlaces([]);
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  const getCatEmoji = (cat: string) => {
    const map: Record<string, string> = {
      restaurant: '🍽️', cafe: '☕', park: '🌳', tourist_attraction: '🏛️',
      temple: '🛕', gas_station: '⛽', ev_station: '⚡', mall: '🛍️', hospital: '🏥', other: '📍',
    };
    return map[cat] || '📍';
  };

  return (
    <View style={panelStyles.overlay}>
      <View style={panelStyles.panel}>
        <View style={panelStyles.panelHeader}>
          <View>
            <Text style={panelStyles.panelTitle}>My Submitted Places</Text>
            <Text style={panelStyles.panelSub}>{places.length} place{places.length !== 1 ? 's' : ''} found</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={panelStyles.closeBtn}>
            <Ionicons name="close" size={20} color="#6B7280" />
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={panelStyles.tabs}>
          {(['all', 'pending', 'approved'] as const).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
              style={[panelStyles.tabItem, tab === t && panelStyles.activeTabItem]}
            >
              <Text style={[panelStyles.tabText, tab === t && panelStyles.activeTabText]}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView style={panelStyles.list}>
          {loading ? (
            <View style={panelStyles.centered}>
              <ActivityIndicator color="#4F46E5" />
            </View>
          ) : places.length === 0 ? (
            <View style={panelStyles.centered}>
              <Text style={{ fontSize: 32 }}>🗺️</Text>
              <Text style={panelStyles.emptyText}>No places yet</Text>
            </View>
          ) : (
            places.map((place) => (
              <View key={place._id} style={panelStyles.placeCard}>
                {place.images?.[0] && (
                  <Image
                    source={{ uri: `${API_BASE}${place.images[0]}` }}
                    style={panelStyles.placeImage}
                    resizeMode="cover"
                  />
                )}
                <View style={panelStyles.placeInfo}>
                  <View style={panelStyles.placeTopRow}>
                    <Text style={panelStyles.placeName} numberOfLines={1}>{place.name}</Text>
                    <View style={[panelStyles.badge, place.approved ? panelStyles.approvedBadge : panelStyles.pendingBadge]}>
                      <Text style={[panelStyles.badgeText, place.approved ? panelStyles.approvedText : panelStyles.pendingText]}>
                        {place.approved ? '✓ Live' : '⏳ Review'}
                      </Text>
                    </View>
                  </View>
                  <Text style={panelStyles.placeCat}>
                    {getCatEmoji(place.category)} {place.category.replace('_', ' ')}
                  </Text>
                  <Text style={panelStyles.placeAddr} numberOfLines={1}>{place.address}</Text>
                  <Text style={panelStyles.placeDate}>
                    {new Date(place.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </View>
  );
}

// ─── Main Web Dashboard ───────────────────────────────────────────
export default function WebDashboard() {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [places, setPlaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showMyPlaces, setShowMyPlaces] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  const { logout, user } = useContext(AuthContext);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Location permission is required to discover places.');
        setLoading(false);
        return;
      }
      try {
        let currentLocation = await Location.getCurrentPositionAsync({});
        setLocation(currentLocation);
        fetchNearbyPlaces(currentLocation.coords.latitude, currentLocation.coords.longitude, activeFilter);
      } catch (err) {
        setErrorMsg('Could not fetch your location.');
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
      console.error('Error fetching places:', err);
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

  if (loading && !showAddModal) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Discovering the world around you...</Text>
      </View>
    );
  }

  if (errorMsg) {
    return (
      <View style={styles.centered}>
        <Ionicons name="location-outline" size={48} color="#EF4444" style={{ marginBottom: 16 }} />
        <Text style={styles.errorText}>{errorMsg}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => (window as any).location.reload()}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* ── Navbar ── */}
      <View style={styles.navbar}>
        <View style={styles.navLeft}>
          <View style={styles.logoCircle}>
            <Ionicons name="compass" size={24} color="#fff" />
          </View>
          <Text style={styles.navTitle}>NearbyExplorer</Text>
        </View>

        <View style={styles.navRight}>
          <Text style={styles.greetingText}>Hello, Explorer 👋</Text>

          {/* My Places button */}
          <TouchableOpacity onPress={() => setShowMyPlaces(true)} style={styles.myPlacesNavBtn}>
            <Ionicons name="bookmark-outline" size={18} color="#4F46E5" />
            <Text style={styles.myPlacesNavText}>My Places</Text>
          </TouchableOpacity>

          {/* Add Place button */}
          <TouchableOpacity onPress={() => setShowAddModal(true)} style={styles.addPlaceNavBtn}>
            <Ionicons name="add-circle-outline" size={18} color="#fff" />
            <Text style={styles.addPlaceNavText}>Add Place</Text>
          </TouchableOpacity>

          {/* Admin Dashboard button */}
          {user?.isAdmin && (
            <TouchableOpacity onPress={() => router.push('/admin')} style={styles.adminNavBtn}>
              <Ionicons name="stats-chart" size={18} color="#7C3AED" />
              <Text style={styles.adminNavText}>Admin Dashboard</Text>
            </TouchableOpacity>
          )}

          {/* Logout */}
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={20} color="#EF4444" />
            <Text style={styles.logoutText}>Log out</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Category Filter Bar ── */}
      <View style={styles.categoryWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.chip, activeFilter === cat.id && styles.activeChip]}
              onPress={() => handleCategoryPress(cat.id)}
              activeOpacity={0.8}
            >
              <Text style={[styles.chipText, activeFilter === cat.id && styles.activeChipText]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* ── Places Grid ── */}
      <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainScrollContent}>
        {loading ? (
          <View style={styles.gridLoading}>
            <ActivityIndicator color="#4F46E5" />
          </View>
        ) : places.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={{ fontSize: 48, marginBottom: 16 }}>🔍</Text>
            <Text style={styles.emptyText}>No places found nearby for this category.</Text>
          </View>
        ) : (
          <View style={styles.gridContainer}>
            {places.map((item, index) => (
              <TouchableOpacity
                key={item.place_id || index}
                style={styles.gridCard}
                activeOpacity={0.9}
                onPress={() => router.push(`/place/${item.place_id}`)}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.cardName} numberOfLines={2}>{item.name}</Text>
                  <View style={styles.cardAction}>
                    <Ionicons name="arrow-forward" size={18} color="#4F46E5" />
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <Ionicons name="location" size={16} color="#9CA3AF" />
                  <Text style={styles.cardAddress} numberOfLines={2}>{item.vicinity}</Text>
                </View>

                <View style={styles.cardFooter}>
                  {item.rating ? (
                    <View style={styles.ratingBadge}>
                      <Ionicons name="star" size={14} color="#F59E0B" />
                      <Text style={styles.ratingText}>{item.rating} ({item.user_ratings_total} reviews)</Text>
                    </View>
                  ) : (
                    <Text style={styles.newText}>New Place</Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* CTA Banner */}
        <TouchableOpacity style={styles.ctaBanner} onPress={() => setShowAddModal(true)}>
          <Ionicons name="add-circle" size={28} color="#4F46E5" />
          <View style={{ marginLeft: 16, flex: 1 }}>
            <Text style={styles.ctaTitle}>Know a place we're missing?</Text>
            <Text style={styles.ctaSubtitle}>Add it and help the community discover it!</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#4F46E5" />
        </TouchableOpacity>
      </ScrollView>

      {/* ── Add Place Modal ── */}
      <AddPlaceModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => {
          setShowMyPlaces(true);
        }}
      />

      {/* ── My Places Panel ── */}
      <MyPlacesPanel visible={showMyPlaces} onClose={() => setShowMyPlaces(false)} />

      {/* ── Admin Panel ── */}
      <AdminPanel visible={showAdminPanel} onClose={() => setShowAdminPanel(false)} />
    </View>
  );
}

// ─── Modal Styles ─────────────────────────────────────────────────
const modalStyles = StyleSheet.create({
  overlay: {
    position: 'absolute' as any,
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 24,
    width: 560,
    maxWidth: '94%' as any,
    maxHeight: '88%' as any,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.2,
    shadowRadius: 40,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 28,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollArea: {
    paddingHorizontal: 28,
    paddingTop: 20,
    paddingBottom: 28,
  },
  successBox: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  successIcon: { fontSize: 48, marginBottom: 12 },
  successTitle: { fontSize: 22, fontWeight: '800', color: '#065F46', marginBottom: 6 },
  successText: { fontSize: 14, color: '#6B7280', textAlign: 'center' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  errorText: { color: '#DC2626', fontSize: 13, flex: 1 },
  field: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 6 },
  required: { color: '#EF4444' },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#374151',
    backgroundColor: '#F9FAFB',
  },
  selectWrapper: { borderRadius: 8, overflow: 'hidden' },
  coordRow: { flexDirection: 'row' },
  locBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  locBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  uploadBtnText: { color: '#4F46E5', fontSize: 12, fontWeight: '700' },
  dropZone: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed' as any,
    borderRadius: 12,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F9FAFB',
  },
  dropZoneText: { fontSize: 14, color: '#6B7280', fontWeight: '600' },
  dropZoneHint: { fontSize: 12, color: '#9CA3AF' },
  previewsGrid: { flexDirection: 'row', flexWrap: 'wrap' as any, gap: 10, marginTop: 8 },
  previewWrapper: { position: 'relative', width: 90, height: 90 },
  previewImg: { width: 90, height: 90, borderRadius: 10 },
  removeImg: {
    position: 'absolute',
    top: -6, right: -6,
    width: 22, height: 22,
    borderRadius: 11,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addMoreBox: {
    width: 90, height: 90,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addMoreText: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  submitBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '800', marginLeft: 6 },
  noteText: { fontSize: 12, color: '#9CA3AF', textAlign: 'center', paddingBottom: 8 },
});

// ─── Panel Styles ─────────────────────────────────────────────────
const panelStyles = StyleSheet.create({
  overlay: {
    position: 'absolute' as any,
    top: 0, right: 0, bottom: 0,
    width: 420,
    backgroundColor: '#fff',
    zIndex: 998,
    shadowColor: '#000',
    shadowOffset: { width: -8, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 32,
    elevation: 20,
  },
  panel: { flex: 1 },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 24,
    paddingTop: 32,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  panelTitle: { fontSize: 20, fontWeight: '800', color: '#111827' },
  panelSub: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  closeBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center', alignItems: 'center',
  },
  tabs: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  tabItem: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 999, backgroundColor: '#F3F4F6' },
  activeTabItem: { backgroundColor: '#4F46E5' },
  tabText: { fontSize: 13, fontWeight: '700', color: '#6B7280' },
  activeTabText: { color: '#fff' },
  list: { flex: 1, padding: 16 },
  centered: { paddingTop: 80, alignItems: 'center', gap: 10 },
  emptyText: { fontSize: 16, color: '#9CA3AF', fontWeight: '600' },
  placeCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  placeImage: { width: '100%', height: 140 },
  placeInfo: { padding: 14 },
  placeTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  placeName: { fontSize: 15, fontWeight: '800', color: '#111827', flex: 1, paddingRight: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  approvedBadge: { backgroundColor: '#D1FAE5' },
  pendingBadge: { backgroundColor: '#FEF3C7' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  approvedText: { color: '#065F46' },
  pendingText: { color: '#92400E' },
  placeCat: { fontSize: 12, color: '#6B7280', fontWeight: '600', marginBottom: 4, textTransform: 'capitalize' },
  placeAddr: { fontSize: 12, color: '#9CA3AF', marginBottom: 4 },
  placeDate: { fontSize: 11, color: '#D1D5DB', fontWeight: '600' },
});

// ─── Dashboard Styles ─────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' },
  loadingText: { marginTop: 16, fontSize: 18, color: '#4B5563', fontWeight: '500' },
  errorText: { fontSize: 18, color: '#1F2937', marginBottom: 20, fontWeight: '600' },
  retryButton: { backgroundColor: '#4F46E5', paddingHorizontal: 30, paddingVertical: 14, borderRadius: 999 },
  retryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 40,
    paddingVertical: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    zIndex: 100,
  },
  navLeft: { flexDirection: 'row', alignItems: 'center' },
  logoCircle: {
    backgroundColor: '#4F46E5', width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  navTitle: { fontSize: 22, fontWeight: '800', color: '#111827', letterSpacing: -0.5 },
  navRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greetingText: { fontSize: 15, color: '#4B5563', fontWeight: '600' },
  myPlacesNavBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 9,
    backgroundColor: '#EEF2FF',
    borderRadius: 999,
    borderWidth: 1, borderColor: '#C7D2FE',
  },
  myPlacesNavText: { color: '#4F46E5', fontWeight: '700', fontSize: 13 },
  addPlaceNavBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: '#4F46E5',
    borderRadius: 999,
  },
  addPlaceNavText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 9,
    backgroundColor: '#FEF2F2', borderRadius: 999,
    borderWidth: 1, borderColor: '#FEE2E2',
  },
  logoutText: { color: '#EF4444', fontWeight: '700', marginLeft: 4, fontSize: 13 },
  categoryWrap: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F3F4F6', zIndex: 90 },
  categoryScroll: { paddingHorizontal: 40, paddingVertical: 16, alignItems: 'center' },
  chip: {
    paddingHorizontal: 22, paddingVertical: 10, borderRadius: 999,
    backgroundColor: '#F3F4F6', marginRight: 14,
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  activeChip: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  chipText: { fontSize: 14, fontWeight: '700', color: '#6B7280' },
  activeChipText: { color: '#fff' },
  mainScroll: { flex: 1 },
  mainScrollContent: { paddingHorizontal: 40, paddingVertical: 40 },
  gridLoading: { paddingTop: 80, alignItems: 'center' },
  emptyContainer: { paddingTop: 100, alignItems: 'center' },
  emptyText: { fontSize: 18, color: '#9CA3AF', fontWeight: '500' },
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap' as any, gap: 24, justifyContent: 'flex-start' },
  gridCard: {
    backgroundColor: '#fff', borderRadius: 24, padding: 24, width: 320,
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05, shadowRadius: 20, elevation: 5,
    borderWidth: 1, borderColor: '#F3F4F6',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  cardName: { fontSize: 20, fontWeight: '800', color: '#111827', flex: 1, paddingRight: 12, lineHeight: 26 },
  cardAction: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#EEF2FF', justifyContent: 'center', alignItems: 'center',
  },
  cardBody: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20 },
  cardAddress: { fontSize: 14, color: '#6B7280', lineHeight: 20, marginLeft: 8, flex: 1 },
  cardFooter: { borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 16, flexDirection: 'row', alignItems: 'center' },
  ratingBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FEF3C7', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
  },
  ratingText: { fontSize: 14, color: '#B45309', marginLeft: 6, fontWeight: '800' },
  newText: {
    fontSize: 14, color: '#10B981', fontWeight: '700',
    backgroundColor: '#D1FAE5', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
  },
  ctaBanner: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#EEF2FF', borderRadius: 20, padding: 20,
    marginTop: 40, borderWidth: 1, borderColor: '#C7D2FE',
  },
  ctaTitle: { fontSize: 16, fontWeight: '800', color: '#312E81' },
  ctaSubtitle: { fontSize: 13, color: '#6366F1', marginTop: 2 },
  adminNavBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 9,
    backgroundColor: '#F5F3FF',
    borderRadius: 999,
    borderWidth: 1, borderColor: '#DDD6FE',
  },
  adminNavText: { color: '#7C3AED', fontWeight: '700', fontSize: 13 },
});

// ─── Admin Styles ───────────────────────────────────────────────
const adminStyles = StyleSheet.create({
  overlay: {
    position: 'absolute' as any,
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
    zIndex: 1000,
    justifyContent: 'flex-end',
    flexDirection: 'row',
  },
  panel: {
    width: 480,
    height: '100%',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: -10, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  panelTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shieldIcon: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#F5F3FF', justifyContent: 'center', alignItems: 'center',
  },
  panelTitle: { fontSize: 18, fontWeight: '800', color: '#111827' },
  panelSub: { fontSize: 12, color: '#9CA3AF' },
  closeBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center',
  },
  list: { flex: 1, padding: 20 },
  centered: { paddingVertical: 60, alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#6B7280', fontSize: 13 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: '#111827' },
  emptySub: { fontSize: 13, color: '#9CA3AF', marginTop: 4 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    marginBottom: 20,
    overflow: 'hidden',
  },
  imageStrip: { flexDirection: 'row', height: 100, gap: 2 },
  stripImg: { flex: 1, height: 100 },
  cardBody: { padding: 16 },
  catTag: {
    fontSize: 11, fontWeight: '700', color: '#7C3AED',
    backgroundColor: '#F5F3FF', paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: 6, alignSelf: 'flex-start', marginBottom: 8,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  placeName: { fontSize: 16, fontWeight: '800', color: '#111827', marginBottom: 6 },
  placeAddr: { fontSize: 12, color: '#6B7280', flex: 1, marginLeft: 6 },
  submitterText: { fontSize: 12, color: '#7C3AED', marginLeft: 6, fontWeight: '500' },
  dateText: { fontSize: 11, color: '#D1D5DB', fontWeight: '600', marginBottom: 16 },
  actionRow: { flexDirection: 'row', gap: 10 },
  rejectBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#FECACA',
    backgroundColor: '#FEF2F2', gap: 6,
  },
  rejectText: { color: '#EF4444', fontWeight: '700', fontSize: 13 },
  approveBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, borderRadius: 10, backgroundColor: '#7C3AED', gap: 6,
  },
  approveText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  processingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 8 },
  processingText: { fontSize: 13, color: '#6B7280', fontWeight: '600' },
  toast: {
    position: 'absolute' as any,
    top: 24, left: 24, right: 320,
    backgroundColor: '#111827',
    paddingHorizontal: 20, paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2, shadowRadius: 20,
    zIndex: 2000,
  },
  toastText: { color: '#fff', fontWeight: '600', fontSize: 13 },
});
