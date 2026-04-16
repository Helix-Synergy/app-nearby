import { Stack } from 'expo-router';
import { AuthProvider, AuthContext } from '../src/context/AuthContext';
import { useContext, useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';

// Root Navigation Component to handle Auth State Redirections
const RootNavigation = () => {
  const { user, loading } = useContext(AuthContext);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === 'login' || segments[0] === 'register';

    if (!user && !inAuthGroup) {
      // Redirect to login if unauthenticated
      router.replace('/login');
    } else if (user && inAuthGroup) {
      // Redirect to appropriate dashboard if authenticated
      const target = user.isAdmin ? '/admin' : '/';
      router.replace(target);
    }
  }, [user, loading, segments]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="place/[id]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="add-place" options={{ presentation: 'card' }} />
      <Stack.Screen name="my-places" options={{ presentation: 'card' }} />
      <Stack.Screen name="admin" options={{ presentation: 'card' }} />
      <Stack.Screen name="admin-panel" options={{ presentation: 'card' }} />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
    </Stack>
  );
};

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigation />
    </AuthProvider>
  );
}
