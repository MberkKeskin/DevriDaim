import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AppScreen, IconButton, Pill } from '@/components/ui';
import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';
import { askAssistant, isRemoteAiConfigured } from '@/services/ai';
import type { ChatMessage } from '@/types';

const suggestions = [
  'Pizza kutusu nereye atılır?',
  'Atık pili nasıl teslim ederim?',
  'Serimi nasıl korurum?',
  'Yakın noktayı nasıl bulurum?',
];

const firstMessage: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Merhaba! Atık ayrıştırma, hazırlama, toplama noktaları ve görevler hakkında doğal dilde yardımcı olabilirim. Elindeki atığı tarif etmen yeterli.',
  createdAt: new Date().toISOString(),
};

export default function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([firstMessage]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [lastMode, setLastMode] = useState<'remote-ai' | 'local-guide'>(
    isRemoteAiConfigured ? 'remote-ai' : 'local-guide',
  );
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const send = async (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || sending) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      createdAt: new Date().toISOString(),
    };
    const history = messages.map(({ role, text: messageText }) => ({ role, text: messageText }));
    setMessages((current) => [...current, userMessage]);
    setInput('');
    setSending(true);

    const answer = await askAssistant(text, history);
    setLastMode(answer.mode);
    setMessages((current) => [
      ...current,
      {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: answer.text,
        createdAt: new Date().toISOString(),
      },
    ]);
    setSending(false);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };

  return (
    <AppScreen scroll={false} edges={['top', 'bottom']} contentStyle={styles.screen}>
      <View style={styles.header}>
        <IconButton icon="close" label="Sohbeti kapat" onPress={() => router.back()} />
        <View style={styles.headerTitleWrap}>
          <LinearGradient colors={[Colors.lime, Colors.mint]} style={styles.assistantIcon}>
            <Ionicons name="chatbubble-ellipses" size={22} color={Colors.navy} />
          </LinearGradient>
          <View>
            <Text style={styles.headerTitle}>Döngü Asistanı</Text>
            <Text style={styles.headerSubtitle}>Atık rehberi • Türkçe doğal dil</Text>
          </View>
        </View>
        <Pill
          label={lastMode === 'remote-ai' ? 'AI' : 'Yerel'}
          icon={lastMode === 'remote-ai' ? 'sparkles' : 'phone-portrait-outline'}
          color={lastMode === 'remote-ai' ? Colors.purple : Colors.greenDark}
          backgroundColor={lastMode === 'remote-ai' ? Colors.purpleSoft : Colors.greenSoft}
        />
      </View>

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={8}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => <MessageBubble message={item} />}
          ListFooterComponent={
            sending ? (
              <View style={[styles.bubble, styles.assistantBubble, styles.typingBubble]}>
                <ActivityIndicator size="small" color={Colors.greenDark} />
                <Text style={styles.typingText}>Yanıt hazırlanıyor…</Text>
              </View>
            ) : null
          }
        />

        {messages.length < 4 && (
          <View style={styles.suggestions}>
            {suggestions.map((suggestion) => (
              <Pressable
                key={suggestion}
                onPress={() => void send(suggestion)}
                style={({ pressed }) => [styles.suggestionChip, pressed && styles.pressed]}
              >
                <Text style={styles.suggestionText}>{suggestion}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.composer}>
          <TextInput
            value={input}
            onChangeText={setInput}
            editable={!sending}
            placeholder="Atığın hakkında bir şey sor…"
            placeholderTextColor={Colors.muted}
            style={styles.input}
            multiline
            maxLength={500}
            returnKeyType="send"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mesaj gönder"
            onPress={() => void send()}
            disabled={!input.trim() || sending}
            style={({ pressed }) => [
              styles.sendButton,
              (!input.trim() || sending) && styles.sendDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="arrow-up" size={22} color={Colors.white} />
          </Pressable>
        </View>
        <Text style={styles.disclaimer}>
          Kritik veya tehlikeli atıklarda yerel belediye talimatı önceliklidir.
        </Text>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';
  return (
    <View style={[styles.messageRow, isUser && styles.messageRowUser]}>
      {!isUser && (
        <View style={styles.messageAvatar}>
          <Ionicons name="leaf" size={17} color={Colors.greenDark} />
        </View>
      )}
      <View style={[styles.bubble, isUser ? styles.userBubble : styles.assistantBubble]}>
        <Text style={[styles.messageText, isUser && styles.userMessageText]}>{message.text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingBottom: 0, gap: Spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: 10, borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, ...Shadow },
  headerTitleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  assistantIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { ...Typography.h3, color: Colors.ink },
  headerSubtitle: { fontSize: 11, lineHeight: 15, color: Colors.muted },
  keyboard: { flex: 1 },
  messageList: { flexGrow: 1, paddingVertical: Spacing.xl, gap: Spacing.md },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm, paddingRight: 48 },
  messageRowUser: { justifyContent: 'flex-end', paddingRight: 0, paddingLeft: 48 },
  messageAvatar: { width: 32, height: 32, borderRadius: 12, backgroundColor: Colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '88%', paddingHorizontal: Spacing.lg, paddingVertical: 13, borderRadius: Radius.lg },
  assistantBubble: { backgroundColor: Colors.surfaceTint, borderBottomLeftRadius: 7, borderWidth: 1, borderColor: Colors.border },
  userBubble: { backgroundColor: Colors.navy, borderBottomRightRadius: 6 },
  messageText: { ...Typography.body, color: Colors.inkSoft },
  userMessageText: { color: Colors.white },
  typingBubble: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, alignSelf: 'flex-start', marginTop: Spacing.sm },
  typingText: { ...Typography.small, color: Colors.muted },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, paddingBottom: Spacing.md },
  suggestionChip: { borderWidth: 1, borderColor: Colors.borderStrong, borderRadius: Radius.full, backgroundColor: Colors.surface, paddingHorizontal: 13, paddingVertical: 9 },
  suggestionText: { ...Typography.small, color: Colors.greenDark, fontWeight: '600' },
  pressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm, borderWidth: 1, borderColor: Colors.borderStrong, borderRadius: Radius.lg, backgroundColor: Colors.surface, padding: 7, ...Shadow },
  input: { flex: 1, minHeight: 46, maxHeight: 110, paddingHorizontal: Spacing.md, paddingVertical: 12, ...Typography.body, color: Colors.ink },
  sendButton: { width: 46, height: 46, borderRadius: 16, backgroundColor: Colors.navy, alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { opacity: 0.35 },
  disclaimer: { fontSize: 10, lineHeight: 14, color: Colors.muted, textAlign: 'center', paddingVertical: 6 },
});
