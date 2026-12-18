"use client";

import { useEffect, useState } from "react";
import { EDUCATION_LEVELS, type EducationLevel, type PublicUser } from "@/lib/types";

const LEVEL_LABELS: Record<EducationLevel, string> = {
  secondary: "Secondary school",
  undergraduate: "Undergraduate",
  graduate: "Graduate",
  postgraduate: "Postgraduate",
};

type Props = {
  profile: PublicUser;
  isCustomized: boolean;
  onSave: (candidate: unknown) => { ok: true } | { ok: false; error: string };
  onReset: () => void;
};

export default function ProfilePanel({ profile, isCustomized, onSave, onReset }: Props) {
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(profile.educationLevel);
  const [fieldOfStudy, setFieldOfStudy] = useState(profile.fieldOfStudy);
  const [cgpa, setCgpa] = useState(String(profile.cgpa));
  const [cgpaScale, setCgpaScale] = useState(String(profile.cgpaScale));
  const [state, setState] = useState(profile.state);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setEducationLevel(profile.educationLevel);
    setFieldOfStudy(profile.fieldOfStudy);
    setCgpa(String(profile.cgpa));
    setCgpaScale(String(profile.cgpaScale));
    setState(profile.state);
  }, [profile]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    const res = onSave({ educationLevel, fieldOfStudy, cgpa, cgpaScale, state });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSavedMsg("Profile saved. All verdicts updated.");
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
          <h2 className="text-xl font-bold">Your profile</h2>
          <p className="mt-1 text-sm text-ink/70">
            Edit your details to test how verdicts change. Saved in this browser only.
          </p>
        </div>
        {isCustomized && (
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            Customised
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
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

        {error && (
          <p role="alert" className="sm:col-span-2 rounded-xl bg-not-eligible/10 px-4 py-3 text-sm font-medium text-not-eligible">
            {error}
          </p>
        )}
        {savedMsg && !error && (
          <p role="status" className="sm:col-span-2 rounded-xl bg-eligible/10 px-4 py-3 text-sm font-medium text-eligible">
            {savedMsg}
          </p>
        )}

        <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            className="rounded-xl bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-dark"
          >
            Save profile
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl border border-black/20 px-4 py-2.5 font-semibold text-ink hover:bg-black/5"
          >
            Reset to demo profile
          </button>
        </div>
      </form>
    </section>
  );
}
