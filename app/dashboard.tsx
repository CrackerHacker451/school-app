"use client";
import {
  CalendarDays,
  UsersRound,
  ClipboardCheck,
  BookOpen,
  Sun,
  Trophy,
  CalendarRange,
  Clock3,
  MapPin,
  BookMarked,
  NotebookPen,
  Building2,
  Megaphone,
  Flag,
} from "lucide-react";
import {
  dateLabel,
  standings,
  todayIST,
  offsetDay,
  getNames,
  type Entry,
} from "@/lib/school";
import { useSchool } from "./context";
import { Empty, badge, download } from "./ui";
import { useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CheckCheck,
  ClipboardList,
  Download,
  FileClock,
  GraduationCap,
  Layers3,
  ListChecks,
  NotebookTabs,
  UserRoundMinus,
  CalendarClock,
  ClipboardPenLine,
} from "lucide-react";
import { WEEK, dayIndex, type Trend } from "@/lib/views";
import { LessonList, lessonsFor, myRows } from "./learning";
const hour = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return (
    (h % 12 || 12) +
    ":" +
    String(m).padStart(2, "0") +
    " " +
    (h < 12 ? "am" : "pm")
  );
};
export { hour };
export function EventRow({
  record,
  onClick,
}: {
  record: Entry;
  onClick: () => void;
}) {
  const e = record.data;
  return (
    <button className="eventrow" onClick={onClick}>
      <span className={"datebox " + e.category.toLowerCase().split(" ")[0]}>
        <small>{dateLabel(e.date, { month: "short" })}</small>
        <b>{Number(e.date.slice(-2))}</b>
      </span>
      <span className="eventinfo">
        <strong>{e.title}</strong>
        <span>
          <Clock3 />
          {hour(e.time)}
          <i>·</i>
          {e.place}
        </span>
      </span>
    </button>
  );
}
export function ClanBars() {
  const { records } = useSchool();
  const ranks = standings(records),
    max = Math.max(...ranks.map((r) => r.points), 1);
  return (
    <div className="clanbars">
      {ranks.map((r) => (
        <div className={"clanbar " + r.key} key={r.key}>
          <span>
            <i />
            <strong>{r.name}</strong>
            <b>{r.points} pts</b>
          </span>
          <div>
            <i style={{ width: (100 * r.points) / max + "%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
const percent = (n: number, d: number) =>
  d ? Math.round((n / d) * 1000) / 10 + "%" : "—";
function Heading({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="operatinghead">
      <div>
        <div className="businessdate">
          <CalendarDays size={15} />
          {dateLabel(todayIST(), {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </div>
        <h1>{title}</h1>
      </div>
      {children && <div className="actiongroup">{children}</div>}
    </div>
  );
}
function Metric({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: typeof Activity;
}) {
  return (
    <div className="metric">
      <div>
        <span>{title}</span>
        <Icon size={18} />
      </div>
      <strong>{value}</strong>
      <small>{description}</small>
    </div>
  );
}
function TrendCard({ trend }: { trend: Trend[] }) {
  const [span, setSpan] = useState(7),
    [picked, choose] = useState<string | null>(null),
    today = todayIST();
  const days = Array.from({ length: span }, (_, i) =>
      offsetDay(today, i - span + 1),
    ),
    points = days.map((d) => trend.find((t) => t.day === d && t.marked));
  const available = points.filter(Boolean) as Trend[],
    last = available.at(-1),
    active = available.find((p) => p.day === picked) || last;
  const pct = (p: Trend) => (100 * p.present) / p.marked;
  const floor = Math.max(
      0,
      Math.min(
        90,
        Math.floor((Math.min(...available.map(pct), 100) - 2) / 5) * 5,
      ),
    ),
    w = 600,
    h = 120,
    left = 40,
    top = 8,
    right = 578,
    bottom = 93;
  const x = (i: number) => left + ((right - left) * i) / (span - 1),
    y = (p: number) => bottom - ((bottom - top) * (p - floor)) / (100 - floor);
  const groups: { i: number; p: Trend }[][] = [];
  let group: { i: number; p: Trend }[] = [];
  points.forEach((p, i) => {
    if (p) {
      group.push({ i, p });
    } else if (group.length) {
      groups.push(group);
      group = [];
    }
  });
  if (group.length) groups.push(group);
  return (
    <section className="trendcard">
      <div className="trendhead">
        <h2>
          <Activity size={18} />
          Attendance trend
        </h2>
        <div className="darkseg">
          {[7, 14].map((n) => (
            <button
              key={n}
              aria-pressed={span === n}
              onClick={() => {
                setSpan(n);
                choose(null);
              }}
            >
              {n} days
            </button>
          ))}
        </div>
      </div>
      {active ? (
        <>
          <div className="trendreading">
            <strong>{percent(active.present, active.marked)}</strong>
            <span>
              {dateLabel(active.day)} · {active.present} of {active.marked}{" "}
              present
            </span>
          </div>
          <svg
            className="linechart"
            viewBox={"0 0 " + w + " " + h}
            role="img"
            aria-label={
              "Attendance percentage by recorded day for the last " +
              span +
              " days. Select a date below for the exact figures."
            }
          >
            <defs>
              <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#78aeff" stopOpacity=".28" />
                <stop offset="1" stopColor="#78aeff" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[floor, (floor + 100) / 2, 100].map((v) => (
              <g key={v}>
                <line
                  x1={left}
                  x2={right}
                  y1={y(v)}
                  y2={y(v)}
                  stroke="#3b4b62"
                  strokeDasharray="3 5"
                />
                <text x="0" y={y(v) + 4}>
                  {v}%
                </text>
              </g>
            ))}
            {groups.map((g, idx) => {
              const d = g
                .map(({ i, p }, j) => (j ? "L" : "M") + x(i) + "," + y(pct(p)))
                .join(" ");
              return (
                <g key={idx}>
                  <path
                    d={
                      d +
                      " L" +
                      x(g[g.length - 1].i) +
                      "," +
                      bottom +
                      " L" +
                      x(g[0].i) +
                      "," +
                      bottom +
                      "Z"
                    }
                    fill="url(#chart-fill)"
                  />
                  <path
                    d={d}
                    stroke="#8abaff"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                    fill="none"
                  />
                  {g.map(({ i, p }) => (
                    <circle
                      key={i}
                      cx={x(i)}
                      cy={y(pct(p))}
                      r={p.day === active.day ? 4.5 : 3.1}
                      fill="#b2d3ff"
                      stroke="#1a304c"
                      strokeWidth="1.4"
                    />
                  ))}
                </g>
              );
            })}
            {days.map(
              (d, i) =>
                (span === 7 || i % 2 === 0 || i === span - 1) && (
                  <text key={d} x={x(i)} y={116} textAnchor="middle">
                    {dateLabel(d, { day: "numeric", month: "short" })}
                  </text>
                ),
            )}
          </svg>
          <div className="trendfoot">
            <span>
              <i />
              Present, including late
            </span>
            <label>
              Inspect day
              <select
                aria-label="Inspect attendance day"
                value={active.day}
                onChange={(e) => choose(e.target.value)}
              >
                {[...available].reverse().map((r) => (
                  <option value={r.day} key={r.day}>
                    {dateLabel(r.day)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </>
      ) : (
        <div className="darkempty">
          The first submitted register will start the attendance trend.
        </div>
      )}
    </section>
  );
}
function EventsPanel({ details }: { details: (r: Entry) => void }) {
  const { records, go } = useSchool();
  const list = records
    .filter((e) => e.kind === "event" && e.data.date >= todayIST())
    .sort((a, b) =>
      (a.data.date + a.data.time).localeCompare(b.data.date + b.data.time),
    );
  return (
    <section className="panel">
      <div className="panelhead">
        <h2>Upcoming events</h2>
        <button className="textbtn" onClick={() => go("Events")}>
          View calendar
        </button>
      </div>
      <div className="eventlist">
        {list.slice(0, 3).map((r) => (
          <EventRow key={r.id} record={r} onClick={() => details(r)} />
        ))}
        {!list.length && <Empty>No upcoming school events.</Empty>}
      </div>
    </section>
  );
}
function WorkPanel() {
  const { records, selected, go } = useSchool(),
    tasks = records
      .filter(
        (e) =>
          e.kind === "assignment" &&
          e.scope === selected &&
          e.data.date >= todayIST(),
      )
      .sort((a, b) => a.data.date.localeCompare(b.data.date));
  return (
    <section className="panel">
      <div className="panelhead">
        <h2>Upcoming classwork</h2>
        <button className="textbtn" onClick={() => go("Classwork")}>
          View all
        </button>
      </div>
      <div className="workrows">
        {tasks.slice(0, 4).map((r) => (
          <button key={r.id} onClick={() => go("Classwork", r.scope)}>
            <div>
              <small>{r.data.subject}</small>
              <strong>{r.data.title}</strong>
            </div>
            <time>{dateLabel(r.data.date)}</time>
          </button>
        ))}
        {!tasks.length && <Empty>No assignments due.</Empty>}
      </div>
    </section>
  );
}
function Agenda() {
  const { records, classes, selected, go } = useSchool(),
    cls = classes.find((c) => c.id === selected);
  return (
    <section className="panel">
      <div className="panelhead">
        <h2>Today’s timetable</h2>
        <button className="textbtn" onClick={() => go("Timetable")}>
          Full week
        </button>
      </div>
      {cls && (
        <div className="sectionmeta">
          {cls.data.name} · {WEEK[dayIndex()]}
        </div>
      )}
      <LessonList lessons={lessonsFor(records, selected, dayIndex())} />
    </section>
  );
}
function StudentHome({ details }: { details: (e: Entry) => void }) {
  const { classes, records, go } = useSchool(),
    cl = classes[0],
    s = cl?.data.students[0];
  if (!s)
    return <Empty>Your school can link your account to your class roll.</Empty>;
  const att = myRows(records, s.id, "attendance"),
    results = myRows(records, s.id, "marks"),
    pr = att.filter((e) => ["P", "L"].includes(e.data.values[s.id])).length,
    names = getNames(records);
  return (
    <>
      <Heading title="Student dashboard">
        <span className="studentidentity">
          <GraduationCap size={18} />
          {cl.data.name} · Roll {s.roll}
        </span>
      </Heading>
      <div className="profileline">
        <b>{s.name}</b>
        <span>{names[s.clan]}</span>
      </div>
      <div className="metricband three">
        <Metric
          icon={ClipboardCheck}
          title="My attendance"
          value={percent(pr, att.length)}
          description={
            pr + " of " + att.length + " recorded days · last 30 days"
          }
        />
        <Metric
          icon={NotebookPen}
          title="Released results"
          value={results.length}
          description="Assessments available to you"
        />
        <Metric
          icon={CalendarClock}
          title="Periods today"
          value={lessonsFor(records, cl.id, dayIndex()).length}
          description={WEEK[dayIndex()] + " schedule"}
        />
      </div>
      <div className="opgrid">
        <Agenda />
        <WorkPanel />
        <section className="panel">
          <div className="panelhead">
            <h2>Latest results</h2>
            <button className="textbtn" onClick={() => go("Marks register")}>
              My results
            </button>
          </div>
          <div className="workrows">
            {results.slice(0, 3).map((e) => (
              <button key={e.id} onClick={() => go("Marks register")}>
                <div>
                  <small>
                    {e.data.exam} · {dateLabel(e.data.date)}
                  </small>
                  <strong>{e.data.subject}</strong>
                </div>
                <b>
                  {e.data.values[s.id] === "AB"
                    ? "Absent"
                    : e.data.values[s.id] + " / " + e.data.max}
                </b>
              </button>
            ))}
            {!results.length && <Empty>No released results yet.</Empty>}
          </div>
        </section>
        <EventsPanel details={details} />
      </div>
    </>
  );
}
export default function Dashboard({
  details,
}: {
  details: (r: Entry) => void;
}) {
  const { records, classes, go, user, trend } = useSchool(),
    [filter, setFilter] = useState("All"),
    today = todayIST();
  if (user.role === "student") return <StudentHome details={details} />;
  const teacher = user.role === "teacher",
    att = records.filter(
      (e) => e.kind === "attendance" && e.data.date === today,
    ),
    byClass = new Map(att.map((e) => [e.scope, e])),
    pending = classes.filter((c) => !byClass.has(c.id)),
    first = pending[0] || classes[0],
    vals = att.flatMap((e) => Object.values(e.data.values)),
    present = vals.filter((s) => s === "P" || s === "L").length,
    absent = vals.filter((s) => s === "A").length,
    enrolled = classes.reduce((n, c) => n + c.data.students.length, 0);
  const focus = () =>
    first ? go("Attendance", first.id) : go("Classes & students");
  const rows = [...classes]
    .sort((a, b) => Number(byClass.has(a.id)) - Number(byClass.has(b.id)))
    .map((c) => {
      const e = byClass.get(c.id),
        v = e ? Object.values(e.data.values) : [];
      return {
        c,
        marked: !!e,
        total: c.data.students.length,
        present: v.filter((x) => x === "L" || x === "P").length,
        absent: v.filter((x) => x === "A").length,
      };
    });
  const exportReport = () =>
    download("daily-school-report-" + today + ".csv", [
      [
        "Date",
        "Class",
        "Class teacher",
        "Enrolled",
        "Register",
        "Present (incl. late)",
        "Absent",
      ],
      ...rows.map((r) => [
        today,
        r.c.data.name,
        r.c.data.teacherName,
        r.total,
        r.marked ? "Submitted" : "Pending",
        r.marked ? r.present : "",
        r.marked ? r.absent : "",
      ]),
    ]);
  return (
    <>
      <Heading title={teacher ? "Teacher workspace" : "Principal’s overview"}>
        {!teacher && (
          <button className="secondary" onClick={exportReport}>
            <Download />
            Daily report
          </button>
        )}
        <button className="primary" onClick={focus}>
          <ClipboardCheck />
          {!first
            ? "Set up classes"
            : teacher
              ? "Take attendance"
              : pending.length
                ? "Review registers"
                : "Open registers"}
        </button>
      </Heading>
      <div className="metricband">
        <Metric
          icon={Activity}
          title="Attendance today"
          value={percent(present, vals.length)}
          description={present + " of " + vals.length + " marked students"}
        />
        <Metric
          icon={ClipboardCheck}
          title="Registers submitted"
          value={att.length + " / " + classes.length}
          description={pending.length + " awaiting submission"}
        />
        <Metric
          icon={UsersRound}
          title={teacher ? "My students" : "Enrolled students"}
          value={enrolled}
          description={
            "Across " +
            classes.length +
            " " +
            (classes.length === 1 ? "class" : "classes")
          }
        />
        <Metric
          icon={UserRoundMinus}
          title="Absent today"
          value={vals.length ? absent : "—"}
          description="From submitted registers"
        />
      </div>
      {teacher ? (
        <div className="opgrid">
          <Agenda />
          <section className="panel">
            <div className="panelhead">
              <h2>Teaching desk</h2>
            </div>
            <div className="workrows">
              {[
                [
                  ClipboardCheck,
                  "Daily attendance",
                  pending.length + " class registers pending",
                  "Attendance",
                ],
                [
                  NotebookPen,
                  "Assessment marks",
                  "Enter, import or release results",
                  "Marks register",
                ],
                [
                  ClipboardList,
                  "Classwork",
                  "Publish assignments and deadlines",
                  "Classwork",
                ],
              ].map(([Icon, title, sub, p]: any) => (
                <button key={p} onClick={() => go(p)}>
                  <Icon size={20} />
                  <div>
                    <strong>{title}</strong>
                    <small>{sub}</small>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="opgrid mainpair">
          <TrendCard trend={trend} />
          <section className="panel queue">
            <div className="panelhead">
              <h2>Pending registers</h2>
              <span className="queuecount">{pending.length}</span>
            </div>
            <div className="sectionmeta">
              Class teachers yet to submit today
            </div>
            {pending.length ? (
              <div className="workrows">
                {pending.slice(0, 3).map((c) => (
                  <button key={c.id} onClick={() => go("Attendance", c.id)}>
                    <div>
                      <strong>{c.data.name}</strong>
                      <small>
                        {c.data.teacherName || "Teacher unassigned"}
                      </small>
                    </div>
                    <span className="badge pending">Pending</span>
                  </button>
                ))}
                {pending.length > 3 && (
                  <button
                    onClick={() => {
                      setFilter("Pending");
                      document
                        .getElementById("register-monitor")
                        ?.scrollIntoView();
                    }}
                  >
                    View all {pending.length} pending
                  </button>
                )}
              </div>
            ) : (
              <Empty>
                {classes.length
                  ? "All assigned classes have submitted."
                  : "Add a class to start monitoring registers."}
              </Empty>
            )}
          </section>
        </div>
      )}
      <section className="panel registermonitor" id="register-monitor">
        <div className="panelhead">
          <h2>{teacher ? "My class registers" : "Class register monitor"}</h2>
          <div className="segments">
            {["All", "Pending", "Submitted"].map((t) => (
              <button
                key={t}
                className={filter === t ? "sel" : ""}
                onClick={() => setFilter(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="scrolltable">
          <table>
            <thead>
              <tr>
                <th>Class & section</th>
                <th>Class teacher</th>
                <th>Enrolled</th>
                <th>Present</th>
                <th>Absent</th>
                <th>Register</th>
              </tr>
            </thead>
            <tbody>
              {rows
                .filter(
                  (r) =>
                    filter === "All" || (filter === "Submitted") === r.marked,
                )
                .map((r) => (
                  <tr key={r.c.id}>
                    <td>
                      <button
                        className="tableaction"
                        onClick={() => go("Attendance", r.c.id)}
                      >
                        {r.c.data.name}
                      </button>
                    </td>
                    <td>{r.c.data.teacherName || "Unassigned"}</td>
                    <td>{r.total}</td>
                    <td>{r.marked ? r.present : "—"}</td>
                    <td>{r.marked ? r.absent : "—"}</td>
                    <td>{badge(r.marked ? "Submitted" : "Pending")}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {!rows.filter(
          (r) => filter === "All" || (filter === "Submitted") === r.marked,
        ).length && <Empty>No registers in this view.</Empty>}
      </section>
      <div className="opgrid">
        {teacher ? (
          <WorkPanel />
        ) : (
          <section className="panel">
            <div className="panelhead">
              <h2>Clan standings</h2>
              <button className="textbtn" onClick={() => go("Clans")}>
                View clans
              </button>
            </div>
            <ClanBars />
          </section>
        )}
        <EventsPanel details={details} />
      </div>
    </>
  );
}
