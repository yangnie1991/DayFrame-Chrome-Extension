export interface Task {
  id: string;
  text: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  createdAt: number;
  completedAt?: number;
}

export interface DailyPlan {
  id: string;
  date: string; // YYYY-MM-DD
  tasks: Task[];
  eveningReflection?: string;
  morningIntention?: string;
  createdAt: number;
  sealed: boolean; // evening planning completed
}

export interface AppState {
  currentPlan?: DailyPlan;
  completedTasks: number;
  totalTasks: number;
  lastActiveTime: number;
}

export type TimeOfDay = 'evening' | 'morning' | 'day';

export interface WallpaperConfig {
  backgroundColor: string;
  accentColor: string;
  textColor: string;
  theme: 'minimal' | 'nature' | 'abstract';
}