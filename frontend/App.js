import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  Image,
  Modal,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { ClayButton, ClayCard, MintBackdropDecor } from './src/components/ClayUI';
import TaskCheckInModal from './src/components/TaskCheckInModal';
import ActivityScreen from './src/screens/ActivityScreen';
import AuthScreen from './src/screens/AuthScreen';
import ChatScreen from './src/screens/ChatScreen';
import FindTasksScreen from './src/screens/FindTasksScreen';
import MessagesScreen from './src/screens/MessagesScreen';
import PostTaskScreen from './src/screens/PostTaskScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import TaskDetailScreen from './src/screens/TaskDetailScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import { api, setApiToken, setBlockedHandler } from './src/services/apiClient';
import { CLAY, clayShadow } from './src/theme/clay';
import { initNotifications, triggerLocalAlert } from './src/utils/notifications';

const TOKEN_KEY = 'helpcircle_token';
const USER_KEY = 'helpcircle_user';
const SNOOZE_KEY = 'helpcircle_due_snooze';

const CUSTOMER_TABS = [
  {
    id: 'post',
    label: 'Post Task',
    title: 'Post a Task',
    icon: 'add-circle',
    activeIcon: 'add-circle',
    tint: '#10A37F',
    bg: '#E0F5EE',
  },
  {
    id: 'myTasks',
    label: 'My Tasks',
    title: 'My Posted Tasks',
    icon: 'briefcase',
    activeIcon: 'briefcase',
    tint: '#0F766E',
    bg: '#DCEFE8',
  },
  {
    id: 'messages',
    label: 'Messages',
    title: 'Messages',
    icon: 'chatbubbles',
    activeIcon: 'chatbubbles',
    tint: '#0B7A5F',
    bg: '#E0F5EE',
  },
  {
    id: 'profile',
    label: 'Profile',
    title: 'My Profile',
    icon: 'person-circle',
    activeIcon: 'person-circle',
    tint: '#164E42',
    bg: '#E4EFEA',
  },
];

const HELPER_TABS = [
  {
    id: 'find',
    label: 'Find Tasks',
    title: 'Find Tasks',
    icon: 'compass',
    activeIcon: 'compass',
    tint: '#10A37F',
    bg: '#E0F5EE',
  },
  {
    id: 'myRequests',
    label: 'My Requests',
    title: 'My Help Requests',
    icon: 'hand-left',
    activeIcon: 'hand-left',
    tint: '#0F766E',
    bg: '#DCEFE8',
  },
  {
    id: 'messages',
    label: 'Messages',
    title: 'Messages',
    icon: 'chatbubbles',
    activeIcon: 'chatbubbles',
    tint: '#0B7A5F',
    bg: '#E0F5EE',
  },
  {
    id: 'profile',
    label: 'Profile',
    title: 'My Profile',
    icon: 'person-circle',
    activeIcon: 'person-circle',
    tint: '#164E42',
    bg: '#E4EFEA',
  },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <HelpCircleApp />
    </SafeAreaProvider>
  );
}

function HelpCircleApp() {
  const insets = useSafeAreaInsets();
  const topInset =
    insets.top > 0
      ? insets.top
      : Platform.OS === 'android'
        ? RNStatusBar.currentHeight || 28
        : 0;
  const bottomInset =
    insets.bottom > 0 ? insets.bottom : Platform.OS === 'android' ? 12 : 0;
  const rootStyle = [
    styles.root,
    { paddingTop: topInset, paddingBottom: bottomInset },
  ];

  const [booting, setBooting] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  const splashScale = useRef(new Animated.Value(0.86)).current;
  const splashOpacity = useRef(new Animated.Value(0)).current;
  const [user, setUser] = useState(null);
  const [authRoute, setAuthRoute] = useState('welcome'); // 'welcome' | 'login' | 'register'
  const [roleMode, setRoleMode] = useState('customer'); // 'customer' | 'helper'
  const [activeTab, setActiveTab] = useState('post');
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [chatTask, setChatTask] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [inboxConversations, setInboxConversations] = useState(null);
  const [msgBanner, setMsgBanner] = useState(null);
  const [dueTask, setDueTask] = useState(null);
  const [pendingMode, setPendingMode] = useState(null);
  const lastNotifiedMsgIdRef = useRef(0);
  const inboxInitializedRef = useRef(false);
  const knownOffersRef = useRef({});
  const offersInitializedRef = useRef(false);
  const offerRemindRef = useRef({ key: null, count: 0, lastAt: 0, dismissed: false });
  const msgRemindRef = useRef({ key: null, count: 0, lastAt: 0, dismissed: false });
  const bannerTimerRef = useRef(null);
  const chatTaskRef = useRef(null);
  chatTaskRef.current = chatTask;
  const selectedTaskIdRef = useRef(null);
  selectedTaskIdRef.current = selectedTaskId;
  const dueTaskRef = useRef(null);
  dueTaskRef.current = dueTask;

  function tryClaimRepeatAlert(remindRef, key) {
    const now = Date.now();
    const state = remindRef.current;
    if (state.key !== key) {
      remindRef.current = { key, count: 1, lastAt: now, dismissed: false };
      return true;
    }
    if (state.dismissed || state.count >= 3 || now - state.lastAt < 25000) {
      return false;
    }
    state.count += 1;
    state.lastAt = now;
    return true;
  }

  const showTopBanner = useCallback((alertObj) => {
    setMsgBanner(alertObj);
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => {
      setMsgBanner(null);
    }, 4500);
  }, []);

  const checkCustomerActivity = useCallback(async () => {
    if (!user || AppState.currentState !== 'active') return;
    try {
      const [tasksRes, rawSnooze] = await Promise.all([
        api.fetchTasks({ mine: 'customer' }),
        AsyncStorage.getItem(SNOOZE_KEY),
      ]);
      const list = tasksRes.tasks || [];

      let openOfferSum = 0;
      let newestOfferAlert = null;
      const nextMap = {};

      list.forEach((t) => {
        if (t.status === 'open') {
          const count = Number(t.pending_offers_count ?? t.offers_count ?? 0);
          openOfferSum += count;
          nextMap[t.id] = count;
          if (count > 0 && selectedTaskIdRef.current !== t.id) {
            const prev = Number(knownOffersRef.current[t.id] || 0);
            const isBrandNew = offersInitializedRef.current && count > prev;
            const alertKey = `${t.id}:${count}`;
            if (isBrandNew || tryClaimRepeatAlert(offerRemindRef, alertKey)) {
              if (isBrandNew) {
                offerRemindRef.current = {
                  key: alertKey,
                  count: 1,
                  lastAt: Date.now(),
                  dismissed: false,
                };
              }
              newestOfferAlert = {
                type: 'offer',
                task: t,
                title: isBrandNew
                  ? `New Help Request • ${t.title}`
                  : `Help Request Waiting • ${t.title}`,
                preview: `${count} helper request${count === 1 ? '' : 's'} — tap to view & accept`,
              };
            }
          }
        }
      });

      if (openOfferSum === 0) {
        offerRemindRef.current = { key: null, count: 0, lastAt: 0, dismissed: false };
      }

      knownOffersRef.current = nextMap;
      offersInitializedRef.current = true;
      setPendingRequestsCount(openOfferSum);

      if (newestOfferAlert) {
        showTopBanner(newestOfferAlert);
        triggerLocalAlert({
          title: 'New Help Request!',
          body: `${newestOfferAlert.task.title} (${newestOfferAlert.task.offers_count} request${newestOfferAlert.task.offers_count === 1 ? '' : 's'})`,
          data: { taskId: newestOfferAlert.task.id, type: 'offer' },
        });
      }

      if (dueTaskRef.current) {
        const currentDue = list.find((t) => t.id === dueTaskRef.current.id);
        if (!currentDue || currentDue.status !== 'assigned') {
          setDueTask(null);
        }
      }

      if (dueTaskRef.current || chatTaskRef.current) return;

      const snoozeMap = rawSnooze ? JSON.parse(rawSnooze) : {};
      const now = Date.now();
      const candidate = list.find((t) => {
        if (t.status !== 'assigned' || !t.scheduled_for) return false;
        const dueMs = new Date(t.scheduled_for).getTime();
        if (Number.isNaN(dueMs) || dueMs > now) return false;
        const snoozeUntil = Number(snoozeMap[String(t.id)] || 0);
        return now >= snoozeUntil;
      });
      if (candidate) {
        setDueTask(candidate);
        triggerLocalAlert({
          title: 'Task Check-in',
          body: `Is "${candidate.title}" done yet?`,
          data: { taskId: candidate.id, type: 'checkin' },
        });
      }
    } catch {
      // silent background check
    }
  }, [user, showTopBanner]);

  async function handleSnoozeDueTask(task) {
    setDueTask(null);
    if (!task?.id) return;
    try {
      const raw = await AsyncStorage.getItem(SNOOZE_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[String(task.id)] = Date.now() + 30 * 60 * 1000;
      await AsyncStorage.setItem(SNOOZE_KEY, JSON.stringify(map));
    } catch {
      // ignore storage errors
    }
  }

  const syncInboxResponse = useCallback(
    (res) => {
      if (!res) return;
      setUnreadCount(Number(res.total_unread || 0));
      const convs = res.conversations || [];
      setInboxConversations(convs);

      let highestMsgId = lastNotifiedMsgIdRef.current;
      let newestAlert = null;

      convs.forEach((item) => {
        const latest = item.latest_message;
        if (!latest?.id) return;
        if (latest.id > highestMsgId) {
          highestMsgId = latest.id;
        }
        if (
          Number(item.unread_count || 0) > 0 &&
          latest.sender_id !== user?.id &&
          chatTaskRef.current?.id !== item.task?.id
        ) {
          const isBrandNew =
            inboxInitializedRef.current && latest.id > lastNotifiedMsgIdRef.current;
          const msgKey = String(latest.id);
          if (isBrandNew || tryClaimRepeatAlert(msgRemindRef, msgKey)) {
            if (isBrandNew) {
              msgRemindRef.current = {
                key: msgKey,
                count: 1,
                lastAt: Date.now(),
                dismissed: false,
              };
            }
            if (!newestAlert || latest.id > newestAlert.msgId) {
              newestAlert = {
                msgId: latest.id,
                task: item.task,
                senderName: latest.sender_name || 'New Message',
                preview: latest.body,
              };
            }
          }
        }
      });

      if (Number(res.total_unread || 0) === 0) {
        msgRemindRef.current = { key: null, count: 0, lastAt: 0, dismissed: false };
      }

      lastNotifiedMsgIdRef.current = highestMsgId;
      inboxInitializedRef.current = true;

      if (newestAlert) {
        showTopBanner({
          type: 'message',
          task: newestAlert.task,
          title: `${newestAlert.senderName} • ${newestAlert.task?.title || 'Task Chat'}`,
          preview: newestAlert.preview,
        });
        triggerLocalAlert({
          title: `Message from ${newestAlert.senderName}`,
          body: `${newestAlert.task?.title || 'Task Chat'}: ${newestAlert.preview}`,
          data: { taskId: newestAlert.task?.id, type: 'message' },
        });
      }
    },
    [user?.id, showTopBanner]
  );

  const pollInbox = useCallback(async () => {
    if (!user || AppState.currentState !== 'active') return;
    try {
      const res = await api.inbox();
      syncInboxResponse(res);
    } catch {
      // silent background check
    }
  }, [user, syncInboxResponse]);

  useEffect(() => {
    setBlockedHandler(() => {
      AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
      setApiToken(null);
      setUser(null);
      setSelectedTaskId(null);
      setChatTask(null);
      setDueTask(null);
      setAuthRoute('login');
    });

    // Wake Render backend immediately in the background as soon as the app opens
    api.warmUp();

    Animated.parallel([
      Animated.spring(splashScale, {
        toValue: 1,
        friction: 6,
        tension: 60,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(splashOpacity, {
        toValue: 1,
        duration: 380,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();

    const splashTimer = setTimeout(() => {
      setShowSplash(false);
    }, 1150);

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        api.warmUp();
      }
    });

    async function restore() {
      let showedCachedUser = false;
      try {
        const [savedToken, savedUser] = await Promise.all([
          AsyncStorage.getItem(TOKEN_KEY),
          AsyncStorage.getItem(USER_KEY),
        ]);
        if (savedToken) {
          setApiToken(savedToken);
          if (savedUser) {
            setUser(JSON.parse(savedUser));
            setBooting(false);
            showedCachedUser = true;
          }
          try {
            const meRes = await api.me();
            if (meRes.user) {
              setUser(meRes.user);
              await AsyncStorage.setItem(USER_KEY, JSON.stringify(meRes.user));
            }
          } catch (e) {
            if (e.status === 401) {
              await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
              setApiToken(null);
              setUser(null);
            }
          }
        }
      } finally {
        if (!showedCachedUser) {
          setBooting(false);
        }
      }
    }
    restore();

    return () => {
      clearTimeout(splashTimer);
      appStateSub.remove();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setPendingRequestsCount(0);
      setMsgBanner(null);
      inboxInitializedRef.current = false;
      lastNotifiedMsgIdRef.current = 0;
      offersInitializedRef.current = false;
      knownOffersRef.current = {};
      return;
    }
    initNotifications();
    pollInbox();
    checkCustomerActivity();
    const resumeSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        pollInbox();
        checkCustomerActivity();
      }
    });
    const timer = setInterval(pollInbox, 7000);
    const activityTimer = setInterval(checkCustomerActivity, 10000);
    return () => {
      resumeSub.remove();
      clearInterval(timer);
      clearInterval(activityTimer);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, [user, pollInbox, checkCustomerActivity]);

  function requestRoleSwitch(nextMode) {
    if (nextMode === roleMode) return;
    setPendingMode(nextMode);
  }

  function confirmRoleSwitch() {
    if (!pendingMode) return;
    const nextMode = pendingMode;
    setPendingMode(null);
    setRoleMode(nextMode);
    if (activeTab === 'messages' || activeTab === 'profile') {
      return;
    }
    if (nextMode === 'customer') {
      setActiveTab('post');
    } else {
      setActiveTab('find');
    }
  }

  async function handleAuthSuccess(token, nextUser) {
    await AsyncStorage.setItem(TOKEN_KEY, token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
    setRoleMode('customer');
    setActiveTab('post');
  }

  async function handleProfileUpdate(nextUser) {
    setUser(nextUser);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(nextUser));
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // ignore network error on logout
    }
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
    setApiToken(null);
    setUser(null);
    setSelectedTaskId(null);
    setChatTask(null);
    setDueTask(null);
    setAuthRoute('welcome');
  }

  if (booting || showSplash) {
    return (
      <View
        style={[
          styles.boot,
          { paddingTop: topInset, paddingBottom: bottomInset },
        ]}
      >
        <StatusBar style="dark" />
        <Animated.View
          style={[
            styles.splashCard,
            {
              opacity: splashOpacity,
              transform: [{ scale: splashScale }],
            },
          ]}
        >
          <View style={styles.splashHeroStage}>
            <MintBackdropDecor scale={0.86} />
            <View style={[styles.splashIconWrap, clayShadow(12)]}>
              <Image
                source={require('./assets/icon.png')}
                style={styles.splashIcon}
                resizeMode="cover"
              />
            </View>
          </View>
          <Text style={styles.splashTitle}>HelpCircle</Text>
          <Text style={styles.splashSubtitle}>
            Help Neighbours. Earn Together.
          </Text>
        </Animated.View>
        <ActivityIndicator
          size="small"
          color={CLAY.primary}
          style={styles.splashLoader}
        />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={rootStyle}>
        <StatusBar style="dark" />
        {authRoute === 'welcome' ? (
          <WelcomeScreen
            onCreateAccount={() => setAuthRoute('register')}
            onLogin={() => setAuthRoute('login')}
          />
        ) : (
          <AuthScreen
            initialMode={authRoute}
            onBack={() => setAuthRoute('welcome')}
            onSuccess={handleAuthSuccess}
          />
        )}
      </View>
    );
  }

  if (chatTask) {
    return (
      <View style={rootStyle}>
        <StatusBar style="dark" />
        <ChatScreen
          task={chatTask}
          currentUser={user}
          onBack={() => {
            setChatTask(null);
            pollInbox();
          }}
        />
      </View>
    );
  }

  if (selectedTaskId) {
    return (
      <View style={rootStyle}>
        <StatusBar style="dark" />
        <TaskDetailScreen
          taskId={selectedTaskId}
          onBack={() => {
            setSelectedTaskId(null);
            checkCustomerActivity();
          }}
          onOpenChat={(task) => {
            setMsgBanner(null);
            setChatTask(task);
          }}
        />
      </View>
    );
  }

  const tabs = roleMode === 'customer' ? CUSTOMER_TABS : HELPER_TABS;
  const currentTab = tabs.find((t) => t.id === activeTab) || tabs[0];

  return (
    <View style={rootStyle}>
      <StatusBar style="dark" />
      {msgBanner ? (
        <View style={[styles.msgPopupWrap, { top: topInset + 76 }]}>
          <Pressable
            onPress={() => {
              const targetTask = msgBanner.task;
              const alertType = msgBanner.type;
              if (alertType === 'offer') {
                offerRemindRef.current.dismissed = true;
              } else {
                msgRemindRef.current.dismissed = true;
              }
              setMsgBanner(null);
              if (!targetTask) return;
              if (alertType === 'offer') {
                setSelectedTaskId(targetTask.id);
              } else {
                setChatTask(targetTask);
              }
            }}
            style={[styles.msgPopupCard, clayShadow(10)]}
          >
            <View style={styles.msgPopupIcon}>
              <Ionicons
                name={
                  msgBanner.type === 'offer'
                    ? 'hand-left'
                    : 'chatbubble-ellipses'
                }
                size={18}
                color="#FFFFFF"
              />
            </View>
            <View style={{ flex: 1, marginHorizontal: 10 }}>
              <Text style={styles.msgPopupTitle} numberOfLines={1}>
                {msgBanner.title}
              </Text>
              <Text style={styles.msgPopupBody} numberOfLines={1}>
                {msgBanner.preview}
              </Text>
            </View>
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                if (msgBanner.type === 'offer') {
                  offerRemindRef.current.dismissed = true;
                } else {
                  msgRemindRef.current.dismissed = true;
                }
                setMsgBanner(null);
              }}
              style={styles.msgPopupClose}
            >
              <Ionicons name="close" size={14} color="#FFFFFF" />
            </Pressable>
          </Pressable>
        </View>
      ) : null}
      <View style={[styles.appHeader, clayShadow(5)]}>
        <View style={styles.headerTopRow}>
          <Text style={styles.appHeaderTitle}>{currentTab.title}</Text>

          <View style={styles.modeSwitch}>
            <Pressable
              onPress={() => requestRoleSwitch('customer')}
              style={[
                styles.modePill,
                roleMode === 'customer' && styles.modePillActive,
              ]}
            >
              <Text
                style={[
                  styles.modePillText,
                  roleMode === 'customer' && styles.modePillTextActive,
                ]}
              >
                Need Help
              </Text>
            </Pressable>
            <Pressable
              onPress={() => requestRoleSwitch('helper')}
              style={[
                styles.modePill,
                roleMode === 'helper' && styles.modePillActive,
              ]}
            >
              <Text
                style={[
                  styles.modePillText,
                  roleMode === 'helper' && styles.modePillTextActive,
                ]}
              >
                Help & Earn
              </Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.modeHint}>
          To post a task tap Need Help • To help & earn tap Help & Earn
        </Text>
      </View>

      <View style={styles.body}>
        {currentTab.id === 'post' ? (
          <PostTaskScreen
            user={user}
            onPosted={(task) => {
              setActiveTab('myTasks');
              if (task?.id) setSelectedTaskId(task.id);
            }}
          />
        ) : currentTab.id === 'myTasks' ? (
          <ActivityScreen
            mode="customer"
            onOpenTask={(id) => setSelectedTaskId(id)}
            onOpenChat={(task) => setChatTask(task)}
          />
        ) : currentTab.id === 'find' ? (
          <FindTasksScreen onOpenTask={(id) => setSelectedTaskId(id)} />
        ) : currentTab.id === 'myRequests' ? (
          <ActivityScreen
            mode="helper"
            onOpenTask={(id) => setSelectedTaskId(id)}
            onOpenChat={(task) => setChatTask(task)}
          />
        ) : currentTab.id === 'messages' ? (
          <MessagesScreen
            currentUser={user}
            externalConversations={inboxConversations}
            onOpenChat={(task) => {
              setMsgBanner(null);
              setChatTask(task);
            }}
            onInboxSynced={syncInboxResponse}
          />
        ) : (
          <ProfileScreen
            user={user}
            onUpdated={handleProfileUpdate}
            onLogout={handleLogout}
            onAccountDeleted={handleLogout}
          />
        )}
      </View>

      <View style={[styles.tabBar, clayShadow(12)]}>
        {tabs.map((tab) => {
          const active = tab.id === currentTab.id;
          const badge =
            tab.id === 'messages'
              ? unreadCount
              : tab.id === 'myTasks'
                ? pendingRequestsCount
                : 0;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={[
                styles.tabItem,
                active && [styles.tabItemActive, clayShadow(7)],
              ]}
            >
              <View style={styles.tabIconWrap}>
                <View
                  style={[
                    styles.tabIconBubble,
                    {
                      backgroundColor: active
                        ? 'rgba(255,255,255,0.22)'
                        : tab.bg || '#E6F4EE',
                    },
                  ]}
                >
                  <Ionicons
                    name={active ? tab.activeIcon : tab.icon}
                    size={17}
                    color={active ? '#FFFFFF' : tab.tint || CLAY.primary}
                  />
                </View>
                {badge > 0 ? (
                  <View style={styles.tabBadge}>
                    <Text style={styles.tabBadgeText}>
                      {badge > 9 ? '9+' : badge}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                numberOfLines={1}
                style={[styles.tabLabel, active && styles.tabLabelActive]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <TaskCheckInModal
        task={dueTask}
        onSnooze={handleSnoozeDueTask}
        onDoneAndClosed={() => {
          setDueTask(null);
          pollInbox();
        }}
      />

      <Modal
        visible={Boolean(pendingMode)}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingMode(null)}
      >
        <View style={styles.modeModalBackdrop}>
          <ClayCard style={[styles.modeModalCard, clayShadow(12)]}>
            <View style={[styles.modeModalArtWrap, clayShadow(6)]}>
              <Image
                source={
                  pendingMode === 'helper'
                    ? require('./assets/help-and-earn.jpg')
                    : require('./assets/welcome-hero.jpg')
                }
                style={styles.modeModalArt}
                resizeMode="cover"
              />
            </View>
            <Text style={styles.modeModalTitle}>
              {pendingMode === 'helper'
                ? 'Switch to Help & Earn?'
                : 'Switch to Need Help?'}
            </Text>
            <Text style={styles.modeModalText}>
              {pendingMode === 'helper'
                ? 'You are switching to Help & Earn mode. Find nearby tasks, send help requests, and earn money.'
                : 'You are switching to Need Help mode. Post a task and get help from neighbours nearby.'}
            </Text>
            <ClayButton
              title="OK, Switch"
              onPress={confirmRoleSwitch}
              style={{ width: '100%', marginBottom: 8 }}
            />
            <ClayButton
              title="Cancel"
              variant="secondary"
              onPress={() => setPendingMode(null)}
              style={{ width: '100%' }}
            />
          </ClayCard>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: CLAY.bg,
  },
  boot: {
    flex: 1,
    backgroundColor: CLAY.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  splashCard: {
    alignItems: 'center',
  },
  splashHeroStage: {
    width: 260,
    height: 184,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  splashIconWrap: {
    width: 118,
    height: 118,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    backgroundColor: '#1EAA87',
  },
  splashIcon: {
    width: '100%',
    height: '100%',
  },
  splashTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: CLAY.text,
    letterSpacing: -0.6,
  },
  splashSubtitle: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '700',
    color: CLAY.textMuted,
  },
  splashLoader: {
    position: 'absolute',
    bottom: 48,
  },
  appHeader: {
    backgroundColor: CLAY.surface,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderBottomWidth: 4,
    borderBottomColor: CLAY.bevelBottom,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appHeaderTitle: {
    fontSize: 17.5,
    fontWeight: '900',
    color: CLAY.text,
    marginRight: 8,
    flexShrink: 1,
  },
  modeHint: {
    marginTop: 6,
    fontSize: 11.5,
    fontWeight: '600',
    color: CLAY.textMuted,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: CLAY.recessed,
    borderRadius: 999,
    padding: 3,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderBottomWidth: 1.5,
    borderRightWidth: 1.5,
    borderTopColor: '#C2D6CE',
    borderLeftColor: '#C2D6CE',
    borderBottomColor: '#FFFFFF',
    borderRightColor: '#FFFFFF',
  },
  modePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  modePillActive: {
    backgroundColor: CLAY.primary,
  },
  modePillText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: CLAY.textMuted,
  },
  modePillTextActive: {
    color: '#FFFFFF',
  },
  body: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: CLAY.surface,
    marginHorizontal: 12,
    marginBottom: 10,
    padding: 6,
    borderRadius: 28,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderBottomWidth: 5,
    borderRightWidth: 3.5,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderBottomColor: CLAY.bevelBottom,
    borderRightColor: CLAY.bevelRight,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 2,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  tabIconBubble: {
    width: 30,
    height: 28,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  tabBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  tabItemActive: {
    backgroundColor: CLAY.primary,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderBottomWidth: 4,
    borderRightWidth: 2,
    borderTopColor: CLAY.primaryLight,
    borderLeftColor: CLAY.primaryLight,
    borderBottomColor: CLAY.primaryLip,
    borderRightColor: CLAY.primaryLip,
    transform: [{ translateY: -2 }],
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: CLAY.textMuted,
  },
  tabLabelActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  msgPopupWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 100,
  },
  msgPopupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: '#D6EFE5',
  },
  msgPopupIcon: {
    width: 36,
    height: 36,
    borderRadius: 14,
    backgroundColor: CLAY.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  msgPopupTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: CLAY.text,
  },
  msgPopupBody: {
    fontSize: 12.5,
    fontWeight: '600',
    color: CLAY.textMuted,
    marginTop: 1,
  },
  msgPopupClose: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 43, 37, 0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  modeModalCard: {
    alignItems: 'center',
    padding: 22,
  },
  modeModalArtWrap: {
    width: 116,
    height: 116,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#E8F2EE',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    marginBottom: 14,
  },
  modeModalArt: {
    width: '100%',
    height: '100%',
  },
  modeModalTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: CLAY.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  modeModalText: {
    fontSize: 13.5,
    lineHeight: 19.5,
    color: CLAY.textMuted,
    textAlign: 'center',
    marginBottom: 18,
  },
});
