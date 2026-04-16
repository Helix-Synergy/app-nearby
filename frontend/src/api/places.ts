import { Platform } from 'react-native';
import { api } from './index';

// Get nearby places from Google Places API
export const getNearbyPlaces = async (
  latitude: number,
  longitude: number,
  keyword?: string
) => {
  try {
    const response = await api.post('/places', {
      latitude,
      longitude,
      keyword,
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get place details
export const getPlaceDetails = async (placeId: string) => {
  try {
    const response = await api.get(`/places/${placeId}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Create a new user-added place with images
// On web:    imageUris = array of File objects (from <input type="file">)
// On native: imageUris = array of local URI strings (from expo-image-picker)
export const createUserPlace = async (
  name: string,
  category: string,
  address: string,
  latitude: number,
  longitude: number,
  imageUris: (string | File)[] = []
) => {
  try {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('category', category);
    formData.append('address', address);
    formData.append('latitude', String(latitude));
    formData.append('longitude', String(longitude));

    if (Platform.OS === 'web') {
      // Web: imageUris are File objects
      imageUris.forEach((file) => {
        if (file instanceof File) {
          formData.append('images', file, file.name);
        }
      });
    } else {
      // Native: imageUris are local URI strings
      imageUris.forEach((uri, index) => {
        if (typeof uri === 'string') {
          formData.append('images', {
            uri,
            type: 'image/jpeg',
            name: `image_${index}.jpg`,
          } as any);
        }
      });
    }

    const response = await api.post('/places/user/add', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get user's added places
export const getUserAddedPlaces = async (status?: 'approved' | 'pending') => {
  try {
    const params = status ? { status } : {};
    const response = await api.get('/places/user/my-places', { params });
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get pending places (admin)
export const getPendingPlaces = async () => {
  try {
    const response = await api.get('/places/admin/pending');
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Approve a place (admin)
export const approveUserPlace = async (placeId: string) => {
  try {
    const response = await api.put(`/places/admin/approve/${placeId}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Reject / delete a place (admin)
export const rejectUserPlace = async (placeId: string) => {
  try {
    const response = await api.delete(`/places/admin/reject/${placeId}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get admin dashboard statistics
export const getAdminStats = async () => {
  try {
    const response = await api.get('/admin/stats');
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get all users (admin)
export const getAdminUsers = async () => {
  try {
    const response = await api.get('/admin/users');
    return response.data;
  } catch (error) {
    throw error;
  }
};
