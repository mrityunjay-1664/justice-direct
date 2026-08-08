import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, Pressable, FlatList, KeyboardAvoidingView, Platform, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import ScreenHeader from '../components/ScreenHeader';
import { COLORS, FONTS } from '../theme';
import { useLang } from '../i18n/LanguageContext';
import { api } from '../api/api';

export default function AssistantScreen() {
  const { t, lang } = useLang();
  const nav = useNavigation();
  const [rows, setRows] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const list = useRef(null);

  const send = async () => {
    const msg = text.trim();
    if (!msg || loading) return;
    setText('');
    setRows((r) => [...r, { role: 'user', text: msg }]);
    setLoading(true);
    try {
      const d = await api.ask(msg, lang);
      setRows((r) => [...r, { role: 'ai', text: d.answer }]);
    } catch (e) {
      setRows((r) => [...r, { role: 'ai', text: t('network_error') + ' — ' + e.message }]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (rows.length) list.current?.scrollToEnd({ animated: true });
  }, [rows, loading]);

  return (
    <View style={styles.root}>
      <ScreenHeader title="Justice Assistant" subtitle={t('home_ask_title')} onBack={() => nav.goBack()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <FlatList
          ref={list}
          style={{ flex: 1 }}
          contentContainerStyle={styles.chat}
          data={rows}
          keyExtractor={(_, i) => String(i)}
          ListEmptyComponent={
            <View style={styles.hint}>
              <Ionicons name="chatbubble-ellipses" size={40} color={COLORS.amber} />
              <Text style={styles.hintText}>{t('home_ask_sub')}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.aiBubble]}>
              <Text style={[styles.msg, item.role === 'user' && styles.msgUser]}>{item.text}</Text>
            </View>
          )}
          ListFooterComponent={
            loading ? <ActivityIndicator style={{ marginVertical: 12 }} color={COLORS.navy} /> : null
          }
        />
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder={t('home_ask_ph')}
            placeholderTextColor={COLORS.muted}
            value={text}
            onChangeText={setText}
            multiline
          />
          <Pressable style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled, loading && styles.sendBtnDisabled]}
            onPress={send}>
            <Ionicons name="arrow-up" size={20} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  chat: { padding: 16, flexGrow: 1 },
  bubble: { maxWidth: '85%', padding: 12, borderRadius: 14, marginBottom: 10 },
  aiBubble: { backgroundColor: '#fff', alignSelf: 'flex-start', borderWidth: 1, borderColor: COLORS.border },
  userBubble: { backgroundColor: COLORS.navy, alignSelf: 'flex-end' },
  msg: { fontSize: 14, lineHeight: 20, color: COLORS.ink },
  msgUser: { color: '#fff' },
  hint: { alignItems: 'center', marginTop: 60, gap: 10 },
  hintText: { color: COLORS.muted, textAlign: 'center', fontSize: 14, lineHeight: 20, paddingHorizontal: 30 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: COLORS.border },
  input: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 20, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10, fontSize: 14, color: COLORS.ink, maxHeight: 110 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.amber, alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled: { opacity: 0.4 },
});