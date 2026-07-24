import { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StudentEducation, students } from '../data/education';

type Tab = 'overview' | 'homework' | 'tests' | 'results' | 'sources';

type Assignment = {
  id: string;
  studentId: string;
  kind: 'واجب' | 'اختبار';
  title: string;
  subject: string;
  maxScore: string;
  score?: string;
  published: boolean;
};

export function EducationSection({
  isAdmin,
  currentUserName,
  onBack,
}: {
  isAdmin: boolean;
  currentUserName: string;
  onBack: () => void;
}) {
  const visibleStudents = useMemo(
    () => (isAdmin ? students : students.filter((student) => student.name === currentUserName)),
    [currentUserName, isAdmin],
  );
  const [selected, setSelected] = useState<StudentEducation | null>(
    !isAdmin && visibleStudents.length === 1 ? visibleStudents[0] : null,
  );
  const [tab, setTab] = useState<Tab>('overview');
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [creating, setCreating] = useState(false);
  const [kind, setKind] = useState<'واجب' | 'اختبار'>('واجب');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [maxScore, setMaxScore] = useState('');

  const openStudent = (student: StudentEducation) => {
    setSelected(student);
    setTab('overview');
    setCreating(false);
  };

  const saveAssignment = () => {
    if (!selected || !title.trim() || !subject.trim() || !maxScore.trim()) {
      Alert.alert('بيانات ناقصة', 'اكتب العنوان والمادة والدرجة النهائية.');
      return;
    }
    setAssignments((current) => [
      {
        id: `${Date.now()}`,
        studentId: selected.id,
        kind,
        title: title.trim(),
        subject: subject.trim(),
        maxScore: maxScore.trim(),
        published: false,
      },
      ...current,
    ]);
    setTitle('');
    setSubject('');
    setMaxScore('');
    setCreating(false);
  };

  const updateScore = (id: string, score: string) => {
    setAssignments((current) => current.map((item) => (item.id === id ? { ...item, score } : item)));
  };

  const publishScore = (id: string) => {
    setAssignments((current) =>
      current.map((item) => (item.id === id ? { ...item, published: true } : item)),
    );
    Alert.alert('تم النشر', 'ظهرت النتيجة للطالب.');
  };

  if (!selected) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.content}>
        <PageHeader title="متابعة الدراسة" onBack={onBack} />
        <Text style={styles.lead}>اختر الطالب لعرض خطته وواجباته ونتائجه ومصادره.</Text>
        {visibleStudents.map((student) => (
          <Pressable
            key={student.id}
            onPress={() => openStudent(student)}
            style={({ pressed }) => [styles.studentCard, pressed && styles.pressed]}
          >
            <View style={styles.arrowCircle}><Text style={styles.arrow}>‹</Text></View>
            <View style={styles.studentInfo}>
              <Text style={styles.studentName}>{student.name}</Text>
              <Text style={styles.studentLevel}>{student.level}</Text>
              <Text style={styles.studentSchool}>{student.school}</Text>
              {student.note ? <Text style={styles.studentNote}>{student.note}</Text> : null}
            </View>
            <View style={styles.studentAvatar}><Text style={styles.studentAvatarText}>{student.name[0]}</Text></View>
          </Pressable>
        ))}
      </ScrollView>
    );
  }

  const studentAssignments = assignments.filter((item) => item.studentId === selected.id);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <PageHeader title={selected.name} onBack={() => (isAdmin ? setSelected(null) : onBack())} />
      <View style={styles.profileCard}>
        <Text style={styles.profileName}>{selected.name}</Text>
        <Text style={styles.profileLevel}>{selected.level}</Text>
        <Text style={styles.profileSchool}>{selected.school}</Text>
        {selected.note ? <Text style={styles.profileNote}>{selected.note}</Text> : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        <TabButton label="المصادر" active={tab === 'sources'} onPress={() => setTab('sources')} />
        <TabButton label="النتائج" active={tab === 'results'} onPress={() => setTab('results')} />
        <TabButton label="الاختبارات" active={tab === 'tests'} onPress={() => setTab('tests')} />
        <TabButton label="الواجبات" active={tab === 'homework'} onPress={() => setTab('homework')} />
        <TabButton label="الملخص" active={tab === 'overview'} onPress={() => setTab('overview')} />
      </ScrollView>

      {tab === 'overview' ? (
        <View>
          <SectionTitle title="المواد الدراسية" />
          {selected.subjects.map((item) => (
            <View key={item.name} style={styles.subjectCard}>
              <View style={styles.subjectTop}>
                {item.currentScore !== undefined ? (
                  <View style={styles.scoreBadge}><Text style={styles.scoreBadgeText}>{item.currentScore}</Text></View>
                ) : <View />}
                <Text style={styles.subjectName}>{item.name}</Text>
              </View>
              {item.focus ? <Text style={styles.subjectFocus}>{item.focus}</Text> : null}
            </View>
          ))}
        </View>
      ) : null}

      {tab === 'homework' || tab === 'tests' ? (
        <View>
          <View style={styles.sectionRow}>
            {isAdmin ? (
              <Pressable
                onPress={() => {
                  setKind(tab === 'tests' ? 'اختبار' : 'واجب');
                  setCreating((value) => !value);
                }}
                style={styles.addButton}
              >
                <Text style={styles.addButtonText}>+ إضافة</Text>
              </Pressable>
            ) : <View />}
            <SectionTitle title={tab === 'tests' ? 'الاختبارات' : 'الواجبات'} />
          </View>
          {creating ? (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>إضافة {kind} جديد</Text>
              <TextInput value={title} onChangeText={setTitle} placeholder="عنوان المهمة" style={styles.input} textAlign="right" />
              <TextInput value={subject} onChangeText={setSubject} placeholder="المادة" style={styles.input} textAlign="right" />
              <TextInput value={maxScore} onChangeText={setMaxScore} placeholder="الدرجة النهائية" keyboardType="numeric" style={styles.input} textAlign="right" />
              <Pressable onPress={saveAssignment} style={styles.saveButton}><Text style={styles.saveButtonText}>حفظ كمسودة</Text></Pressable>
              <Text style={styles.cameraHint}>📷 سيتم تفعيل التسليم بصورة مباشرة من الكاميرا عند ربط التخزين.</Text>
            </View>
          ) : null}
          {studentAssignments.filter((item) => item.kind === (tab === 'tests' ? 'اختبار' : 'واجب')).length === 0 ? (
            <EmptyState text={tab === 'tests' ? 'لا توجد اختبارات مضافة حتى الآن' : 'لا توجد واجبات مضافة حتى الآن'} />
          ) : (
            studentAssignments
              .filter((item) => item.kind === (tab === 'tests' ? 'اختبار' : 'واجب'))
              .map((item) => <AssignmentCard key={item.id} item={item} />)
          )}
        </View>
      ) : null}

      {tab === 'results' ? (
        <View>
          <SectionTitle title="النتائج" />
          {studentAssignments.length === 0 ? <EmptyState text="لم تُسجل نتائج جديدة حتى الآن" /> : null}
          {studentAssignments.map((item) => (
            <View key={item.id} style={styles.resultCard}>
              <View style={styles.resultHeader}>
                <Text style={[styles.status, item.published ? styles.published : styles.draft]}>
                  {item.published ? 'منشورة' : 'مسودة'}
                </Text>
                <View>
                  <Text style={styles.resultTitle}>{item.title}</Text>
                  <Text style={styles.resultSubject}>{item.subject} • {item.kind}</Text>
                </View>
              </View>
              {isAdmin ? (
                <View style={styles.gradeRow}>
                  <Pressable
                    disabled={!item.score || item.published}
                    onPress={() => publishScore(item.id)}
                    style={[styles.publishButton, (!item.score || item.published) && styles.disabled]}
                  >
                    <Text style={styles.publishButtonText}>{item.published ? 'تم النشر' : 'نشر الدرجة'}</Text>
                  </Pressable>
                  <TextInput
                    value={item.score ?? ''}
                    onChangeText={(value) => updateScore(item.id, value)}
                    placeholder={`من ${item.maxScore}`}
                    keyboardType="numeric"
                    editable={!item.published}
                    style={styles.gradeInput}
                    textAlign="center"
                  />
                </View>
              ) : item.published ? (
                <Text style={styles.studentGrade}>{item.score} من {item.maxScore}</Text>
              ) : (
                <Text style={styles.waitingGrade}>النتيجة لم تُنشر بعد</Text>
              )}
            </View>
          ))}
        </View>
      ) : null}

      {tab === 'sources' ? (
        <View>
          <SectionTitle title="مصادر الدراسة" />
          {selected.sources.map((source) => (
            <Pressable
              key={source.url}
              onPress={() => Linking.openURL(source.url)}
              style={({ pressed }) => [styles.sourceCard, pressed && styles.pressed]}
            >
              <Text style={styles.openSource}>فتح المصدر ←</Text>
              <View style={styles.sourceText}>
                <Text style={styles.sourceTitle}>{source.title} {source.official ? '✓' : ''}</Text>
                <Text style={styles.sourceDescription}>{source.description}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

function PageHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <Pressable onPress={onBack} style={styles.backButton}><Text style={styles.backText}>رجوع</Text></Pressable>
      <Text style={styles.headerTitle}>{title}</Text>
    </View>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function TabButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tab, active && styles.activeTab]}>
      <Text style={[styles.tabText, active && styles.activeTabText]}>{label}</Text>
    </Pressable>
  );
}

function EmptyState({ text }: { text: string }) {
  return <View style={styles.empty}><Text style={styles.emptyIcon}>📝</Text><Text style={styles.emptyText}>{text}</Text></View>;
}

function AssignmentCard({ item }: { item: Assignment }) {
  return (
    <View style={styles.assignmentCard}>
      <Text style={styles.assignmentTitle}>{item.title}</Text>
      <Text style={styles.assignmentMeta}>{item.subject} • الدرجة النهائية: {item.maxScore}</Text>
      <Text style={styles.assignmentStatus}>مطلوب</Text>
    </View>
  );
}

const colors = {
  navy: '#173B57',
  teal: '#2A8C82',
  ink: '#20303C',
  muted: '#70808E',
  border: '#E4E9ED',
  white: '#FFFFFF',
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F8FA' },
  content: { padding: 18, paddingBottom: 48 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  headerTitle: { fontSize: 23, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  backButton: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#E8F4F2' },
  backText: { color: colors.teal, fontWeight: '800' },
  lead: { color: colors.muted, textAlign: 'right', lineHeight: 22, marginBottom: 16 },
  studentCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, marginBottom: 12, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  pressed: { opacity: 0.8 },
  arrowCircle: { width: 32, height: 32, borderRadius: 11, backgroundColor: '#EDF5F4', justifyContent: 'center', alignItems: 'center' },
  arrow: { color: colors.teal, fontSize: 25 },
  studentInfo: { flex: 1, alignItems: 'flex-end' },
  studentName: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  studentLevel: { color: colors.navy, fontSize: 13, fontWeight: '700', marginTop: 3, textAlign: 'right' },
  studentSchool: { color: colors.muted, fontSize: 12, marginTop: 3, textAlign: 'right' },
  studentNote: { color: '#8A651D', fontSize: 11, marginTop: 7, textAlign: 'right', lineHeight: 17 },
  studentAvatar: { width: 48, height: 48, borderRadius: 17, backgroundColor: colors.navy, justifyContent: 'center', alignItems: 'center' },
  studentAvatarText: { color: colors.white, fontSize: 20, fontWeight: '800' },
  profileCard: { backgroundColor: colors.navy, borderRadius: 23, padding: 20, alignItems: 'flex-end' },
  profileName: { color: colors.white, fontSize: 25, fontWeight: '800' },
  profileLevel: { color: '#DCE8EF', marginTop: 5, fontSize: 15, fontWeight: '700' },
  profileSchool: { color: '#BFD4E1', marginTop: 4 },
  profileNote: { color: '#FFE2A6', marginTop: 12, textAlign: 'right', lineHeight: 20 },
  tabs: { flexDirection: 'row', gap: 8, paddingVertical: 17 },
  tab: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 13, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  activeTab: { backgroundColor: colors.teal, borderColor: colors.teal },
  tabText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  activeTabText: { color: colors.white },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: colors.ink, fontSize: 19, fontWeight: '800', textAlign: 'right', marginVertical: 12 },
  subjectCard: { padding: 16, borderRadius: 17, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, marginBottom: 10 },
  subjectTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subjectName: { flex: 1, color: colors.ink, fontWeight: '800', textAlign: 'right' },
  subjectFocus: { marginTop: 8, color: colors.muted, fontSize: 12, textAlign: 'right' },
  scoreBadge: { minWidth: 42, padding: 8, borderRadius: 12, backgroundColor: '#FFF4D8', alignItems: 'center' },
  scoreBadgeText: { color: '#8A651D', fontWeight: '800' },
  addButton: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.teal },
  addButtonText: { color: colors.white, fontWeight: '800' },
  formCard: { padding: 16, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  formTitle: { color: colors.ink, fontSize: 16, fontWeight: '800', textAlign: 'right', marginBottom: 12 },
  input: { height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 13, marginBottom: 10, backgroundColor: '#FAFBFC' },
  saveButton: { height: 48, borderRadius: 13, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  saveButtonText: { color: colors.white, fontWeight: '800' },
  cameraHint: { marginTop: 10, color: colors.muted, fontSize: 11, textAlign: 'right', lineHeight: 17 },
  empty: { alignItems: 'center', padding: 28, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  emptyIcon: { fontSize: 28 },
  emptyText: { color: colors.muted, marginTop: 8, textAlign: 'center' },
  assignmentCard: { padding: 16, borderRadius: 17, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, marginBottom: 10, alignItems: 'flex-end' },
  assignmentTitle: { color: colors.ink, fontWeight: '800', fontSize: 15 },
  assignmentMeta: { color: colors.muted, marginTop: 5, fontSize: 12 },
  assignmentStatus: { color: '#8A651D', backgroundColor: '#FFF4D8', paddingVertical: 5, paddingHorizontal: 10, borderRadius: 9, marginTop: 10, fontSize: 11, fontWeight: '700' },
  resultCard: { padding: 16, borderRadius: 17, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, marginBottom: 10 },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  resultTitle: { color: colors.ink, fontSize: 15, fontWeight: '800', textAlign: 'right' },
  resultSubject: { color: colors.muted, fontSize: 11, marginTop: 4, textAlign: 'right' },
  status: { fontSize: 10, paddingVertical: 5, paddingHorizontal: 8, borderRadius: 9, fontWeight: '800' },
  published: { color: '#28745E', backgroundColor: '#E6F6EF' },
  draft: { color: '#8A651D', backgroundColor: '#FFF4D8' },
  gradeRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  gradeInput: { width: 90, height: 45, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: '#FAFBFC' },
  publishButton: { flex: 1, height: 45, borderRadius: 12, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  publishButtonText: { color: colors.white, fontWeight: '800' },
  disabled: { opacity: 0.45 },
  studentGrade: { marginTop: 14, color: colors.teal, fontSize: 20, fontWeight: '800', textAlign: 'right' },
  waitingGrade: { marginTop: 14, color: colors.muted, textAlign: 'right' },
  sourceCard: { padding: 16, borderRadius: 17, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  sourceText: { flex: 1, alignItems: 'flex-end' },
  sourceTitle: { color: colors.ink, fontWeight: '800', textAlign: 'right' },
  sourceDescription: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 5, textAlign: 'right' },
  openSource: { color: colors.teal, fontSize: 11, fontWeight: '800' },
});
