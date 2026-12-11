import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import {
  check,
  daySchema,
  envelope,
  keySchema,
  todayIST,
  offsetDay,
  type Command,
  type Entry,
  type User,
} from "@/lib/school";
import { personalRecords, type Trend } from "@/lib/views";
export const dynamic = "force-dynamic";
type Row = {
  id: string;
  kind: Entry["kind"];
  scope: string;
  teacher: string;
  stamp: string;
  data: string;
  version: number;
  author: string;
  updated: string;
};
const convert = (row: Row): Entry => ({
  id: row.id,
  kind: row.kind,
  scope: row.scope,
  data: JSON.parse(row.data),
  version: row.version,
  author: row.author,
  updated: row.updated,
});
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      Vary: "Cookie",
      "X-Content-Type-Options": "nosniff",
    },
  });
async function principal(): Promise<User | null> {
  const signed = await getChatGPTUser();
  if (!signed) return null;
  const db = env.DB!;
  const email = signed.email.toLowerCase().trim();
  const owner =
    (
      env as unknown as { SCHOOL_OWNER_EMAIL?: string }
    ).SCHOOL_OWNER_EMAIL?.trim().toLowerCase() === email;
  const teacher = owner
    ? false
    : !!(await db
        .prepare(
          "SELECT 1 FROM records WHERE kind='class' AND teacher=? LIMIT 1",
        )
        .bind(email)
        .first());
  let linked: { classId: string; studentId: string } | undefined;
  if (!owner && !teacher) {
    const roster = await db
      .prepare(
        "SELECT c.id AS classId, json_extract(s.value,'$.id') AS studentId FROM records c, json_each(c.data,'$.students') s WHERE c.kind='class' AND json_extract(s.value,'$.loginEmail')=? LIMIT 2",
      )
      .bind(email)
      .all<{ classId: string; studentId: string }>();
    if (roster.results.length !== 1) return null;
    linked = roster.results[0];
  }
  await db
    .prepare("INSERT OR IGNORE INTO staff(email,user_id) VALUES(?,?)")
    .bind(email, signed.userId)
    .run();
  const bound = await db
    .prepare("SELECT 1 FROM staff WHERE email=? AND user_id=?")
    .bind(email, signed.userId)
    .first();
  if (!bound) return null;
  return {
    id: signed.userId,
    email,
    name: signed.fullName || signed.email.split("@")[0],
    role: owner ? "admin" : teacher ? "teacher" : "student",
    ...linked,
  };
}
export async function GET(req: Request) {
  try {
    const u = await principal();
    if (!u)
      return reply({
        user: null,
        records: [],
        signedIn: !!(await getChatGPTUser()),
      });
    const params = new URL(req.url).searchParams;
    const day = params.get("day") || todayIST(),
      scope = params.get("scope") || "";
    if (
      !daySchema.safeParse(day).success ||
      (scope && !keySchema.safeParse(scope).success)
    )
      return reply({ error: "Invalid date or class." }, 400);
    const db = env.DB!,
      today = todayIST();
    if (u.role === "student") {
      const q = `SELECT r.* FROM records r WHERE EXISTS (SELECT 1 FROM records c,json_each(c.data,'$.students') s WHERE c.kind='class' AND c.id=? AND json_extract(s.value,'$.id')=? AND json_extract(s.value,'$.loginEmail')=?)
      AND ((r.kind='class' AND r.id=?) OR (r.scope=? AND (r.kind IN ('assignment','timetable') OR (r.kind='marks' AND json_extract(r.data,'$.released')=1) OR (r.kind='attendance' AND r.stamp BETWEEN ? AND ?))) OR r.kind IN ('names','award') OR (r.kind IN ('notice','event') AND json_extract(r.data,'$.audience')='school'))`;
      const result = await db
        .prepare(q)
        .bind(
          u.classId!,
          u.studentId!,
          u.email,
          u.classId!,
          u.classId!,
          offsetDay(today, -29),
          today,
        )
        .all<Row>();
      return reply({
        user: u,
        records: personalRecords(
          result.results.map(convert),
          u.classId!,
          u.studentId!,
        ),
        trend: [],
        signedIn: true,
      });
    }
    const isAdmin = u.role === "admin" ? 1 : 0;
    const q = `SELECT r.* FROM records r WHERE
    (r.kind IN ('event','notice','award','names') OR ?=1 OR (r.kind='class' AND r.teacher=?) OR EXISTS(SELECT 1 FROM records c WHERE c.kind='class' AND c.id=r.scope AND c.teacher=?))
    AND (r.kind!='attendance' OR r.stamp=?) AND (r.kind!='marks' OR r.scope=?) ORDER BY r.updated DESC,r.id`;
    const list = await db
      .prepare(q)
      .bind(isAdmin, u.email, u.email, day, scope)
      .all<Row>();
    let trend: Trend[] = [];
    if (params.get("summary") === "1") {
      const stats = await db
        .prepare(
          `SELECT a.stamp AS day, COUNT(*) AS marked, SUM(CASE WHEN v.value IN ('P','L') THEN 1 ELSE 0 END) AS present, COUNT(DISTINCT a.id) AS registers
        FROM records a JOIN records c ON c.id=a.scope AND c.kind='class',json_each(a.data,'$.values') v
        WHERE a.kind='attendance' AND a.stamp BETWEEN ? AND ? AND (?=1 OR c.teacher=?) GROUP BY a.stamp ORDER BY a.stamp`,
        )
        .bind(offsetDay(today, -13), today, isAdmin, u.email)
        .all<Trend>();
      trend = stats.results;
    }
    return reply({
      user: u,
      records: list.results.map(convert),
      signedIn: true,
      trend,
    });
  } catch (err) {
    console.error(
      "School records read failed",
      err instanceof Error ? err.name : "error",
    );
    return reply(
      { error: "The server could not load the school records. Please retry." },
      503,
    );
  }
}
export async function POST(req: Request) {
  if (
    (req.headers.get("origin") !== new URL(req.url).origin &&
      req.headers.get("sec-fetch-site") !== "same-origin") ||
    !req.headers.get("content-type")?.includes("application/json")
  )
    return reply({ error: "Use the school portal to submit records." }, 403);
  try {
    const u = await principal();
    if (!u || u.role === "student")
      return reply({ error: "An assigned staff account is required." }, 403);
    const raw = await req.text();
    if (raw.length > 100000)
      return reply({ error: "This record is too large." }, 413);
    let input: Command;
    try {
      input = envelope.parse(JSON.parse(raw)) as Command;
    } catch {
      return reply({ error: "Check the submitted record." }, 400);
    }
    const db = env.DB!;
    const cls = input.scope
      ? await db
          .prepare(
            "SELECT * FROM records WHERE kind='class' AND id=? AND (?=1 OR teacher=?)",
          )
          .bind(input.scope, u.role === "admin" ? 1 : 0, u.email)
          .first<Row>()
      : null;
    let data: any;
    try {
      data = check(input, u.role, cls ? convert(cls) : undefined);
    } catch (e) {
      return reply({ error: (e as Error).message }, 400);
    }
    const { id, kind, scope, version } = input;
    const old = await db
      .prepare("SELECT * FROM records WHERE id=?")
      .bind(id)
      .first<Row>();
    if (
      old &&
      (kind !== old.kind ||
        scope !== old.scope ||
        (["notice", "event"].includes(kind) &&
          u.role !== "admin" &&
          u.id !== old.author))
    )
      return reply(
        { error: "You do not have access to change this record." },
        403,
      );
    if (version !== (old?.version || 0))
      return reply(
        {
          error:
            "This record changed. Reload the latest version before saving again.",
        },
        409,
      );
    if (
      old &&
      kind === "class" &&
      JSON.parse(old.data).students.some(
        (s: { id: string }) =>
          !data.students.some((n: { id: string }) => n.id === s.id),
      )
    )
      return reply(
        { error: "Students already on the register must be retained." },
        400,
      );
    const updated = new Date().toISOString(),
      author = old?.author || u.id,
      teacher = kind === "class" ? data.email.trim().toLowerCase() : "";
    const args = [
      id,
      kind,
      scope,
      teacher,
      data.date || "",
      JSON.stringify(data),
      version + 1,
      author,
      updated,
    ];
    const gate = `(?=1 OR EXISTS(SELECT 1 FROM records a WHERE a.kind='class' AND a.teacher=?))
 AND (?='' OR EXISTS(SELECT 1 FROM records c WHERE c.kind='class' AND c.id=? AND c.version=? AND (?=1 OR c.teacher=?)))`;
    const allowed = [
      u.role === "admin" ? 1 : 0,
      u.email,
      scope,
      scope,
      cls?.version || 0,
      u.role === "admin" ? 1 : 0,
      u.email,
    ];
    const uniqueLinks =
      kind === "class"
        ? ` AND NOT EXISTS(SELECT 1 FROM records c,json_each(c.data,'$.students') a,json_each(?,'$.students') b WHERE c.kind='class' AND c.id<>? AND json_extract(b.value,'$.loginEmail')<>'' AND json_extract(a.value,'$.loginEmail')=json_extract(b.value,'$.loginEmail'))`
        : "";
    if (kind === "class") allowed.push(JSON.stringify(data), id);
    const result = old
      ? await db
          .prepare(
            `UPDATE records SET teacher=?,stamp=?,data=?,version=?,updated=? WHERE id=? AND version=? AND ${gate}${uniqueLinks}`,
          )
          .bind(
            teacher,
            args[4],
            args[5],
            version + 1,
            updated,
            id,
            version,
            ...allowed,
          )
          .run()
      : await db
          .prepare(
            `INSERT INTO records(id,kind,scope,teacher,stamp,data,version,author,updated) SELECT ?,?,?,?,?,?,?,?,? WHERE ${gate}${uniqueLinks} ON CONFLICT(id) DO NOTHING`,
          )
          .bind(...args, ...allowed)
          .run();
    if (result.meta.changes !== 1)
      return reply(
        {
          error:
            kind === "class"
              ? "The class changed or a student email is already linked to another class. Check the email and reload."
              : "The class or record changed. Reload before trying again.",
        },
        409,
      );
    return reply({
      record: { id, kind, scope, data, version: version + 1, author, updated },
    });
  } catch (e) {
    console.error(
      "School records save failed",
      e instanceof Error ? e.name : "error",
    );
    return reply(
      {
        error:
          "The server could not save this change. Your entries are still on screen.",
      },
      503,
    );
  }
}
