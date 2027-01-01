import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ClayBackButton, ClayButton } from '../components/ClayUI';
import { api } from '../services/apiClient';
import { CLAY, clayShadow } from '../theme/clay';

export default function ChatScreen({ task, currentUser, onBack }) {
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef(null);
  const lastIdRef = useRef(null);

  const isClosed =
    task.status === 'closed' || task.status === 'cancelled';

  const counterpart =
    task.permissions?.is_customer ? task.selected_helper : task.customer;

  const loadInitial = useCallback(async () => {
    setError('');
    try {
      const res = await api.fetchMessages(task.id);
      const list = res.messages || [];
      setMessages(list);
      if (list.length > 0) {
        lastIdRef.current = list[list.length - 1].id;
      }
    } catch (e) {
      setError(e.message || 'Could not load messages.');
    } finally {
      setLoading(false);
    }
  }, [task.id]);

  useEffect(() => {
    loadInitial();
    const timer = setInterval(async () => {
      try {
        const res = await api.fetchMessages(task.id, lastIdRef.current);
        const incoming = res.messages || [];
        if (incoming.length > 0) {
          setMessages((prev) => {
            const ids = new Set(prev.map((m) => m.id));
            const merged = [...prev];
            incoming.forEach((m) => {
              if (!ids.has(m.id)) merged.push(m);
            });
            lastIdRef.current = merged[merged.length - 1]?.id || lastIdRef.current;
            return merged;
          });
        }
      } catch {
        // ignore poll glitch
      }
    }, 4000);

    return () => clearInterval(timer);
  }, [loadInitial, task.id]);

  useEffect(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 80);
  }, [messages.length]);

  async function handleSend() {
    const trimmed = body.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await api.sendMessage(task.id, trimmed);
      setBody('');
      if (res.message) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === res.message.id)) return prev;
          const next = [...prev, res.message];
          lastIdRef.current = res.message.id;
          return next;
        });
      }
    } catch (e) {
      setError(e.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={[styles.header, clayShadow(5)]}>
        <ClayBackButton onPress={onBack} />
        <View style={[styles.headerInfo, { marginLeft: 12 }]}>
          <Text style={styles.headerName}>
            {counterpart?.name || 'Task Chat'}
          </Text>
          <Text style={styles.headerTask} numberOfLines={1}>
            {task.title}
          </Text>
        </View>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={CLAY.primary} />
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          style={styles.messagesWrap}
          contentContainerStyle={styles.messagesContent}
        >
          {messages.length === 0 ? (
            <Text style={styles.emptyText}>
              No messages yet. Say hello to coordinate the task!
            </Text>
          ) : (
            messages.map((m) => {
              const isMe = m.sender_id === currentUser?.id;
              return (
                <View
                  key={m.id}
                  style={[
                    styles.bubble,
                    clayShadow(3),
                    isMe ? styles.bubbleMe : styles.bubbleOther,
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      isMe ? styles.bubbleTextMe : styles.bubbleTextOther,
                    ]}
                  >
                    {m.body}
                  </Text>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      {isClosed ? (
        <View style={[styles.closedComposer, clayShadow(6)]}>
          <Ionicons name="lock-closed" size={16} color={CLAY.textMuted} />
          <Text style={styles.closedComposerText}>
            Task reviewed & closed — chat is now closed.
          </Text>
        </View>
      ) : (
        <View style={[styles.composer, clayShadow(6)]}>
          <TextInput
            style={styles.input}
            placeholder="Write a message..."
            placeholderTextColor="#7D968E"
            value={body}
            onChangeText={setBody}
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
          <ClayButton
            title="Send"
            onPress={handleSend}
            loading={sending}
            style={styles.sendBtn}
            textStyle={{ fontSize: 13.5 }}
          />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: CLAY.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CLAY.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderBottomWidth: 4,
    borderBottomColor: CLAY.bevelBottom,
  },
  headerInfo: {
    flex: 1,
  },
  headerName: {
    fontSize: 16.5,
    fontWeight: '900',
    color: CLAY.text,
  },
  headerTask: {
    fontSize: 12.5,
    color: CLAY.textMuted,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    marginHorizontal: 14,
    marginTop: 10,
    backgroundColor: '#FEE2E2',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  errorBannerText: {
    color: CLAY.danger,
    fontSize: 12.5,
    fontWeight: '700',
  },
  messagesWrap: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 24,
  },
  emptyText: {
    textAlign: 'center',
    color: CLAY.textMuted,
    marginTop: 40,
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 10,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderBottomWidth: 3,
    borderRightWidth: 2,
  },
  bubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: CLAY.primary,
    borderTopColor: CLAY.primaryLight,
    borderLeftColor: CLAY.primaryLight,
    borderBottomColor: CLAY.primaryLip,
    borderRightColor: CLAY.primaryLip,
  },
  bubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: CLAY.surface,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderBottomColor: CLAY.bevelBottom,
    borderRightColor: CLAY.bevelRight,
  },
  bubbleText: {
    fontSize: 14.5,
    lineHeight: 20,
  },
  bubbleTextMe: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  bubbleTextOther: {
    color: CLAY.text,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CLAY.surface,
    marginHorizontal: 12,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 24,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderBottomWidth: 4,
    borderRightWidth: 3,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderBottomColor: CLAY.bevelBottom,
    borderRightColor: CLAY.bevelRight,
  },
  input: {
    flex: 1,
    backgroundColor: CLAY.recessed,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: CLAY.text,
    fontSize: 14.5,
    marginRight: 8,
  },
  sendBtn: {
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  closedComposer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CLAY.recessed,
    marginHorizontal: 12,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 24,
  },
  closedComposerText: {
    marginLeft: 8,
    fontSize: 13,
    fontWeight: '700',
    color: CLAY.textMuted,
  },
});
