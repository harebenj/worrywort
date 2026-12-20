export interface User {
  id: number;
  name: string;
  email: string;
  admin: boolean;
}

export interface AdminUser extends User {
  created_at: string;
}

export type SuggestionTiming = "this_period" | "next_period";

export interface SubWorrySuggestion {
  content: string;
  timing: SuggestionTiming;
}

export interface SimilarWorryMatch {
  id: number;
  content: string;
  category: WorryCategory;
  resolution_type: WorryResolutionType;
  notes: string | null;
  initial_intensity: number | null;
  review_intensity: number | null;
  completed_at: string | null;
  reason: string;
}

export interface SimilarWorriesResult {
  matches: SimilarWorryMatch[];
  checked_count: number;
}

export type WorryStatus = "pending" | "completed";
export type WorryResolutionType = "resolved" | "faded" | null;
export type WorryCategory = "actionable" | "non_actionable" | null;
export type WorryActionType = "checkbox" | "message" | "calendar_event" | null;

export interface WorryParentSummary {
  id: number;
  content: string;
  status: WorryStatus;
}

export interface SubWorryCounts {
  total: number;
  completed: number;
  pending: number;
}

export interface Worry {
  id: number;
  content: string;
  status: WorryStatus;
  resolution_type: WorryResolutionType;
  category: WorryCategory;
  parent_id: number | null;
  scheduled_for: string | null;
  notes: string | null;
  action_type: WorryActionType;
  initial_intensity: number | null;
  review_intensity: number | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  parent: WorryParentSummary | null;
  sub_worry_counts: SubWorryCounts;
  sub_worries?: Worry[];
}

export interface WorrySettings {
  id: number;
  worry_time: string; // 24-hour "HH:MM"
  worry_duration_minutes: number;
  timezone: string;
  push_enabled: boolean;
  updated_at: string;
}

export interface WorryPeriodSession {
  id: number;
  session_date: string;
  duration_minutes: number;
  resolved_count: number;
  faded_count: number;
  broken_down_count: number;
  grounding_activity: string | null;
  completed_at: string;
  created_at: string;
  updated_at: string;
}
