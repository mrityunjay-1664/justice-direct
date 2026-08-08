import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import ScreenHeader from '../components/ScreenHeader';
import { COLORS, FONTS } from '../theme';
import { useLang } from '../i18n/LanguageContext';
import { api } from '../api/api';

const CAT_ICONS = {
  property: 'home', 'womens-safety': 'shield-checkmark', 'cyber-crime': 'phone-portrait',
  consumer: 'cart', employment: 'briefcase', 'police-rights': 'hand-left', family: 'people',
  criminal: 'scale', constitutional: 'flag', financial: 'cash', healthcare: 'medkit',
  education: 'school', environment: 'leaf', 'senior-citizens': 'walk', 'social-justice': 'heart',
};
const CAT_COLORS = {
  property: '#1B3A5C', 'womens-safety': '#D64545', 'cyber-crime': '#4C5BD4',
  consumer: '#3E8A5C', employment: '#2B4E73', 'police-rights': '#B3541E',
  family: '#8E44AD', criminal: '#5C4D8A', constitutional: '#1B3A5C',
  financial: '#3E7C5A', healthcare: '#D64545', education: '#2B6CB0',
  environment: '#3E8A5C', 'senior-citizens': '#5A8AB0', 'social-justice': '#C0392B',
};

export default function RightsScreen() {
  const { t, lang } = useLang();
  const nav = useNavigation();
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api.categories(lang);
      setCats(d.categories || []);
    } catch (e) {
      console.warn('rights', e.message);
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => { load(); }, [load]);

  return (
    <View style={styles.root}>
      <ScreenHeader title={t('tab_rights')} subtitle={t('home_categories_sub')} />
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={COLORS.navy} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.sectionLabel}>{t('rights_all')}</Text>
          {cats.map((c, i) => (
            <Pressable
              key={c.slug}
              style={styles.row}
              onPress={() =>
                nav.navigate('Home', { screen: 'CategoryList', params: { slug: c.slug, title: c.name } })
              }
            >
              <View style={[styles.iconBox, { backgroundColor: (CAT_COLORS[c.slug] || COLORS.navy) + '22' }]}>
                <Ionicons name={CAT_ICONS[c.slug] || 'document-text'} size={20} color={CAT_COLORS[c.slug] || COLORS.navy} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{c.name}</Text>
                <Text style={styles.rowCount}>{c.entry_count || 0} {c.entry_count === 1 ? 'guide' : 'guides'}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 40 },
  sectionLabel: { color: COLORS.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1, marginBottom: 10 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.card, borderRadius: 12, padding: 13, marginBottom: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  iconBox: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: COLORS.ink, fontWeight: '600', fontSize: 15 },
  rowCount: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
});