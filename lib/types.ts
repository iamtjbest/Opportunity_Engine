// Shared types for Opzy. Keep these simple: they mirror the JSON files in /data.

export type EducationLevel = "secondary" | "undergraduate" | "graduate" | "postgraduate";

export const EDUCATION_LEVELS: EducationLevel[] = [
  "secondary",
  "undergraduate",
  "graduate",
  "postgraduate",
];

export type OpportunityType = "scholarship" | "internship" | "fellowship" | "job" | "other";

export type OpportunityOrigin = "seed" | "collected";

export type NotificationCadence = "daily" | "weekly" | "urgent" | "off";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  password: string; // mock only, shown openly on the login page
  country: string;
  state: string;
  city: string;
  educationLevel: EducationLevel;
  yearOfStudy: number | null; // e.g. 3 for 300L; null if graduated
  fieldOfStudy: string;
  cgpa: number;
  cgpaScale: number; // e.g. 5.0 (most Nigerian universities) or 4.0
  gradeClass: string | null; // e.g. "Second Class Upper"
  graduationYear: number; // expected or actual
  interests: string[];
  skills: string[];
  experience?: string;
  preferredTypes?: OpportunityType[];
  notificationCadence?: NotificationCadence;
}

export type PublicUser = Omit<UserProfile, "password">;

export interface MinGrade {
  cgpa: number | null; // e.g. 3.5
  scale: number | null; // e.g. 5.0
  classification: string | null; // e.g. "Second Class Upper", "2:1", "First Class"
}

// Structured requirements. null = "not stated in the listing". ["Any"] = explicitly open to all.
export interface Requirements {
  deadline: string | null; // YYYY-MM-DD
  allowedCountries: string[] | null;
  allowedStates: string[] | null; // null = no state restriction mentioned
  educationLevels: EducationLevel[] | null;
  fields: string[] | null;
  minGrade: MinGrade | null;
  otherRequirements: string[];
}

export interface Opportunity {
  id: string;
  title: string;
  organisation: string;
  type: OpportunityType;
  location: string;
  source: string;
  sourceUrl: string | null;
  summary: string;
  rawText: string;
  requirements: Requirements;
  origin?: OpportunityOrigin;
}

export type RuleKey = "deadline" | "country" | "educationLevel" | "field" | "grade";

// pass = meets it, fail = does not, missing = important info not stated, info = not stated but not blocking
export type RuleStatus = "pass" | "fail" | "missing" | "info";

export interface RuleResult {
  key: RuleKey;
  label: string;
  status: RuleStatus;
  reason: string;
}

export type VerdictStatus = "eligible" | "not_eligible" | "missing_info";

export interface Verdict {
  status: VerdictStatus;
  rules: RuleResult[];
  otherRequirements: string[];
}

export type ResultSource = "template" | "ai" | "fallback";

export type SavedStatus = "saved" | "preparing" | "applied";

export interface ChecklistItem {
  label: string;
  done: boolean;
}

export interface ProfileEdits {
  educationLevel: EducationLevel;
  fieldOfStudy: string;
  cgpa: number;
  cgpaScale: number;
  state: string;
  skills?: string[];
  interests?: string[];
  experience?: string;
  preferredTypes?: OpportunityType[];
  notificationCadence?: NotificationCadence;
}

export interface OpportunityFeedback {
  relevant: boolean | null;
  eligibleConfirmed: boolean | null;
  applied: boolean | null;
  updatedAt: string;
}

export interface CheckResult {
  opportunity: {
    id: string;
    title: string;
    organisation: string;
    type: OpportunityType;
    sourceUrl: string | null;
  };
  requirements: Requirements;
  verdict: Verdict;
  explanation: string;
  nextSteps: string[];
  source: ResultSource;
  note?: string;
}
