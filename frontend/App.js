import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import ActivityScreen from './src/screens/ActivityScreen';
import AuthScreen from './src/screens/AuthScreen';
import ChatScreen from './src/screens/ChatScreen';
import FindTasksScreen from './src/screens/FindTasksScreen';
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
    id: 'profile',
    label: 'Profile',
    title: 'My Profile',
    icon: 'person-outline',
    activeIcon: 'person',
  },
];

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState(null);
  const [authRoute, setAuthRoute] = useState('welcome'); // 'welcome' | 'login' | 'register'
  const [roleMode, setRoleMode] = useState('customer'); // 'customer' | 'helper'
  const [activeTab, setActiveTab] = useState('post');
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [chatTask, setChatTask] = useState(null);

  useEffect(() => {
    setBlockedHandler(() => {
      AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
      setApiToken(null);
      setUser(null);
      setSelectedTaskId(null);
      setChatTask(null);
      setAuthRoute('login');
    });

    async function restore() {
      try {
        const [savedToken, savedUser] = await Promise.all([
          AsyncStorage.getItem(TOKEN_KEY),
          AsyncStorage.getItem(USER_KEY),
        ]);
        if (savedToken) {
          setApiToken(savedToken);
          if (savedUser) {
            setUser(JSON.parse(savedUser));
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
        setBooting(false);
      }
    }
    restore();
  }, []);

  function switchRoleMode(nextMode) {
    setRoleMode(nextMode);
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

  if (booting) {
    return (
      <SafeAreaView style={styles.boot}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={CLAY.primary} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.root}>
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
      </SafeAreaView>
    );
  }

  if (chatTask) {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar style="dark" />
        <ChatScreen
          task={chatTask}
          currentUser={user}
          onBack={() => setChatTask(null)}
        />
      </SafeAreaView>
    );
  }

  if (selectedTaskId) {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar style="dark" />
        <TaskDetailScreen
          taskId={selectedTaskId}
          onBack={() => setSelectedTaskId(null)}
          onOpenChat={(task) => setChatTask(task)}
        />
      </SafeAreaView>
    );
  }

  const tabs = roleMode === 'customer' ? CUSTOMER_TABS : HELPER_TABS;
  const currentTab = tabs.find((t) => t.id === activeTab) || tabs[0];

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />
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
          />
        ) : currentTab.id === 'find' ? (
          <FindTasksScreen onOpenTask={(id) => setSelectedTaskId(id)} />
        ) : currentTab.id === 'myRequests' ? (
          <ActivityScreen
            mode="helper"
            onOpenTask={(id) => setSelectedTaskId(id)}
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
          return (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={[styles.tabItem, active && styles.tabItemActive]}
            >
              <Ionicons
                name={active ? tab.activeIcon : tab.icon}
                size={18}
                color={active ? '#FFFFFF' : CLAY.textMuted}
                style={{ marginBottom: 2 }}
              />
              <Text
                style={[styles.tabLabel, active && styles.tabLabelActive]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: CLAY.bg,
    paddingTop:
      Platform.OS === 'android' ? (RNStatusBar.currentHeight || 28) + 4 : 0,
  },
  boot: {
    flex: 1,
    backgroundColor: CLAY.bg,
    alignItems: 'center',
    justifyContent: 'center',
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
    marginHorizontal: 14,
    marginBottom: 12,
    padding: 6,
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
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItemActive: {
    backgroundColor: CLAY.primary,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: CLAY.textMuted,
  },
  tabLabelActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
