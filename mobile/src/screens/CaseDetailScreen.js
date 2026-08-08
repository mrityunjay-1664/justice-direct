import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, ActivityIndicator, Pressable, TextInput, Alert, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import ScreenHeader from '../components/ScreenHeader';
import { Badge, PrimaryButton } from '../components/Card';
import { COLORS } from '../theme';
import { useLang } from '../i18n/LanguageContext';
import { api } from '../api/api';

const STATUS_ORDER = ['draft', 'filed', 'in_progress', 'resolved'];
const STATUS_LABEL = { draft: 'Draft', filed: 'Filed', in_progress: 'In Progress', resolved: 'Resolved' };
const STATUS_COLOR = { draft: COLORS.muted, filed: COLORS.amber, in_progress: COLORS.navy, resolved: COLORS.green };

// A case as a live tracker: metadata you can edit, a status you can move, a
// timeline of events, and the documents generated & saved for it.
export default function CaseDetailScreen({ route, navigation }) {
  const { t } = useLang();
  const { id } = route.params || {};
  const [c, setC] = useState(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [editModal, setEditModal] = useState(false);
  const [e, setE] = useState({ case_no: '', filed_with: '', next_date: '', notes: '' });
  const [updating, setUpdating] = useState(false);
  const [viewDoc, setViewDoc] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api.getCase(id);
      setC(d.case);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const addNote = async () => {
    if (!note.trim()) return;
    setSaving(true);
    try {
      await api.addEvent(id, { type: 'note', detail: note.trim() });
      setNote('');
      await load();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const statusColor = (c ? STATUS_COLOR[c.status] : COLORS.muted);

  // Moving status backward, or jumping more than one step forward, is notable:
  // confirm so a stray tap can't silently close a case you're still tracking.
  const setStatus = (s) => {
    if (!c || s === c.status) return;
    const target = STATUS_ORDER.indexOf(s);
    const current = STATUS_ORDER.indexOf(c.status);
    const confirm = target < current || target > current + 1;
    const doIt = () => {
      api.updateCase(c.id, { status: s })
        .then(load)
        .catch((err2) => Alert.alert('Error', err2.message));
    };
    if (confirm) {
      Alert.alert(
        t('cases_confirm_title'),
        `${t('cases_confirm_body')} "${STATUS_LABEL[s]}"?`,
        [
          { text: t('confirm_cancel'), style: 'cancel' },
          { text: t('confirm_ok'), onPress: doIt },
        ]
      );
    } else {
      doIt();
    }
  };

  const openEdit = () => {
    setE({ case_no: c.case_no || '', filed_with: c.filed_with || '', next_date: c.next_date || '', notes: c.notes || '' });
    setEditModal(true);
  };

  const saveEdit = async () => {
    setUpdating(true);
    try {
      await api.updateCase(c.id, {
        case_no: e.case_no.trim(),
        filed_with: e.filed_with.trim(),
        next_date: e.next_date.trim(),
        notes: e.notes.trim(),
      });
      setEditModal(false);
      await load();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setUpdating(false);
    }
  };

  const confirmDelete = () => {
    Alert.alert(
      t('cases_delete_title'),
      `${t('cases_delete_body')} "${c.case_title}"?`,
      [
        { text: t('confirm_cancel'), style: 'cancel' },
        {
          text: t('confirm_delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteCase(c.id);
              navigation.goBack();
            } catch (err) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  const eventMeta = (type) => {
    switch (type) {
      case 'created': return { icon: 'create-outline', color: COLORS.navy, label: t('ev_created') };
      case 'status': return { icon: 'git-commit-outline', color: COLORS.amber, label: t('ev_status') };
      case 'filed': return { icon: 'document-text-outline', color: COLORS.green, label: t('ev_filed') };
      case 'hearing': return { icon: 'gavel-outline', color: COLORS.navy, label: t('ev_hearing') };
      default: return { icon: 'chatbubble-ellipses-outline', color: COLORS.muted, label: t('ev_note') };
    }
  };

  const fmtDate = (iso) => (iso ? iso.replace('T', ' ').slice(0, 16) : '');

  if (loading) {
    return (
      <View style={styles.root}>
        <ScreenHeader title={t('case_detail_title')} onBack={() => navigation.goBack()} />
        <ActivityIndicator style={{ marginTop: 40 }} color={COLORS.navy} />
      </View>
    );
  }

  if (!c) {
    return (
      <View style={styles.root}>
        <ScreenHeader title={t('case_detail_title')} onBack={() => navigation.goBack()} />
        <Text style={styles.missing}>{t('network_error')}</Text>
      </View>
    );
  }

  const events = (c.events || []).slice().reverse();
  const docs = (c.documents || []).slice().reverse();

  return (
    <View style={styles.root}>
      <ScreenHeader title={t('case_detail_title')} onBack={() => navigation.goBack()} />

      {/* quick actions */}
      <View style={styles.actions}>
        <Pressable style={[styles.action, styles.actionPrimary]} onPress={openEdit}>
          <Ionicons name="create-outline" size={16} color="#fff" />
          <Text style={styles.actionTextPrimary}>{t('case_edit')}</Text>
        </Pressable>
        <Pressable style={[styles.action, styles.actionDanger]} onPress={confirmDelete}>
          <Ionicons name="trash-outline" size={16} color="#fff" />
          <Text style={styles.actionTextPrimary}>{t('cases_title_delete_short')}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* header card */}
        <View style={styles.headCard}>
          <Text style={styles.title}>{c.case_title}</Text>
          <View style={styles.statusRow}>
            {STATUS_ORDER.map((s) => {
              const active = s === c.status;
              const isDone = STATUS_ORDER.indexOf(c.status) > STATUS_ORDER.indexOf(s);
              return (
                <Pressable key={s} onPress={() => setStatus(s)} hitSlop={6}
                  style={[styles.statusChip, active && { backgroundColor: STATUS_COLOR[s], borderColor: STATUS_COLOR[s] }]}>
                  <Text style={[styles.statusChipText, active && styles.statusChipTextActive]}>{STATUS_LABEL[s]}</Text>
                  {isDone ? <Ionicons name="checkmark" size={11} color={COLORS.green} style={{ marginLeft: 3 }} /> : null}
                </Pressable>
              );
            })}
          </View>
          {c.case_no ? <Text style={styles.meta}>{t('case_no')}: {c.case_no}</Text> : null}
          {c.filed_with ? <Text style={styles.meta}>{t('case_filed_with')}: {c.filed_with}</Text> : null}
          {c.next_date ? <Text style={styles.meta}>{t('case_next_date')}: {c.next_date}</Text> : null}
          {c.notes ? <Text style={styles.notes}>{c.notes}</Text> : null}
        </View>

        {/* saved documents */}
        {docs.length > 0 ? (
          <>
            <Text style={styles.section}>{t('case_docs')}</Text>
            {docs.map((d) => (
              <Pressable key={d.id} style={styles.docRow} onPress={() => setViewDoc(d)}>
                <Ionicons name="document-text-outline" size={18} color={COLORS.green} />
                <Text style={styles.docTitle} numberOfLines={1}>{d.title}</Text>
                <Ionicons name="chevron-forward" size={15} color={COLORS.muted} />
              </Pressable>
            ))}
          </>
        ) : null}

        {/* timeline */}
        <Text style={styles.section}>{t('case_timeline')}</Text>
        {events.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="time-outline" size={40} color={COLORS.muted} />
            <Text style={styles.empty}>{t('case_events_empty')}</Text>
          </View>
        ) : (
          <View>
            {events.map((ev, i) => {
              const m = eventMeta(ev.type);
              const isLast = i === events.length - 1;
              return (
                <View key={ev.id} style={styles.evRow}>
                  <View style={styles.evRail}>
                    <View style={[styles.evDot, { backgroundColor: m.color }]}>
                      <Ionicons name={m.icon} size={14} color="#fff" />
                    </View>
                    {!isLast ? <View style={styles.evLine} /> : null}
                  </View>
                  <View style={styles.evBody}>
                    <View style={styles.evHead}>
                      <Text style={[styles.evType, { color: m.color }]}>{m.label}</Text>
                      <Text style={styles.evDate}>{fmtDate(ev.created_at)}</Text>
                    </View>
                    <Text style={styles.evDetail}>{ev.detail}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* add a note */}
        <Text style={styles.section}>{t('case_add_note')}</Text>
        <TextInput
          style={styles.input}
          value={note}
          onChangeText={setNote}
          placeholder={t('case_note_ph')}
          placeholderTextColor={COLORS.muted}
          multiline
        />
        <PrimaryButton onPress={addNote} loading={saving} color={COLORS.navy}>
          {t('case_add_btn')}
        </PrimaryButton>
      </ScrollView>

      {/* edit details modal */}
      <Modal visible={editModal} transparent animationType="slide" onRequestClose={() => setEditModal(false)}>
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{t('case_edit')}</Text>
            <Field ph={t('case_no')} v={e.case_no} onChange={(v) => setE((s) => ({ ...s, case_no: v }))} />
            <Field ph={t('case_filed_with')} v={e.filed_with} onChange={(v) => setE((s) => ({ ...s, filed_with: v }))} />
            <Field ph={t('case_next_date')} v={e.next_date} onChange={(v) => setE((s) => ({ ...s, next_date: v }))} />
            <TextInput
              style={[styles.input, styles.inputArea]}
              placeholder={t('case_notes')} placeholderTextColor={COLORS.muted}
              value={e.notes} onChangeText={(v) => setE((s) => ({ ...s, notes: v }))} multiline
            />
            <View style={styles.modalActions}>
              <PrimaryButton onPress={saveEdit} loading={updating} color={COLORS.green} style={{ flex: 1 }}>
                {t('case_save')}
              </PrimaryButton>
              <Pressable style={styles.cancelBtn} onPress={() => setEditModal(false)}>
                <Text style={styles.cancelText}>{t('confirm_cancel')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* view saved document modal */}
      <Modal visible={!!viewDoc} transparent animationType="slide" onRequestClose={() => setViewDoc(null)}>
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{viewDoc?.title}</Text>
            <ScrollView style={{ maxHeight: '70%' }}>
              <Text style={styles.docContent} selectable>{viewDoc?.content}</Text>
            </ScrollView>
            <Pressable style={styles.cancelBtn} onPress={() => setViewDoc(null)}>
              <Text style={styles.cancelText}>OK</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Field({ ph, v, onChange }) {
  return (
    <TextInput
      style={styles.input}
      placeholder={ph} placeholderTextColor={COLORS.muted}
      value={v} onChangeText={onChange}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  missing: { color: COLORS.muted, textAlign: 'center', marginTop: 30 },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 12 },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 12 },
  actionPrimary: { backgroundColor: COLORS.navy },
  actionDanger: { backgroundColor: COLORS.red },
  actionTextPrimary: { color: '#fff', fontWeight: '700', fontSize: 14 },
  headCard: {
    backgroundColor: COLORS.card, borderRadius: 12, padding: 16, marginTop: 12,
    borderWidth: 1, borderColor: COLORS.border, marginBottom: 18,
  },
  title: { color: COLORS.ink, fontSize: 17, fontWeight: '700' },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, marginBottom: 6 },
  statusChip: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, backgroundColor: '#fff',
  },
  statusChipText: { color: COLORS.navy, fontSize: 12, fontWeight: '600' },
  statusChipTextActive: { color: '#fff', fontWeight: '700' },
  meta: { color: COLORS.muted, fontSize: 12.5, marginTop: 5 },
  notes: { color: COLORS.muted, fontSize: 13, marginTop: 10, lineHeight: 18 },
  section: { color: COLORS.navy, fontWeight: '700', fontSize: 15, marginBottom: 12, marginTop: 6 },
  emptyBox: { alignItems: 'center', paddingVertical: 30 },
  empty: { color: COLORS.muted, fontSize: 13, marginTop: 8, textAlign: 'center' },
  evRow: { flexDirection: 'row' },
  evRail: { alignItems: 'center', width: 34 },
  evDot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  evLine: { width: 3, flex: 1, backgroundColor: COLORS.border, marginTop: 2 },
  evBody: { flex: 1, paddingLeft: 8, paddingBottom: 20 },
  evHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  evType: { fontSize: 13, fontWeight: '700' },
  evDate: { color: COLORS.muted, fontSize: 11 },
  evDetail: { color: COLORS.ink, fontSize: 13, marginTop: 4, lineHeight: 18 },
  docRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.card,
    borderRadius: 10, padding: 13, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border,
  },
  docTitle: { flex: 1, color: COLORS.ink, fontWeight: '600', fontSize: 14 },
  docContent: { color: COLORS.ink, fontSize: 13.5, lineHeight: 21 },
  input: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 12,
    fontSize: 14, color: COLORS.ink, marginBottom: 12, backgroundColor: COLORS.card,
  },
  inputArea: { minHeight: 70, textAlignVertical: 'top' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  modalTitle: { color: COLORS.navy, fontWeight: '700', fontSize: 17, marginBottom: 14 },
  modalActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cancelBtn: { alignItems: 'center', paddingVertical: 12 },
  cancelText: { color: COLORS.muted, fontWeight: '600' },
});