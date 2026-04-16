import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Image, TouchableOpacity, ScrollView, Platform, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { Ionicons } from '@expo/vector-icons';
import * as ExpoLinking from 'expo-linking';

export default function PlaceDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [place, setPlace] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const fetchDetails = async () => {
    try {
      const res = await api.get(`/places/${id}`);
      setPlace(res.data);
    } catch (error) {
      console.error('Error fetching details', error);
    } finally {
      setLoading(false);
    }
  };

  const openNavigation = () => {
    if (!place) return;
    const lat = place.geometry.location.lat;
    const lng = place.geometry.location.lng;
    const label = encodeURIComponent(place.name);

    let url = '';

    if (Platform.OS === 'ios') {
      url = `maps:0,0?q=${label}@${lat},${lng}`;
    } else {
      url = `geo:0,0?q=${lat},${lng}(${label})`;
    }

    Linking.canOpenURL(url).then(supported => {
      if (supported) {
        Linking.openURL(url);
      } else {
        // Fallback to browser
        const browserUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
        Linking.openURL(browserUrl);
      }
    });
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  if (!place) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Place not found</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Google Places API returns up to 10 photos, we just get the first one if available.
  // We need to build the photo URL but since API Key is in backend, we should technically route this through backend or mock an image.
  // For the MVP, let's use a nice placeholder image or display no image if we can't directly load.
  const placeholderImg = `https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80`;

  return (
    <View style={styles.container}>
      <Image source={{ uri: placeholderImg }} style={styles.headerImage} />

      <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
        <Ionicons name="close-circle" size={32} color="#fff" />
      </TouchableOpacity>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 40 }}>
        <Text style={styles.title}>{place.name}</Text>
        <Text style={styles.address}>{place.formatted_address}</Text>

        {place.rating && (
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={20} color="#f59e0b" />
            <Text style={styles.ratingText}>{place.rating} / 5</Text>
            <Text style={styles.reviewsText}>({place.user_ratings_total} reviews)</Text>
          </View>
        )}

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Details</Text>

        <View style={styles.detailRow}>
          <Ionicons name="call-outline" size={20} color="#6b7280" />
          <Text style={styles.detailText}>{place.formatted_phone_number || 'No phone number available'}</Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="time-outline" size={20} color="#6b7280" />
          <Text style={styles.detailText}>
            {place.opening_hours?.open_now ? 'Open Now' : 'Closed'}
          </Text>
        </View>

        <TouchableOpacity style={styles.navigateBtn} onPress={openNavigation}>
          <Ionicons name="navigate" size={20} color="#fff" />
          <Text style={styles.navigateText}>Navigate</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerImage: {
    width: '100%',
    height: 250,
  },
  closeBtn: {
    position: 'absolute',
    top: 40,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
  },
  content: {
    flex: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#fff',
    marginTop: -24,
    padding: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  address: {
    fontSize: 15,
    color: '#6b7280',
    marginBottom: 16,
    lineHeight: 22,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
    marginLeft: 6,
  },
  reviewsText: {
    fontSize: 14,
    color: '#9ca3af',
    marginLeft: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  detailText: {
    fontSize: 15,
    color: '#4b5563',
    marginLeft: 12,
  },
  navigateBtn: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 14,
    marginTop: 30,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  navigateText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 8,
  },
  errorText: {
    fontSize: 18,
    color: '#ef4444',
  },
  backBtn: {
    marginTop: 20,
    backgroundColor: '#f3f4f6',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  backBtnText: {
    color: '#374151',
    fontWeight: '600',
  },
});
