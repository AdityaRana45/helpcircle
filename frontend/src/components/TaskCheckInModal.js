import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CURRENCY_SYMBOL } from '../config/api';
import { api } from '../services/apiClient';
import { CLAY, clayShadow } from '../theme/clay';
import { ClayAvatar, ClayButton, ClayCard, ClayInput } from './ClayUI';

export default function TaskCheckInModal({
  task,
  onSnooze,
  onDoneAndClosed,
}) {
  const [step, setStep] = useState('confirm'); // 'confirm' | 'rate'
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (task) {
      setStep(task.status === 'completed' ? 'rate' : 'confirm');
      setStars(5);
      setComment('');
      setError('');
    }
  }, [task?.id, task?.status]);

  if (!task) return null;

  const helperName = task.selected_helper?.name || 'your helper';
  const price = Number(task.agreed_amount ?? task.budget ?? 0).toFixed(0);

  async function handleMarkDone() {
    setBusy(true);
    setError('');
    try {
      await api.completeTask(task.id);
      setStep('rate');
    } catch (e) {
      // Check latest status in case the task was already completed/closed from Task Details
      try {
        const latestRes = await api.fetchTask(task.id);
        const latest = latestRes?.task;
        if (latest?.status === 'completed' && latest?.permissions?.can_rate) {
          setStep('rate');
          return;
        }
        if (
          latest?.status === 'closed' ||
          latest?.status === 'cancelled' ||
          latest?.permissions?.has_rated
        ) {
          onDoneAndClosed?.();
          return;
        }
      } catch {
        // fall through to show original error
      }
      setError(e.message || 'Could not mark task done.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitRating() {
    setBusy(true);
    setError('');
    try {
      await api.submitRating(task.id, {
        stars,
        comment: comment.trim(),
      });
      onDoneAndClosed?.();
    } catch (e) {
      setError(e.message || 'Could not submit rating.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      visible={Boolean(task)}
      transparent
      animationType="fade"
      onRequestClose={() => onSnooze?.(task)}
    >
      <View style={styles.backdrop}>
        <ClayCard style={[styles.card, clayShadow(12)]}>
          <View style={styles.headerRow}>
            <View style={styles.badgePill}>
              <Ionicons
                name={step === 'confirm' ? 'time-outline' : 'star'}
                size={14}
                color={CLAY.primaryLip}
              />
              <Text style={styles.badgeText}>
                {step === 'confirm' ? 'Task Time Check-in' : 'Quick Review'}
              </Text>
            </View>
            <Pressable onPress={() => onSnooze?.(task)} style={styles.closeBtn}>
              <Ionicons name="close" size={16} color="#FFFFFF" />
            </Pressable>
          </View>

          <Text style={styles.heading}>
            {step === 'confirm'
              ? 'Is this work done?'
              : `How did ${helperName} do?`}
          </Text>

          <View style={styles.taskBox}>
            <ClayAvatar name={helperName} size={42} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.taskTitle} numberOfLines={1}>
                {task.title}
              </Text>
              <Text style={styles.taskMeta}>
                Helper: {helperName} • {CURRENCY_SYMBOL}
                {price}
              </Text>
            </View>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {step === 'confirm' ? (
            <>
              <Text style={styles.hint}>
                The scheduled time for this task has arrived. Confirm if the
                work is finished so you can rate {helperName}.
              </Text>

              <ClayButton
                title="Yes, Work is Done"
                icon="checkmark-circle-outline"
                loading={busy}
                onPress={handleMarkDone}
                style={{ marginBottom: 10 }}
              />

              <ClayButton
                title="Not Yet (Remind in 30 min)"
                icon="time-outline"
                variant="secondary"
                disabled={busy}
                onPress={() => onSnooze?.(task)}
              />
            </>
          ) : (
            <>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => setStars(n)}
                    style={styles.starBtn}
                  >
                    <Text
                      style={[
                        styles.starChar,
                        { color: n <= stars ? CLAY.accent : '#C5D5CE' },
                      ]}
                    >
                      ★
                    </Text>
                  </Pressable>
                ))}
              </View>

              <ClayInput
                label="Review (optional)"
                placeholder={`Write a quick note for ${helperName}...`}
                multiline
                value={comment}
                onChangeText={setComment}
              />

              <ClayButton
                title="Submit Review & Close Task"
                icon="star-outline"
                loading={busy}
                onPress={handleSubmitRating}
                style={{ marginBottom: 8 }}
              />

              <Pressable
                onPress={() => onDoneAndClosed?.()}
                disabled={busy}
                style={styles.laterBtn}
              >
                <Text style={styles.laterText}>Skip review for now</Text>
              </Pressable>
            </>
          )}
        </ClayCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 43, 37, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    padding: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F5EE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    marginLeft: 5,
    fontSize: 12,
    fontWeight: '800',
    color: CLAY.primaryLip,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  heading: {
    fontSize: 20,
    fontWeight: '900',
    color: CLAY.text,
    marginBottom: 12,
  },
  taskBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CLAY.recessed,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: CLAY.text,
  },
  taskMeta: {
    marginTop: 2,
    fontSize: 12.5,
    fontWeight: '600',
    color: CLAY.textMuted,
  },
  hint: {
    fontSize: 13.5,
    lineHeight: 19,
    color: CLAY.textMuted,
    marginBottom: 16,
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  errorText: {
    color: CLAY.danger,
    fontSize: 12.5,
    fontWeight: '700',
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 12,
  },
  starBtn: {
    paddingHorizontal: 6,
  },
  starChar: {
    fontSize: 34,
  },
  laterBtn: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  laterText: {
    fontSize: 13,
    fontWeight: '700',
    color: CLAY.textMuted,
  },
});
