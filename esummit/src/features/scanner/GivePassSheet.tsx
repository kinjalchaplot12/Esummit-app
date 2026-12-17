/**
 * Give a pass (mobile-app-guide.md §9C, mobile-api-v1.md §18.8). Opened from a red result
 * (NO_PASS, PASS_NOT_TODAY, NO_EVENT_PASS, EVENT_PASS_ONLY) or a person found by search;
 * the camera is paused while it's open.
 *   Their passes (GET /scanner/passes/person), each with Take back when canTakeBack (asks
 *     for a reason; a team pass is taken back from the whole team).
 *   Pass: the options from GET /scanner/passes (sold out disabled), pre-selected by
 *     givePassModel.defaultPass. Promo or Campus Ambassador code with Apply / Remove.
 *   The price line from POST /scanner/passes/quote (re-asked when the pass or code changes;
 *     a bad code shows under the box and is dropped). Team passes list who gets it.
 *   Amount they paid (₹, 0 if free; pre-filled with the quote), Payment reference
 *     (optional), Reason (required), then Give pass / Give to the team.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react-native';
import { scannerPasses, type ScanTarget } from '../../api/client';
import { IconButton, Input, KeyboardScrollView, SoftButton, TactileButton } from '../../components';
import { AppApiError, errorMessage } from '../../lib/errors';
import type { IssuablePass, PassGiven, ScanPerson } from '../../lib/schemas';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../../theme';
import { validDaysLabel } from '../passes/validDays';
import { defaultPass, parseAmount, passOptionLabel, quoteLine, teamLine } from './givePassModel';

export function GivePassSheet({
  person,
  target,
  passTypes,
  onClose,
  onGiven,
}: {
  /** null = closed. */
  person: ScanPerson | null;
  target: ScanTarget;
  passTypes: IssuablePass[];
  onClose: () => void;
  onGiven: (given: PassGiven) => void;
}): React.JSX.Element {
  return (
    <Modal visible={person !== null} animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      {person ? (
        <SheetBody key={person.id} person={person} target={target} passTypes={passTypes} onClose={onClose} onGiven={onGiven} />
      ) : null}
    </Modal>
  );
}

function SheetBody({
  person,
  target,
  passTypes,
  onClose,
  onGiven,
}: {
  person: ScanPerson;
  target: ScanTarget;
  passTypes: IssuablePass[];
  onClose: () => void;
  onGiven: (given: PassGiven) => void;
}) {
  const queryClient = useQueryClient();
  const [passId, setPassId] = useState<string | null>(() => defaultPass(passTypes, target)?.id ?? null);
  const [codeText, setCodeText] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [takeBack, setTakeBack] = useState<{ orderNumber: string; reason: string } | null>(null);

  const theirs = useQuery({
    queryKey: ['scannerPersonPasses', person.id],
    queryFn: () => scannerPasses.ofPerson(person.id),
    retry: false,
  });

  const quote = useQuery({
    queryKey: ['passQuote', passId, person.id, code],
    queryFn: () => scannerPasses.quote({ passTypeId: passId!, userId: person.id, ...(code ? { code } : {}) }),
    enabled: !!passId,
    retry: false,
  });

  useEffect(() => {
    if (quote.data) setAmount(String(quote.data.amount));
  }, [quote.data]);
  useEffect(() => {
    // A bad code: show why under the box and quote again without it.
    if (quote.error instanceof AppApiError && quote.error.code === 'PROMO_INVALID' && code) {
      setCodeError(quote.error.message);
      setCode(null);
    }
  }, [quote.error, code]);

  const selected = useMemo(() => passTypes.find((p) => p.id === passId) ?? null, [passTypes, passId]);
  const amountValue = parseAmount(amount);
  const ready = !!passId && !!quote.data && amountValue !== null && reason.trim().length >= 3 && reason.trim().length <= 300;
  const team = quote.data ? teamLine(quote.data) : null;

  const give = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      const given = await scannerPasses.give({
        passTypeId: passId!,
        userId: person.id,
        amount: amountValue!,
        ...(code ? { code } : {}),
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        reason: reason.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ['scannerPasses'] });
      onGiven(given);
    } catch (err) {
      setError(errorMessage(err, 'Could not give the pass. Please try again.'));
      void quote.refetch();
    } finally {
      setBusy(false);
    }
  };

  const confirmTakeBack = async () => {
    if (!takeBack || takeBack.reason.trim().length < 3 || busy) return;
    setBusy(true);
    setError(null);
    try {
      await scannerPasses.takeBack(takeBack.orderNumber, takeBack.reason.trim());
      setTakeBack(null);
      await theirs.refetch();
      void quote.refetch();
    } catch (err) {
      setError(errorMessage(err, 'Could not take the pass back.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <View style={styles.flex}>
          <Text style={styles.title}>Give a pass</Text>
          <Text style={styles.sub}>{person.name}</Text>
        </View>
        <IconButton icon={X} onPress={onClose} accessibilityLabel="Close" />
      </View>
      <KeyboardScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {error ? (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}

        <Text style={styles.label}>Their passes</Text>
        {theirs.isPending ? (
          <Text style={styles.muted}>Loading…</Text>
        ) : theirs.isError ? (
          <Text style={styles.error}>{errorMessage(theirs.error, "Couldn't load their passes.")}</Text>
        ) : theirs.data.passes.length === 0 ? (
          <Text style={styles.muted}>No active pass.</Text>
        ) : (
          theirs.data.passes.map((p) => (
            <View key={p.orderNumber} style={styles.card}>
              <Text style={styles.cardTitle}>{p.name}</Text>
              <Text style={styles.muted}>
                {[validDaysLabel(p.days), p.orderNumber, p.byHand ? 'given by hand' : null].filter(Boolean).join(', ')}
              </Text>
              {p.canTakeBack ? (
                takeBack?.orderNumber === p.orderNumber ? (
                  <View style={styles.gap}>
                    <Text style={styles.muted}>
                      A team pass is taken back from the whole team. Money paid outside isn't refunded here.
                    </Text>
                    <Input
                      label="Reason"
                      placeholder="Given to the wrong person"
                      value={takeBack.reason}
                      onChangeText={(t) => setTakeBack({ orderNumber: p.orderNumber, reason: t })}
                      maxLength={300}
                    />
                    <View style={styles.row}>
                      <SoftButton label="Cancel" onPress={() => setTakeBack(null)} />
                      <SoftButton
                        label={busy ? 'Taking back…' : 'Take back'}
                        onPress={() => void confirmTakeBack()}
                        disabled={busy || takeBack.reason.trim().length < 3}
                      />
                    </View>
                  </View>
                ) : (
                  <SoftButton label="Take back" onPress={() => setTakeBack({ orderNumber: p.orderNumber, reason: '' })} />
                )
              ) : null}
            </View>
          ))
        )}

        <Text style={styles.label}>Pass</Text>
        <View style={styles.options}>
          {passTypes.map((p) => {
            const on = p.id === passId;
            const disabled = p.left === 0;
            return (
              <Pressable
                key={p.id}
                onPress={() => !disabled && setPassId(p.id)}
                disabled={disabled}
                accessibilityRole="radio"
                accessibilityState={{ checked: on, disabled }}
                style={[styles.option, on && styles.optionOn, disabled && styles.dim]}
              >
                <Text style={[styles.optionText, styles.flex]}>{passOptionLabel(p)}</Text>
                {on ? <Check size={18} color={colors.accentText} strokeWidth={iconStroke} /> : null}
              </Pressable>
            );
          })}
        </View>

        <Input
          label="Promo or Campus Ambassador code"
          value={codeText}
          onChangeText={(t) => {
            setCodeText(t.toUpperCase());
            setCodeError(null);
          }}
          error={codeError ?? undefined}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={30}
        />
        <View style={styles.row}>
          <SoftButton
            label="Apply"
            onPress={() => {
              setCodeError(null);
              setCode(codeText.trim() || null);
            }}
            disabled={!codeText.trim() || codeText.trim() === code}
          />
          {code ? (
            <SoftButton
              label="Remove"
              onPress={() => {
                setCode(null);
                setCodeText('');
              }}
            />
          ) : null}
        </View>

        {quote.isFetching && !quote.data ? <Text style={styles.muted}>Working out the price…</Text> : null}
        {quote.data ? (
          <View style={styles.card}>
            <Text style={styles.quote}>{quoteLine(quote.data)}</Text>
            {team ? <Text style={styles.muted}>{team}</Text> : null}
          </View>
        ) : quote.error && !(quote.error instanceof AppApiError && quote.error.code === 'PROMO_INVALID') ? (
          <Text style={styles.error}>{errorMessage(quote.error)}</Text>
        ) : null}

        <Input
          label="Amount they paid (₹, 0 if free)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          error={amount && amountValue === null ? 'Enter an amount like 499 or 499.50.' : undefined}
          maxLength={12}
        />
        <Input label="Payment reference (optional)" placeholder="UPI 4021…" value={reference} onChangeText={setReference} maxLength={100} />
        <Input label="Reason" placeholder="Paid cash at the desk" value={reason} onChangeText={setReason} maxLength={300} />

        <TactileButton
          label={selected?.perTeam ? 'Give to the team' : 'Give pass'}
          size="lg"
          fullWidth
          disabled={!ready}
          loading={busy}
          onPress={() => void give()}
        />
      </KeyboardScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'], paddingHorizontal: screenPadding, paddingVertical: spacing['3'] },
  title: { fontFamily: fontFamily.bodySemiBold, fontSize: 20, color: colors.text },
  sub: { fontFamily: fontFamily.body, fontSize: 14, color: colors.textSecondary },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing['10'], gap: spacing['3'] },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text, marginTop: spacing['2'] },
  muted: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 19, color: colors.textSecondary },
  error: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.danger },
  card: { backgroundColor: colors.surface, borderRadius: radius.list, padding: 14, gap: spacing['2'] },
  cardTitle: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text },
  gap: { gap: spacing['2'] },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'] },
  options: { gap: spacing['2'] },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['2'],
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.transparent,
  },
  optionOn: { borderColor: colors.accent },
  optionText: { fontFamily: fontFamily.bodyMedium, fontSize: 14, color: colors.text },
  quote: { fontFamily: fontFamily.bodyMedium, fontSize: 15, lineHeight: 22, color: colors.text },
  dim: { opacity: 0.45 },
});
