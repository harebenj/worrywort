export interface User {
  id: number;
  name: string;
  email: string;
  admin: boolean;
}

export interface AdminUser extends User {
  created_at: string;
}

export type WorryStatus = "pending" | "completed";
export type WorryCategory = "actionable" | "non_actionable" | null;

export interface Worry {
  id: number;
  content: string;
  status: WorryStatus;
  category: WorryCategory;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorrySettings {
  id: number;
  worry_time: string; // 24-hour "HH:MM"
  worry_duration_minutes: number;
  timezone: string;
  push_enabled: boolean;
  updated_at: string;
}
