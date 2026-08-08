import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, ScrollView, StyleSheet, Pressable, ActivityIndicator, FlatList, Linking,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import ScreenHeader from '../components/ScreenHeader';
import { Card, SectionTitle, Badge } from '../components/Card';
import { COLORS, FONTS, SPACING, hexToRgba } from '../theme';
import { useLang } from '../i18n/LanguageContext';
import { api } from '../api/api';

const EMERGENCY = [
  { num: '112', label: 'Emergency' },
  { num: '181', label: 'Women Helpline' },
  { num: '1930', label: 'Cyber Fraud' },
];

export default function HomeScreen() {
  const { t, lang } = useLang();
  const nav = useNavigation();
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api.categories(lang);
      setCats(d.categories || []);
    } catch (e) {
      console.warn('categories', e.message);
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => { load(); }, [load]);

  const popular = (cats || []).slice(0, 6);

  const onSearch = () => {
    if (q.trim()) {
      nav.navigate('CategoryList', { search: q.trim() });
    }
  };

  return (
    <View style={styles.root}>
      <ScreenHeader title={t('appName')} subtitle={t('tagline')} />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>{t('home_hero_title')}</Text>
          <Text style={styles.heroSub}>{t('home_hero_sub')}</Text>
          <View style={styles.searchRow}>
            <Ionicons name="search" size={18} color={COLORS.muted} />
            <TextInput
              style={styles.searchInput}
              placeholder={t('home_search_ph')}
              placeholderTextColor={COLORS.muted}
              value={q}
              onChangeText={setQ}
              onSubmitEditing={onSearch}
              returnKeyType="search"
            />
          </View>
        </View>

        {/* Emergency chips */}
        <View style={styles.emRow}>
          {EMERGENCY.map((e) => (
            <Pressable key={e.num} style={styles.emChip} onPress={() => Linking.openURL(`tel:${e.num}`)}>
              <Text style={styles.emNum}>{e.num}</Text>
              <Text style={styles.emLabel}>{e.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Popular topics */}
        <SectionTitle style={{ marginTop: 4 }} sub={t('home_categories_sub')}>
          {t('home_categories')}
        </SectionTitle>
        {loading ? (
          <ActivityIndicator style={{ marginTop: 20 }} color={COLORS.navy} />
        ) : (
          <View style={styles.grid}>
            {popular.map((c) => (
              <Pressable
                key={c.slug}
                style={styles.topic}
                onPress={() => nav.navigate('CategoryList', { slug: c.slug, title: c.name })}
              >
                <Ionicons name={iconFor(c.slug)} size={22} color={COLORS.navy} />
                <Text style={styles.topicText}>{c.name}</Text>
                <Text style={styles.topicCount}>{c.entry_count || 0}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {/* Ask assistant */}
        <Card style={styles.askCard} onPress={() => nav.navigate('Assistant')}>
          <View style={styles.askRow}>
            <View style={styles.askIcon}>
              <Ionicons name="sparkles" size={22} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.askTitle}>{t('home_ask_title')}</Text>
              <Text style={styles.askSub}>{t('home_ask_sub')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.amber} />
          </View>
        </Card>

        <Text style={styles.disclaimer}>{t('detail_disclaimer')}</Text>
      </ScrollView>
    </View>
  );
}

function iconFor(slug) {
  const m = {
    property: 'home',
    'womens-safety': 'shield-checkmark',
    'cyber-crime': 'phone-portrait',
    consumer: 'cart',
    employment: 'briefcase',
    'police-rights': 'hand-left',
    family: 'people',
    criminal: 'scale',
    constitutional: 'flag',
    financial: 'cash',
    healthcare: 'medkit',
    education: 'school',
    environment: 'leaf',
    'senior-citizens': 'walk',
    'social-justice': 'heart',
  };
  return m[slug] || 'document-text';
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 40 },
  hero: {
    backgroundColor: COLORS.navy,
    borderRadius: 16,
    padding: 18,
    paddingTop: 22,
    marginTop: 4,
  },
  heroTitle: { color: '#fff', fontSize: 24, fontWeight: '700', marginBottom: 6 },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 14, lineHeight: 20, marginBottom: 14 },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 14, color: COLORS.ink },
  emRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  emChip: {
    flex: 1, backgroundColor: COLORS.red, borderRadius: 12, paddingVertical: 10, alignItems: 'center',
  },
  emNum: { color: '#fff', fontWeight: '700', fontSize: 15 },
  emLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 10.5, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  topic: {
    width: '48%', backgroundColor: COLORS.card, borderRadius: 12, padding: 13,
    borderWidth: 1, borderColor: COLORS.border,
  },
  topicText: { color: COLORS.ink, fontWeight: '600', fontSize: 13.5, marginTop: 8 },
  topicCount: { color: COLORS.muted, fontSize: 11.5, marginTop: 2 },
  askCard: { marginTop: 22, borderColor: COLORS.amber },
  askRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  askIcon: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.amber,
    alignItems: 'center', justifyContent: 'center',
  },
  askTitle: { color: COLORS.ink, fontWeight: '700', fontSize: 15 },
  askSub: { color: COLORS.muted, fontSize: 12.5, marginTop: 3 },
  disclaimer: {
    marginTop: 18, textAlign: 'center', color: COLORS.muted, fontSize: 11.5, lineHeight: 16,
  },
});