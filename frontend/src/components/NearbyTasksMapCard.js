import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CURRENCY_SYMBOL } from '../config/api';
import { CLAY, clayShadow } from '../theme/clay';
import { ClayButton, ClayCard } from './ClayUI';

function buildLeafletHtml({ pins, userCoords, interactive }) {
  const safePins = JSON.stringify(pins);
  const safeUser = JSON.stringify(userCoords || null);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map {
    margin: 0; padding: 0; width: 100%; height: 100%;
    background: #DCEEE7; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  .hc-pin {
    background: #10A37F;
    color: #FFFFFF;
    font-weight: 800;
    font-size: 11px;
    padding: 4px 8px;
    border-radius: 999px;
    border: 2px solid #FFFFFF;
    box-shadow: 0 3px 8px rgba(11, 122, 95, 0.35);
    white-space: nowrap;
    text-align: center;
  }
  .hc-user {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #2563EB;
    border: 3px solid #FFFFFF;
    box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.22);
  }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function() {
  var pins = ${safePins};
  var userCoords = ${safeUser};
  var interactive = ${interactive ? 'true' : 'false'};
  var fallbackLat = userCoords ? userCoords.latitude : (pins.length ? pins[0].lat : 12.9716);
  var fallbackLng = userCoords ? userCoords.longitude : (pins.length ? pins[0].lng : 77.5946);

  var map = L.map('map', {
    zoomControl: interactive,
    attributionControl: false,
    dragging: interactive,
    touchZoom: interactive,
    scrollWheelZoom: interactive,
    doubleClickZoom: interactive,
    boxZoom: false
  }).setView([fallbackLat, fallbackLng], 13);

  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19
  }).addTo(map);

  var bounds = [];

  if (userCoords) {
    bounds.push([userCoords.latitude, userCoords.longitude]);
    L.marker([userCoords.latitude, userCoords.longitude], {
      icon: L.divIcon({
        className: '',
        html: '<div class="hc-user"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      })
    }).addTo(map);
  }

  pins.forEach(function(p) {
    bounds.push([p.lat, p.lng]);
    var marker = L.marker([p.lat, p.lng], {
      icon: L.divIcon({
        className: '',
        html: '<div class="hc-pin">' + p.priceLabel + '</div>',
        iconSize: [54, 26],
        iconAnchor: [27, 13]
      })
    }).addTo(map);

    if (interactive) {
      marker.on('click', function() {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'selectTask', id: p.id }));
        } else if (window.parent) {
          window.parent.postMessage({ type: 'selectTask', id: p.id }, '*');
        }
      });
    }
  });

  if (bounds.length > 1) {
    map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
  } else if (bounds.length === 1) {
    map.setView(bounds[0], 14);
  }
})();
</script>
</body>
</html>`;
}

function MapSurface({ html, onSelectTask, style }) {
  if (Platform.OS === 'web') {
    return (
      <View style={style}>
        <iframe
          srcDoc={html}
          style={{ width: '100%', height: '100%', border: 'none' }}
          title="HelpCircle Map"
        />
      </View>
    );
  }

  return (
    <WebView
      source={{ html, baseUrl: 'https://helpcircle-api.onrender.com' }}
      style={style}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      scrollEnabled={false}
      onMessage={(event) => {
        try {
          const msg = JSON.parse(event.nativeEvent.data);
          if (msg?.type === 'selectTask' && msg.id && onSelectTask) {
            onSelectTask(msg.id);
          }
        } catch {
          // ignore non-JSON messages
        }
      }}
    />
  );
}

export default function NearbyTasksMapCard({
  tasks = [],
  coords = null,
  subtitle = 'nearby',
  onOpenTask,
}) {
  const insets = useSafeAreaInsets();
  const [fullMapOpen, setFullMapOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  const mappableTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.latitude !== null &&
          t.latitude !== undefined &&
          t.longitude !== null &&
          t.longitude !== undefined
      ),
    [tasks]
  );

  const pinsKey = mappableTasks
    .map(
      (t) =>
        `${t.id}:${Number(t.latitude).toFixed(4)}:${Number(t.longitude).toFixed(4)}:${Math.round(Number(t.agreed_amount ?? t.budget ?? 0))}`
    )
    .join('|');

  const pins = useMemo(
    () =>
      mappableTasks.map((t) => ({
        id: t.id,
        lat: Number(t.latitude),
        lng: Number(t.longitude),
        priceLabel: `${CURRENCY_SYMBOL}${Math.round(
          Number(t.agreed_amount ?? t.budget ?? 0)
        )}`,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pinsKey]
  );

  const coordsKey = coords
    ? `${coords.latitude.toFixed(4)},${coords.longitude.toFixed(4)}`
    : '';

  const miniHtml = useMemo(
    () => buildLeafletHtml({ pins, userCoords: coords, interactive: false }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pinsKey, coordsKey]
  );

  const fullHtml = useMemo(
    () =>
      fullMapOpen
        ? buildLeafletHtml({ pins, userCoords: coords, interactive: true })
        : '',
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fullMapOpen, pinsKey, coordsKey]
  );

  const selectedTask = useMemo(
    () => mappableTasks.find((t) => t.id === selectedTaskId) || mappableTasks[0],
    [mappableTasks, selectedTaskId]
  );

  if (mappableTasks.length === 0 && !coords) {
    return null;
  }

  return (
    <>
      <Pressable
        onPress={() => setFullMapOpen(true)}
        style={[styles.card, clayShadow(6)]}
      >
        <View pointerEvents="none" style={{ flex: 1 }}>
          <MapSurface html={miniHtml} style={styles.miniWebView} />
        </View>

        <View pointerEvents="none" style={styles.topBadge}>
          <Text style={styles.topCount}>
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} available
          </Text>
          <Text style={styles.topSub}>{subtitle}</Text>
        </View>

        <View style={[styles.viewMapPill, clayShadow(4)]}>
          <Ionicons name="map-outline" size={14} color={CLAY.text} />
          <Text style={styles.viewMapText}>View Map</Text>
        </View>
      </Pressable>

      <Modal
        visible={fullMapOpen}
        animationType="slide"
        onRequestClose={() => setFullMapOpen(false)}
      >
        <View style={styles.modalWrap}>
          <View
            style={[
              styles.modalHeader,
              clayShadow(5),
              { paddingTop: Math.max(insets.top, 16) + 10 },
            ]}
          >
            <View>
              <Text style={styles.modalTitle}>Nearby Tasks Map</Text>
              <Text style={styles.modalSub}>
                {mappableTasks.length} pinned{' '}
                {mappableTasks.length === 1 ? 'task' : 'tasks'} • Tap a pin to
                preview
              </Text>
            </View>
            <Pressable
              onPress={() => setFullMapOpen(false)}
              style={[styles.closeBtn, clayShadow(4)]}
            >
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </Pressable>
          </View>

          <View style={styles.fullMapContainer}>
            {fullMapOpen ? (
              <MapSurface
                html={fullHtml}
                style={styles.fullWebView}
                onSelectTask={(id) => setSelectedTaskId(id)}
              />
            ) : null}

            {selectedTask ? (
              <View
                style={[
                  styles.previewOverlay,
                  { bottom: Math.max(insets.bottom, 12) + 12 },
                ]}
              >
                <ClayCard style={styles.previewCard}>
                  <View style={styles.previewRow}>
                    <View style={{ flex: 1, marginRight: 10 }}>
                      <Text style={styles.previewCat}>
                        {selectedTask.category} • {selectedTask.location_name}
                        {selectedTask.distance_km != null
                          ? ` (${selectedTask.distance_km.toFixed(1)} km)`
                          : ''}
                      </Text>
                      <Text style={styles.previewTitle} numberOfLines={1}>
                        {selectedTask.title}
                      </Text>
                    </View>
                    <Text style={styles.previewPrice}>
                      {CURRENCY_SYMBOL}
                      {Number(
                        selectedTask.agreed_amount ?? selectedTask.budget
                      ).toFixed(0)}
                    </Text>
                  </View>
                  <ClayButton
                    title="Open Task Details"
                    onPress={() => {
                      setFullMapOpen(false);
                      onOpenTask?.(selectedTask.id);
                    }}
                    style={{ marginTop: 10, paddingVertical: 11 }}
                  />
                </ClayCard>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 136,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#DCEEE7',
    marginBottom: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  miniWebView: {
    flex: 1,
    backgroundColor: '#DCEEE7',
  },
  topBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(249, 252, 251, 0.92)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 14,
  },
  topCount: {
    fontSize: 13,
    fontWeight: '900',
    color: CLAY.text,
  },
  topSub: {
    fontSize: 11,
    fontWeight: '700',
    color: CLAY.textMuted,
  },
  viewMapPill: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  viewMapText: {
    marginLeft: 5,
    fontSize: 12,
    fontWeight: '800',
    color: CLAY.text,
  },
  modalWrap: {
    flex: 1,
    backgroundColor: CLAY.bg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: CLAY.surface,
    paddingTop: Platform.OS === 'android' ? 40 : 52,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: CLAY.text,
  },
  modalSub: {
    fontSize: 12,
    fontWeight: '600',
    color: CLAY.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  fullMapContainer: {
    flex: 1,
    position: 'relative',
  },
  fullWebView: {
    flex: 1,
    backgroundColor: '#DCEEE7',
  },
  previewOverlay: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 24,
  },
  previewCard: {
    padding: 14,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewCat: {
    fontSize: 11.5,
    fontWeight: '800',
    color: CLAY.primaryLip,
    marginBottom: 2,
  },
  previewTitle: {
    fontSize: 15.5,
    fontWeight: '900',
    color: CLAY.text,
  },
  previewPrice: {
    fontSize: 20,
    fontWeight: '900',
    color: CLAY.primaryLip,
  },
});
