"use client";

import { useEffect, useState } from "react";
import {
  EDUCATION_LEVELS,
  type EducationLevel,
  type NotificationCadence,
  type OpportunityType,
  type PublicUser,
} from "@/lib/types";

const LEVEL_LABELS: Record<EducationLevel, string> = {
  secondary: "Secondary school",
  undergraduate: "Undergraduate",
  graduate: "Graduate",
  postgraduate: "Postgraduate",
};

const OPP_TYPE_OPTIONS: { value: OpportunityType; label: string }[] = [
  { value: "scholarship", label: "Scholarships" },
  { value: "internship", label: "Internships" },
  { value: "fellowship", label: "Fellowships" },
  { value: "job", label: "Jobs" },
];

const CADENCE_OPTIONS: { value: NotificationCadence; label: string; hint: string }[] = [
  { value: "daily", label: "Daily digest", hint: "New eligible matches every morning" },
  { value: "weekly", label: "Weekly roundup", hint: "One summary every Monday" },
  { value: "urgent", label: "Deadlines under 7 days", hint: "Only when a matching deadline is close" },
  { value: "off", label: "Paused", hint: "No match notifications" },
];

type Props = {
  profile: PublicUser;
  isCustomized: boolean;
  onSave: (candidate: unknown) => { ok: true } | { ok: false; error: string };
  onReset: () => void;
  submitLabel?: string;
  onAfterSave?: () => void;
  hideReset?: boolean;
};

export default function ProfilePanel({
  profile,
  isCustomized,
  onSave,
  onReset,
  submitLabel = "Save profile",
  onAfterSave,
  hideReset = false,
}: Props) {
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(profile.educationLevel);
  const [fieldOfStudy, setFieldOfStudy] = useState(profile.fieldOfStudy);
  const [cgpa, setCgpa] = useState(String(profile.cgpa));
  const [cgpaScale, setCgpaScale] = useState(String(profile.cgpaScale));
  const [state, setState] = useState(profile.state);
  const [skillsText, setSkillsText] = useState((profile.skills ?? []).join(", "));
  const [interestsText, setInterestsText] = useState((profile.interests ?? []).join(", "));
  const [experience, setExperience] = useState(profile.experience ?? "");
  const [preferredTypes, setPreferredTypes] = useState<OpportunityType[]>(
    profile.preferredTypes ?? ["scholarship", "internship", "fellowship", "job"],
  );
  const [cadence, setCadence] = useState<NotificationCadence>(profile.notificationCadence ?? "daily");
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setEducationLevel(profile.educationLevel);
    setFieldOfStudy(profile.fieldOfStudy);
    setCgpa(String(profile.cgpa));
    setCgpaScale(String(profile.cgpaScale));
    setState(profile.state);
    setSkillsText((profile.skills ?? []).join(", "));
    setInterestsText((profile.interests ?? []).join(", "));
    setExperience(profile.experience ?? "");
    setPreferredTypes(profile.preferredTypes ?? ["scholarship", "internship", "fellowship", "job"]);
    setCadence(profile.notificationCadence ?? "daily");
  }, [profile]);

  function toggleType(t: OpportunityType) {
    setPreferredTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    const parseTags = (s: string) =>
      s
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);

    const res = onSave({
      educationLevel,
      fieldOfStudy,
      cgpa,
      cgpaScale,
      state,
      skills: parseTags(skillsText),
      interests: parseTags(interestsText),
      experience,
      preferredTypes,
      notificationCadence: cadence,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSavedMsg("Profile and preferences saved. Matches updated.");
    onAfterSave?.();
  }

  function handleReset() {
    setError(null);
    onReset();
    setSavedMsg("Reset to demo profile.");
  }

  return (
    <section className="rounded-2xl border border-black/10 bg-white p-6" aria-label="Profile settings">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Profile &amp; matching preferences</h2>
          <p className="mt-1 text-sm text-ink/70">
            Hard constraints decide eligibility. Soft signals (skills, interests, experience, types) rank your feed.
          </p>
        </div>
        {isCustomized && (
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            Customised
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-level" className="block text-sm font-semibold">
              Education level
            </label>
            <select
              id="prof-level"
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value as EducationLevel)}
              className="mt-1 w-full rounded-xl border border-black/20 bg-white px-4 py-2.5 text-base"
            >
              {EDUCATION_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {LEVEL_LABELS[lvl]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prof-field" className="block text-sm font-semibold">
              Field of study
            </label>
            <input
              id="prof-field"
              type="text"
              required
              maxLength={80}
              value={fieldOfStudy}
              onChange={(e) => setFieldOfStudy(e.target.value)}
              className="mt-1 w-full rounded-xl border border-black/20 px-4 py-2.5 text-base"
            />
          </div>

          <div>
            <label htmlFor="prof-cgpa" className="block text-sm font-semibold">
              CGPA
            </label>
            <input
              id="prof-cgpa"
              type="number"
              step="0.01"
              min="0"
              max="10"
              required
              value={cgpa}
              onChange={(e) => setCgpa(e.target.value)}
              className="mt-1 w-full rounded-xl border border-black/20 px-4 py-2.5 text-base"
            />
          </div>

          <div>
            <label htmlFor="prof-scale" className="block text-sm font-semibold">
              CGPA scale
            </label>
            <input
              id="prof-scale"
              type="number"
              step="0.1"
              min="1"
              max="10"
              required
              value={cgpaScale}
              onChange={(e) => setCgpaScale(e.target.value)}
              className="mt-1 w-full rounded-xl border border-black/20 px-4 py-2.5 text-base"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="prof-state" className="block text-sm font-semibold">
              State (Nigeria)
            </label>
            <input
              id="prof-state"
              type="text"
              required
              maxLength={60}
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="mt-1 w-full rounded-xl border border-black/20 px-4 py-2.5 text-base"
            />
          </div>
        </div>

        <div className="border-t border-black/10 pt-5 space-y-4">
          <h3 className="text-base font-bold">Soft signals (ranking &amp; explanations)</h3>
          <div>
            <label htmlFor="prof-skills" className="block text-sm font-semibold">
              Skills (comma-separated)
            </label>
            <input
              id="prof-skills"
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="e.g. Python, Excel, Data analysis, Git"
              className="mt-1 w-full rounded-xl border border-black/20 px-4 py-2.5 text-base"
            />
          </div>

          <div>
            <label htmlFor="prof-experience" className="block text-sm font-semibold">
              Experience (brief)
            </label>
            <input
              id="prof-experience"
              type="text"
              maxLength={200}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="e.g. Built Arduino prototypes, 3 months research assistant"
              className="mt-1 w-full rounded-xl border border-black/20 px-4 py-2.5 text-base"
            />
          </div>

          <div>
            <label htmlFor="prof-interests" className="block text-sm font-semibold">
              Interests (comma-separated)
            </label>
            <input
              id="prof-interests"
              type="text"
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              placeholder="e.g. Fintech, Women in tech, Policy research"
              className="mt-1 w-full rounded-xl border border-black/20 px-4 py-2.5 text-base"
            />
          </div>

          <div>
            <p className="text-sm font-semibold">Opportunity types you want</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {OPP_TYPE_OPTIONS.map((opt) => {
                const active = preferredTypes.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleType(opt.value)}
                    aria-pressed={active}
                    className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
                      active ? "border-primary bg-primary text-white" : "border-black/20 bg-white hover:bg-black/5"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="border-t border-black/10 pt-5">
          <h3 className="text-base font-bold">Notifications &amp; match cadence</h3>
          <p className="mt-0.5 text-sm text-ink/70">
            Choose how often you want future matches delivered. <span className="font-medium text-ink">Preference saved. Alerts coming soon.</span>
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {CADENCE_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${
                  cadence === opt.value ? "border-primary bg-primary/5" : "border-black/15"
                }`}
              >
                <input
                  type="radio"
                  name="cadence"
                  value={opt.value}
                  checked={cadence === opt.value}
                  onChange={() => setCadence(opt.value)}
                  className="mt-1 accent-primary"
                />
                <span>
                  <span className="block text-sm font-bold">{opt.label}</span>
                  <span className="block text-xs text-ink/70">{opt.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-not-eligible/10 px-4 py-3 text-sm font-medium text-not-eligible">
            {error}
          </p>
        )}
        {savedMsg && !error && (
          <p role="status" className="rounded-xl bg-eligible/10 px-4 py-3 text-sm font-medium text-eligible">
            {savedMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            className="rounded-xl bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-dark"
          >
            {submitLabel}
          </button>
          {!hideReset && (
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-black/20 px-4 py-2.5 font-semibold text-ink hover:bg-black/5"
            >
              Reset to demo profile
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
