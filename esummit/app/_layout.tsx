/**
 * Root layout — fonts, splash screen, session restore, first-launch onboarding.
 * Frontend-only phase: no API calls here.
 *
 * Flow:
 * 1. Load fonts (Big Shoulders + Hanken Grotesk via @expo-google-fonts)
 * 2. Restore the session via authService (GET /users/me with the stored token)
 * 3. First launch → /onboarding; then hide splash
 * 4. <EventReminders /> keeps a local notification 15 min before saved / registered events
 *
 * Transitions: pushed screens slide in from the right; auth / onboarding / tabs fade.
 */

import React, { useEffect, useCallback } from 'react';
import { Stack, router, usePathname, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppState, Platform, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
} from '@expo-google-fonts/hanken-grotesk';
import {
  BigShoulders_600SemiBold,
  BigShoulders_700Bold,
  BigShoulders_800ExtraBold,
} from '@expo-google-fonts/big-shoulders';
import { useAuthStore } from '../src/store/authStore';
import { authService } from '../src/features/auth/authService';
import { hasSeenIntro } from '../src/lib/introFlag';
import { EventReminders } from '../src/features/reminders/EventReminders';
import { useOtaUpdates } from '../src/features/updates/useOtaUpdates';
import { colors } from '../src/theme';

// Prevent the splash from auto-hiding before we're ready
SplashScreen.preventAutoHideAsync().catch(() => undefined);

// "Window focus" on a phone = the app coming back to the foreground. Queries that opt in
// (refetchOnWindowFocus: true, e.g. notifications) reload then; the default stays off.
focusManager.setEventListener((handleFocus) => {
  if (Platform.OS === 'web') return undefined;
  const sub = AppState.addEventListener('change', (state) => handleFocus(state === 'active'));
  return () => sub.remove();
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry:            2,
      staleTime:        1000 * 60 * 5,  // 5 minutes
      gcTime:           1000 * 60 * 30, // 30 minutes
      refetchOnWindowFocus: false,
    },
  },
});

function RootLayoutInner(): React.JSX.Element | null {
  const [fontsLoaded, fontError] = useFonts({
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    HankenGrotesk_700Bold,
    BigShoulders_600SemiBold,
    BigShoulders_700Bold,
    BigShoulders_800ExtraBold,
  });
  const [booted, setBooted] = React.useState(false);
  const [introSeen, setIntroSeen] = React.useState(true);
  const segments = useSegments();
  const pathname = usePathname();
  const { user, setUser, setLoading } = useAuthStore();
  useOtaUpdates();

  const bootstrap = useCallback(async () => {
    // First-launch check + session restore
    const [seen, user] = await Promise.all([
      hasSeenIntro(),
      authService.restoreSession().catch(() => null), // expired / offline → logged out
    ]);
    setIntroSeen(seen);
    if (user) setUser(user);
    setLoading(false);
  }, [setUser, setLoading]);

  useEffect(() => {
    bootstrap().then(() => setBooted(true));
  }, [bootstrap]);

  const ready = booted && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (!ready) return;
    // Route before revealing the app so first-time users never see the tabs flash.
    const at = segments[0] as string | undefined;
    if (!introSeen && at !== 'onboarding') {
      router.replace('/onboarding');
      setIntroSeen(true); // only redirect once per launch
    } else if (!user) {
      // No guest mode: every screen except the intro and sign-in needs an account.
      // Opened from a shared event link: come back to that event after signing in.
      if (at === 'event') router.replace({ pathname: '/(auth)/login', params: { next: pathname } });
      // Contact us is open to everyone (guide §9B: also on the sign-in screen).
      else if (at !== 'onboarding' && at !== '(auth)' && at !== 'contact') router.replace('/(auth)/login');
    } else if (!user.onboardingCompleted && at !== 'complete-profile' && at !== '(auth)') {
      // Signed in but the profile form isn't done yet (§4.2): finish it first.
      // (The login screen sends new users there itself, keeping their `next`.)
      router.replace('/complete-profile');
    }
    SplashScreen.hideAsync().catch(() => undefined);
  }, [ready, introSeen, segments, user, pathname]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
          animationDuration: 280,
          gestureEnabled: true,
        }}
      >
        <Stack.Screen name="(tabs)"         options={{ animation: 'fade' }} />
        <Stack.Screen name="onboarding/index" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="(auth)"         options={{ animation: 'fade_from_bottom' }} />
        <Stack.Screen name="event/[id]" />
        <Stack.Screen name="speakers" />
        <Stack.Screen name="investors" />
        <Stack.Screen name="sponsors" />
        <Stack.Screen name="help" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="delete-account" />
        <Stack.Screen name="password" />
        <Stack.Screen name="contact" />
        <Stack.Screen name="ambassador" />
        <Stack.Screen name="ambassador-apply" />
        <Stack.Screen name="leaderboard" />
        <Stack.Screen name="vote/index" />
        <Stack.Screen name="vote/[slug]" />
        <Stack.Screen name="gallery" />
        <Stack.Screen name="testimonials" />
        <Stack.Screen name="startups" />
        <Stack.Screen name="team" />
        <Stack.Screen name="my-events" />
        <Stack.Screen name="complete-profile" />
        <Stack.Screen name="scanner"        options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="+not-found"     options={{ title: 'Not Found', animation: 'fade' }} />
      </Stack>
      <EventReminders />
    </>
  );
}

export default function RootLayout(): React.JSX.Element {
  return (
    <GestureHandlerRootView style={styles.root}>
      <QueryClientProvider client={queryClient}>
        <RootLayoutInner />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
});
