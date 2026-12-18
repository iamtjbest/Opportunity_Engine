import type { RuleStatus, VerdictStatus } from "@/lib/types";

const STYLES: Record<VerdictStatus, { label: string; cls: string; icon: string }> = {
  eligible: { label: "Eligible", cls: "bg-eligible text-white", icon: "✓" },
  not_eligible: { label: "Not eligible", cls: "bg-not-eligible text-white", icon: "✕" },
  missing_info: { label: "Missing info", cls: "bg-missing text-white", icon: "?" },
};

export function VerdictBadge({ status, size = "md" }: { status: VerdictStatus; size?: "md" | "lg" }) {
  const s = STYLES[status];
  const sizing = size === "lg" ? "px-5 py-2.5 text-xl" : "px-3.5 py-1.5 text-base";
  return (
    <span className={`inline-flex shrink-0 items-center gap-2 rounded-full font-bold ${sizing} ${s.cls}`}>
      <span aria-hidden="true">{s.icon}</span>
      {s.label}
    </span>
  );
}

const RULE_STYLES: Record<RuleStatus, { icon: string; cls: string; sr: string }> = {
  pass: { icon: "✓", cls: "bg-eligible/15 text-eligible", sr: "Meets" },
  fail: { icon: "✕", cls: "bg-not-eligible/15 text-not-eligible", sr: "Does not meet" },
  missing: { icon: "?", cls: "bg-missing/15 text-missing", sr: "Not stated" },
  info: { icon: "–", cls: "bg-black/10 text-ink/60", sr: "Not stated, not required" },
};

export function RuleIcon({ status }: { status: RuleStatus }) {
  const s = RULE_STYLES[status];
  return (
    <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${s.cls}`}>
      <span aria-hidden="true">{s.icon}</span>
      <span className="sr-only">{s.sr}</span>
    </span>
  );
}
