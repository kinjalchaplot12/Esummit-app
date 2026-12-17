/**
 * Bottom tab navigator — 5 fixed tabs: Home | Events | Map | Passes | Profile.
 * Rendered with the custom floating <TabBar />.
 * The volunteer scanner is a separate full-screen route (app/scanner.tsx),
 * reachable from Profile for users with scanner access.
 */

import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { TabBar } from '../../src/components';
import { MissingDetailSheet } from '../../src/features/ambassador/MissingDetailSheet';
import { useEntryQrQuery, useNotificationsQuery, useScannerAccessQuery } from '../../src/data/queries';
import { selectIsLoggedIn, useAuthStore } from '../../src/store/authStore';
import { colors } from '../../src/theme';

export default function TabsLayout(): React.JSX.Element {
  const signedIn = useAuthStore(selectIsLoggedIn);
  // Right after sign-in (or session restore): fetch the entry QR so it's saved for the gate,
  // even offline, before Profile is ever opened, and check scanner access (§18.1–18.2).
  useEntryQrQuery();
  useScannerAccessQuery();
  // Notifications load when the app opens (and come back to the foreground) for the badge.
  const unread = useNotificationsQuery().data?.unreadCount ?? 0;
  // No guest mode: the tabs (and Home) are only for signed-in users.
  if (!signedIn) return <Redirect href="/(auth)/login" />;

  return (
    <>
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background },
          // Cross-fade between tabs instead of a hard cut.
          animation: 'fade',
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home', tabBarAccessibilityLabel: 'Home tab' }} />
        <Tabs.Screen
          name="events"
          options={{ title: 'Events', tabBarAccessibilityLabel: 'Events tab' }}
        />
        <Tabs.Screen name="map" options={{ title: 'Map', tabBarAccessibilityLabel: 'Map tab' }} />
        <Tabs.Screen
          name="passes"
          options={{ title: 'Passes', tabBarAccessibilityLabel: 'Passes tab' }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Profile',
            tabBarAccessibilityLabel: 'Profile tab',
            tabBarBadge: unread > 0 ? unread : undefined,
          }}
        />
      </Tabs>
      <MissingDetailSheet />
    </>
  );
}
