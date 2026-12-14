/**
 * 404 Not Found screen — fallback for unmatched Expo Router URLs.
 */

import React from 'react';
import { StyleSheet } from 'react-native';
import { Stack, router } from 'expo-router';
import { CircleHelp } from 'lucide-react-native';
import { EmptyState, Screen } from '../src/components';

export default function NotFoundScreen(): React.JSX.Element {
  return (
    <>
      <Stack.Screen options={{ title: 'Page not found', headerShown: false }} />
      <Screen contentStyle={styles.container}>
        <EmptyState
          icon={CircleHelp}
          title="Screen not found"
          message="The link you opened doesn't exist or may have been moved."
          actionLabel="Go home"
          onAction={() => router.replace('/(tabs)')}
        />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center' },
});
