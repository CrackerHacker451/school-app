import { z } from "zod";
export const CLANS = ["ruby", "sapphire", "amber", "emerald"] as const;
export const defaultNames: Record<string, string> = {
  ruby: "Red Clan",
  sapphire: "Blue Clan",
  amber: "Yellow Clan",
  emerald: "Green Clan",
};
export const statusNames: Record<string, string> = {
  P: "Present",
  A: "Absent",
  L: "Late",
  E: "On leave",
};
export const todayIST = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export const offsetDay = (day: string, n: number) =>
  new Date(Date.parse(day + "T12:00:00Z") + n * 86400000)
    .toISOString()
    .slice(0, 10);
export const dateLabel = (
  s: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
) =>
  new Intl.DateTimeFormat("en-IN", {
    ...options,
    timeZone: "Asia/Kolkata",
  }).format(new Date(s + "T08:00:00Z"));
export const keySchema = z.string().regex(/^[a-zA-Z0-9_-]{1,90}$/);
const short = z.string().trim().min(1).max(90);
export const daySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => {
    const t = Date.parse(s + "T00:00:00Z");
    return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s;
  }, "Enter a valid date");
const studentSchema = z.object({
  id: keySchema,
  roll: short,
  name: short,
  clan: z.enum(CLANS),
  joined: daySchema.optional(),
  loginEmail: z
    .union([z.literal(""), z.string().trim().toLowerCase().email().max(254)])
    .optional(),
});
const classroom = z
  .object({
    name: short,
    teacherName: z.string().trim().max(90),
    email: z.union([z.literal(""), z.string().trim().email().max(254)]),
    students: z.array(studentSchema).max(180),
  })
  .superRefine((c, ctx) => {
    const logins = c.students.map((s) => s.loginEmail).filter(Boolean);
    if (new Set(logins).size !== logins.length)
      ctx.addIssue({
        code: "custom",
        message: "Each student must have an individual sign-in email.",
      });
    for (const f of ["roll", "id"] as const)
      if (
        new Set(c.students.map((s) => s[f].toLowerCase())).size !==
        c.students.length
      )
        ctx.addIssue({
          code: "custom",
          message:
            "Roll numbers and student IDs must be unique within a class.",
        });
  });
const attendance = z.object({
  date: daySchema,
  values: z.record(keySchema, z.enum(["P", "A", "L", "E"])),
});
const marks = z.object({
  date: daySchema,
  exam: short,
  subject: short,
  released: z.boolean().optional(),
  max: z.number().int().min(1).max(1000),
  values: z.record(
    keySchema,
    z.union([z.number().min(0).max(1000), z.literal("AB")]),
  ),
});
const audience = z.enum(["staff", "school"]).optional();
const event = z.object({
  audience,
  title: short,
  date: daySchema,
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  place: short,
  category: z.enum([
    "Academic",
    "Sports",
    "Cultural",
    "Meeting",
    "Clan activity",
  ]),
  detail: z.string().trim().max(1200),
});
const notice = z.object({
  audience,
  title: short,
  detail: z.string().trim().min(1).max(1800),
  date: daySchema,
});
const names = z
  .object({ ruby: short, sapphire: short, amber: short, emerald: short })
  .refine(
    (n) => new Set(Object.values(n).map((x) => x.toLowerCase())).size === 4,
    "Each clan needs a different name.",
  );
const award = z.object({
  clan: z.enum(CLANS),
  points: z.number().int().min(1).max(1000),
  reason: short,
  date: daySchema,
});
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const lesson = z.object({
  id: keySchema,
  day: z.number().int().min(0).max(6),
  start: clock,
  end: clock,
  subject: short,
  room: short,
});
export type Lesson = z.infer<typeof lesson>;
const timetable = z
  .object({ lessons: z.array(lesson).max(120) })
  .superRefine(({ lessons }, ctx) => {
    const sorted = [...lessons].sort(
      (a, b) => a.day - b.day || a.start.localeCompare(b.start),
    );
    if (
      new Set(sorted.map((l) => l.id)).size !== sorted.length ||
      sorted.some(
        (l, i) =>
          l.start >= l.end ||
          (i > 0 && l.day === sorted[i - 1].day && l.start < sorted[i - 1].end),
      )
    )
      ctx.addIssue({
        code: "custom",
        message:
          "Each period needs an end time after its start and a free time slot in this class.",
      });
  });
const assignment = z.object({
  title: short,
  subject: short,
  date: daySchema,
  detail: z.string().trim().min(1).max(1800),
});
export const schemas = {
  assignment,
  timetable,
  class: classroom,
  attendance,
  marks,
  event,
  notice,
  names,
  award,
};
export type Kind = keyof typeof schemas;
export type Classroom = z.infer<typeof classroom>;
export type Student = Classroom["students"][number];
export type EventData = z.infer<typeof event>;
export type MarkData = z.infer<typeof marks>;
export type Attendance = z.infer<typeof attendance>;
export type Entry<T = any> = {
  id: string;
  kind: Kind;
  scope: string;
  data: T;
  version: number;
  author: string;
  updated: string;
};
export type User = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "teacher" | "student";
  classId?: string;
  studentId?: string;
};
export type Command = {
  id: string;
  kind: Kind;
  scope: string;
  version: number;
  data: any;
};
export const envelope = z.object({
  id: keySchema,
  kind: z.enum([
    "class",
    "attendance",
    "marks",
    "event",
    "notice",
    "names",
    "award",
    "timetable",
    "assignment",
  ]),
  scope: z.union([keySchema, z.literal("")]),
  version: z.number().int().min(0),
  data: z.unknown(),
});
export function check(
  input: Command,
  role: User["role"],
  cls?: Entry<Classroom>,
) {
  if (role === "student") throw Error("This account has read-only access.");
  const { kind, scope, id } = input;
  const parsed = schemas[kind].safeParse(input.data);
  if (!parsed.success)
    throw Error(parsed.error.issues[0]?.message || "Check the values.");
  const data = parsed.data as any;
  if (["class", "names", "award"].includes(kind) && role !== "admin")
    throw Error("Administrator access is required.");
  if (kind === "attendance" || kind === "marks") {
    if (!cls || scope !== cls.id) throw Error("Choose an assigned class.");
    if (kind === "attendance" && id !== "att_" + scope + "_" + data.date)
      throw Error("The register date and class must match.");
    if (kind === "attendance" && data.date > todayIST())
      throw Error("Attendance can be saved for today or an earlier date.");
    const ids = cls.data.students
      .filter((s) => !s.joined || s.joined <= data.date)
      .map((s) => s.id);
    const submitted = Object.keys(data.values);
    if (
      !ids.length ||
      !submitted.length ||
      submitted.some((k) => !ids.includes(k))
    )
      throw Error(
        "Enter at least one score or status for a student on this roll.",
      );
    if (
      (kind === "attendance" || data.released === true) &&
      submitted.length !== ids.length
    )
      throw Error(
        "Complete the class roll before submitting attendance or releasing results.",
      );
    if (
      kind === "marks" &&
      Object.values(data.values).some(
        (v) => typeof v === "number" && v > data.max,
      )
    )
      throw Error("A score exceeds the maximum marks.");
  } else if (kind === "timetable" || kind === "assignment") {
    if (!cls || cls.id !== scope) throw Error("Choose an assigned class.");
    if (kind === "timetable" && id !== "tt_" + scope)
      throw Error("Invalid timetable.");
  } else if (scope) throw Error("Invalid class selection.");
  if (kind === "names" && id !== "clan_names")
    throw Error("Invalid clan record.");
  if (kind === "award" && input.version !== 0)
    throw Error("An existing award cannot be changed.");
  return data;
}
export const newId = (prefix: string) => prefix + "_" + crypto.randomUUID();
export const getNames = (entries: Entry[]) =>
  (entries.find((r) => r.kind === "names")?.data as Record<string, string>) ||
  defaultNames;
export function standings(entries: Entry[]) {
  const ns = getNames(entries);
  return CLANS.map((k) => ({
    key: k,
    name: ns[k],
    points: entries
      .filter((e) => e.kind === "award" && e.data.clan === k)
      .reduce((a, e) => a + e.data.points, 0),
  })).sort((a, b) => b.points - a.points);
}
export function csvRows(text: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    field = "",
    quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '"') {
      if (quoted && src[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === "," && !quoted) {
      row.push(field.trim());
      field = "";
    } else if (c === "\n" && !quoted) {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (quoted) throw Error("Unclosed quote in CSV.");
  row.push(field.trim());
  rows.push(row);
  return rows.filter((r) => r.some(Boolean));
}
export function parseMarksCSV(
  source: string,
  students: Student[],
  maximum: number,
) {
  const [header, ...rows] = csvRows(source);
  if (header?.map((v) => v.toLowerCase()).join(",") !== "roll,marks")
    throw Error(
      "The CSV header must be roll,marks. Download the template for this class.",
    );
  const byRoll = new Map(students.map((s) => [s.roll.toLowerCase(), s.id]));
  const values: Record<string, number | "AB"> = {};
  for (const [i, row] of rows.entries()) {
    const id = byRoll.get(row[0]?.toLowerCase()),
      v = row[1]?.toUpperCase();
    if (
      row.length !== 2 ||
      !id ||
      Object.hasOwn(values, id) ||
      !v ||
      (v !== "AB" && (!/^(\d+\.?\d*|\.\d+)$/.test(v) || Number(v) > maximum))
    )
      throw Error(
        "Check the roll number and score on CSV line " + (i + 2) + ".",
      );
    values[id] = v === "AB" ? "AB" : Number(v);
  }
  if (Object.keys(values).length !== students.length)
    throw Error("Include every student on the class roll.");
  return values;
}
