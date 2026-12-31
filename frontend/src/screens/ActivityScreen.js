import { useCallback, useEffect, useState } from 'react';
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
import { ClayBadge, ClayCard } from '../components/ClayUI';
import { CURRENCY_SYMBOL } from '../config/api';
import { getCategoryImage } from '../config/categories';
import { api } from '../services/apiClient';
import { CLAY } from '../theme/clay';

export default function ActivityScreen({ mode = 'customer', onOpenTask }) {
  const [postedTasks, setPostedTasks] = useState([]);
  const [myOffers, setMyOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const isCustomer = mode === 'customer';

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        if (isCustomer) {
          const tasksRes = await api.fetchTasks({ mine: 'customer' });
          setPostedTasks(tasksRes.tasks || []);
        } else {
          const offersRes = await api.myOffers();
          setMyOffers(offersRes.offers || []);
        }
      } catch {
        // handled via empty/refresh state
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
          {isCustomer ? (
            postedTasks.length === 0 ? (
              <ClayCard style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No posted tasks yet</Text>
                <Text style={styles.emptyText}>
                  Tap Post Task to ask nearby neighbours for help.
                </Text>
              </ClayCard>
            ) : (
              postedTasks.map((task) => (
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
                    <Text style={styles.meta}>
                      {task.offers_count} helper request
                      {task.offers_count === 1 ? '' : 's'} • {task.location_name}
                    </Text>
                  </ClayCard>
                </Pressable>
              ))
            )
          ) : myOffers.length === 0 ? (
            <ClayCard style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No help requests sent yet</Text>
              <Text style={styles.emptyText}>
                Open Find Tasks to browse nearby jobs and ask to help.
              </Text>
            </ClayCard>
          ) : (
            myOffers.map((offer) => (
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
                    <Text style={styles.meta}>
                      Task: {offer.task.status} • {offer.task.location_name}
                    </Text>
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    padding: 16,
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
