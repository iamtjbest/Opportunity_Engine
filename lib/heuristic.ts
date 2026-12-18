// FALLBACK MODE ONLY. A rough keyword-based extractor used when the Gemini API
// is not configured or fails. It is deliberately conservative: when unsure, it returns null.

import type { EducationLevel, MinGrade, OpportunityType } from "./types";

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};
const MONTH_RE = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

const pad = (n: number) => String(n).padStart(2, "0");

function parseDate(s: string, today: string): string | null {
  let m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); // DD/MM/YYYY (Nigerian format)
  if (m) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  m = s.match(new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_RE},?\\s*(\\d{4})?`, "i"));
  let day: number | null = null, month: number | null = null, year: number | null = null;
  if (m) {
    day = +m[1]; month = MONTHS[m[2].toLowerCase().slice(0, 3)]; year = m[3] ? +m[3] : null;
  } else {
    m = s.match(new RegExp(`${MONTH_RE}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s*(\\d{4})?`, "i"));
    if (m) { month = MONTHS[m[1].toLowerCase().slice(0, 3)]; day = +m[2]; year = m[3] ? +m[3] : null; }
  }
  if (!day || !month || day > 31) return null;
  if (!year) {
    const [ty] = today.split("-").map(Number);
    year = `${ty}-${pad(month)}-${pad(day)}` >= today ? ty : ty + 1;
  }
  return `${year}-${pad(month)}-${pad(day)}`;
}

const NG_STATES = ["Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara", "FCT"];

const FIELDS = ["Computer Science", "Computer Engineering", "Software Engineering", "Electrical Engineering", "Mechanical Engineering", "Civil Engineering", "Engineering", "Economics", "Finance", "Accounting", "Statistics", "Mathematics", "Law", "Medicine", "Nursing", "Pharmacy", "Agriculture", "Business Administration", "Mass Communication", "Public Policy", "Social Sciences", "STEM", "Data Science", "Physics", "Chemistry", "Biology"];

export function heuristicExtract(text: string, today: string) {
  const t = text.replace(/\s+/g, " ");
  const lower = t.toLowerCase();

  // Deadline: a date shortly after a deadline keyword.
  let deadline: string | null = null;
  const kw = /(deadline|closes?|closing date|apply by|applications? close|due|on or before|before)\s*[:\-]?\s*(.{0,60})/gi;
  for (const m of t.matchAll(kw)) {
    deadline = parseDate(m[2], today);
    if (deadline) break;
  }

  // Countries / regions
  let allowedCountries: string[] | null = null;
  if (/(any country|all countries|worldwide|open to all nationalities|international applicants)/.test(lower)) allowedCountries = ["Any"];
  else {
    const found: string[] = [];
    if (/nigeria/.test(lower)) found.push("Nigeria");
    if (/west afric/.test(lower)) found.push("West Africa");
    else if (/afric/.test(lower)) found.push("Africa");
    allowedCountries = found.length ? found : null;
  }

  // State restriction only if paired with residence/origin words.
  let allowedStates: string[] | null = null;
  if (/(resident|reside|indigene|state of origin|live in|living in)/.test(lower)) {
    const s = NG_STATES.filter((st) => new RegExp(`\\b${st}\\b(?: state)?`, "i").test(t) && new RegExp(`${st} state|state[^.]{0,20}${st}`, "i").test(t));
    allowedStates = s.length ? s : null;
  }

  // Education levels
  const levels = new Set<EducationLevel>();
  if (/(undergraduate|[1-5]00 ?l\b|final[- ]year|currently enrolled|current students?)/.test(lower)) levels.add("undergraduate");
  if (/(graduates?\b|first degree|bachelor'?s degree holders?|degree holders?|nysc)/.test(lower) && !/undergraduates? only/.test(lower)) levels.add("graduate");
  if (/(postgraduate students?|master'?s students?|phd students?|doctoral)/.test(lower)) levels.add("postgraduate");
  if (/(secondary school|ss3|waec)/.test(lower)) levels.add("secondary");
  // "graduates" also matches inside "undergraduates"; only keep graduate if the word stands alone
  if (levels.has("graduate") && !/(^|[^r])graduates?\b|first degree|degree holder|nysc|bachelor/.test(lower.replace(/undergraduates?/g, ""))) levels.delete("graduate");

  // Fields
  let fields: string[] | null = null;
  if (/(any (discipline|course|field)|all (disciplines|courses|fields))/.test(lower)) fields = ["Any"];
  else {
    const f = FIELDS.filter((fl) => new RegExp(`\\b${fl}\\b`, "i").test(t));
    const specific = f.filter((fl) => fl !== "Engineering" || !f.some((x) => x.endsWith("Engineering") && x !== "Engineering"));
    fields = specific.length ? specific : null;
  }

  // Grade
  let minGrade: MinGrade | null = null;
  const num = t.match(/(\d\.\d{1,2})\s*(?:\/|on a|out of|over)\s*(\d(?:\.\d{1,2})?)/i);
  const cg = t.match(/cgpa[^0-9]{0,25}(\d\.\d{1,2})/i);
  const cls = lower.match(/(first class|second class upper|second class lower|2:1|2:2|upper second|lower second|third class)/);
  if (num) minGrade = { cgpa: +num[1], scale: +num[2], classification: null };
  else if (cg) minGrade = { cgpa: +cg[1], scale: null, classification: null };
  else if (cls) minGrade = { cgpa: null, scale: null, classification: cls[1] };

  let type: OpportunityType = "other";
  if (/scholarship/.test(lower)) type = "scholarship";
  else if (/internship|intern\b/.test(lower)) type = "internship";
  else if (/fellowship/.test(lower)) type = "fellowship";
  else if (/hiring|job|vacanc|role|position/.test(lower)) type = "job";

  const firstLine = text
    .trim()
    .split(/\n|\. /)[0]
    .replace(/^(applications? (are|is) (now )?open for( the)?|exciting opportunity!*|now open:?)\s*/i, "")
    .replace(/\s+(is|are) (now )?(open|hiring|accepting).*$/i, "")
    .slice(0, 100);

  return {
    title: firstLine || "Pasted opportunity",
    organisation: null,
    type,
    deadline,
    allowedCountries,
    allowedStates,
    educationLevels: levels.size ? Array.from(levels) : null,
    fields,
    minGrade,
    otherRequirements: [],
  };
}
