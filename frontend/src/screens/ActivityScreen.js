import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ClayBadge, ClayCard, ClayPill } from '../components/ClayUI';
import { CURRENCY_SYMBOL } from '../config/api';
import { getCategoryImage } from '../config/categories';
import { api } from '../services/apiClient';
import { CLAY } from '../theme/clay';

const CUSTOMER_FILTERS = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'open', label: 'Open', match: (t) => t.status === 'open' },
  { id: 'assigned', label: 'In Progress', match: (t) => t.status === 'assigned' },
  { id: 'completed', label: 'Completed', match: (t) => t.status === 'completed' },
  {
    id: 'closed',
    label: 'Closed',
    match: (t) => t.status === 'closed' || t.status === 'cancelled',
  },
];

const HELPER_FILTERS = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'pending', label: 'Pending', match: (o) => o.status === 'pending' },
  { id: 'accepted', label: 'Accepted', match: (o) => o.status === 'accepted' },
  {
    id: 'completed',
    label: 'Completed',
    match: (o) =>
      o.task?.status === 'completed' || o.task?.status === 'closed',
  },
  {
    id: 'declined',
    label: 'Declined',
    match: (o) => o.status === 'declined' || o.status === 'withdrawn',
  },
];

export default function ActivityScreen({
  mode = 'customer',
  onOpenTask,
  onOpenChat,
}) {
  const isCustomer = mode === 'customer';
  const [postedTasks, setPostedTasks] = useState(
    () => api.getCachedTasks({ mine: 'customer' })?.tasks || []
  );
  const [myOffers, setMyOffers] = useState(
    () => api.getCachedMyOffers()?.offers || []
  );
  const [loading, setLoading] = useState(() => {
    if (isCustomer) return !api.getCachedTasks({ mine: 'customer' })?.tasks;
    return !api.getCachedMyOffers()?.offers;
  });
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    setStatusFilter('all');
  }, [isCustomer]);

  const filters = isCustomer ? CUSTOMER_FILTERS : HELPER_FILTERS;
  const activeFilterObj =
    filters.find((f) => f.id === statusFilter) || filters[0];

  const filteredPostedTasks = useMemo(
    () => postedTasks.filter(activeFilterObj.match),
    [postedTasks, activeFilterObj]
  );

  const filteredMyOffers = useMemo(
    () => myOffers.filter(activeFilterObj.match),
    [myOffers, activeFilterObj]
  );

  const loadData = useCallback(
    async (silent = false) => {
      const cached = isCustomer
        ? api.getCachedTasks({ mine: 'customer' })?.tasks
        : api.getCachedMyOffers()?.offers;
      if (cached) {
        if (isCustomer) setPostedTasks(cached);
        else setMyOffers(cached);
        setLoading(false);
      } else if (!silent) {
        setLoading(true);
      }
      setError('');
      try {
        if (isCustomer) {
          const tasksRes = await api.fetchTasks({ mine: 'customer' });
          setPostedTasks(tasksRes.tasks || []);
        } else {
          const offersRes = await api.myOffers();
          setMyOffers(offersRes.offers || []);
        }
      } catch (e) {
        setError(e.message || 'Could not refresh activity.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isCustomer]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <View style={styles.screen}>
      {!loading ? (
        <View style={styles.filterWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {filters.map((f) => {
              const sourceList = isCustomer ? postedTasks : myOffers;
              const count = sourceList.filter(f.match).length;
              return (
                <View key={f.id} style={{ marginRight: 8 }}>
                  <ClayPill
                    label={`${f.label} (${count})`}
                    selected={statusFilter === f.id}
                    onPress={() => setStatusFilter(f.id)}
                  />
                </View>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={CLAY.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData(true);
              }}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {error ? (
            <Pressable onPress={() => loadData(false)} style={{ marginBottom: 12 }}>
              <ClayCard tint="#FEE2E2">
                <Text style={{ color: CLAY.danger, fontWeight: '700', fontSize: 13 }}>
                  {error} Tap to retry.
                </Text>
              </ClayCard>
            </Pressable>
          ) : null}

          {isCustomer ? (
            filteredPostedTasks.length === 0 ? (
              <ClayCard style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>
                  {postedTasks.length === 0
                    ? 'No posted tasks yet'
                    : `No ${activeFilterObj.label.toLowerCase()} tasks`}
                </Text>
                <Text style={styles.emptyText}>
                  {postedTasks.length === 0
                    ? 'Tap Post Task to ask nearby neighbours for help.'
                    : 'Tap All above to view your other tasks.'}
                </Text>
              </ClayCard>
            ) : (
              filteredPostedTasks.map((task) => (
                <Pressable
                  key={task.id}
                  onPress={() => onOpenTask(task.id)}
                  style={{ marginBottom: 12 }}
                >
                  <ClayCard>
                    <View style={styles.rowBetween}>
                      <View style={styles.catRow}>
                        <Image
                          source={getCategoryImage(task.category)}
                          style={styles.catIcon}
                          resizeMode="cover"
                        />
                        <ClayBadge status={task.status} />
                      </View>
                      <Text style={styles.amount}>
                        {CURRENCY_SYMBOL}
                        {Number(task.agreed_amount ?? task.budget).toFixed(0)}
                      </Text>
                    </View>
                    <Text style={styles.title}>{task.title}</Text>
                    <View style={styles.cardBottomRow}>
                      {task.status === 'open' &&
                      Number(
                        task.pending_offers_count ?? task.offers_count ?? 0
                      ) > 0 ? (
                        <View style={styles.pendingAlertPill}>
                          <Text style={styles.pendingAlertText} numberOfLines={1}>
                            ●{' '}
                            {Number(
                              task.pending_offers_count ?? task.offers_count
                            )}{' '}
                            helper request
                            {Number(
                              task.pending_offers_count ?? task.offers_count
                            ) === 1
                              ? ''
                              : 's'}{' '}
                            • {task.location_name}
                          </Text>
                        </View>
                      ) : (
                        <Text
                          style={[styles.meta, { flex: 1 }]}
                          numberOfLines={1}
                        >
                          {task.offers_count} helper request
                          {task.offers_count === 1 ? '' : 's'} •{' '}
                          {task.location_name}
                        </Text>
                      )}
                      {task.permissions?.can_chat && onOpenChat ? (
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation?.();
                            onOpenChat(task);
                          }}
                          style={styles.chatPill}
                        >
                          <Ionicons
                            name="chatbubble-ellipses"
                            size={13}
                            color="#FFFFFF"
                          />
                          <Text style={styles.chatPillText}>Chat</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </ClayCard>
                </Pressable>
              ))
            )
          ) : filteredMyOffers.length === 0 ? (
            <ClayCard style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                {myOffers.length === 0
                  ? 'No help requests sent yet'
                  : `No ${activeFilterObj.label.toLowerCase()} requests`}
              </Text>
              <Text style={styles.emptyText}>
                {myOffers.length === 0
                  ? 'Open Find Tasks to browse nearby jobs and ask to help.'
                  : 'Tap All above to view your other requests.'}
              </Text>
            </ClayCard>
          ) : (
            filteredMyOffers.map((offer) => (
              <Pressable
                key={offer.id}
                onPress={() => offer.task && onOpenTask(offer.task.id)}
                style={{ marginBottom: 12 }}
              >
                <ClayCard>
                  <View style={styles.rowBetween}>
                    <View style={styles.catRow}>
                      {offer.task ? (
                        <Image
                          source={getCategoryImage(offer.task.category)}
                          style={styles.catIcon}
                          resizeMode="cover"
                        />
                      ) : null}
                      <ClayBadge status={offer.status} />
                    </View>
                    <Text style={styles.amount}>
                      {CURRENCY_SYMBOL}
                      {Number(offer.amount).toFixed(0)}
                    </Text>
                  </View>
                  <Text style={styles.title}>
                    {offer.task ? offer.task.title : `Task #${offer.task_id}`}
                  </Text>
                  <Text style={styles.msg} numberOfLines={2}>
                    {offer.message}
                  </Text>
                  {offer.task ? (
                    <View style={styles.cardBottomRow}>
                      <Text style={[styles.meta, { flex: 1 }]} numberOfLines={1}>
                        Task: {offer.task.status} • {offer.task.location_name}
                      </Text>
                      {offer.task.permissions?.can_chat && onOpenChat ? (
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation?.();
                            onOpenChat(offer.task);
                          }}
                          style={styles.chatPill}
                        >
                          <Ionicons
                            name="chatbubble-ellipses"
                            size={13}
                            color="#FFFFFF"
                          />
                          <Text style={styles.chatPillText}>Chat</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}
                </ClayCard>
              </Pressable>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: CLAY.bg,
  },
  filterWrap: {
    paddingTop: 10,
    paddingBottom: 2,
  },
  filterRow: {
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    padding: 16,
    paddingTop: 10,
    paddingBottom: 32,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  catIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    marginRight: 8,
  },
  amount: {
    fontSize: 18,
    fontWeight: '900',
    color: CLAY.primaryLip,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: CLAY.text,
    marginBottom: 4,
  },
  msg: {
    fontSize: 13.5,
    color: CLAY.textMuted,
    marginBottom: 6,
  },
  meta: {
    fontSize: 12.5,
    color: CLAY.textMuted,
    fontWeight: '600',
  },
  pendingAlertPill: {
    flex: 1,
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  pendingAlertText: {
    color: '#DC2626',
    fontSize: 12.5,
    fontWeight: '800',
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  chatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CLAY.primary,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    marginLeft: 8,
  },
  chatPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 4,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: CLAY.text,
    marginBottom: 4,
  },
  emptyText: {
    color: CLAY.textMuted,
    fontWeight: '600',
    textAlign: 'center',
  },
});
