import { useCallback, useEffect, useRef, useState } from 'react';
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
import {
  ClayBadge,
  ClayButton,
  ClayCard,
  ClayInput,
  ClayPill,
} from '../components/ClayUI';
import NearbyTasksMapCard from '../components/NearbyTasksMapCard';
import { CURRENCY_SYMBOL } from '../config/api';
import { getCategoryImage } from '../config/categories';
import { api } from '../services/apiClient';
import { CLAY } from '../theme/clay';
import { getCurrentLocation } from '../utils/location';

const FALLBACK_CATEGORIES = [
  'All',
  'Delivery',
  'Cleaning',
  'Moving',
  'Shopping',
  'Tech Help',
  'Other',
];

const DISTANCE_FILTERS = [
  { id: 'all', label: 'All Areas', radius: null, sort: null },
  { id: 'nearest', label: 'Nearest First', radius: null, sort: 'nearest' },
  { id: '5', label: 'Within 5 km', radius: 5, sort: 'nearest' },
  { id: '10', label: 'Within 10 km', radius: 10, sort: 'nearest' },
];

export default function FindTasksScreen({ onOpenTask }) {
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [distanceFilter, setDistanceFilter] = useState('all');
  const [coords, setCoords] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tasks, setTasks] = useState(() => {
    const cached = api.getCachedTasks({ status: 'open', category: 'All' });
    return cached?.tasks || [];
  });
  const [loading, setLoading] = useState(() => {
    const cached = api.getCachedTasks({ status: 'open', category: 'All' });
    return !cached?.tasks;
  });
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const requestSeqRef = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
    }, 320);
    return () => clearTimeout(t);
  }, [search]);

  const ensureCoords = useCallback(async () => {
    if (coords) return coords;
    const res = await getCurrentLocation();
    if (res.granted) {
      const nextCoords = { latitude: res.latitude, longitude: res.longitude };
      setCoords(nextCoords);
      setGpsStatus('GPS active • showing distances');
      api.updateProfile(nextCoords).catch(() => {});
      return nextCoords;
    }
    setGpsStatus(res.error || 'Enable GPS to filter by distance');
    return null;
  }, [coords]);

  const loadTasks = useCallback(
    async (silent = false, overrideSearch = null) => {
      const filterObj =
        DISTANCE_FILTERS.find((d) => d.id === distanceFilter) ||
        DISTANCE_FILTERS[0];
      const activeSearch =
        overrideSearch !== null ? overrideSearch : debouncedSearch;
      const params = {
        status: 'open',
        category: selectedCategory,
        search: activeSearch,
        lat: coords?.latitude,
        lng: coords?.longitude,
        radius_km: coords ? filterObj.radius : null,
        sort: coords ? filterObj.sort : null,
      };

      const cached = api.getCachedTasks(params);
      if (cached?.tasks) {
        setTasks(cached.tasks);
        setLoading(false);
      } else if (!silent) {
        setLoading((prev) => prev && tasks.length === 0);
      }

      const seq = ++requestSeqRef.current;
      setError('');
      try {
        const res = await api.fetchTasks(params);
        if (seq !== requestSeqRef.current) return;
        setTasks(res.tasks || []);
      } catch (e) {
        if (seq !== requestSeqRef.current) return;
        setError(e.message || 'Could not load tasks');
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [selectedCategory, debouncedSearch, distanceFilter, coords, tasks.length]
  );

  useEffect(() => {
    loadTasks(false);
  }, [selectedCategory, debouncedSearch, distanceFilter, coords]);

  async function handleSelectDistance(filterId) {
    setDistanceFilter(filterId);
    if (filterId !== 'all' && !coords) {
      await ensureCoords();
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.searchWrap}>
        <ClayInput
          placeholder="Search tasks (e.g., grocery, parcel, moving)"
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={() => {
            setDebouncedSearch(search);
            loadTasks(false, search);
          }}
          returnKeyType="search"
          style={{ marginBottom: 8 }}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          {categories.map((cat) => (
            <View key={cat} style={{ marginRight: 8 }}>
              <ClayPill
                label={cat}
                icon={cat === 'All' ? null : getCategoryImage(cat)}
                selected={selectedCategory === cat}
                onPress={() => setSelectedCategory(cat)}
              />
            </View>
          ))}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.distRow}
        >
          {DISTANCE_FILTERS.map((f) => (
            <View key={f.id} style={{ marginRight: 8 }}>
              <ClayPill
                label={f.label}
                selected={distanceFilter === f.id}
                onPress={() => handleSelectDistance(f.id)}
              />
            </View>
          ))}
          <ClayPill
            label={coords ? '📍 GPS On' : '📍 Detect GPS'}
            selected={Boolean(coords)}
            onPress={() => {
              ensureCoords();
            }}
          />
        </ScrollView>

        {gpsStatus ? <Text style={styles.gpsHint}>{gpsStatus}</Text> : null}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={CLAY.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadTasks(true);
              }}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {error ? (
            <ClayCard style={styles.emptyCard}>
              <Text style={styles.errorText}>{error}</Text>
              <ClayButton
                title="Retry"
                onPress={() => loadTasks()}
                style={{ marginTop: 12 }}
              />
            </ClayCard>
          ) : tasks.length === 0 ? (
            <ClayCard style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No open tasks right now</Text>
              <Text style={styles.emptySubtitle}>
                Try widening the distance filter or pull down to refresh.
              </Text>
            </ClayCard>
          ) : (
            <>
              <NearbyTasksMapCard
                tasks={tasks}
                coords={coords}
                subtitle={
                  DISTANCE_FILTERS.find((d) => d.id === distanceFilter)?.label ||
                  'nearby'
                }
                onOpenTask={onOpenTask}
              />

              {tasks.map((task) => {
                const price = task.agreed_amount ?? task.budget;
                return (
                  <Pressable
                    key={task.id}
                    onPress={() => onOpenTask(task.id)}
                    style={({ pressed }) => [
                      styles.cardWrap,
                      pressed && { transform: [{ scale: 0.99 }] },
                    ]}
                  >
                    <ClayCard>
                      <View style={styles.cardTop}>
                        <View style={styles.badgeGroup}>
                          <Image
                            source={getCategoryImage(task.category)}
                            style={styles.cardCatIcon}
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
                          {Number(price).toFixed(0)}
                        </Text>
                      </View>

                      <Text style={styles.taskTitle}>{task.title}</Text>
                      <Text style={styles.taskDesc} numberOfLines={2}>
                        {task.description}
                      </Text>

                      <Text style={styles.metaText} numberOfLines={1}>
                        Posted by {task.customer?.name || 'Neighbour'} •{' '}
                        {task.location_name}
                        {task.distance_km != null
                          ? ` • ${task.distance_km.toFixed(1)} km away`
                          : ''}
                      </Text>

                      <View style={styles.cardFooter}>
                        <View style={styles.requestChip}>
                          <Text style={styles.requestChipText}>
                            Send Help Request
                          </Text>
                        </View>
                        <Text style={styles.offerCount}>
                          {task.offers_count} request
                          {task.offers_count === 1 ? '' : 's'}
                        </Text>
                      </View>
                    </ClayCard>
                  </Pressable>
                );
              })}
            </>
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
  searchWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },
  catRow: {
    paddingBottom: 8,
  },
  distRow: {
    paddingBottom: 4,
  },
  gpsHint: {
    fontSize: 11.5,
    fontWeight: '700',
    color: CLAY.primaryLip,
    marginTop: 4,
    marginLeft: 4,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  cardWrap: {
    marginBottom: 14,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardCatIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    marginRight: 8,
  },
  price: {
    fontSize: 20,
    fontWeight: '900',
    color: CLAY.primaryLip,
  },
  taskTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: CLAY.text,
    marginBottom: 6,
  },
  taskDesc: {
    fontSize: 13.5,
    lineHeight: 19,
    color: CLAY.textMuted,
    marginBottom: 12,
  },
  metaText: {
    fontSize: 12,
    color: CLAY.textMuted,
    fontWeight: '600',
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  requestChip: {
    backgroundColor: '#E0F5EE',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  requestChipText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: CLAY.primaryLip,
  },
  offerCount: {
    fontSize: 12.5,
    fontWeight: '800',
    color: CLAY.primary,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: CLAY.text,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13.5,
    color: CLAY.textMuted,
    textAlign: 'center',
  },
  errorText: {
    color: CLAY.coralText,
    fontWeight: '700',
    textAlign: 'center',
  },
});
