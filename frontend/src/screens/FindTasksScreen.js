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
import {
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
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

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
    async (silent = false, overrideCoords = null) => {
      if (!silent) setLoading(true);
      setError('');
      try {
        const filterObj =
          DISTANCE_FILTERS.find((d) => d.id === distanceFilter) ||
          DISTANCE_FILTERS[0];
        const activeCoords = overrideCoords || coords;

        const res = await api.fetchTasks({
          status: 'open',
          category: selectedCategory,
          search,
          lat: activeCoords?.latitude,
          lng: activeCoords?.longitude,
          radius_km: activeCoords ? filterObj.radius : null,
          sort: activeCoords ? filterObj.sort : null,
        });
        setTasks(res.tasks || []);
      } catch (e) {
        setError(e.message || 'Could not load tasks');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedCategory, search, distanceFilter, coords]
  );

  useEffect(() => {
    api
      .categories()
      .then((res) => {
        if (Array.isArray(res.categories)) {
          setCategories(['All', ...res.categories]);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  async function handleSelectDistance(filterId) {
    setDistanceFilter(filterId);
    if (filterId !== 'all' && !coords) {
      const detected = await ensureCoords();
      if (detected) {
        loadTasks(false, detected);
      }
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.searchWrap}>
        <ClayInput
          placeholder="Search tasks (e.g., grocery, parcel, moving)"
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={() => loadTasks()}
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
            onPress={async () => {
              const detected = await ensureCoords();
              if (detected) loadTasks(false, detected);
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
            tasks.map((task) => {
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

                    <View style={styles.metaRow}>
                      <Text style={styles.metaText} numberOfLines={1}>
                        📍 {task.location_name}
                        {task.distance_km != null
                          ? ` • ${task.distance_km.toFixed(1)} km away`
                          : ''}
                      </Text>
                      <Text style={styles.offerCount}>
                        {task.offers_count} request
                        {task.offers_count === 1 ? '' : 's'}
                      </Text>
                    </View>
                  </ClayCard>
                </Pressable>
              );
            })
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
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaText: {
    flex: 1,
    fontSize: 12.5,
    color: CLAY.textMuted,
    fontWeight: '600',
    marginRight: 8,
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
