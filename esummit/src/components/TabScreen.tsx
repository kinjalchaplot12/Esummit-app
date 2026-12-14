/**
 * TabScreen — shell for the five main tabs: safe area, Header, and a
 * scroll view padded so content clears the tab bar.
 * Pass `header` to replace the default Header (e.g. Profile's title + logo bar).
 * Pass `onRefresh` (+ `refreshing`) to enable pull-to-refresh.
 */

import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, screenPadding } from '../theme';
import { Header } from './Header';
import { useTabBarClearance } from './TabBar';

interface TabScreenProps {
  children: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  header?: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** No top safe area, no side padding, no built-in header (the screen draws its own). */
  edgeToEdge?: boolean;
}

export function TabScreen({
  children,
  contentStyle,
  header,
  refreshing = false,
  onRefresh,
  edgeToEdge = false,
}: TabScreenProps) {
  const clearance = useTabBarClearance();
  return (
    <SafeAreaView style={styles.safe} edges={edgeToEdge ? ['left', 'right'] : ['top', 'left', 'right']}>
      {edgeToEdge ? null : (header ?? <Header />)}
      <ScrollView
        contentContainerStyle={[!edgeToEdge && styles.content, { paddingBottom: clearance }, contentStyle]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              // iOS spinner
              tintColor={colors.accentText}
              // Android spinner + disc
              colors={[colors.accentText]}
              progressBackgroundColor={colors.surface}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: screenPadding },
});
