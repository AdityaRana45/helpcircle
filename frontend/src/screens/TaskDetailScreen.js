import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ClayAvatar,
  ClayBackButton,
  ClayBadge,
  ClayButton,
  ClayCard,
  ClayInput,
  ClayPill,
} from '../components/ClayUI';
import { CURRENCY_SYMBOL } from '../config/api';
import { getCategoryImage } from '../config/categories';
import { api } from '../services/apiClient';
import { CLAY } from '../theme/clay';

export default function TaskDetailScreen({ taskId, onBack, onOpenChat }) {
  const [task, setTask] = useState(() => api.getCachedTask(taskId)?.task || null);
  const [loading, setLoading] = useState(() => !api.getCachedTask(taskId)?.task);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [offerAmount, setOfferAmount] = useState(() => {
    const cachedTask = api.getCachedTask(taskId)?.task;
    return cachedTask?.budget ? String(Math.round(cachedTask.budget)) : '';
  });
  const [offerMessage, setOfferMessage] = useState('');
  const [stars, setStars] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Spam or Fake Task');
  const [reportDetails, setReportDetails] = useState('');

  const loadTask = useCallback(
    async (silent = false) => {
      const cached = api.getCachedTask(taskId)?.task;
      if (cached && !silent) {
        setTask(cached);
        setLoading(false);
      } else if (!cached && !silent) {
        setLoading(true);
      }
      setError('');
      try {
        const res = await api.fetchTask(taskId);
        setTask(res.task);
        setOfferAmount((prev) =>
          prev ? prev : String(Math.round(res.task?.budget || 0))
        );
      } catch (e) {
        setError(e.message || 'Could not load task');
      } finally {
        setLoading(false);
      }
    },
    [taskId]
  );

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  async function runAction(fn, msg) {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      await fn();
      if (msg) setNotice(msg);
      await loadTask(true);
    } catch (e) {
      setError(e.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  }

  function callPhone(phone) {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() => {
      setNotice(`Phone: ${phone}`);
    });
  }

  function openInMaps(taskObj) {
    const query =
      taskObj.latitude != null && taskObj.longitude != null
        ? `${taskObj.latitude},${taskObj.longitude}`
        : [taskObj.address, taskObj.landmark, taskObj.location_name]
            .filter(Boolean)
            .join(', ');
    const url =
      taskObj.map_url ||
      (query
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
        : null);
    if (!url) return;
    Linking.openURL(url).catch(() => {
      setNotice(`Location: ${query || url}`);
    });
  }

  if (loading) {
    return (
      <View style={styles.centerScreen}>
        <ActivityIndicator size="large" color={CLAY.primary} />
      </View>
    );
  }

  if (!task) {
    return (
      <View style={styles.centerScreen}>
        <Text style={styles.errorText}>{error || 'Task not found'}</Text>
        <ClayButton title="Back" onPress={onBack} style={{ marginTop: 12 }} />
      </View>
    );
  }

  const perm = task.permissions || {};
  const counterpart = perm.is_customer ? task.selected_helper : task.customer;
  const displayPrice = task.agreed_amount ?? task.budget;

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <ClayBackButton onPress={onBack} />
        <Text style={styles.topTitle}>Task Details</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadTask} />
        }
        showsVerticalScrollIndicator={false}
      >
        {notice ? (
          <ClayCard tint={CLAY.greenSoft} style={styles.msgCard}>
            <Text style={styles.noticeText}>{notice}</Text>
          </ClayCard>
        ) : null}

        {error ? (
          <ClayCard tint={CLAY.coralSoft} style={styles.msgCard}>
            <Text style={styles.errorText}>{error}</Text>
          </ClayCard>
        ) : null}

        <ClayCard style={styles.cardGap}>
          <View style={styles.rowBetween}>
            <View style={styles.badgeRow}>
              <Image
                source={getCategoryImage(task.category)}
                style={styles.catIcon}
                resizeMode="cover"
              />
              <ClayBadge
                label={task.category}
                bg="#E0F5EE"
                color={CLAY.primaryLip}
              />
              <View style={{ width: 6 }} />
              <ClayBadge status={task.status} />
            </View>
            <Text style={styles.price}>
              {CURRENCY_SYMBOL}
              {Number(displayPrice).toFixed(0)}
            </Text>
          </View>

          <Text style={styles.title}>{task.title}</Text>
          <Text style={styles.desc}>{task.description}</Text>

          <View style={styles.divider} />
          <Text style={styles.meta}>
            📍 Area: {task.location_name}
            {task.distance_km != null
              ? ` (${task.distance_km.toFixed(1)} km away)`
              : ''}
          </Text>
          {task.address ? (
            <Text style={styles.meta}>🏠 Address: {task.address}</Text>
          ) : null}
          {task.landmark ? (
            <Text style={styles.meta}>🚩 Landmark: {task.landmark}</Text>
          ) : null}
          {task.scheduled_for ? (
            <Text style={styles.meta}>
              🕒 Check-in Time:{' '}
              {new Date(task.scheduled_for).toLocaleDateString([], {
                month: 'short',
                day: 'numeric',
              })}{' '}
              at{' '}
              {new Date(task.scheduled_for).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
          ) : null}
          <Text style={styles.meta}>💵 {task.payment_note}</Text>
          {task.customer ? (
            <Text style={styles.meta}>
              👤 Posted by {task.customer.name} (★{' '}
              {Number(task.customer.rating_avg || 0).toFixed(1)})
            </Text>
          ) : null}

          <ClayButton
            title="View Location in Maps"
            icon="map-outline"
            variant="soft"
            onPress={() => openInMaps(task)}
            style={{ marginTop: 10 }}
          />

          {perm.can_cancel ? (
            <ClayButton
              title="Cancel Task"
              variant="danger"
              disabled={busy}
              onPress={() =>
                runAction(() => api.cancelTask(task.id), 'Task cancelled')
              }
              style={{ marginTop: 14 }}
            />
          ) : null}
        </ClayCard>

        {(perm.can_chat || perm.can_call || perm.can_complete) && counterpart ? (
          <ClayCard tint="#EAF4FF" style={styles.cardGap}>
            <View style={styles.personRow}>
              <ClayAvatar name={counterpart.name} size={46} />
              <View style={styles.personInfo}>
                <Text style={styles.sectionTitle}>
                  {perm.is_customer
                    ? `Selected Helper: ${counterpart.name}`
                    : `Customer: ${counterpart.name}`}
                </Text>
                <Text style={styles.personSub}>
                  ★ {Number(counterpart.rating_avg || 0).toFixed(1)} •{' '}
                  {counterpart.completed_tasks_count || 0} completed
                </Text>
              </View>
            </View>

            <Text style={styles.helperHint}>
              Coordinate by chat or phone call. Pay directly by cash or any
              offline method once the task is done.
            </Text>

            <View style={styles.actionRow}>
              {perm.can_chat ? (
                <ClayButton
                  title="Chat"
                  icon="chatbubble-ellipses-outline"
                  variant="soft"
                  onPress={() => onOpenChat(task)}
                  style={{ flex: 1, marginRight: perm.can_call ? 8 : 0 }}
                />
              ) : null}
              {perm.can_call && counterpart.phone ? (
                <ClayButton
                  title="Call"
                  icon="call-outline"
                  variant="secondary"
                  onPress={() => callPhone(counterpart.phone)}
                  style={{ flex: 1 }}
                />
              ) : null}
            </View>

            {perm.can_complete ? (
              <ClayButton
                title="Mark Task Completed"
                icon="checkmark-circle-outline"
                loading={busy}
                onPress={() =>
                  runAction(
                    () => api.completeTask(task.id),
                    'Task completed! Settle cash/offline payment and rate your helper.'
                  )
                }
                style={{ marginTop: 10 }}
              />
            ) : null}
          </ClayCard>
        ) : null}

        {perm.can_send_offer ? (
          <ClayCard style={styles.cardGap}>
            <Text style={styles.sectionTitle}>Ask to Help</Text>
            <ClayInput
              label={`Amount (${CURRENCY_SYMBOL}100 – ${CURRENCY_SYMBOL}10,000)`}
              keyboardType="number-pad"
              maxLength={5}
              value={offerAmount}
              onChangeText={(v) => setOfferAmount(v.replace(/[^0-9]/g, '').slice(0, 5))}
            />
            <ClayInput
              label="Short Note to Task Owner"
              placeholder="When you can arrive and how you can help..."
              multiline
              value={offerMessage}
              onChangeText={setOfferMessage}
            />
            <ClayButton
              title="Send Help Request"
              loading={busy}
              onPress={() => {
                const amt = Number(offerAmount);
                if (!Number.isFinite(amt) || amt < 100 || amt > 10000) {
                  setError(`Amount must be between ${CURRENCY_SYMBOL}100 and ${CURRENCY_SYMBOL}10,000.`);
                  return;
                }
                if (!offerMessage.trim()) {
                  setError('Please enter a short note for the task owner.');
                  return;
                }
                runAction(
                  () =>
                    api.sendOffer(task.id, {
                      amount: amt,
                      message: offerMessage.trim(),
                    }),
                  'Help request sent!'
                );
              }}
            />
          </ClayCard>
        ) : null}

        {task.my_offer && !perm.is_customer ? (
          <ClayCard style={styles.cardGap}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Your Offer</Text>
              <ClayBadge status={task.my_offer.status} />
            </View>
            <Text style={styles.offerPrice}>
              {CURRENCY_SYMBOL}
              {Number(task.my_offer.amount).toFixed(0)}
            </Text>
            <Text style={styles.desc}>{task.my_offer.message}</Text>
            {task.my_offer.status === 'pending' ? (
              <ClayButton
                title="Withdraw Offer"
                variant="secondary"
                disabled={busy}
                onPress={() =>
                  runAction(
                    () => api.withdrawOffer(task.my_offer.id),
                    'Offer withdrawn'
                  )
                }
                style={{ marginTop: 12 }}
              />
            ) : null}
          </ClayCard>
        ) : null}

        {perm.is_customer ? (
          <View style={styles.cardGap}>
            <Text style={styles.offersHeader}>
              People Asking to Help ({(task.offers || []).length})
            </Text>
            {(task.offers || []).length === 0 ? (
              <ClayCard>
                <Text style={styles.meta}>
                  No one has asked yet. Nearby neighbours can see your task and
                  offer to help.
                </Text>
              </ClayCard>
            ) : (
              task.offers.map((offer) => (
                <ClayCard key={offer.id} style={{ marginBottom: 12 }}>
                  <View style={styles.rowBetween}>
                    <View style={styles.personRow}>
                      <ClayAvatar name={offer.helper?.name} size={40} />
                      <View style={{ marginLeft: 10 }}>
                        <Text style={styles.helperName}>
                          {offer.helper?.name || 'Helper'}
                        </Text>
                        <Text style={styles.personSub}>
                          ★ {Number(offer.helper?.rating_avg || 0).toFixed(1)} (
                          {offer.helper?.rating_count || 0}) •{' '}
                          {offer.helper?.completed_tasks_count || 0} done
                        </Text>
                      </View>
                    </View>
                    <ClayBadge status={offer.status} />
                  </View>

                  <Text style={styles.offerPrice}>
                    Offer: {CURRENCY_SYMBOL}
                    {Number(offer.amount).toFixed(0)}
                  </Text>
                  <Text style={styles.desc}>{offer.message}</Text>

                  {task.status === 'open' && offer.status === 'pending' ? (
                    <View style={[styles.actionRow, { marginTop: 12 }]}>
                      <ClayButton
                        title="Decline"
                        variant="secondary"
                        disabled={busy}
                        onPress={() =>
                          runAction(
                            () => api.declineOffer(offer.id),
                            'Offer declined'
                          )
                        }
                        style={{ flex: 1, marginRight: 8 }}
                      />
                      <ClayButton
                        title="Accept"
                        loading={busy}
                        onPress={() =>
                          runAction(
                            () => api.acceptOffer(offer.id),
                            'Helper selected! You can now chat & call.'
                          )
                        }
                        style={{ flex: 1 }}
                      />
                    </View>
                  ) : null}
                </ClayCard>
              ))
            )}
          </View>
        ) : null}

        {perm.can_rate ? (
          <ClayCard tint="#FFF8E6" style={styles.cardGap}>
            <Text style={styles.sectionTitle}>
              {perm.is_customer
                ? 'Rate Helper & Close Task'
                : 'Rate Customer'}
            </Text>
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
              label="Review Comment (optional)"
              placeholder="How did it go?"
              multiline
              value={ratingComment}
              onChangeText={setRatingComment}
            />
            <ClayButton
              title={
                perm.is_customer
                  ? 'Submit Rating & Close Task'
                  : 'Submit Rating'
              }
              loading={busy}
              onPress={() =>
                runAction(
                  () =>
                    api.submitRating(task.id, {
                      stars,
                      comment: ratingComment.trim(),
                    }),
                  perm.is_customer
                    ? 'Rating submitted & task closed!'
                    : 'Rating submitted!'
                )
              }
            />
          </ClayCard>
        ) : null}

        {(task.ratings || []).length > 0 ? (
          <ClayCard style={styles.cardGap}>
            <Text style={styles.sectionTitle}>Ratings</Text>
            {task.ratings.map((r) => (
              <View key={r.id} style={styles.ratingItem}>
                <Text style={styles.ratingHead}>
                  {r.rater_name} → {r.ratee_name} ({r.stars} ★)
                </Text>
                {r.comment ? (
                  <Text style={styles.meta}>{r.comment}</Text>
                ) : null}
              </View>
            ))}
          </ClayCard>
        ) : null}

        {!perm.is_customer || perm.is_selected_helper || task.selected_helper ? (
          <ClayCard style={styles.cardGap}>
            {!showReport ? (
              <ClayButton
                title="Report Task / User"
                icon="flag-outline"
                variant="secondary"
                onPress={() => setShowReport(true)}
              />
            ) : (
              <>
                <Text style={styles.sectionTitle}>Report Issue to Admin</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginVertical: 10 }}
                >
                  {[
                    'Spam or Fake Task',
                    'Unsafe Request',
                    'Rude Behaviour',
                    'Other',
                  ].map((r) => (
                    <View key={r} style={{ marginRight: 8 }}>
                      <ClayPill
                        label={r}
                        selected={reportReason === r}
                        onPress={() => setReportReason(r)}
                      />
                    </View>
                  ))}
                </ScrollView>
                <ClayInput
                  label="Details (optional)"
                  placeholder="Briefly describe the issue..."
                  multiline
                  value={reportDetails}
                  onChangeText={setReportDetails}
                />
                <View style={styles.actionRow}>
                  <ClayButton
                    title="Cancel"
                    variant="secondary"
                    onPress={() => setShowReport(false)}
                    style={{ flex: 1, marginRight: 8 }}
                  />
                  <ClayButton
                    title="Submit Report"
                    variant="danger"
                    loading={busy}
                    onPress={() =>
                      runAction(async () => {
                        await api.reportTask(task.id, {
                          reason: reportReason,
                          details: reportDetails.trim(),
                        });
                        setShowReport(false);
                        setReportDetails('');
                      }, 'Report submitted to Admin.')
                    }
                    style={{ flex: 1 }}
                  />
                </View>
              </>
            )}
          </ClayCard>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: CLAY.bg,
  },
  centerScreen: {
    flex: 1,
    backgroundColor: CLAY.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: CLAY.text,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  msgCard: {
    padding: 12,
    marginBottom: 12,
  },
  noticeText: {
    color: CLAY.greenText,
    fontWeight: '700',
    fontSize: 13.5,
  },
  errorText: {
    color: CLAY.coralText,
    fontWeight: '700',
    fontSize: 13.5,
  },
  cardGap: {
    marginBottom: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  catIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    marginRight: 8,
  },
  price: {
    fontSize: 22,
    fontWeight: '900',
    color: CLAY.primaryLip,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: CLAY.text,
    marginBottom: 8,
  },
  desc: {
    fontSize: 14.5,
    lineHeight: 20,
    color: CLAY.textMuted,
  },
  divider: {
    height: 1.5,
    backgroundColor: CLAY.recessed,
    marginVertical: 12,
  },
  meta: {
    fontSize: 13.5,
    color: CLAY.textMuted,
    marginBottom: 5,
    fontWeight: '600',
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  personInfo: {
    flex: 1,
    marginLeft: 12,
  },
  personSub: {
    fontSize: 12.5,
    color: CLAY.textMuted,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: CLAY.text,
  },
  helperHint: {
    fontSize: 13,
    color: CLAY.textMuted,
    marginVertical: 10,
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  offersHeader: {
    fontSize: 17,
    fontWeight: '900',
    color: CLAY.text,
    marginBottom: 10,
    marginLeft: 4,
  },
  helperName: {
    fontSize: 15,
    fontWeight: '800',
    color: CLAY.text,
  },
  offerPrice: {
    fontSize: 16,
    fontWeight: '900',
    color: CLAY.primaryLip,
    marginTop: 8,
    marginBottom: 4,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 8,
  },
  starBtn: {
    paddingHorizontal: 6,
  },
  starChar: {
    fontSize: 34,
  },
  ratingItem: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: CLAY.recessed,
  },
  ratingHead: {
    fontSize: 14,
    fontWeight: '800',
    color: CLAY.text,
    marginBottom: 2,
  },
});
