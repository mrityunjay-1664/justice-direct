import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet, Pressable } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import ScreenHeader from '../components/ScreenHeader';
import { Badge } from '../components/Card';
import { COLORS, FONTS } from '../theme';
import { useLang } from '../i18n/LanguageContext';
import { api } from '../api/api';

export default function CategoryListScreen() {
  const { t, lang } = useLang();
  const route = useRoute();
  const nav = useNavigation();
  const { slug, title, search } = route.params || {};
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      if (search) {
        const d = await api.search(search, lang);
        setItems(d.results || d.entries || []);
      } else {
        const d = await api.categoryEntries(slug, lang);
        setItems(d.entries || d.results || []);
      }
    } catch (e) {
      setErr(t('network_error'));
      console.warn('list', e.message);
    } finally {
      setLoading(false);
    }
  }, [search, slug, lang]);

  useEffect(() => { load(); }, [load]);

  const headerTitle = title || (search ? `“${search}”` : t('rights_all'));

  return (
    <View style={styles.root}>
      <ScreenHeader title={headerTitle} onBack={() => nav.goBack()} />
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={COLORS.navy} />
      ) : err ? (
        <Text style={styles.err}>{err}</Text>
      ) : (
        <FlatList
          contentContainerStyle={styles.content}
          data={items}
          keyExtractor={(item) => String(item.slug || item.id)}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="search" size={42} color={COLORS.muted} />
              <Text style={styles.emptyTitle}>
                {search ? 'No results for that search.' : 'No guides here yet.'}
              </Text>
              <Text style={styles.emptySub}>
                {search
                  ? 'Try “kabza”, “salary not paid”, “UPI fraud”, or “FIR".'
                  : 'Try the Property, Women\'s Safety or Cyber Crime categories.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.row}
              onPress={() => nav.navigate('EntryDetail', { slug: item.slug || item.id })}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{item.title || item.name}</Text>
                {item.plain ? <Text style={styles.rowSub} numberOfLines={2}>{item.plain}</Text> : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 40 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.card, borderRadius: 12, padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  rowTitle: { color: COLORS.ink, fontWeight: '600', fontSize: 15 },
  rowSub: { color: COLORS.muted, fontSize: 12.5, marginTop: 4, lineHeight: 17 },
  err: { textAlign: 'center', color: COLORS.red, marginTop: 40, paddingHorizontal: 24 },
  emptyBox: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32 },
  emptyTitle: { color: COLORS.ink, fontWeight: '700', fontSize: 16, marginTop: 14, textAlign: 'center' },
  emptySub: { color: COLORS.muted, fontSize: 13, marginTop: 6, textAlign: 'center', lineHeight: 19 },
});