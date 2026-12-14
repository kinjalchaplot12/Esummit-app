/**
 * SlideSwitch — smooth hand-over when the content under a filter or tab changes
 * (Events day tiles and tabs, Campus filters, Speakers / Investors tabs).
 *
 *   `switchKey` names what's showing (e.g. "ok:day-2:open"). When it changes, the new
 *   content mounts and slides in from the side you moved towards (`index` went up:
 *   from the right; down: from the left) while fading in. When the key changes but
 *   the index doesn't (loading → loaded), it just fades in.
 *   Nothing animates on first mount, while typing in search (leave the query out of
 *   the key), or with Reduce Motion on.
 */

import React, { useEffect, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useReducedMotion, withTiming } from 'react-native-reanimated';

const DISTANCE = 44;
const SLIDE_MS = 300;
const FADE_MS = 220;

function slideIn(from: number) {
  return () => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateX: from }] },
      animations: {
        opacity: withTiming(1, { duration: FADE_MS }),
        transform: [{ translateX: withTiming(0, { duration: SLIDE_MS, easing: Easing.out(Easing.cubic) }) }],
      },
    };
  };
}

const fromRight = slideIn(DISTANCE);
const fromLeft = slideIn(-DISTANCE);
const fadeIn = slideIn(0);

interface SlideSwitchProps {
  switchKey: string;
  /** Position of the selected filter/tab, for the slide direction. */
  index: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function SlideSwitch({ switchKey, index, style, children }: SlideSwitchProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const mounted = useRef(false);
  const last = useRef({ key: switchKey, index });

  // Decided during the render where the key changes; `entering` only matters on mount.
  let entering: ReturnType<typeof slideIn> | undefined;
  if (mounted.current && !reduceMotion && last.current.key !== switchKey) {
    const step = index - last.current.index;
    entering = step > 0 ? fromRight : step < 0 ? fromLeft : fadeIn;
  }

  useEffect(() => {
    mounted.current = true;
    last.current = { key: switchKey, index };
  }, [switchKey, index]);

  return (
    <Animated.View key={switchKey} entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}
