import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface School {
  id: string;
  name: string;
  region: string;
  district: string;
  type: 'general' | 'specialized' | 'lyceum' | 'college';
}

interface SchoolState {
  currentSchool: School | null;
  setSchool: (school: School) => void;
  clearSchool: () => void;
}

export const useSchoolStore = create<SchoolState>()(
  persist(
    (set) => ({
      currentSchool: null,
      setSchool: (school) => set({ currentSchool: school }),
      clearSchool: () => set({ currentSchool: null }),
    }),
    { name: 'school-storage' }
  )
);
