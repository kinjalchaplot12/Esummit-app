/**
 * TabScreen — shell for the five main tabs: safe area, Header, and a
 * scroll view padded so content clears the floating tab bar.
 */

import React from 'react';
import { ScrollView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, screenPadding, tabBarClearance } from '../theme';
import { Header } from './Header';

interface TabScreenProps {
  children: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}

export function TabScreen({ children, contentStyle }: TabScreenProps) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <Header />
      <ScrollView
        contentContainerStyle={[styles.content, contentStyle]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: screenPadding, paddingBottom: tabBarClearance },
});
