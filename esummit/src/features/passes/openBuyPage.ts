/**
 * "Buy on website" (mobile-app-guide.md §7): open the website's pass page in the in-app
 * browser (the user signs in there with the same account). When the browser closes,
 * reload My passes, the catalog and the hostel bed so a new pass shows straight away.
 */

import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';
import type { QueryClient } from '@tanstack/react-query';

export async function openBuyPage(url: string, queryClient: QueryClient): Promise<void> {
  try {
    await WebBrowser.openBrowserAsync(url, { dismissButtonStyle: 'close' });
  } catch {
    // No in-app browser on this phone: use the normal browser instead.
    await Linking.openURL(url).catch(() => undefined);
  }
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['myPasses'] }),
    queryClient.invalidateQueries({ queryKey: ['passCatalog'] }),
    queryClient.invalidateQueries({ queryKey: ['accommodation'] }),
  ]);
}
