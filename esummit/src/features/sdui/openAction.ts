import { Linking } from 'react-native';
import { router, type Href } from 'expo-router';
import { resolveAction } from './layout';

/** Follows a server-sent action: in-app paths via the router, https links in the browser. */
export function openAction(url: string): void {
  const action = resolveAction(url);
  if (!action) return;
  if (action.kind === 'internal') {
    router.push(action.path as Href);
  } else {
    Linking.openURL(action.url).catch(() => {});
  }
}
