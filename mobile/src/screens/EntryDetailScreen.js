import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, Pressable, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import ScreenHeader from '../components/ScreenHeader';
import { PrimaryButton } from '../components/Card';
import { COLORS, FONTS } from '../theme';
import { useLang } from '../i18n/LanguageContext';
import { api } from '../api/api';

export default function EntryDetailScreen() {
  const { t, lang } = useLang();
  const route = useRoute();
  const nav = useNavigation();
  const { slug } = route.params || {};
  const [e, setE] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api.entry(slug, lang);
      setE(d.entry || d);
    } catch (err) {
      Alert.alert(t('network_error'), err.message);
    } finally {
      setLoading(false);
    }
  }, [slug, lang]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <View style={styles.root}>
        <ScreenHeader title="…" onBack={() => nav.goBack()} />
        <ActivityIndicator style={{ marginTop: 40 }} color={COLORS.navy} />
      </View>
    );
  }
  if (!e) return <View style={styles.root}><Text style={styles.empty}>{t('network_error')}</Text></View>;

  // NOTE: the backend already resolves every field to the chosen language and sends
  // plain strings — so no per-{en,hi,hinglish} lookup is needed here.

  const onTrackCase = () => {
    nav.navigate('Cases', { prefilled: `Track: ${e.title}` });
  };

  return (
    <View style={styles.root}>
      <ScreenHeader title={e.title} subtitle={e.category?.name} onBack={() => nav.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.plain}>{e.plain}</Text>

        {e.article ? (
          <Block label="Law / Article" icon="scale">
            <Bullet text={e.article} accent />
          </Block>
        ) : null}
        {e.section ? (
          <Block label="Act / Section" icon="document-text">
            <Bullet text={e.section} accent />
          </Block>
        ) : null}

        {Array.isArray(e.procedure) && e.procedure.length > 0 && (
          <Block label={t('detail_procedure')} icon="list">
            {e.procedure.filter(Boolean).map((s, i) => (
              <StepLine key={i} index={i + 1} text={s} />
            ))}
          </Block>
        )}

        {Array.isArray(e.documents) && e.documents.length > 0 && (
          <Block label={t('detail_documents')} icon="document-attach">
            {e.documents.filter(Boolean).map((s, i) => (
              <Bullet key={i} text={s} />
            ))}
          </Block>
        )}

        {e.authority ? (
          <Block label={t('detail_authority')} icon="business">
            <Text style={styles.body}>{e.authority}</Text>
          </Block>
        ) : null}
        {e.timeline ? (
          <Block label={t('detail_timeline')} icon="time">
            <Text style={styles.body}>{e.timeline}</Text>
          </Block>
        ) : null}

        <Pressable style={styles.trackBtn} onPress={onTrackCase}>
          <Ionicons name="add-circle" size={18} color="#fff" />
          <Text style={styles.trackBtnText}>{t('cases_new')}</Text>
        </Pressable>

        <Text style={styles.disclaimer}>{t('detail_disclaimer')}</Text>
      </ScrollView>
    </View>
  );
}

function Block({ label, icon, children }) {
  return (
    <View style={styles.block}>
      <View style={styles.blockHead}>
        <Ionicons name={icon} size={16} color={COLORS.amber} />
        <Text style={styles.blockLabel}>{label}</Text>
      </View>
      <View style={styles.blockBody}>{children}</View>
    </View>
  );
}

function StepLine({ index, text }) {
  return (
    <View style={styles.step}>
      <View style={styles.stepNum}><Text style={styles.stepNumText}>{index}</Text></View>
      <Text style={styles.body}>{text}</Text>
    </View>
  );
}

function Bullet({ text, accent }) {
  if (accent) {
    return (
      <View style={styles.lawPill}>
        <Text style={styles.lawPillText}>{text}</Text>
      </View>
    );
  }
  return <Text style={[styles.body, styles.bullet]}>• {text}</Text>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 40 },
  plain: { fontSize: 16, color: COLORS.ink, lineHeight: 24, marginBottom: 16 },
  block: { marginBottom: 18 },
  blockHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  blockLabel: { color: COLORS.navy, fontWeight: '700', fontSize: 15 },
  blockBody: { paddingLeft: 2 },
  body: { fontSize: 14, color: COLORS.ink, lineHeight: 21 },
  bullet: { marginBottom: 5 },
  lawPill: {
    backgroundColor: '#EEF2F8', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 8,
    borderLeftWidth: 3, borderLeftColor: COLORS.amber,
  },
  lawPillText: { fontSize: 13.5, color: COLORS.navy, lineHeight: 20, fontWeight: '500' },
  step: { flexDirection: 'row', gap: 10, marginBottom: 10, alignItems: 'flex-start' },
  stepNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  trackBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: COLORS.navy, borderRadius: 12, paddingVertical: 14, marginTop: 8,
  },
  trackBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  disclaimer: { marginTop: 18, textAlign: 'center', color: COLORS.muted, fontSize: 11.5, lineHeight: 16 },
  empty: { textAlign: 'center', color: COLORS.muted, marginTop: 60 },
});