import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AboutHelpCircleModal from '../components/AboutHelpCircleModal';
import {
  ClayButton,
  ClayCard,
  ClayInput,
} from '../components/ClayUI';
import { CURRENCY_SYMBOL } from '../config/api';
import { CATEGORY_ITEMS } from '../config/categories';
import { api } from '../services/apiClient';
import { CLAY, clayShadow } from '../theme/clay';
import { getCurrentLocation } from '../utils/location';

export default function PostTaskScreen({ user, onPosted }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Delivery');
  const [budget, setBudget] = useState('');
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

  async function handleSubmit() {
    setError('');
    const numBudget = Number(budget);
    if (
      !title.trim() ||
      !description.trim() ||
      !locationName.trim() ||
      !address.trim() ||
      !numBudget ||
      numBudget <= 0
    ) {
      setError('Please fill task name, amount, area, full address, and details.');
      return;
    }

    setLoading(true);
    try {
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
        payment_note: 'Direct cash / UPI payment after work is done',
      });
      setTitle('');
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
          placeholder="e.g., Pick up groceries from nearby shop"
          value={title}
          onChangeText={setTitle}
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
                onPress={() => setCategory(cat.name)}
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
          label={`Amount you will pay (${CURRENCY_SYMBOL})`}
          placeholder="e.g., 200"
          keyboardType="numeric"
          value={budget}
          onChangeText={setBudget}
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
