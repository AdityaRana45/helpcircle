import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AboutHelpCircleModal from '../components/AboutHelpCircleModal';
import { ClayButton, ClayCard, ClayInput, ClayPill } from '../components/ClayUI';
import { CURRENCY_SYMBOL } from '../config/api';
import { CATEGORY_ITEMS } from '../config/categories';
import { api } from '../services/apiClient';
import { CLAY, clayShadow } from '../theme/clay';
import { getCurrentLocation } from '../utils/location';

const CATEGORY_DEFAULT_TITLES = {
  Delivery: 'Delivery',
  Cleaning: 'Cleaning',
  Moving: 'Moving',
  Shopping: 'Shopping',
  'Tech Help': 'Tech Help',
  Other: '',
};

const TIMING_OPTIONS = [
  { id: '1h', label: 'In 1 hr', minutes: 60 },
  { id: '2h', label: 'In 2 hrs', minutes: 120 },
  { id: '4h', label: 'In 4 hrs', minutes: 240 },
  { id: '1d', label: 'Tomorrow', minutes: 1440 },
  { id: 'custom', label: 'Custom Date & Time', minutes: null },
  { id: 'any', label: 'Anytime', minutes: null },
];

const QUICK_HOURS = [
  { label: '9 AM', hour: 9, min: 0 },
  { label: '11 AM', hour: 11, min: 0 },
  { label: '1 PM', hour: 13, min: 0 },
  { label: '4 PM', hour: 16, min: 0 },
  { label: '6 PM', hour: 18, min: 0 },
  { label: '8 PM', hour: 20, min: 0 },
];

function buildDayChoices() {
  const choices = [];
  for (let offset = 0; offset < 4; offset += 1) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const shortDate = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    const label =
      offset === 0
        ? `Today (${shortDate})`
        : offset === 1
          ? `Tomorrow (${shortDate})`
          : shortDate;
    choices.push({ offset, label });
  }
  return choices;
}

export default function PostTaskScreen({ user, onPosted }) {
  const [category, setCategory] = useState('Delivery');
  const [title, setTitle] = useState(CATEGORY_DEFAULT_TITLES.Delivery);
  const [customTitleEdited, setCustomTitleEdited] = useState(false);
  const [budget, setBudget] = useState('');
  const [timingOption, setTimingOption] = useState('2h');
  const [dayOffset, setDayOffset] = useState(0);
  const [customMinutesOfDay, setCustomMinutesOfDay] = useState(() => {
    const d = new Date(Date.now() + 120 * 60000);
    const mins = d.getHours() * 60 + Math.ceil(d.getMinutes() / 15) * 15;
    return mins >= 1440 ? 1425 : mins;
  });
  const dayChoices = useMemo(() => buildDayChoices(), []);

  const scheduledDate = useMemo(() => {
    if (timingOption === 'any') return null;
    if (timingOption === 'custom') {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + dayOffset);
      d.setMinutes(customMinutesOfDay);
      return d;
    }
    const preset = TIMING_OPTIONS.find((t) => t.id === timingOption);
    return preset?.minutes
      ? new Date(Date.now() + preset.minutes * 60000)
      : null;
  }, [timingOption, dayOffset, customMinutesOfDay]);

  const scheduledLabel = useMemo(() => {
    if (!scheduledDate) return 'No check-in reminder (Anytime)';
    const dateStr = scheduledDate.toLocaleDateString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    const timeStr = scheduledDate.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${dateStr} at ${timeStr}`;
  }, [scheduledDate]);
  const [locationName, setLocationName] = useState(user?.neighborhood || '');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [coords, setCoords] = useState(null);
  const [gpsNotice, setGpsNotice] = useState('');
  const [error, setError] = useState('');
  const [showMore, setShowMore] = useState(false);

  async function handleDetectGps() {
    setLocating(true);
    setGpsNotice('');
    const res = await getCurrentLocation({ withAddress: true });
    setLocating(false);
    if (!res.granted) {
      setGpsNotice(res.error || 'Could not detect location.');
      return;
    }
    setCoords({ latitude: res.latitude, longitude: res.longitude });
    if (res.area) {
      setLocationName(res.area);
    }
    if (res.street) {
      setAddress(res.street);
    }
    setGpsNotice(
      `GPS saved (${res.latitude.toFixed(4)}, ${res.longitude.toFixed(4)}) ✓`
    );
  }

  function handleSelectCategory(nextCat) {
    setCategory(nextCat);
    if (nextCat === 'Other') {
      if (!customTitleEdited) {
        setTitle('');
      }
      return;
    }
    if (!customTitleEdited || !title.trim()) {
      setTitle(CATEGORY_DEFAULT_TITLES[nextCat] ?? nextCat);
      setCustomTitleEdited(false);
    }
  }

  async function handleSubmit() {
    setError('');
    const numBudget = Number(budget);
    if (!title.trim() || !description.trim() || !locationName.trim() || !address.trim()) {
      setError('Please fill task name, area, full address, and details.');
      return;
    }
    if (!Number.isFinite(numBudget) || numBudget < 100 || numBudget > 10000) {
      setError(`Amount must be between ${CURRENCY_SYMBOL}100 and ${CURRENCY_SYMBOL}10,000.`);
      return;
    }

    setLoading(true);
    try {
      const scheduledFor = scheduledDate ? scheduledDate.toISOString() : null;

      const res = await api.createTask({
        title: title.trim(),
        description: description.trim(),
        category,
        budget: numBudget,
        location_name: locationName.trim(),
        address: address.trim(),
        landmark: landmark.trim(),
        latitude: coords?.latitude,
        longitude: coords?.longitude,
        scheduled_for: scheduledFor,
        payment_note: 'Direct cash / UPI payment after work is done',
      });
      setCategory('Delivery');
      setTitle(CATEGORY_DEFAULT_TITLES.Delivery);
      setCustomTitleEdited(false);
      setBudget('');
      setAddress('');
      setLandmark('');
      setDescription('');
      onPosted(res.task);
    } catch (e) {
      setError(e.message || 'Failed to post task');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Pressable onPress={() => setShowMore(true)}>
        <ClayCard tint="#E2F6EE" style={styles.bannerCard}>
          <View style={styles.bannerRow}>
            <Image
              source={require('../../assets/welcome-hero-3.jpg')}
              style={styles.bannerThumb}
              resizeMode="cover"
            />
            <View style={styles.bannerBody}>
              <Text style={styles.bannerTitle}>Simple & Direct Help</Text>
              <Text style={styles.bannerText}>
                Post your task & pay your helper directly in cash or UPI after
                work. No app fees.
              </Text>
              <Text style={styles.readMoreLink}>
                Read more: What we do & examples →
              </Text>
            </View>
          </View>
        </ClayCard>
      </Pressable>

      <ClayCard>
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <ClayInput
          label="What do you need help with?"
          placeholder={
            category === 'Other'
              ? 'Enter your task title (required for Other)'
              : 'e.g., Pick up groceries from nearby shop'
          }
          value={title}
          onChangeText={(val) => {
            setTitle(val);
            setCustomTitleEdited(val.trim().length > 0 && val !== (CATEGORY_DEFAULT_TITLES[category] ?? ''));
          }}
        />

        <Text style={styles.label}>Category</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          {CATEGORY_ITEMS.map((cat) => {
            const selected = category === cat.name;
            return (
              <Pressable
                key={cat.name}
                onPress={() => handleSelectCategory(cat.name)}
                style={[
                  styles.catTile,
                  clayShadow(selected ? 5 : 2),
                  selected && styles.catTileSelected,
                ]}
              >
                <Image
                  source={cat.image}
                  style={styles.catTileImg}
                  resizeMode="cover"
                />
                <Text
                  style={[
                    styles.catTileText,
                    selected && styles.catTileTextSelected,
                  ]}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ClayInput
          label={`Amount you will pay (${CURRENCY_SYMBOL}100 – ${CURRENCY_SYMBOL}10,000)`}
          placeholder="e.g., 250"
          keyboardType="number-pad"
          maxLength={5}
          value={budget}
          onChangeText={(v) => setBudget(v.replace(/[^0-9]/g, '').slice(0, 5))}
        />

        <ClayButton
          title={locating ? 'Detecting GPS...' : 'Use Current GPS Location'}
          icon="location-outline"
          variant="soft"
          loading={locating}
          onPress={handleDetectGps}
          style={{ marginBottom: 8 }}
        />
        {gpsNotice ? (
          <Text style={styles.gpsNotice}>{gpsNotice}</Text>
        ) : null}

        <ClayInput
          label="Area / Neighbourhood"
          placeholder="e.g., Indiranagar"
          value={locationName}
          onChangeText={setLocationName}
        />

        <ClayInput
          label="Full Address (House / Flat / Street)"
          placeholder="e.g., House 24, 12th Main Road"
          value={address}
          onChangeText={setAddress}
        />

        <ClayInput
          label="Landmark (optional)"
          placeholder="e.g., Near Metro Station or Park Gate"
          value={landmark}
          onChangeText={setLandmark}
        />

        <Text style={styles.label}>When should this be done? (Date & Time)</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 8 }}
        >
          {TIMING_OPTIONS.map((opt) => (
            <View key={opt.id} style={{ marginRight: 8 }}>
              <ClayPill
                label={opt.label}
                selected={timingOption === opt.id}
                onPress={() => setTimingOption(opt.id)}
              />
            </View>
          ))}
        </ScrollView>

        <Pressable
          onPress={() =>
            setTimingOption((prev) => (prev === 'custom' ? '2h' : 'custom'))
          }
          style={styles.schedulePreview}
        >
          <Ionicons name="calendar-outline" size={16} color={CLAY.primaryLip} />
          <Text style={styles.schedulePreviewText}>{scheduledLabel}</Text>
          <Text style={styles.scheduleEditLink}>
            {timingOption === 'custom' ? 'Done' : 'Change'}
          </Text>
        </Pressable>

        {timingOption === 'custom' ? (
          <View style={styles.customPickerBox}>
            <Text style={styles.subLabel}>Select Date</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 8 }}
            >
              {dayChoices.map((d) => (
                <View key={d.offset} style={{ marginRight: 8 }}>
                  <ClayPill
                    label={d.label}
                    selected={dayOffset === d.offset}
                    onPress={() => setDayOffset(d.offset)}
                  />
                </View>
              ))}
            </ScrollView>

            <Text style={styles.subLabel}>Select Time</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 10 }}
            >
              {QUICK_HOURS.map((q) => {
                const mins = q.hour * 60 + q.min;
                return (
                  <View key={q.label} style={{ marginRight: 8 }}>
                    <ClayPill
                      label={q.label}
                      selected={customMinutesOfDay === mins}
                      onPress={() => setCustomMinutesOfDay(mins)}
                    />
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.stepperRow}>
              <Pressable
                onPress={() =>
                  setCustomMinutesOfDay((m) => Math.max(0, m - 15))
                }
                style={[styles.stepBtn, clayShadow(2)]}
              >
                <Text style={styles.stepBtnText}>- 15 min</Text>
              </Pressable>
              <Text style={styles.stepperTime}>
                {scheduledDate
                  ? scheduledDate.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : ''}
              </Text>
              <Pressable
                onPress={() =>
                  setCustomMinutesOfDay((m) => Math.min(1425, m + 15))
                }
                style={[styles.stepBtn, clayShadow(2)]}
              >
                <Text style={styles.stepBtnText}>+ 15 min</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <ClayInput
          label="Details & Timing"
          placeholder="Explain clearly what needs to be done and what time..."
          multiline
          value={description}
          onChangeText={setDescription}
        />

        <ClayButton
          title="Post Task"
          icon="send-outline"
          loading={loading}
          onPress={handleSubmit}
          style={{ marginTop: 6 }}
        />
      </ClayCard>

      <AboutHelpCircleModal
        visible={showMore}
        onClose={() => setShowMore(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: CLAY.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  bannerCard: {
    marginBottom: 14,
    padding: 12,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bannerThumb: {
    width: 80,
    height: 80,
    borderRadius: 20,
    marginRight: 12,
  },
  bannerBody: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: CLAY.primaryLip,
    marginBottom: 3,
  },
  bannerText: {
    fontSize: 12.5,
    lineHeight: 17,
    color: CLAY.text,
  },
  readMoreLink: {
    marginTop: 5,
    fontSize: 12.5,
    fontWeight: '800',
    color: CLAY.primaryLip,
    textDecorationLine: 'underline',
  },
  gpsNotice: {
    fontSize: 12,
    fontWeight: '700',
    color: CLAY.primaryLip,
    marginBottom: 10,
    marginLeft: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: CLAY.text,
    marginBottom: 8,
    marginLeft: 4,
  },
  schedulePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F5EE',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  schedulePreviewText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    fontWeight: '800',
    color: CLAY.primaryLip,
  },
  scheduleEditLink: {
    fontSize: 12,
    fontWeight: '800',
    color: CLAY.primary,
    textDecorationLine: 'underline',
  },
  customPickerBox: {
    backgroundColor: CLAY.recessed,
    borderRadius: 18,
    padding: 12,
    marginBottom: 14,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: CLAY.textMuted,
    marginBottom: 6,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepBtn: {
    backgroundColor: CLAY.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  stepBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: CLAY.text,
  },
  stepperTime: {
    fontSize: 15,
    fontWeight: '900',
    color: CLAY.primaryLip,
  },
  catRow: {
    paddingBottom: 14,
  },
  catTile: {
    width: 82,
    alignItems: 'center',
    backgroundColor: CLAY.surfaceSoft,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 6,
    marginRight: 10,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderBottomWidth: 3.5,
    borderRightWidth: 2,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderBottomColor: CLAY.bevelBottom,
    borderRightColor: CLAY.bevelRight,
  },
  catTileSelected: {
    backgroundColor: CLAY.primary,
    borderTopColor: CLAY.primaryLight,
    borderLeftColor: CLAY.primaryLight,
    borderBottomColor: CLAY.primaryLip,
    borderRightColor: CLAY.primaryLip,
  },
  catTileImg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    marginBottom: 5,
  },
  catTileText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: CLAY.text,
    textAlign: 'center',
  },
  catTileTextSelected: {
    color: '#FFFFFF',
  },
  errorBox: {
    backgroundColor: CLAY.coralSoft,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    color: CLAY.coralText,
    fontSize: 13,
    fontWeight: '700',
  },
});
