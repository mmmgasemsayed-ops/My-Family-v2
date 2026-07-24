import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Linking,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { supabase } from './utils/supabase';
import { EducationSection } from './src/screens/EducationSection';

type FamilyProfile = {
  id: string;
  household_id: string;
  display_name: string;
  relation: string;
  role: 'admin' | 'member';
};

type Screen = 'dashboard' | 'education' | 'worship' | 'expenses' | 'location' | 'tasks' | 'familyTree';

type ModuleCard = {
  title: string;
  subtitle: string;
  icon: string;
  color: string;
};

const modules: ModuleCard[] = [
  { title: 'الدراسة', subtitle: 'الواجبات والاختبارات والنتائج', icon: '📚', color: '#E8F0FF' },
  { title: 'العبادات', subtitle: 'القرآن والصلاة', icon: '🕌', color: '#E6F6EF' },
  { title: 'المصروفات', subtitle: 'تسجيل ومتابعة المصروفات', icon: '💳', color: '#F2EAFF' },
  { title: 'موقعي', subtitle: 'فتح الخريطة ومشاركة الموقع', icon: '📍', color: '#FFE9E6' },
  { title: 'المهام', subtitle: 'إضافة ومتابعة المهام', icon: '✅', color: '#EAF4E2' },
  { title: 'شجرة العائلة', subtitle: 'الأفراد والفروع العائلية', icon: '🌳', color: '#F4EDE4' },
];

export default function App() {
  const [profile, setProfile] = useState<FamilyProfile | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [initializing, setInitializing] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [screen, setScreen] = useState<Screen>('dashboard');

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user && active) {
        await loadProfile(data.session.user.id);
      }
      if (active) setInitializing(false);
    };

    restoreSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) setProfile(null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const loadProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('family_members')
      .select('id, household_id, display_name, relation, role')
      .eq('auth_user_id', userId)
      .single();

    if (error || !data) {
      await supabase.auth.signOut();
      Alert.alert('الحساب غير مربوط', 'الحساب صحيح لكنه غير مربوط بأحد أفراد الأسرة.');
      return false;
    }

    setProfile(data as FamilyProfile);
    return true;
  };

  const signIn = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('بيانات ناقصة', 'اكتب البريد الإلكتروني وكلمة المرور أولًا.');
      return;
    }

    setSigningIn(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      Alert.alert('تعذر تسجيل الدخول', 'تأكد من البريد الإلكتروني وكلمة المرور.');
      setSigningIn(false);
      return;
    }

    await loadProfile(data.user.id);
    setSigningIn(false);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setScreen('dashboard');
    setPassword('');
  };

  if (initializing) {
    return (
      <SafeAreaView style={styles.loadingPage}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={colors.teal} />
        <Text style={styles.loadingText}>جاري فتح My Family...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      {profile ? (
        screen === 'education' ? (
          <EducationSection
            isAdmin={profile.role === 'admin'}
            currentUserName={profile.display_name}
            onBack={() => setScreen('dashboard')}
          />
        ) : screen === 'dashboard' ? (
          <Dashboard profile={profile} onLogout={signOut} onOpenScreen={setScreen} />
        ) : (
          <SimpleSection screen={screen} profile={profile} onBack={() => setScreen('dashboard')} />
        )
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.loginPage} keyboardShouldPersistTaps="handled">
            <View style={styles.brandMark}>
              <Text style={styles.brandEmoji}>🏡</Text>
            </View>
            <Text style={styles.brandName}>My Family</Text>
            <Text style={styles.brandArabic}>عائلتي في مكان واحد</Text>

            <View style={styles.loginCard}>
              <Text style={styles.cardTitle}>تسجيل الدخول</Text>
              <Text style={styles.cardHint}>أدخل بيانات حسابك للوصول إلى مساحتك الخاصة</Text>

              <Text style={styles.label}>البريد الإلكتروني</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="اكتب البريد الإلكتروني"
                placeholderTextColor="#9AA4B2"
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
                textAlign="right"
              />

              <Text style={styles.label}>كلمة المرور</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="اكتب كلمة المرور"
                placeholderTextColor="#9AA4B2"
                secureTextEntry
                style={styles.input}
                textAlign="right"
                onSubmitEditing={signIn}
              />

              <Pressable
                onPress={signIn}
                disabled={signingIn}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.buttonPressed,
                  signingIn && styles.buttonDisabled,
                ]}
              >
                {signingIn ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.primaryButtonText}>دخول آمن</Text>
                )}
              </Pressable>
            </View>

            <Text style={styles.privacyText}>🔒 بيانات الأسرة خاصة ولا يراها إلا أصحاب الصلاحية</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

function Dashboard({
  profile,
  onLogout,
  onOpenScreen,
}: {
  profile: FamilyProfile;
  onLogout: () => void;
  onOpenScreen: (screen: Screen) => void;
}) {
  const [news, setNews] = useState<string[]>([]);
  const [memberCount, setMemberCount] = useState(0);
  const [taskCount, setTaskCount] = useState(0);

  useEffect(() => {
    const loadDashboard = async () => {
      const [{ data: newsData }, { count: members }, { count: tasks }] = await Promise.all([
        supabase.from('family_news').select('title').eq('household_id', profile.household_id).eq('active', true).order('created_at', { ascending: false }).limit(5),
        supabase.from('family_members').select('id', { count: 'exact', head: true }).eq('household_id', profile.household_id).eq('active', true),
        supabase.from('family_tasks').select('id', { count: 'exact', head: true }).eq('household_id', profile.household_id).eq('completed', false),
      ]);
      setNews((newsData ?? []).map((item) => item.title));
      setMemberCount(members ?? 0);
      setTaskCount(tasks ?? 0);
    };
    loadDashboard();
  }, [profile.household_id]);

  const today = new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long', day: 'numeric', month: 'long',
  }).format(new Date());

  return (
    <ScrollView style={styles.dashboard} contentContainerStyle={styles.dashboardContent}>
      <View style={styles.topBar}>
        <Pressable onPress={onLogout} hitSlop={12}><Text style={styles.logout}>خروج</Text></Pressable>
        <View style={styles.userBlock}>
          <View><Text style={styles.welcome}>أهلًا يا {profile.display_name}</Text><Text style={styles.role}>{profile.role === 'admin' ? 'مدير العائلة' : profile.relation}</Text></View>
          <View style={styles.avatar}><Text style={styles.avatarText}>{profile.display_name.charAt(0)}</Text></View>
        </View>
      </View>

      <NewsTicker messages={news} />

      <View style={styles.hero}>
        <Text style={styles.heroEyebrow}>{today}</Text><Text style={styles.heroTitle}>{getGreeting()} 👋</Text><Text style={styles.heroText}>تابع أسرتك واطمئن عليهم من مكان واحد</Text>
        <View style={styles.heroStats}>
          <Stat value={`${memberCount}`} label="أفراد الأسرة" /><View style={styles.statDivider} /><Stat value="0" label="تنبيهات اليوم" /><View style={styles.statDivider} /><Stat value={`${taskCount}`} label="مهام قادمة" />
        </View>
      </View>

      <View style={styles.sectionHeader}><Text style={styles.sectionAction}>عرض الكل</Text><Text style={styles.sectionTitle}>أقسام My Family</Text></View>
      <View style={styles.grid}>
        {modules.map((item) => (
          <Pressable key={item.title} onPress={() => {
            const target: Record<string, Screen> = { 'الدراسة': 'education', 'العبادات': 'worship', 'المصروفات': 'expenses', 'موقعي': 'location', 'المهام': 'tasks', 'شجرة العائلة': 'familyTree' };
            onOpenScreen(target[item.title]);
          }} style={({ pressed }) => [styles.moduleCard, pressed && styles.modulePressed]}>
            <View style={[styles.moduleIcon, { backgroundColor: item.color }]}><Text style={styles.moduleEmoji}>{item.icon}</Text></View>
            <Text style={styles.moduleTitle}>{item.title}</Text><Text style={styles.moduleSubtitle}>{item.subtitle}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.noticeCard}><Text style={styles.noticeIcon}>🔔</Text><View style={styles.noticeTextBlock}><Text style={styles.noticeTitle}>ملخص اليوم</Text><Text style={styles.noticeText}>{taskCount ? `لديكم ${taskCount} مهام غير مكتملة.` : 'لا توجد مهام معلقة حاليًا.'}</Text></View></View>
    </ScrollView>
  );
}

type DbItem = { id: string; title?: string; entry_text?: string; amount?: number; completed?: boolean; display_name?: string; relation?: string };

function SimpleSection({ screen, profile, onBack }: { screen: Exclude<Screen, 'dashboard' | 'education'>; profile: FamilyProfile; onBack: () => void }) {
  const [items, setItems] = useState<DbItem[]>([]);
  const [value, setValue] = useState('');
  const [amount, setAmount] = useState('');
  const [relation, setRelation] = useState('فرد من الأسرة');
  const [prayers, setPrayers] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  const config = { worship: { title: 'العبادات', icon: '🕌' }, expenses: { title: 'المصروفات', icon: '💳' }, location: { title: 'موقعي', icon: '📍' }, tasks: { title: 'المهام', icon: '✅' }, familyTree: { title: 'شجرة العائلة', icon: '🌳' } }[screen];
  const today = new Date().toISOString().slice(0, 10);

  const loadData = async () => {
    setLoading(true);
    if (screen === 'worship') {
      const [{ data: prayerRows }, { data: quranRows }] = await Promise.all([
        supabase.from('worship_prayers').select('prayer_name, completed').eq('family_member_id', profile.id).eq('prayer_date', today),
        supabase.from('quran_tracking').select('id, entry_text').eq('family_member_id', profile.id).order('created_at', { ascending: false }),
      ]);
      const prayerMap: Record<string, boolean> = {};
      (prayerRows ?? []).forEach((row) => { prayerMap[row.prayer_name] = row.completed; });
      setPrayers(prayerMap); setItems(quranRows ?? []);
    } else if (screen === 'expenses') {
      const { data } = await supabase.from('family_expenses').select('id, title, amount').eq('household_id', profile.household_id).order('created_at', { ascending: false }); setItems(data ?? []);
    } else if (screen === 'tasks') {
      const { data } = await supabase.from('family_tasks').select('id, title, completed').eq('household_id', profile.household_id).order('created_at', { ascending: false }); setItems(data ?? []);
    } else if (screen === 'familyTree') {
      const { data } = await supabase.from('family_members').select('id, display_name, relation').eq('household_id', profile.household_id).eq('active', true).order('created_at'); setItems(data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [screen]);

  const addItem = async () => {
    if (!value.trim()) return;
    let error = null;
    if (screen === 'worship') ({ error } = await supabase.from('quran_tracking').insert({ household_id: profile.household_id, family_member_id: profile.id, entry_text: value.trim() }));
    if (screen === 'expenses') {
      const numericAmount = Number(amount.replace(',', '.'));
      if (!Number.isFinite(numericAmount) || numericAmount < 0) return Alert.alert('قيمة غير صحيحة', 'اكتب مبلغًا صحيحًا.');
      ({ error } = await supabase.from('family_expenses').insert({ household_id: profile.household_id, created_by: profile.id, title: value.trim(), amount: numericAmount }));
    }
    if (screen === 'tasks') ({ error } = await supabase.from('family_tasks').insert({ household_id: profile.household_id, created_by: profile.id, title: value.trim() }));
    if (screen === 'familyTree') {
      if (profile.role !== 'admin') return Alert.alert('غير مسموح', 'إضافة أفراد الأسرة متاحة لمدير العائلة فقط.');
      ({ error } = await supabase.from('family_members').insert({ household_id: profile.household_id, display_name: value.trim(), relation: relation.trim() || 'فرد من الأسرة', role: 'member', active: true }));
    }
    if (error) return Alert.alert('تعذر الحفظ', error.message);
    setValue(''); setAmount(''); await loadData();
  };

  const togglePrayer = async (prayer: string) => {
    const completed = !prayers[prayer];
    const { error } = await supabase.from('worship_prayers').upsert({ household_id: profile.household_id, family_member_id: profile.id, prayer_date: today, prayer_name: prayer, completed }, { onConflict: 'family_member_id,prayer_date,prayer_name' });
    if (error) return Alert.alert('تعذر الحفظ', error.message);
    setPrayers((current) => ({ ...current, [prayer]: completed }));
  };

  const toggleTask = async (item: DbItem) => {
    const { error } = await supabase.from('family_tasks').update({ completed: !item.completed, updated_at: new Date().toISOString() }).eq('id', item.id);
    if (error) return Alert.alert('تعذر التحديث', error.message); await loadData();
  };

  const deleteItem = async (item: DbItem) => {
    const table = screen === 'worship' ? 'quran_tracking' : screen === 'expenses' ? 'family_expenses' : screen === 'tasks' ? 'family_tasks' : 'family_members';
    const { error } = screen === 'familyTree' ? await supabase.from(table).update({ active: false }).eq('id', item.id) : await supabase.from(table).delete().eq('id', item.id);
    if (error) return Alert.alert('تعذر الحذف', error.message); await loadData();
  };

  return (
    <ScrollView style={styles.sectionPage} contentContainerStyle={styles.sectionPageContent}>
      <View style={styles.sectionTopBar}><Pressable onPress={onBack} style={styles.sectionBackButton}><Text style={styles.sectionBackText}>رجوع</Text><Text style={styles.sectionBackArrow}>‹</Text></Pressable><Text style={styles.sectionPageTitle}>{config.title}</Text><View style={styles.sectionTopSpacer} /></View>
      <View style={styles.sectionHero}><Text style={styles.sectionHeroIcon}>{config.icon}</Text><Text style={styles.sectionHeroTitle}>{config.title}</Text></View>
      {loading ? <ActivityIndicator color={colors.teal} style={{ marginVertical: 30 }} /> : null}

      {screen === 'worship' ? <View><Text style={styles.blockTitle}>الصلوات اليوم</Text>{['الفجر','الظهر','العصر','المغرب','العشاء'].map((prayer) => <Pressable key={prayer} onPress={() => togglePrayer(prayer)} style={styles.rowCard}><Text style={styles.rowCheck}>{prayers[prayer] ? '✅' : '⬜'}</Text><Text style={styles.rowTitle}>{prayer}</Text></Pressable>)}<Text style={styles.blockTitle}>القرآن</Text><TextInput value={value} onChangeText={setValue} placeholder="اكتب الورد أو السورة" style={styles.simpleInput} textAlign="right" /><Pressable onPress={addItem} style={styles.simpleButton}><Text style={styles.simpleButtonText}>إضافة متابعة</Text></Pressable></View> : null}
      {screen === 'location' ? <View><Text style={styles.helpText}>يفتح تطبيق الخرائط لمشاركة موقعك الحالي.</Text><Pressable onPress={() => Linking.openURL('https://www.google.com/maps')} style={styles.simpleButton}><Text style={styles.simpleButtonText}>فتح الخريطة</Text></Pressable></View> : null}
      {screen === 'expenses' ? <View><TextInput value={value} onChangeText={setValue} placeholder="وصف المصروف" style={styles.simpleInput} textAlign="right" /><TextInput value={amount} onChangeText={setAmount} placeholder="المبلغ" keyboardType="decimal-pad" style={styles.simpleInput} textAlign="right" /><Pressable onPress={addItem} style={styles.simpleButton}><Text style={styles.simpleButtonText}>إضافة مصروف</Text></Pressable></View> : null}
      {screen === 'tasks' ? <View><TextInput value={value} onChangeText={setValue} placeholder="اكتب مهمة جديدة" style={styles.simpleInput} textAlign="right" /><Pressable onPress={addItem} style={styles.simpleButton}><Text style={styles.simpleButtonText}>إضافة مهمة</Text></Pressable></View> : null}
      {screen === 'familyTree' && profile.role === 'admin' ? <View><TextInput value={value} onChangeText={setValue} placeholder="اسم فرد جديد" style={styles.simpleInput} textAlign="right" /><TextInput value={relation} onChangeText={setRelation} placeholder="صلة القرابة" style={styles.simpleInput} textAlign="right" /><Pressable onPress={addItem} style={styles.simpleButton}><Text style={styles.simpleButtonText}>إضافة فرد</Text></Pressable></View> : null}

      {items.map((item) => {
        const canDelete = screen !== 'familyTree' || (profile.role === 'admin' && item.id !== profile.id);
        return (
          <Pressable key={item.id} onPress={() => screen === 'tasks' ? toggleTask(item) : undefined} style={styles.rowCard}>
            {canDelete ? <Pressable onPress={() => deleteItem(item)} hitSlop={8}><Text style={styles.deleteText}>حذف</Text></Pressable> : <View style={styles.deleteSpacer} />}
            <Text style={styles.rowTitle}>{screen === 'worship' ? item.entry_text : screen === 'expenses' ? `${item.title} • ${item.amount} جنيه` : screen === 'tasks' ? `${item.completed ? '✅' : '⬜'} ${item.title}` : `${item.display_name} • ${item.relation}`}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'صباح الخير';
  if (hour < 18) return 'نهارك سعيد';
  return 'مساء الخير';
}

function NewsTicker({ messages }: { messages: string[] }) {
  const translateX = useRef(new Animated.Value(0)).current;
  const text = messages.length ? messages.join('     •     ') : 'لا توجد أخبار جديدة';

  useEffect(() => {
    translateX.setValue(0);
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(700),
        Animated.timing(translateX, {
          toValue: -320,
          duration: Math.max(7000, text.length * 110),
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.delay(500),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [text, translateX]);

  return (
    <View style={styles.newsTicker}>
      <Text style={styles.newsIcon}>📢</Text>
      <View style={styles.newsViewport}>
        <Animated.Text numberOfLines={1} style={[styles.newsText, { transform: [{ translateX }] }]}>
          {text}
        </Animated.Text>
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const colors = {
  navy: '#173B57',
  teal: '#2A8C82',
  sand: '#F6F2EB',
  ink: '#20303C',
  muted: '#70808E',
  border: '#E4E9ED',
  white: '#FFFFFF',
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: colors.sand },
  loadingPage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.sand,
  },
  loadingText: { marginTop: 14, color: colors.muted, fontSize: 14 },
  loginPage: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
    backgroundColor: colors.sand,
  },
  brandMark: {
    width: 78,
    height: 78,
    borderRadius: 24,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    shadowColor: '#173B57',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  brandEmoji: { fontSize: 38 },
  brandName: {
    marginTop: 16,
    fontSize: 31,
    fontWeight: '800',
    color: colors.navy,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  brandArabic: {
    marginTop: 4,
    marginBottom: 28,
    fontSize: 15,
    color: colors.muted,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  loginCard: {
    padding: 22,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#1B2A35',
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.ink,
    textAlign: 'right',
  },
  cardHint: {
    marginTop: 6,
    marginBottom: 22,
    fontSize: 13,
    lineHeight: 21,
    color: colors.muted,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  label: {
    marginBottom: 8,
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    textAlign: 'right',
  },
  input: {
    height: 54,
    marginBottom: 17,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FAFBFC',
    color: colors.ink,
    fontSize: 15,
    writingDirection: 'rtl',
  },
  primaryButton: {
    height: 55,
    marginTop: 4,
    borderRadius: 15,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  buttonDisabled: { opacity: 0.7 },
  primaryButtonText: { color: colors.white, fontSize: 17, fontWeight: '800' },
  privacyText: {
    marginTop: 22,
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  dashboard: { flex: 1, backgroundColor: '#F7F8FA' },
  dashboardContent: { padding: 18, paddingBottom: 42 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  userBlock: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 17,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontSize: 20, fontWeight: '800' },
  welcome: { textAlign: 'right', fontSize: 18, fontWeight: '800', color: colors.ink },
  role: { marginTop: 2, textAlign: 'right', fontSize: 12, color: colors.muted },
  logout: { color: '#B84C4C', fontSize: 13, fontWeight: '700' },
  hero: {
    padding: 20,
    borderRadius: 24,
    backgroundColor: colors.navy,
    overflow: 'hidden',
  },
  heroEyebrow: { textAlign: 'right', color: '#BFD4E1', fontSize: 12 },
  heroTitle: { marginTop: 8, textAlign: 'right', color: colors.white, fontSize: 25, fontWeight: '800' },
  heroText: { marginTop: 4, textAlign: 'right', color: '#DCE8EF', fontSize: 13 },
  heroStats: {
    marginTop: 21,
    paddingTop: 17,
    borderTopWidth: 1,
    borderTopColor: '#31556E',
    flexDirection: 'row-reverse',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { color: colors.white, fontSize: 20, fontWeight: '800' },
  statLabel: { marginTop: 3, color: '#BFD4E1', fontSize: 10 },
  statDivider: { width: 1, height: 30, backgroundColor: '#31556E' },
  sectionHeader: {
    marginTop: 25,
    marginBottom: 13,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 19, fontWeight: '800', color: colors.ink },
  sectionAction: { fontSize: 12, color: colors.teal, fontWeight: '700' },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  moduleCard: {
    width: '48%',
    minHeight: 148,
    padding: 15,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'flex-end',
  },
  modulePressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  moduleIcon: {
    width: 48,
    height: 48,
    marginBottom: 12,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleEmoji: { fontSize: 23 },
  moduleTitle: { fontSize: 15, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  moduleSubtitle: { marginTop: 4, fontSize: 11, color: colors.muted, textAlign: 'right' },
  noticeCard: {
    marginTop: 18,
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#E8F4F2',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
  },
  noticeIcon: { fontSize: 23 },
  noticeTextBlock: { flex: 1 },
  noticeTitle: { textAlign: 'right', color: colors.ink, fontSize: 14, fontWeight: '800' },
  noticeText: { marginTop: 3, textAlign: 'right', color: colors.muted, fontSize: 11, lineHeight: 18 },

  newsTicker: { marginBottom: 14, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 14, backgroundColor: '#FFF4D8', flexDirection: 'row-reverse', alignItems: 'center', gap: 9 },
  newsIcon: { fontSize: 17 },
  newsViewport: { flex: 1, overflow: 'hidden' },
  newsText: { minWidth: 680, color: '#7A5A17', fontSize: 12, textAlign: 'right' },
  sectionPage: { flex: 1, backgroundColor: '#F7F8FA' },
  sectionPageContent: { padding: 18, paddingBottom: 48 },
  sectionTopBar: { height: 58, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionBackButton: { width: 82, height: 42, borderRadius: 13, backgroundColor: '#E8F4F2', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 4 },
  sectionBackText: { color: colors.teal, fontWeight: '800', fontSize: 13 },
  sectionBackArrow: { color: colors.teal, fontSize: 27, lineHeight: 27 },
  sectionPageTitle: { flex: 1, textAlign: 'center', fontSize: 22, fontWeight: '800', color: colors.ink },
  sectionTopSpacer: { width: 82 },
  sectionHero: { padding: 22, borderRadius: 22, backgroundColor: colors.navy, alignItems: 'center', marginBottom: 18 },
  sectionHeroIcon: { fontSize: 34 },
  sectionHeroTitle: { marginTop: 8, color: colors.white, fontSize: 21, fontWeight: '800' },
  blockTitle: { marginTop: 10, marginBottom: 10, color: colors.ink, fontSize: 18, fontWeight: '800', textAlign: 'right' },
  rowCard: { minHeight: 54, paddingHorizontal: 15, paddingVertical: 12, marginBottom: 10, borderRadius: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowTitle: { flex: 1, textAlign: 'right', color: colors.ink, fontWeight: '700' },
  rowCheck: { marginRight: 12, fontSize: 20 },
  simpleInput: { height: 52, marginBottom: 10, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, color: colors.ink },
  simpleButton: { height: 50, marginBottom: 16, borderRadius: 14, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  simpleButtonText: { color: colors.white, fontWeight: '800', fontSize: 15 },
  helpText: { marginBottom: 14, color: colors.muted, lineHeight: 22, textAlign: 'right' },
  deleteText: { color: '#B84C4C', fontSize: 12, fontWeight: '700', marginRight: 10 },
  deleteSpacer: { width: 34 },
  treeRoot: { alignSelf: 'center', minWidth: 110, padding: 14, borderRadius: 16, backgroundColor: '#E8F4F2', alignItems: 'center' },
  treeLine: { alignSelf: 'center', width: 2, height: 28, backgroundColor: colors.border },
  treeChildren: { flexDirection: 'row-reverse', justifyContent: 'space-between', gap: 8, marginBottom: 18 },
  treeNode: { flex: 1, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, alignItems: 'center' },
  treeText: { color: colors.ink, fontWeight: '800' },
});
