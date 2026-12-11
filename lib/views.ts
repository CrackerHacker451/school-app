import {
  defaultNames,
  getNames,
  offsetDay,
  standings,
  todayIST,
  type Classroom,
  type Entry,
  type User,
} from "./school";
export const WEEK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export const dayIndex = (date = todayIST()) =>
  new Date(date + "T12:00:00Z").getUTCDay();
export const roleNames: Record<User["role"], string> = {
  admin: "Principal",
  teacher: "Teacher",
  student: "Student",
};
export type Trend = {
  day: string;
  present: number;
  marked: number;
  registers: number;
};
export function history(entries: Entry[], end = todayIST()): Trend[] {
  const days = new Map<string, Trend>();
  for (const e of entries) {
    if (
      e.kind !== "attendance" ||
      e.data.date < offsetDay(end, -13) ||
      e.data.date > end
    )
      continue;
    const row = days.get(e.data.date) || {
      day: e.data.date,
      marked: 0,
      present: 0,
      registers: 0,
    };
    const states = Object.values(e.data.values);
    row.marked += states.length;
    row.present += states.filter((v) => v === "P" || v === "L").length;
    row.registers++;
    days.set(row.day, row);
  }
  return Array.from(days.values()).sort((a, b) => a.day.localeCompare(b.day));
}
export function personalRecords(
  entries: Entry[],
  classId: string,
  studentId: string,
): Entry[] {
  const cls = entries.find((e) => e.kind === "class" && e.id === classId) as
    | Entry<Classroom>
    | undefined;
  const student = cls?.data.students.find((s) => s.id === studentId);
  if (!cls || !student) return [];
  const clean = (e: Entry, data: any): Entry => ({
    id: e.id,
    kind: e.kind,
    scope: e.scope,
    data,
    version: 0,
    author: "",
    updated: "",
  });
  const out: Entry[] = [
    clean(cls, {
      name: cls.data.name,
      teacherName: cls.data.teacherName,
      email: "",
      students: [
        {
          id: student.id,
          roll: student.roll,
          name: student.name,
          clan: student.clan,
        },
      ],
    }),
  ];
  for (const e of entries) {
    const d = e.data;
    if ((e.kind === "event" || e.kind === "notice") && d.audience === "school")
      out.push(clean(e, d));
    if (e.scope !== classId) continue;
    if (e.kind === "assignment" || e.kind === "timetable")
      out.push(clean(e, d));
    if (
      (e.kind === "attendance" ||
        (e.kind === "marks" && d.released === true)) &&
      Object.hasOwn(d.values, studentId)
    )
      out.push(
        clean(e, { ...d, values: { [studentId]: d.values[studentId] } }),
      );
  }
  const dialect = { scope: "", version: 0, author: "", updated: "" };
  out.push({
    ...dialect,
    id: "clan_names",
    kind: "names",
    data: getNames(entries),
  });
  for (const r of standings(entries))
    out.push({
      ...dialect,
      id: "total_" + r.key,
      kind: "award",
      data: { clan: r.key, points: r.points },
    });
  return out;
}
export function sampleScope(entries: Entry[], role: User["role"]) {
  if (role === "admin") return entries;
  if (role === "student") return personalRecords(entries, "c1", "c1s0");
  const assigned = new Set(
    entries
      .filter(
        (e) => e.kind === "class" && e.data.email === "teacher@example.test",
      )
      .map((e) => e.id),
  );
  return entries.filter((e) =>
    e.kind === "class"
      ? assigned.has(e.id)
      : e.scope
        ? assigned.has(e.scope)
        : true,
  );
}
