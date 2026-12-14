/**
 * KeyboardScrollView — a ScrollView for forms that keeps the field you're typing in
 * visible above the keyboard, on iOS and Android.
 *
 *   - When the keyboard opens it measures how much of this scroll view the keyboard
 *     covers and adds that much bottom padding, so there's room to scroll. (On Android
 *     the app draws edge to edge, so the window doesn't shrink for the keyboard; if a
 *     window does shrink, the covered part is 0 and nothing is added.)
 *   - It then scrolls the focused field to sit just above the keyboard. `Input` calls
 *     `useKeyboardReveal()` on focus, so moving to the next field while the keyboard
 *     is open scrolls too.
 * Use it instead of KeyboardAvoidingView + ScrollView.
 */

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

const RevealContext = createContext<(() => void) | null>(null);

/** Inside a KeyboardScrollView: scrolls the focused field above the keyboard. Elsewhere: null. */
export function useKeyboardReveal(): (() => void) | null {
  return useContext(RevealContext);
}

interface KeyboardScrollViewProps extends ScrollViewProps {
  /** Style of the outer wrapper (e.g. flex: 1 for a full screen). */
  style?: StyleProp<ViewStyle>;
  /** Space kept between the focused field and the top of the keyboard. */
  revealGap?: number;
  /** Gives the caller the inner ScrollView too (e.g. to scrollTo a section). */
  innerRef?: React.MutableRefObject<ScrollView | null>;
}

export function KeyboardScrollView({
  style,
  contentContainerStyle,
  revealGap = 24,
  innerRef,
  onScroll,
  children,
  ...rest
}: KeyboardScrollViewProps): React.JSX.Element {
  const wrapRef = useRef<View>(null);
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);
  const keyboardTop = useRef<number | null>(null);
  const [covered, setCovered] = useState(0);

  const reveal = useCallback(() => {
    // Wait a frame so new padding / focus has been laid out before measuring.
    setTimeout(() => {
      const top = keyboardTop.current;
      const input = TextInput.State.currentlyFocusedInput();
      if (top === null || !input) return;
      input.measureInWindow((_x, y, _w, h) => {
        const overlap = y + h + revealGap - top;
        if (overlap > 0) scrollRef.current?.scrollTo({ y: scrollY.current + overlap, animated: true });
      });
    }, 60);
  }, [revealGap]);

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => {
      const top = e.endCoordinates.screenY;
      keyboardTop.current = top;
      wrapRef.current?.measureInWindow((_x, y, _w, h) => {
        setCovered(Math.max(0, Math.round(y + h - top)));
        reveal();
      });
    });
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => {
      keyboardTop.current = null;
      setCovered(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [reveal]);

  const flat = StyleSheet.flatten(contentContainerStyle) ?? {};
  const basePadding = Number(flat.paddingBottom ?? flat.paddingVertical ?? flat.padding ?? 0) || 0;

  return (
    <View ref={wrapRef} style={style} collapsable={false}>
      <RevealContext.Provider value={reveal}>
        <ScrollView
          ref={(node) => {
            scrollRef.current = node;
            if (innerRef) innerRef.current = node;
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          {...rest}
          onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
            scrollY.current = e.nativeEvent.contentOffset.y;
            onScroll?.(e);
          }}
          contentContainerStyle={[contentContainerStyle, covered > 0 && { paddingBottom: basePadding + covered }]}
        >
          {children}
        </ScrollView>
      </RevealContext.Provider>
    </View>
  );
}
