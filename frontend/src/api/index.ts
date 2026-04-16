import axios from 'axios';

// Fetches the URL dynamically from either your .env file (development) or Vercel/EAS Dashboard (production)
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.0.129:5000/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});
