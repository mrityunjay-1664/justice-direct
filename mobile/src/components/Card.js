import React from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { COLORS, FONTS, SPACING } from '../theme';

export function Card({ children, style, onPress }) {
  const Wrapper = onPress ? Pressable : View;
  return (
    <Wrapper onPress={onPress} style={[styles.card, style]}>
      {children}
    </Wrapper>
  );
}

export function SectionTitle({ children, sub, style }) {
  return (
    <View style={[styles.section, style]}>
      <Text style={[FONTS.title, styles.sectionTitle]}>{children}</Text>
      {sub ? <Text style={styles.sectionSub}>{sub}</Text> : null}
    </View>
  );
}

export function Badge({ children, color = COLORS.navy, textColor = '#fff' }) {
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={[styles.badgeText, { color: textColor }]}>{children}</Text>
    </View>
  );
}

export function PrimaryButton({ children, onPress, loading, style, color = COLORS.navy }) {
  return (
    <Pressable onPress={onPress} disabled={loading} style={({ pressed }) => [
      styles.btn, { backgroundColor: color },
      pressed && styles.btnPressed, style,
    ]}>
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={[FONTS.label, styles.btnText]}>{children}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  section: { marginBottom: 10 },
  sectionTitle: { fontSize: 18, color: COLORS.navy },
  sectionSub: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: { fontSize: 12, fontWeight: '600' },
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  btnPressed: { opacity: 0.85 },
  btnText: { color: '#fff', fontSize: 15 },
});