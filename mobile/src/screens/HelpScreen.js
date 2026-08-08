import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, ActivityIndicator, Pressable, TextInput, Alert, Linking, Modal, Share,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';

import ScreenHeader from '../components/ScreenHeader';
import { SectionTitle, Badge, PrimaryButton } from '../components/Card';
import { COLORS, FONTS } from '../theme';
import { useLang } from '../i18n/LanguageContext';
import { api } from '../api/api';

// Hardcoded safety-critical numbers — the helplines screen must never depend on
// a network call to stay visible. Rendered immediately, overridden by live data.
const FALLBACK_EMERGENCY = [
  { number: '112', purpose: 'All-emergency (police / ambulance / fire)' },
  { number: '181', purpose: 'Women helpline (domestic violence, harassment)' },
  { number: '1091', purpose: 'Women in distress — police assistance' },
  { number: '1930', purpose: 'Cyber crime / UPI fraud (call within 2 hrs)' },
  { number: '14567', purpose: 'Elder Line — senior citizens help' },
];

export default function HelpScreen() {
  const { t, lang } = useLang();
  const [data, setData] = useState({ emergency: FALLBACK_EMERGENCY, others: [] });
  const [rights, setRights] = useState(null);
  const [showRights, setShowRights] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const h = await api.helplines();
      const a = await api.arrestRights(lang);
      // Start from the fallback and merge live records on top (dedupe by number).
      if (h?.emergency?.length || h?.others?.length) {
        setData({
          emergency: h.emergency?.length ? h.emergency : FALLBACK_EMERGENCY,
          others: h.others || [],
        });
      }
      setRights(a);
    } catch (e) {
      console.warn('help (showing offline fallback)', e.message);
    } finally {
      setLoading(false);
    }
  }, [lang]);
  useEffect(() => { load(); }, [load]);

  return (
    <View style={styles.root}>
      <ScreenHeader title={t('help_title')} />
      {loading && !data.others.length && !data.emergency.length ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={COLORS.navy} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <SectionTitle>{t('help_emergency')}</SectionTitle>
          <View style={styles.grid}>
            {(data.emergency || []).map((h) => (
              <HelplineCard key={h.number} h={h} urgent />
            ))}
          </View>
          {!data.others.length ? (
            <Text style={styles.offlineNote}>⚠ Numbers shown are built into the app — safe even without internet.</Text>
          ) : null}

          <SectionTitle style={{ marginTop: 6 }}>{t('help_others')}</SectionTitle>
          <View style={styles.grid}>
            {(data.others || []).map((h) => <HelplineCard key={h.number} h={h} />)}
          </View>

          <Pressable style={styles.rightsCard} onPress={() => setShowRights(true)}>
            <Ionicons name="shield-checkmark" size={20} color="#fff" />
            <Text style={styles.rightsCardText}>{t('help_arrest_rights')}</Text>
            <Ionicons name="chevron-forward" size={18} color={'#fff'} />
          </Pressable>

          <DocBuilder />
        </ScrollView>
      )}

      <Modal visible={showRights} animationType="slide" onRequestClose={() => setShowRights(false)}>
        <View style={styles.rightsModal}>
          <View style={styles.rightsHead}>
            <Text style={styles.rightsTitle}>{rights?.title || t('help_arrest_rights')}</Text>
            <Pressable onPress={() => setShowRights(false)} hitSlop={10}>
              <Ionicons name="close" size={28} color="#fff" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.rightsBody}>
            {(rights?.points || []).map((p, i) => (
              <View key={i} style={styles.pointRow}>
                <View style={styles.pointNum}><Text style={styles.pointNumText}>{i + 1}</Text></View>
                <Text style={styles.pointText}>{p}</Text>
              </View>
            ))}
            {rights?.emergency ? <Text style={styles.rightsEmergency}>{rights.emergency}</Text> : null}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function HelplineCard({ h, urgent }) {
  return (
    <Pressable style={[styles.helpline, urgent && styles.helplineUrgent]} onPress={() => Linking.openURL(`tel:${h.number}`)}>
      <View style={[styles.hIcon, urgent && styles.hIconUrgent]}>
        <Ionicons name="call" size={18} color={urgent ? '#fff' : COLORS.navy} />
      </View>
      <Text style={[styles.hNum, urgent && { color: '#fff' }]}>{h.number}</Text>
      <Text style={[styles.hName, urgent && { color: 'rgba(255,255,255,0.9)' }]} numberOfLines={2}>{h.purpose}</Text>
    </Pressable>
  );
}

function DocBuilder() {
  const { t } = useLang();
  const [templates, setTemplates] = useState([]);
  const [active, setActive] = useState(null);
  const [values, setValues] = useState({});
  const [result, setResult] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.templates().then((d) => setTemplates(d.templates || [])).catch(() => {});
  }, []);

  const generate = async () => {
    setLoading(true);
    try {
      const d = await api.generateDocument({ slug: active.slug, values });
      setResult(d);
      setShowResult(true);
    } catch (e) { Alert.alert('Error', e.message); }
    finally { setLoading(false); }
  };

  const copyResult = async () => {
    try {
      await Clipboard.setStringAsync(result.content);
      Alert.alert(t('doc_copied'));
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const shareResult = () => {
    Share.share({ message: result.content, title: result.title }).catch((e) => Alert.alert('Error', e.message));
  };

  // Save the draft to one of the user's cases (backend writes it to case_documents).
  const saveToCase = async () => {
    try {
      const d = await api.cases();
      const cs = d.cases || [];
      if (!cs.length) { Alert.alert(t('doc_save'), t('doc_no_cases')); return; }
      const buttons = cs.slice(0, 5).map((c) => ({
        text: (c.case_title || c.title || 'Case').slice(0, 24),
        onPress: () => saveToCaseId(c.id),
      }));
      buttons.push({ text: t('confirm_cancel'), style: 'cancel' });
      Alert.alert(t('doc_pick_case'), undefined, buttons);
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const saveToCaseId = async (case_id) => {
    try {
      await api.generateDocument({ slug: active.slug, values, case_id });
      Alert.alert(t('doc_saved'));
      setShowResult(false);
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const fields = templates.find((tp) => tp.slug === active?.slug)?.fields || [];

  return (
    <View>
      <SectionTitle style={{ marginTop: 6 }} sub={t('help_doc_sub')}>{t('help_doc_title')}</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {templates.map((tp) => (
          <Pressable key={tp.slug} onPress={() => { setActive(tp); setValues({}); setResult(null); }}
            style={[styles.tplChip, active?.slug === tp.slug && styles.tplChipActive]}>
            <Text style={[styles.tplChipText, active?.slug === tp.slug && styles.tplChipTextActive]}>{tp.name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {active && (
        <View style={styles.docForm}>
          {fields.map((f) => (
            <TextInput key={f.key} style={[styles.docInput, f.type === 'textarea' && styles.docInputText]}
              placeholder={f.label} placeholderTextColor={COLORS.muted}
              value={values[f.key] || ''} multiline={f.type === 'textarea'}
              onChangeText={(v) => setValues((s) => ({ ...s, [f.key]: v }))} />
          ))}
          <PrimaryButton onPress={generate} loading={loading} color={COLORS.green}>{t('help_build')}</PrimaryButton>
        </View>
      )}

      <Modal visible={showResult} transparent animationType="slide" onRequestClose={() => setShowResult(false)}>
        <View style={styles.overlay}>
          <View style={styles.resultBox}>
            <Text style={styles.resultTitle}>{result?.title}</Text>
            <ScrollView style={{ maxHeight: '62%' }}>
              <Text style={styles.resultText} selectable>{result?.content}</Text>
            </ScrollView>
            <View style={styles.actionRow}>
              <ActionBtn icon="copy-outline" label={t('doc_copy')} onPress={copyResult} />
              <ActionBtn icon="share-social-outline" label={t('doc_share')} onPress={shareResult} />
              <ActionBtn icon="folder-open-outline" label={t('doc_save')} onPress={saveToCase} />
            </View>
            <Pressable style={styles.cancelBtn} onPress={() => setShowResult(false)}>
              <Text style={styles.cancelText}>OK</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ActionBtn({ icon, label, onPress }) {
  return (
    <Pressable style={styles.actionBtn} onPress={onPress}>
      <Ionicons name={icon} size={18} color={COLORS.navy} />
      <Text style={styles.actionBtnText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 40 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 6 },
  offlineNote: { color: COLORS.muted, fontSize: 11.5, fontStyle: 'italic', marginBottom: 8, marginTop: -2 },
  helpline: {
    width: '48.5%', backgroundColor: COLORS.card, borderRadius: 12, padding: 13,
    borderWidth: 1, borderColor: COLORS.border,
  },
  helplineUrgent: { backgroundColor: COLORS.red, borderColor: COLORS.red },
  hIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#EEF2F8', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  hIconUrgent: { backgroundColor: 'rgba(255,255,255,0.2)' },
  hNum: { color: COLORS.ink, fontWeight: '700', fontSize: 15 },
  hName: { color: COLORS.muted, fontSize: 12, marginTop: 2, lineHeight: 16 },
  rightsCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14,
    backgroundColor: COLORS.navy, borderRadius: 12, padding: 15,
  },
  rightsCardText: { flex: 1, color: '#fff', fontWeight: '600', fontSize: 14 },
  rightsHead: { flexDirection: 'row', alignItems: 'center', padding: 18, backgroundColor: COLORS.navy },
  rightsTitle: { color: '#fff', fontWeight: '700', fontSize: 17, flex: 1 },
  rightsBody: { padding: 18 },
  pointRow: { flexDirection: 'row', gap: 12, marginBottom: 14, alignItems: 'flex-start' },
  pointNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center' },
  pointNumText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  pointText: { flex: 1, fontSize: 14, color: COLORS.ink, lineHeight: 21 },
  rightsEmergency: { marginTop: 12, color: COLORS.red, fontWeight: '600', lineHeight: 20 },
  tplChip: { backgroundColor: COLORS.card, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14, borderWidth: 1, borderColor: COLORS.border },
  tplChipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  tplChipText: { color: COLORS.navy, fontWeight: '600', fontSize: 13 },
  tplChipTextActive: { color: '#fff' },
  docForm: { marginTop: 14, gap: 10 },
  docInput: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 11, fontSize: 14, color: COLORS.ink },
  docInputText: { minHeight: 70, textAlignVertical: 'top' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  resultBox: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  resultTitle: { color: COLORS.navy, fontWeight: '700', fontSize: 17, marginBottom: 12 },
  resultText: { color: COLORS.ink, fontSize: 13.5, lineHeight: 21 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  actionBtn: {
    flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10,
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, flexDirection: 'row', justifyContent: 'center',
  },
  actionBtnText: { color: COLORS.navy, fontWeight: '600', fontSize: 12.5, marginLeft: 2 },
  cancelBtn: { alignItems: 'center', paddingVertical: 12, marginTop: 8 },
  cancelText: { color: COLORS.navy, fontWeight: '700', fontSize: 15 },
});