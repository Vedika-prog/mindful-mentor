
export enum EnergyLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high'
}

export enum AppStep {
  INTRO = 'INTRO',
  GUIDE_SELECT = 'GUIDE_SELECT',
  FEELING = 'FEELING',
  DESCRIPTION = 'DESCRIPTION',
  FIELD = 'FIELD',
  ENERGY = 'ENERGY',
  PREFERENCE = 'PREFERENCE',
  LOADING = 'LOADING',
  RESULT = 'RESULT'
}

export enum MainNav {
  MENTOR = 'MENTOR',
  NOTES = 'NOTES',
  MOMENTS = 'MOMENTS'
}

export interface Guide {
  id: string;
  name: string;
  animal: string;
  icon: string;
  tone: string;
  color: string;
}

export interface StudentInput {
  mentalState: string;
  description: string;
  fieldOfStudy: string;
  energyLevel: EnergyLevel;
  taskPreference?: string;
}

export interface Moment {
  id: string;
  title: string;
  date: string;
  guideName: string;
  guideIcon: string;
}

export interface MentorResponse {
  validation: string;
  growthInsight: string;
  smallTask: {
    title: string;
    action: string;
  };
  recoveryAction: {
    title: string;
    steps: string;
  };
  encouragingNote: string;
  feedbackLoop: string;
  guideReaction?: string;
}

export interface AppState {
  currentStep: AppStep;
  activeNav: MainNav;
  selectedGuide: Guide | null;
  input: StudentInput;
  response: MentorResponse | null;
  isLoading: boolean;
  error: string | null;
  isTaskCompleted: boolean;
  notes: string;
  moments: Moment[];
  guideFeedback?: string;
  backgroundImage?: string;
}
