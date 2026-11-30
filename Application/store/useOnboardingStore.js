import { create } from 'zustand';

export const useOnboardingStore = create((set) => ({
  gender: 'male',
  goal: 'muscle_gain',
  activityLevel: 'moderate',
  dateOfBirth: null,
  height: '',
  weight: '',
  firstName: '',
  lastName: '',
  email: '',

  setGender: (gender) => set({ gender }),
  setDateOfBirth: (dateOfBirth) => set({ dateOfBirth }),
  setMetrics: (height, weight) => set({ height, weight }),
  setGoal: (goal) => set({ goal }),
  setActivityLevel: (activityLevel) => set({ activityLevel }),
  setBasicInfo: (firstName, lastName, email) => set({ firstName, lastName, email }),

  reset: () =>
    set({
      gender: 'male',
      goal: 'muscle_gain',
      activityLevel: 'moderate',
      dateOfBirth: null,
      height: '',
      weight: '',
      firstName: '',
      lastName: '',
      email: '',
    }),
}));
