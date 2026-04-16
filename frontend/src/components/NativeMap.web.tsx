import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function NativeMap() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Map view is not natively supported on this platform.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  text: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
  },
});
