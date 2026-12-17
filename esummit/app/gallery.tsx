/**
 * Gallery — /gallery (GET /gallery?track=&page=, mobile-api-v1.md §6.3)
 *   Photos and videos, newest first, 30 per page with "Load more".
 *   Images show in a 2-column grid; tap opens the original link. Videos, and images that
 *   don't load inline (e.g. Google Drive links), show a tile that opens in the browser.
 */

import React, { useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ExternalLink, Images, Play } from 'lucide-react-native';
import { api } from '../src/api/client';
import { SoftButton } from '../src/components';
import { useEventTrack } from '../src/data/queries';
import { ContentScreen } from '../src/features/content/ContentScreen';
import type { GalleryItem } from '../src/lib/schemas';
import { colors, fontFamily, iconStroke, radius, spacing } from '../src/theme';

export default function GalleryScreen(): React.JSX.Element {
  const track = useEventTrack();
  const q = useInfiniteQuery({
    queryKey: ['gallery', track],
    queryFn: ({ pageParam }) => api.listGallery(track, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination.hasNextPage ? last.pagination.page + 1 : undefined),
  });
  const items = (q.data?.pages ?? []).flatMap((p) => p.items);
  return (
    <ContentScreen
      title="Gallery"
      isPending={q.isPending}
      isError={q.isError}
      isEmpty={items.length === 0}
      refetch={q.refetch}
      empty={{ icon: Images, title: 'Gallery coming soon', message: 'Photos and videos from E-Summit will appear here.' }}
    >
      <View style={styles.grid}>
        {items.map((item) => (
          <Tile key={item.id} item={item} />
        ))}
      </View>
      {q.hasNextPage ? (
        <SoftButton
          label={q.isFetchingNextPage ? 'Loading…' : 'Load more'}
          onPress={() => void q.fetchNextPage()}
          disabled={q.isFetchingNextPage}
          fullWidth
          style={styles.more}
        />
      ) : null}
    </ContentScreen>
  );
}

function Tile({ item }: { item: GalleryItem }) {
  const [failed, setFailed] = useState(false);
  const inline = item.mediaType === 'IMAGE' && !failed;
  const open = () => void Linking.openURL(item.mediaUrl).catch(() => undefined);
  const label = item.title ?? item.event?.title ?? null;
  return (
    <Pressable
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel={`${item.mediaType === 'VIDEO' ? 'Video' : 'Photo'}${label ? `: ${label}` : ''}. Opens in the browser`}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      {inline ? (
        <Image source={{ uri: item.mediaUrl }} style={styles.image} resizeMode="cover" onError={() => setFailed(true)} />
      ) : (
        <View style={styles.placeholder}>
          {item.mediaType === 'VIDEO' ? (
            <Play size={28} color={colors.accent} strokeWidth={iconStroke} />
          ) : (
            <ExternalLink size={24} color={colors.accent} strokeWidth={iconStroke} />
          )}
          <Text style={styles.placeholderText}>{item.mediaType === 'VIDEO' ? 'Watch video' : 'Open photo'}</Text>
        </View>
      )}
      {label ? (
        <View style={styles.caption}>
          <Text style={styles.captionText} numberOfLines={2}>
            {label}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['3'] },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    aspectRatio: 1,
    borderRadius: radius.tile,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  image: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing['2'], padding: spacing['3'] },
  placeholderText: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.textSecondary },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 8, backgroundColor: colors.inkVeil },
  captionText: { fontFamily: fontFamily.bodyMedium, fontSize: 12, lineHeight: 16, color: colors.text },
  more: { marginTop: spacing['4'] },
  pressed: { opacity: 0.85 },
});
