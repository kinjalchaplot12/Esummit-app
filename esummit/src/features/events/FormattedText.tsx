/**
 * FormattedText — renders an event description's simple formatting
 * (mobile-api-v1.md §3.1). Never HTML, never the raw marks:
 *   # / ## / ### heading        - / * / • bullet        1. / 1) numbered
 *   **bold**   *italic* / _italic_   [text](https://…)   bare https://… links
 *   blank line = new paragraph; single line break stays a line break
 * Only http(s):// and mailto: links open (in the browser).
 */

import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { colors, fontFamily, fontSize, lineHeight, spacing } from '../../theme';

type Block =
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }
  | { kind: 'paragraph'; lines: string[] }
  | { kind: 'bullets'; items: string[] }
  | { kind: 'numbered'; items: string[] };

const HEADING = /^(#{1,3})\s+(.*)$/;
const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;

export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: 'paragraph', lines: para });
    para = [];
  };

  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    const h = line.match(HEADING);
    const b = line.match(BULLET);
    const n = line.match(NUMBERED);
    const last = blocks.at(-1);

    if (!line.trim()) {
      flush();
    } else if (h) {
      flush();
      blocks.push({ kind: 'heading', level: h[1].length as 1 | 2 | 3, text: h[2] });
    } else if (b) {
      flush();
      if (last?.kind === 'bullets') last.items.push(b[1]);
      else blocks.push({ kind: 'bullets', items: [b[1]] });
    } else if (n) {
      flush();
      if (last?.kind === 'numbered') last.items.push(n[1]);
      else blocks.push({ kind: 'numbered', items: [n[1]] });
    } else {
      para.push(line);
    }
  }
  flush();
  return blocks;
}

type Span = { text: string; bold?: boolean; italic?: boolean; url?: string };

const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s)]+|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;

const safeUrl = (url: string) => (/^(https?:\/\/|mailto:)/i.test(url) ? url : undefined);

export function parseInline(text: string): Span[] {
  const spans: Span[] = [];
  let at = 0;
  for (const m of text.matchAll(INLINE)) {
    const tok = m[0];
    const i = m.index ?? 0;
    if (i > at) spans.push({ text: text.slice(at, i) });
    if (tok.startsWith('**')) spans.push({ text: tok.slice(2, -2), bold: true });
    else if (tok.startsWith('[')) {
      const [, label, url] = tok.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/) ?? [];
      spans.push({ text: label ?? tok, url: safeUrl(url ?? '') });
    } else if (/^https?:\/\//i.test(tok)) spans.push({ text: tok, url: tok });
    else spans.push({ text: tok.slice(1, -1), italic: true });
    at = i + tok.length;
  }
  if (at < text.length) spans.push({ text: text.slice(at) });
  return spans;
}

/** One-line preview text: marks removed (cards, notifications). */
export function stripFormatting(text: string): string {
  return parseBlocks(text)
    .flatMap((b) => (b.kind === 'paragraph' ? b.lines : b.kind === 'heading' ? [b.text] : b.items))
    .map((l) => parseInline(l).map((s) => s.text).join(''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((s, i) =>
        s.url ? (
          <Text
            key={i}
            style={styles.link}
            accessibilityRole="link"
            onPress={() => Linking.openURL(s.url!).catch(() => undefined)}
          >
            {s.text}
          </Text>
        ) : (
          <Text key={i} style={[s.bold && styles.bold, s.italic && styles.italic]}>
            {s.text}
          </Text>
        ),
      )}
    </>
  );
}

export function FormattedText({ text }: { text: string }): React.JSX.Element {
  const blocks = parseBlocks(text);
  return (
    <View style={styles.wrap}>
      {blocks.map((b, i) => {
        if (b.kind === 'heading') {
          return (
            <Text key={i} style={[styles.heading, styles[`h${b.level}`]]} accessibilityRole="header">
              <Inline text={b.text} />
            </Text>
          );
        }
        if (b.kind === 'paragraph') {
          return (
            <Text key={i} style={styles.body}>
              {b.lines.map((l, j) => (
                <Text key={j}>
                  {j > 0 ? '\n' : ''}
                  <Inline text={l} />
                </Text>
              ))}
            </Text>
          );
        }
        return (
          <View key={i} style={styles.list}>
            {b.items.map((item, j) => (
              <View key={j} style={styles.item}>
                <Text style={styles.marker}>{b.kind === 'bullets' ? '•' : `${j + 1}.`}</Text>
                <Text style={[styles.body, styles.itemText]}>
                  <Inline text={item} />
                </Text>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing['3'] },
  body: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    lineHeight: fontSize.base * lineHeight.normal,
    color: colors.textMuted,
  },
  bold: { fontFamily: fontFamily.bodySemiBold, color: colors.text },
  italic: { fontStyle: 'italic' },
  link: { fontFamily: fontFamily.bodySemiBold, color: colors.accent, textDecorationLine: 'underline' },
  heading: { fontFamily: fontFamily.heading, color: colors.text },
  h1: { fontSize: fontSize.xl },
  h2: { fontSize: fontSize.lg },
  h3: { fontSize: fontSize.md },
  list: { gap: spacing['1'] },
  item: { flexDirection: 'row', gap: spacing['2'] },
  marker: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.base,
    lineHeight: fontSize.base * lineHeight.normal,
    color: colors.accent,
    minWidth: 16,
  },
  itemText: { flex: 1 },
});
