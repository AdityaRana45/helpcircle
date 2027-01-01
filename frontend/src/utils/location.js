import * as Location from 'expo-location';

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Location request timed out')), ms)
    ),
  ]);
}

export async function getCurrentLocation({ withAddress = false } = {}) {
  try {
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      return {
        granted: false,
        error: 'Device Location/GPS is turned off. Please enable Location.',
      };
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        granted: false,
        error: 'Location permission not granted. Showing all tasks instead.',
      };
    }

    // Check recent cached GPS first (<50ms) so filters & autofill feel instant
    let pos = await Location.getLastKnownPositionAsync({
      maxAge: 180000,
      requiredAccuracy: 1000,
    }).catch(() => null);

    if (!pos?.coords) {
      try {
        pos = await withTimeout(
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          }),
          6500
        );
      } catch {
        pos = await Location.getLastKnownPositionAsync().catch(() => null);
      }
    }

    if (!pos?.coords) {
      return {
        granted: false,
        error:
          'No GPS fix yet. On Emulator, click ⋮ → Location → Save Point, then try again.',
      };
    }

    const coords = {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    };

    let area = '';
    let street = '';
    if (withAddress) {
      try {
        const places = await withTimeout(
          Location.reverseGeocodeAsync(coords),
          4000
        );
        if (places && places.length > 0) {
          const p = places[0];
          area = p.district || p.subregion || p.city || '';
          street = [p.name, p.street].filter(Boolean).join(', ');
        }
      } catch {
        // Reverse geocoding is optional; coordinates alone still work.
      }
    }

    return {
      granted: true,
      latitude: coords.latitude,
      longitude: coords.longitude,
      area,
      street,
    };
  } catch (e) {
    return {
      granted: false,
      error: e?.message || 'Could not read GPS location on this device.',
    };
  }
}
