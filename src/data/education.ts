export type EducationSource = {
  title: string;
  description: string;
  url: string;
  official?: boolean;
};

export type Subject = {
  name: string;
  currentScore?: number;
  focus?: string;
};

export type StudentEducation = {
  id: string;
  name: string;
  level: string;
  school: string;
  note?: string;
  subjects: Subject[];
  sources: EducationSource[];
};

const egyptianSchoolSources: EducationSource[] = [
  {
    title: 'منصات وزارة التربية والتعليم',
    description: 'الكتب والمنصات التعليمية والمحتوى الرسمي للطلاب.',
    url: 'https://moe.gov.eg/educationalplatform/',
    official: true,
  },
];

export const students: StudentEducation[] = [
  {
    id: 'mohamed',
    name: 'محمد',
    level: 'الفرقة الأولى – طب الأسنان',
    school: 'جامعة أسيوط الأهلية',
    note: 'لديه 4 مواد قيد الاستكمال خلال العام القادم',
    subjects: [
      { name: 'الفيزياء وتطبيقاتها في طب الأسنان', currentScore: 33, focus: 'خطة تأسيس وحل مسائل' },
      { name: 'أساسيات علم الكيمياء', currentScore: 38, focus: 'مراجعة الأساسيات والتطبيق' },
      { name: 'هستولوجيا عامة', currentScore: 69, focus: 'تثبيت المعلومات والصور المجهرية' },
      { name: 'فسيولوجيا عامة', currentScore: 50, focus: 'فهم الأجهزة وحل أسئلة دورية' },
    ],
    sources: [
      {
        title: 'منصة كلية طب الأسنان الإلكترونية',
        description: 'المحاضرات والمقررات الخاصة بجامعة أسيوط الأهلية.',
        url: 'https://www.asnu.edu.eg/elearning/dentist/',
        official: true,
      },
      {
        title: 'موقع جامعة أسيوط الأهلية',
        description: 'الجداول والنتائج وإعلانات الجامعة.',
        url: 'https://asnu.edu.eg/',
        official: true,
      },
      {
        title: 'إعلام جامعة أسيوط الأهلية',
        description: 'الإعلانات والأخبار الرسمية على فيسبوك.',
        url: 'https://www.facebook.com/AssuitANU/',
        official: true,
      },
      {
        title: 'صفحة كلية طب الأسنان',
        description: 'إعلانات الكلية وما يخص برامج طب الأسنان.',
        url: 'https://www.facebook.com/Assiutuniversity1/',
        official: true,
      },
    ],
  },
  {
    id: 'mostafa',
    name: 'مصطفى',
    level: 'الثالث الثانوي',
    school: 'النظام المصري حاليًا',
    note: 'الانتقال إلى السعودية قيد التأكيد – متابعة القدرات مفعّلة',
    subjects: [
      { name: 'اللغة العربية' },
      { name: 'اللغة الإنجليزية' },
      { name: 'القدرات – كمي', focus: 'اختبار تحديد مستوى ثم خطة أسبوعية' },
      { name: 'القدرات – لفظي', focus: 'تدريب يومي واختبارات محاكية' },
    ],
    sources: [
      ...egyptianSchoolSources,
      {
        title: 'اختبار القدرات الرسمي',
        description: 'التعريف الرسمي بالاختبار من هيئة تقويم التعليم والتدريب.',
        url: 'https://www.etec.gov.sa/ar/centers/qiyas/p/p-7d1870ff-a881-4e9a-9f9d-8f2a2c4df032',
        official: true,
      },
      {
        title: 'خدمات قياس',
        description: 'التسجيل والمواعيد والنتائج الرسمية.',
        url: 'https://e-services.etec.gov.sa/',
        official: true,
      },
      {
        title: 'عُلا – تدريبات القدرات',
        description: 'تدريبات إضافية للكمي واللفظي.',
        url: 'https://ula.me/ar/qudarat',
      },
    ],
  },
  {
    id: 'menna',
    name: 'منة',
    level: 'الثالث الإعدادي',
    school: 'تندة الإعدادية بنات',
    subjects: [
      { name: 'اللغة العربية' },
      { name: 'اللغة الإنجليزية' },
      { name: 'الرياضيات' },
      { name: 'العلوم' },
      { name: 'الدراسات الاجتماعية' },
    ],
    sources: egyptianSchoolSources,
  },
  {
    id: 'maha',
    name: 'مها',
    level: 'الخامس الابتدائي',
    school: 'تندة الابتدائية',
    subjects: [
      { name: 'اللغة العربية' },
      { name: 'اللغة الإنجليزية' },
      { name: 'الرياضيات' },
      { name: 'العلوم' },
      { name: 'الدراسات الاجتماعية' },
    ],
    sources: egyptianSchoolSources,
  },
  {
    id: 'mazen',
    name: 'مازن',
    level: 'الثالث الابتدائي',
    school: 'تندة الابتدائية',
    subjects: [
      { name: 'اللغة العربية' },
      { name: 'اللغة الإنجليزية' },
      { name: 'الرياضيات' },
      { name: 'متعدد التخصصات' },
    ],
    sources: egyptianSchoolSources,
  },
];
