import React from 'react';
import { Stack } from 'expo-router';
import { COLORS } from '../../lib/theme';

export default function BusinessLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="shop-config" />
      <Stack.Screen name="qr-code" />
      <Stack.Screen name="packages" />
      <Stack.Screen name="payment-success" />
    </Stack>
  );
}
