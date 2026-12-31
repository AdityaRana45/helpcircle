import * as Location from 'expo-location';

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

    let pos = null;
    try {
      pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Low,
      });
    } catch {
      pos = await Location.getLastKnownPositionAsync();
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
        const places = await Location.reverseGeocodeAsync(coords);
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
