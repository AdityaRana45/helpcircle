import * as Notifications from 'expo-notifications';
import { Platform, Vibration } from 'react-native';

let initialized = false;

if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // ignore if native module unavailable
  }
}

export async function initNotifications() {
  if (Platform.OS === 'web' || initialized) return;
  initialized = true;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('helpcircle-alerts', {
        name: 'Messages & Task Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 180, 90, 180],
        lightColor: '#10A37F',
        sound: 'default',
        enableVibrate: true,
      });
    }

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      await Notifications.requestPermissionsAsync();
    }
  } catch {
    // Keep app smooth even if user declines or Expo Go limits notifications
  }
}

function playWebChime() {
  try {
    const AudioCtx =
      typeof window !== 'undefined' &&
      (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.08, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.24);
    });
  } catch {
    // Ignore autoplay restriction before user interaction
  }
}

export async function triggerLocalAlert({ title, body, data = {} }) {
  if (Platform.OS === 'web') {
    playWebChime();
    return;
  }

  try {
    Vibration.vibrate([0, 140, 80, 140]);
  } catch {
    // ignore
  }

  try {
    await initNotifications();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: title || 'HelpCircle',
        body: body || '',
        sound: 'default',
        data,
        ...(Platform.OS === 'android'
          ? { channelId: 'helpcircle-alerts' }
          : {}),
      },
      trigger: null,
    });
  } catch {
    // Local vibration already ran even if permission wasn't granted
  }
}
