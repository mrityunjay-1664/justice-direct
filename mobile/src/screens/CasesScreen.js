import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, Pressable, TextInput, Alert, Modal,
} from 'react-native';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import ScreenHeader from '../components/ScreenHeader';
import { Badge, PrimaryButton } from '../components/Card';
import { COLORS, FONTS } from '../theme';
import { useLang } from '../i18n/LanguageContext';
import { api } from '../api/api';

// Backend statuses: draft → filed → in_progress → resolved
const STATUS_ORDER = ['draft', 'filed', 'in_progress', 'resolved'];
const STATUS_LABEL = { draft: 'Draft', filed: 'Filed', in_progress: 'In Progress', resolved: 'Resolved' };
const STATUS_COLOR = { draft: COLORS.muted, filed: COLORS.amber, in_progress: COLORS.navy, resolved: COLORS.green };

export default function CasesScreen() {
  const { t } = useLang();
  const route = useRoute();
  const navigation = useNavigation();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [saving, setSaving] = useState(false);

  // EntryDetail can navigate here with { prefilled }
  useEffect(() => {
    if (route.params?.prefilled) {
      setTitle(route.params.prefilled);
      setModal(true);
    }
  }, [route.params?.prefilled]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api.cases();
      setCases(d.cases || []);
    } catch (e) {
      console.warn('cases', e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload whenever the tab regains focus, so edits/status/delete made in
  // CaseDetail are reflected immediately when navigating back.
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const create = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      await api.createCase({ case_title: title.trim(), notes: desc.trim() });
      setModal(false);
      setTitle('');
      setDesc('');
      await load();
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const setStatus = (c, status) => {
    if (status === c.status) return;
    const target = STATUS_ORDER.indexOf(status);
    const current = STATUS_ORDER.indexOf(c.status);
    // Moving backward, or skipping more than one step forward, is a notable change:
    // confirm so a stray tap can't silently close a case you're still tracking.
    if (target < current || target > current + 1) {
      Alert.alert(
        t('cases_confirm_title'),
        `${t('cases_confirm_body')} "${STATUS_LABEL[status]}"?`,
        [
          { text: t('confirm_cancel'), style: 'cancel' },
          { text: t('confirm_ok'), onPress: () => doSetStatus(c, status) },
        ]
      );
    } else {
      doSetStatus(c, status);
    }
  };

  const doSetStatus = async (c, status) => {
    try {
      await api.updateCase(c.id, { status });
      await load();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const confirmDelete = (c) => {
    Alert.alert(
      t('cases_delete_title'),
      `${t('cases_delete_body')} "${c.case_title || c.title}"?`,
      [
        { text: t('confirm_cancel'), style: 'cancel' },
        {
          text: t('confirm_delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteCase(c.id);
              await load();
            } catch (e) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.root}>
      <ScreenHeader title={t('cases_title')} />
      <View style={styles.topRow}>
        <PrimaryButton onPress={() => setModal(true)} style={styles.newBtn}>
          {t('cases_new')}
        </PrimaryButton>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 30 }} color={COLORS.navy} />
      ) : cases.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="folder-open-outline" size={44} color={COLORS.muted} />
          <Text style={styles.empty}>{t('cases_empty')}</Text>
        </View>
      ) : (
        <FlatList
          contentContainerStyle={styles.list}
          data={cases}
          keyExtractor={(c) => String(c.id)}
          renderItem={({ item }) => (
            <Pressable style={styles.caseCard} onPress={() => navigation.navigate('CaseDetail', { id: item.id })}>
              <View style={styles.caseHead}>
                <Text style={styles.caseTitle} numberOfLines={1}>{item.case_title || item.title}</Text>
                <View style={styles.headRight}>
                  <Badge color={STATUS_COLOR[item.status] || COLORS.muted}>{STATUS_LABEL[item.status] || item.status}</Badge>
                  <Pressable hitSlop={8} onPress={() => confirmDelete(item)}>
                    <Ionicons name="trash-outline" size={17} color={COLORS.red} />
                  </Pressable>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.muted} />
                </View>
              </View>
              {item.notes ? <Text style={styles.caseDesc} numberOfLines={2}>{item.notes}</Text> : null}
              <View style={styles.caseMeta}>
                <Text style={styles.metaText}>
                  {(item.events ? item.events.length : 0)} steps · {item.created_at ? item.created_at.slice(0, 10) : ''}
                </Text>
              </View>
              {/* status stepper — like a shipment tracker */}
              <View style={styles.stepper}>
                {STATUS_ORDER.map((s, i) => (
                  <View key={s} style={styles.stepCol}>
                    <View style={styles.stepRow}>
                      <Pressable onPress={() => setStatus(item, s)} hitSlop={6}
                        style={[styles.stepDot, { backgroundColor: item.status === s ? STATUS_COLOR[s] : COLORS.border }]} />
                      {i < STATUS_ORDER.length - 1 ? <View style={[styles.stepLine, { backgroundColor: STATUS_ORDER.indexOf(item.status) > i ? COLORS.green : COLORS.border }]} /> : null}
                    </View>
                    <Text style={[styles.stepLabel, item.status === s && styles.stepLabelActive]}>
                      {STATUS_LABEL[s]}
                    </Text>
                  </View>
                ))}
              </View>
            </Pressable>
          )}
        />
      )}

      <Modal visible={modal} transparent animationType="slide" onRequestClose={() => setModal(false)}>
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{t('cases_new')}</Text>
            <TextInput
              style={styles.input}
              placeholder={t('cases_add_placeholder')}
              placeholderTextColor={COLORS.muted}
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={[styles.input, styles.inputArea]}
              placeholder="Details / FIR no / court…"
              placeholderTextColor={COLORS.muted}
              value={desc}
              onChangeText={setDesc}
              multiline
            />
            <PrimaryButton onPress={create} loading={saving} color={COLORS.green}>
              {t('cases_new')}
            </PrimaryButton>
            <Pressable style={styles.cancelBtn} onPress={() => setModal(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  topRow: { padding: 16, paddingBottom: 4 },
  newBtn: { backgroundColor: COLORS.navy },
  list: { padding: 16, paddingBottom: 40 },
  caseCard: {
    backgroundColor: COLORS.card, borderRadius: 12, padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  caseHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  caseTitle: { flex: 1, color: COLORS.ink, fontWeight: '700', fontSize: 15 },
  caseDesc: { color: COLORS.muted, fontSize: 13, marginTop: 6, lineHeight: 18 },
  caseMeta: { marginTop: 8 },
  metaText: { color: COLORS.muted, fontSize: 12 },
  stepper: { flexDirection: 'row', marginTop: 14 },
  stepCol: { flex: 1, alignItems: 'center' },
  stepRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  stepDot: {
    width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: '#fff',
  },
  stepLine: { height: 3, flex: 1, alignSelf: 'center', marginHorizontal: -2 },
  stepLabel: { color: COLORS.muted, fontSize: 9.5, marginTop: 6, textAlign: 'center' },
  stepLabelActive: { color: COLORS.navy, fontWeight: '700' },
  emptyBox: { alignItems: 'center', padding: 40 },
  empty: { color: COLORS.muted, textAlign: 'center', fontSize: 14, marginTop: 12 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  modalTitle: { color: COLORS.navy, fontWeight: '700', fontSize: 18, marginBottom: 14 },
  input: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 12,
    fontSize: 14, color: COLORS.ink, marginBottom: 12,
  },
  inputArea: { minHeight: 80, textAlignVertical: 'top' },
  cancelBtn: { alignItems: 'center', paddingVertical: 12 },
  cancelText: { color: COLORS.muted, fontWeight: '600' },
});