import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { createUserPlace } from '../src/api/places';
import { useAuth } from '../src/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

const CATEGORIES = [
  'restaurant', 'cafe', 'park', 'tourist_attraction',
  'hindu_temple', 'gas_station', 'electric vehicle charging', 'shopping_mall', 'hospital', 'other',
];

const CATEGORY_EMOJI: Record<string, string> = {
  restaurant: '🍽️', cafe: '☕', park: '🌳', tourist_attraction: '🏛️',
  hindu_temple: '🛕', gas_station: '⛽', 'electric vehicle charging': '⚡', shopping_mall: '🛍️', hospital: '🏥', other: '📍',
};

export default function AddPlaceScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('restaurant');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Web file input ref
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Request permissions on mount (native only)
  useEffect(() => {
    if (Platform.OS === 'web') return;
    (async () => {
      const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
      const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();

      if (cameraStatus !== 'granted' || mediaStatus !== 'granted') {
        Alert.alert('Permission needed', 'Camera and gallery access are required.');
      }
      if (locationStatus !== 'granted') {
        Alert.alert('Permission needed', 'Location access is required.');
      }
    })();
  }, []);

  // Get current location
  const getCurrentLocation = async () => {
    try {
      setLoadingLocation(true);
      const location = await Location.getCurrentPositionAsync({});
      setLatitude(location.coords.latitude.toString());
      setLongitude(location.coords.longitude.toString());
      try {
        const addressResult = await Location.reverseGeocodeAsync({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });
        if (addressResult.length > 0) {
          const addr = addressResult[0];
          const fullAddress = `${addr.street || ''}, ${addr.city || ''}, ${addr.region || ''}`;
          setAddress(fullAddress.trim().replace(/,\s*,/g, ','));
        }
      } catch (err) {
        console.log('Could not get address from coordinates');
      }
    } catch (error) {
      Alert.alert('Error', 'Could not get current location');
    } finally {
      setLoadingLocation(false);
    }
  };

  // Pick image — native
  const pickImage = async () => {
    if (selectedImages.length >= 5) {
      Alert.alert('Limit reached', 'You can only upload up to 5 images');
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      if (!result.canceled && result.assets.length > 0) {
        setSelectedImages([...selectedImages, result.assets[0].uri]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  // Pick image — web (hidden file input)
  const handleWebFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from((e.target as HTMLInputElement).files || []);
    const remaining = 5 - selectedImages.length;
    const chosen = files.slice(0, remaining);
    const uris = chosen.map((f: File) => URL.createObjectURL(f));
    setSelectedImages([...selectedImages, ...uris]);
  };

  const removeImage = (index: number) => {
    setSelectedImages(selectedImages.filter((_, i) => i !== index));
  };

  // Submit form
  const handleSubmit = async () => {
    if (!name.trim()) { Alert.alert('Required', 'Please enter place name'); return; }
    if (!address.trim()) { Alert.alert('Required', 'Please enter address'); return; }
    if (!latitude || !longitude) { Alert.alert('Required', 'Please provide location coordinates'); return; }

    const latNum = parseFloat(latitude);
    const lonNum = parseFloat(longitude);
    if (isNaN(latNum) || isNaN(lonNum)) {
      Alert.alert('Invalid', 'Please enter valid latitude and longitude');
      return;
    }

    try {
      setLoading(true);
      await createUserPlace(name, category, address, latNum, lonNum, selectedImages);
      setSubmitted(true);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to submit place');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <Text>Please log in to add places</Text>
      </View>
    );
  }

  // ── Success state ──
  if (submitted) {
    return (
      <View style={styles.successContainer}>
        <View style={styles.successCard}>
          <Text style={styles.successEmoji}>🎉</Text>
          <Text style={styles.successTitle}>Place Submitted!</Text>
          <Text style={styles.successText}>
            Your place is now pending admin review. Once approved it will appear in search results.
          </Text>

          <TouchableOpacity
            style={styles.viewMyPlacesBtn}
            onPress={() => router.replace('/my-places')}
          >
            <Ionicons name="bookmark-outline" size={18} color="#fff" />
            <Text style={styles.viewMyPlacesBtnText}>View My Submissions</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.addAnotherBtn}
            onPress={() => {
              setSubmitted(false);
              setName(''); setCategory('restaurant'); setAddress('');
              setLatitude(''); setLongitude(''); setSelectedImages([]);
            }}
          >
            <Text style={styles.addAnotherBtnText}>+ Add Another Place</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.title}>Add New Place</Text>
          <Text style={styles.subtitle}>Share a place you've discovered</Text>
        </View>
      </View>

      {/* Form */}
      <View style={styles.form}>

        {/* Place Name */}
        <View style={styles.section}>
          <Text style={styles.label}>Place Name <Text style={styles.required}>*</Text></Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Green Garden Café"
            value={name}
            onChangeText={setName}
            placeholderTextColor="#9CA3AF"
          />
        </View>

        {/* Category */}
        <View style={styles.section}>
          <Text style={styles.label}>Category <Text style={styles.required}>*</Text></Text>
          <TouchableOpacity
            style={styles.input}
            onPress={() => setShowCategoryDropdown(!showCategoryDropdown)}
          >
            <Text style={{ color: '#374151' }}>
              {CATEGORY_EMOJI[category]} {category.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
          {showCategoryDropdown && (
            <View style={styles.dropdown}>
              {CATEGORIES.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={styles.dropdownItem}
                  onPress={() => { setCategory(item); setShowCategoryDropdown(false); }}
                >
                  <Text style={styles.dropdownText}>
                    {CATEGORY_EMOJI[item]} {item.replace('_', ' ')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Address */}
        <View style={styles.section}>
          <Text style={styles.label}>Address <Text style={styles.required}>*</Text></Text>
          <TextInput
            style={[styles.input, { height: 80, textAlignVertical: 'top', paddingTop: 10 }]}
            placeholder="Enter full address"
            value={address}
            onChangeText={setAddress}
            multiline
            placeholderTextColor="#9CA3AF"
          />
        </View>

        {/* Location */}
        <View style={styles.section}>
          <View style={styles.locationHeader}>
            <Text style={styles.label}>Location <Text style={styles.required}>*</Text></Text>
            <TouchableOpacity
              style={styles.getLocationBtn}
              onPress={getCurrentLocation}
              disabled={loadingLocation}
            >
              {loadingLocation
                ? <ActivityIndicator size="small" color="#fff" />
                : <><Ionicons name="locate" size={14} color="#fff" /><Text style={styles.getLocationBtnText}> Current</Text></>
              }
            </TouchableOpacity>
          </View>

          <View style={styles.locationRow}>
            <View style={styles.locationInput}>
              <Text style={styles.locationLabel}>Latitude</Text>
              <TextInput
                style={styles.input}
                placeholder="Latitude"
                value={latitude}
                onChangeText={setLatitude}
                keyboardType="decimal-pad"
                placeholderTextColor="#9CA3AF"
              />
            </View>
            <View style={styles.locationInput}>
              <Text style={styles.locationLabel}>Longitude</Text>
              <TextInput
                style={styles.input}
                placeholder="Longitude"
                value={longitude}
                onChangeText={setLongitude}
                keyboardType="decimal-pad"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>
        </View>

        {/* Images */}
        <View style={styles.section}>
          <View style={styles.imagesHeader}>
            <Text style={styles.label}>Photos ({selectedImages.length}/5)</Text>
            {selectedImages.length < 5 && (
              Platform.OS === 'web' ? (
                <TouchableOpacity
                  style={styles.addImageBtn}
                  onPress={() => fileInputRef.current?.click()}
                >
                  <Text style={styles.addImageBtnText}>+ Upload</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={styles.addImageBtn} onPress={pickImage}>
                  <Text style={styles.addImageBtnText}>+ Add Image</Text>
                </TouchableOpacity>
              )
            )}
          </View>

          {/* Hidden file input for web */}
          {Platform.OS === 'web' && (
            <input
              ref={fileInputRef as any}
              type="file"
              accept="image/*"
              multiple
              style={{ display: 'none' }}
              onChange={handleWebFileChange as any}
            />
          )}

          {selectedImages.length === 0 && (
            <TouchableOpacity
              style={styles.dropZone}
              onPress={() => Platform.OS === 'web' ? fileInputRef.current?.click() : pickImage()}
            >
              <Ionicons name="cloud-upload-outline" size={28} color="#9CA3AF" />
              <Text style={styles.dropZoneText}>Tap to add photos</Text>
              <Text style={styles.dropZoneHint}>Max 5 images • JPG, PNG</Text>
            </TouchableOpacity>
          )}

          <View style={styles.imagesContainer}>
            {selectedImages.map((uri, index) => (
              <View key={index} style={styles.imageWrapper}>
                <Image source={{ uri }} style={styles.image} />
                <TouchableOpacity style={styles.removeImageBtn} onPress={() => removeImage(index)}>
                  <Ionicons name="close" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
            {selectedImages.length > 0 && selectedImages.length < 5 && (
              <TouchableOpacity
                style={styles.addMoreBox}
                onPress={() => Platform.OS === 'web' ? fileInputRef.current?.click() : pickImage()}
              >
                <Ionicons name="add" size={28} color="#9CA3AF" />
                <Text style={styles.addMoreText}>Add more</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator size="large" color="#fff" />
            : <><Ionicons name="checkmark-circle-outline" size={20} color="#fff" /><Text style={styles.submitBtnText}> Submit Place</Text></>
          }
        </TouchableOpacity>

        <Text style={styles.note}>
          📌 Your place will be reviewed by an admin before going live.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  contentContainer: {
    paddingBottom: 48,
  },

  // Success screen
  successContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successCard: {
    backgroundColor: '#fff',
    borderRadius: 28,
    padding: 36,
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 8,
  },
  successEmoji: { fontSize: 56, marginBottom: 16 },
  successTitle: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 12, textAlign: 'center' },
  successText: { fontSize: 15, color: '#6B7280', textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  viewMyPlacesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 999,
    marginBottom: 12,
    width: '100%',
    justifyContent: 'center',
    gap: 8,
  },
  viewMyPlacesBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  addAnotherBtn: {
    paddingVertical: 12,
    width: '100%',
    alignItems: 'center',
  },
  addAnotherBtnText: { color: '#4F46E5', fontWeight: '700', fontSize: 15 },

  // Header
  header: {
    backgroundColor: '#fff',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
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
    marginRight: 16,
  },
  headerText: { flex: 1 },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  subtitle: { fontSize: 13, color: '#9CA3AF', marginTop: 2 },
  required: { color: '#EF4444' },
  form: { padding: 16 },

  section: {
    marginBottom: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  label: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: '#374151',
    backgroundColor: '#F9FAFB',
  },
  dropdown: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    marginTop: 8,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dropdownText: { fontSize: 14, color: '#374151' },
  locationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  getLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  getLocationBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  locationRow: { flexDirection: 'row', gap: 10 },
  locationInput: { flex: 1 },
  locationLabel: { fontSize: 12, color: '#9CA3AF', marginBottom: 4, fontWeight: '600' },
  imagesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addImageBtn: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  addImageBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  dropZone: {
    borderWidth: 2,
    borderStyle: 'dashed' as any,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingVertical: 28,
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F9FAFB',
    marginBottom: 8,
  },
  dropZoneText: { fontSize: 14, color: '#6B7280', fontWeight: '600' },
  dropZoneHint: { fontSize: 12, color: '#9CA3AF' },
  imagesContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  imageWrapper: { position: 'relative', width: 90, height: 90 },
  image: { width: 90, height: 90, borderRadius: 10 },
  removeImageBtn: {
    position: 'absolute',
    top: -6, right: -6,
    width: 24, height: 24,
    borderRadius: 12,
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
    paddingVertical: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    gap: 6,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  note: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 14,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
