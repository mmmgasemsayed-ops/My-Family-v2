export type FamilyRole = 'admin' | 'member';

export type FamilyMember = {
  id: string;
  displayName: string;
  relation: string;
  role: FamilyRole;
};

export const familyMembers: FamilyMember[] = [
  { id: 'saadia', displayName: 'سعدية', relation: 'الأم الكبرى', role: 'member' },
  { id: 'alia', displayName: 'علية', relation: 'والدة جاسم', role: 'member' },
  { id: 'gasem', displayName: 'جاسم', relation: 'الأب', role: 'admin' },
  { id: 'om-mohamed', displayName: 'أم محمد', relation: 'الأم', role: 'member' },
  { id: 'islam', displayName: 'إسلام', relation: 'الأخت', role: 'member' },
  { id: 'mohamed', displayName: 'محمد', relation: 'الابن', role: 'member' },
  { id: 'mostafa', displayName: 'مصطفى', relation: 'الابن', role: 'member' },
  { id: 'menna', displayName: 'منة', relation: 'الابنة', role: 'member' },
  { id: 'maha', displayName: 'مها', relation: 'الابنة', role: 'member' },
  { id: 'mazen', displayName: 'مازن', relation: 'الابن', role: 'member' },
];
