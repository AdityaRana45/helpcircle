import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  Image,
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
import { MintBackdropDecor } from './src/components/ClayUI';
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

const TOKEN_KEY = 'helpcircle_token';
const USER_KEY = 'helpcircle_user';

const CUSTOMER_TABS = [
  {
    id: 'post',
    label: 'Post Task',
    title: 'Post a Task',
    icon: 'add-circle-outline',
    activeIcon: 'add-circle',
  },
  {
    id: 'myTasks',
    label: 'My Tasks',
    title: 'My Posted Tasks',
    icon: 'clipboard-outline',
    activeIcon: 'clipboard',
  },
  {
    id: 'messages',
    label: 'Messages',
    title: 'Messages',
    icon: 'chatbubbles-outline',
    activeIcon: 'chatbubbles',
  },
  {
    id: 'profile',
    label: 'Profile',
    title: 'My Profile',
    icon: 'person-outline',
    activeIcon: 'person',
  },
];

const HELPER_TABS = [
  {
    id: 'find',
    label: 'Find Tasks',
    title: 'Find Tasks',
    icon: 'compass-outline',
    activeIcon: 'compass',
  },
  {
    id: 'myRequests',
    label: 'My Requests',
    title: 'My Help Requests',
    icon: 'hand-left-outline',
    activeIcon: 'hand-left',
  },
  {
    id: 'messages',
    label: 'Messages',
    title: 'Messages',
    icon: 'chatbubbles-outline',
    activeIcon: 'chatbubbles',
  },
  {
    id: 'profile',
    label: 'Profile',
    title: 'My Profile',
    icon: 'person-outline',
    activeIcon: 'person',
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
  const [inboxConversations, setInboxConversations] = useState(null);
  const [msgBanner, setMsgBanner] = useState(null);
  const lastNotifiedMsgIdRef = useRef(0);
  const inboxInitializedRef = useRef(false);
  const bannerTimerRef = useRef(null);
  const chatTaskRef = useRef(null);
  chatTaskRef.current = chatTask;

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
          inboxInitializedRef.current &&
          Number(item.unread_count || 0) > 0 &&
          latest.sender_id !== user?.id &&
          chatTaskRef.current?.id !== item.task?.id &&
          latest.id > lastNotifiedMsgIdRef.current
        ) {
          if (!newestAlert || latest.id > newestAlert.msgId) {
            newestAlert = {
              msgId: latest.id,
              task: item.task,
              senderName: latest.sender_name || 'New Message',
              preview: latest.body,
            };
          }
        }
      });

      lastNotifiedMsgIdRef.current = highestMsgId;
      inboxInitializedRef.current = true;

      if (newestAlert) {
        setMsgBanner(newestAlert);
        if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = setTimeout(() => {
          setMsgBanner(null);
        }, 5500);
      }
    },
    [user?.id]
  );

  const pollInbox = useCallback(async () => {
    if (!user) return;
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
      setMsgBanner(null);
      inboxInitializedRef.current = false;
      lastNotifiedMsgIdRef.current = 0;
      return;
    }
    pollInbox();
    const timer = setInterval(pollInbox, 7000);
    return () => {
      clearInterval(timer);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, [user, pollInbox]);

  function switchRoleMode(nextMode) {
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
          onBack={() => setSelectedTaskId(null)}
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
        <View style={[styles.msgPopupWrap, { top: topInset + 8 }]}>
          <Pressable
            onPress={() => {
              const targetTask = msgBanner.task;
              setMsgBanner(null);
              if (targetTask) setChatTask(targetTask);
            }}
            style={[styles.msgPopupCard, clayShadow(10)]}
          >
            <View style={styles.msgPopupIcon}>
              <Ionicons name="chatbubble-ellipses" size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1, marginHorizontal: 10 }}>
              <Text style={styles.msgPopupTitle} numberOfLines={1}>
                {msgBanner.senderName} • {msgBanner.task?.title}
              </Text>
              <Text style={styles.msgPopupBody} numberOfLines={1}>
                {msgBanner.preview}
              </Text>
            </View>
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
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
              onPress={() => switchRoleMode('customer')}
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
              onPress={() => switchRoleMode('helper')}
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

      <View style={[styles.tabBar, clayShadow(8)]}>
        {tabs.map((tab) => {
          const active = tab.id === currentTab.id;
          const badge = tab.id === 'messages' ? unreadCount : 0;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={[styles.tabItem, active && styles.tabItemActive]}
            >
              <View style={styles.tabIconWrap}>
                <Ionicons
                  name={active ? tab.activeIcon : tab.icon}
                  size={18}
                  color={active ? '#FFFFFF' : CLAY.textMuted}
                  style={{ marginBottom: 2 }}
                />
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
    padding: 5,
    borderRadius: 26,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderBottomWidth: 4,
    borderRightWidth: 3,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderBottomColor: CLAY.bevelBottom,
    borderRightColor: CLAY.bevelRight,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 2,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -12,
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
});
