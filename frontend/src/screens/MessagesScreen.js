import { Ionicons } from '@expo/vector-icons';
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
import { ClayAvatar, ClayBadge, ClayCard } from '../components/ClayUI';
import { getCategoryImage } from '../config/categories';
import { api } from '../services/apiClient';
import { CLAY } from '../theme/clay';

export default function MessagesScreen({
  currentUser,
  onOpenChat,
  onInboxSynced,
  externalConversations = null,
}) {
  const [conversations, setConversations] = useState(
    () => externalConversations || api.getCachedInbox()?.conversations || []
  );
  const [loading, setLoading] = useState(
    () => !(externalConversations || api.getCachedInbox()?.conversations)
  );
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (Array.isArray(externalConversations)) {
      setConversations(externalConversations);
      setLoading(false);
    }
  }, [externalConversations]);

  const loadInbox = useCallback(
    async (silent = false) => {
      const cached = api.getCachedInbox();
      if (cached?.conversations) {
        setConversations(cached.conversations);
        setLoading(false);
      } else if (!silent) {
        setLoading(true);
      }
      setError('');
      try {
        const res = await api.inbox();
        const list = res.conversations || [];
        setConversations(list);
        onInboxSynced?.(res);
      } catch (e) {
        setError(e.message || 'Could not load messages.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onInboxSynced]
  );

  useEffect(() => {
    loadInbox(false);
  }, [loadInbox]);

  return (
    <View style={styles.screen}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={CLAY.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadInbox(true);
              }}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {error ? (
            <Pressable
              onPress={() => loadInbox(false)}
              style={{ marginBottom: 12 }}
            >
              <ClayCard tint="#FEE2E2">
                <Text style={styles.errText}>{error} Tap to retry.</Text>
              </ClayCard>
            </Pressable>
          ) : null}

          {conversations.length === 0 ? (
            <ClayCard style={styles.emptyCard}>
              <Ionicons
                name="chatbubbles-outline"
                size={38}
                color={CLAY.primary}
                style={{ marginBottom: 10 }}
              />
              <Text style={styles.emptyTitle}>No active chats yet</Text>
              <Text style={styles.emptyText}>
                Once a helper request is accepted on a task, your chat with the
                neighbour appears here automatically.
              </Text>
            </ClayCard>
          ) : (
            conversations.map((item) => {
              const task = item.task;
              const isCustomer = task.customer_id === currentUser?.id;
              const counterpart = isCustomer
                ? task.selected_helper
                : task.customer;
              const latest = item.latest_message;
              const unread = Number(item.unread_count || 0);

              return (
                <Pressable
                  key={task.id}
                  onPress={() => onOpenChat(task)}
                  style={({ pressed }) => [
                    styles.cardWrap,
                    pressed && { transform: [{ scale: 0.99 }] },
                  ]}
                >
                  <ClayCard tint={unread > 0 ? '#EBF9F3' : undefined}>
                    <View style={styles.row}>
                      <ClayAvatar name={counterpart?.name || '?'} size={48} />

                      <View style={styles.mid}>
                        <View style={styles.topLine}>
                          <Text style={styles.personName} numberOfLines={1}>
                            {counterpart?.name || 'Neighbour'}
                          </Text>
                          {unread > 0 ? (
                            <View style={styles.unreadPill}>
                              <Text style={styles.unreadText}>
                                {unread} new
                              </Text>
                            </View>
                          ) : (
                            <ClayBadge status={task.status} />
                          )}
                        </View>

                        <View style={styles.taskRow}>
                          <Image
                            source={getCategoryImage(task.category)}
                            style={styles.catMini}
                            resizeMode="cover"
                          />
                          <Text style={styles.taskTitle} numberOfLines={1}>
                            {task.title}
                          </Text>
                        </View>

                        <Text
                          style={[
                            styles.preview,
                            unread > 0 && styles.previewUnread,
                          ]}
                          numberOfLines={1}
                        >
                          {latest
                            ? `${
                                latest.sender_id === currentUser?.id
                                  ? 'You: '
                                  : ''
                              }${latest.body}`
                            : 'Tap to start chatting about this task'}
                        </Text>
                      </View>

                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={CLAY.primary}
                      />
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    padding: 16,
    paddingBottom: 32,
  },
  errText: {
    color: CLAY.danger,
    fontWeight: '700',
    fontSize: 13,
  },
  cardWrap: {
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mid: {
    flex: 1,
    marginHorizontal: 12,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  personName: {
    flex: 1,
    fontSize: 15.5,
    fontWeight: '900',
    color: CLAY.text,
    marginRight: 8,
  },
  unreadPill: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  catMini: {
    width: 18,
    height: 18,
    borderRadius: 6,
    marginRight: 6,
  },
  taskTitle: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: CLAY.primaryLip,
  },
  preview: {
    fontSize: 13,
    color: CLAY.textMuted,
    fontWeight: '500',
  },
  previewUnread: {
    color: CLAY.text,
    fontWeight: '800',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: CLAY.text,
    marginBottom: 6,
  },
  emptyText: {
    textAlign: 'center',
    color: CLAY.textMuted,
    fontWeight: '600',
    lineHeight: 20,
  },
});
