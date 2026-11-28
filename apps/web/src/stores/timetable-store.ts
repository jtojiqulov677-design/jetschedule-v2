import { create } from 'zustand';

type ViewMode = 'master' | 'class' | 'teacher' | 'room';

interface TimetableSlot {
  id: string;
  day: number;
  period: number;
  subjectId: string;
  teacherIds: string[];
  classId: string;
  roomId: string;
  pinned: boolean;
}

interface Conflict {
  id: string;
  type: 'teacher' | 'room' | 'class';
  message: string;
  slotIds: string[];
}

interface TimetableState {
  slots: TimetableSlot[];
  conflicts: Conflict[];
  selectedView: ViewMode;
  selectedFilterId: string | null;
  isDraft: boolean;
  isGenerating: boolean;
  setSlots: (slots: TimetableSlot[]) => void;
  updateSlot: (id: string, updates: Partial<TimetableSlot>) => void;
  removeSlot: (id: string) => void;
  setView: (view: ViewMode) => void;
  setFilterId: (id: string | null) => void;
  setConflicts: (conflicts: Conflict[]) => void;
  setDraft: (isDraft: boolean) => void;
  setGenerating: (isGenerating: boolean) => void;
  pinSlot: (id: string) => void;
  unpinSlot: (id: string) => void;
}

export const useTimetableStore = create<TimetableState>()((set) => ({
  slots: [],
  conflicts: [],
  selectedView: 'master',
  selectedFilterId: null,
  isDraft: true,
  isGenerating: false,
  setSlots: (slots) => set({ slots }),
  updateSlot: (id, updates) =>
    set((state) => ({
      slots: state.slots.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    })),
  removeSlot: (id) =>
    set((state) => ({ slots: state.slots.filter((s) => s.id !== id) })),
  setView: (selectedView) => set({ selectedView }),
  setFilterId: (selectedFilterId) => set({ selectedFilterId }),
  setConflicts: (conflicts) => set({ conflicts }),
  setDraft: (isDraft) => set({ isDraft }),
  setGenerating: (isGenerating) => set({ isGenerating }),
  pinSlot: (id) =>
    set((state) => ({
      slots: state.slots.map((s) =>
        s.id === id ? { ...s, pinned: true } : s
      ),
    })),
  unpinSlot: (id) =>
    set((state) => ({
      slots: state.slots.map((s) =>
        s.id === id ? { ...s, pinned: false } : s
      ),
    })),
}));
