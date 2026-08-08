import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS } from '../theme';
import { useLang } from '../i18n/LanguageContext';

// Top navy bar with app name + inline language toggle (Hinglish/English/हिंदी)
export default function ScreenHeader({ title, subtitle, onBack }) {
  const { lang, setLang, LANGS } = useLang();
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <View style={styles.left}>
          {onBack && (
            <Pressable onPress={onBack} hitSlop={10} style={styles.backBtn}>
              <Text style={styles.backText}>‹</Text>
            </Pressable>
          )}
          <View>
            <Text style={[FONTS.display, styles.title]}>{title}</Text>
            {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
          </View>
        </View>
        <View style={styles.langPills}>
          {LANGS.map((l) => {
            const active = lang === l.code;
            return (
              <Pressable
                key={l.code}
                onPress={() => setLang(l.code)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>{l.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { backgroundColor: COLORS.navy },
  header: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  backBtn: { marginRight: 4, paddingRight: 6 },
  backText: { color: COLORS.amber, fontSize: 30, fontWeight: '700', marginTop: -4 },
  title: { color: '#fff', fontSize: 19 },
  sub: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 1 },
  langPills: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: 3,
  },
  pill: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 16 },
  pillActive: { backgroundColor: COLORS.amber },
  pillText: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '600' },
  pillTextActive: { color: COLORS.navy },
});