"use client";
import { useState } from "react";
import {
  CalendarClock,
  BookOpen,
  Plus,
  Pencil,
  Clock3,
  MapPin,
  ClipboardList,
  NotebookPen,
  Check,
  Download,
  Trash2,
} from "lucide-react";
import {
  type Entry,
  type Lesson,
  type Classroom,
  dateLabel,
  todayIST,
  newId,
  statusNames,
} from "@/lib/school";
import { dayIndex, WEEK } from "@/lib/views";
import { useSchool } from "./context";
import { EditForm } from "./modules";
import { Empty, Label, download } from "./ui";
export function lessonsFor(
  records: Entry[],
  scope: string,
  weekday: number,
): Lesson[] {
  return (
    (records.find((r) => r.kind === "timetable" && r.scope === scope)?.data
      .lessons || []) as Lesson[]
  )
    .filter((p) => p.day === weekday)
    .sort((a, b) => a.start.localeCompare(b.start));
}
const v = (f: FormData, k: string) => String(f.get(k) || "").trim();
export function LessonList({
  lessons,
  edit,
}: {
  lessons: Lesson[];
  edit?: (l: Lesson) => void;
}) {
  return lessons.length ? (
    <ol className="lessonlist">
      {lessons.map((p) => (
        <li key={p.id}>
          <time>
            {p.start}
            <small>{p.end}</small>
          </time>
          <div>
            <strong>{p.subject}</strong>
            <small>
              <MapPin size={13} />
              {p.room}
            </small>
          </div>
          {edit && (
            <button
              className="iconbtn"
              onClick={() => edit(p)}
              aria-label={"Edit " + p.subject + " at " + p.start}
            >
              <Pencil size={15} />
            </button>
          )}
        </li>
      ))}
    </ol>
  ) : (
    <Empty>No periods scheduled for this day.</Empty>
  );
}
export function ClassSelect() {
  const { classes, selected, select, user } = useSchool();
  if (user.role === "student")
    return (
      <span className="classlabel">
        <BookOpen size={16} />
        {classes[0]?.data.name}
      </span>
    );
  return (
    <Label text="Class">
      <select value={selected} onChange={(e) => select(e.target.value)}>
        {classes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.data.name}
          </option>
        ))}
      </select>
    </Label>
  );
}
export function Timetable() {
  const { selected, classes } = useSchool();
  return (
    <>
      <div className="pagetitle">
        <div>
          <h1>Timetable</h1>
          <p>Weekly class periods · India Standard Time</p>
        </div>
      </div>
      {classes.length ? (
        <>
          <div className="filters panel">
            <ClassSelect />
          </div>
          <Schedule key={selected} />
        </>
      ) : (
        <div className="panel">
          <Empty>Add a class to create its timetable.</Empty>
        </div>
      )}
    </>
  );
}
function Schedule() {
  const { records, selected, user } = useSchool(),
    [weekday, setDay] = useState(dayIndex()),
    [edit, setEdit] = useState<Lesson | "new" | null>(null),
    [remove, setRemove] = useState<Lesson | null>(null);
  const sheet = records.find(
      (r) => r.kind === "timetable" && r.scope === selected,
    ),
    all: Lesson[] = sheet?.data.lessons || [],
    shown = lessonsFor(records, selected, weekday),
    writer = user.role !== "student",
    base = {
      id: "tt_" + selected,
      kind: "timetable" as const,
      scope: selected,
      version: sheet?.version || 0,
    },
    old = edit && edit !== "new" ? edit : null;
  return (
    <section className="panel">
      <div className="panelhead">
        <h2>
          <CalendarClock />
          Weekly schedule
        </h2>
        {writer && (
          <button className="primary compact" onClick={() => setEdit("new")}>
            <Plus />
            Add period
          </button>
        )}
      </div>
      <div className="weektabs" aria-label="Day of week">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <button
            key={d}
            aria-pressed={weekday === d}
            className={weekday === d ? "selected" : ""}
            onClick={() => setDay(d)}
          >
            {WEEK[d].slice(0, 3)}
          </button>
        ))}
      </div>
      <LessonList lessons={shown} edit={writer ? setEdit : undefined} />
      {edit && (
        <EditForm
          title={old ? "Edit period" : "Add period"}
          button="Save period"
          close={() => setEdit(null)}
          build={(f) => {
            const p = {
              id: old?.id || newId("lesson"),
              subject: v(f, "subject"),
              room: v(f, "room"),
              start: v(f, "start"),
              end: v(f, "end"),
              day: weekday,
            };
            return {
              ...base,
              data: { lessons: [...all.filter((l) => l.id !== p.id), p] },
            };
          }}
        >
          <p>{WEEK[weekday]} · IST</p>
          <Label text="Subject">
            <input
              required
              name="subject"
              defaultValue={old?.subject}
              maxLength={90}
            />
          </Label>
          <div className="formgrid">
            <Label text="Start">
              <input
                required
                type="time"
                name="start"
                defaultValue={old?.start}
              />
            </Label>
            <Label text="End">
              <input required type="time" name="end" defaultValue={old?.end} />
            </Label>
          </div>
          <Label text="Room">
            <input
              required
              name="room"
              defaultValue={old?.room}
              maxLength={90}
            />
          </Label>
          {old && (
            <button
              type="button"
              className="textbtn danger"
              onClick={() => {
                setRemove(old);
                setEdit(null);
              }}
            >
              <Trash2 />
              Remove period
            </button>
          )}
        </EditForm>
      )}
      {remove && (
        <EditForm
          title="Remove this period?"
          button="Remove period"
          close={() => setRemove(null)}
          build={() => ({
            ...base,
            data: { lessons: all.filter((l) => l.id !== remove.id) },
          })}
        >
          <p>
            {remove.subject} · {WEEK[remove.day]}, {remove.start}–{remove.end}
          </p>
        </EditForm>
      )}
    </section>
  );
}
export function Classwork() {
  const { records, classes, selected, user } = useSchool(),
    [filter, setFilter] = useState("Upcoming"),
    [edit, setEdit] = useState<null | "new" | Entry>(null);
  const today = todayIST(),
    old = edit === "new" ? null : edit;
  const list = records
    .filter(
      (r) =>
        r.kind === "assignment" &&
        r.scope === selected &&
        (filter === "All" || r.data.date >= today),
    )
    .sort((a, b) => a.data.date.localeCompare(b.data.date));
  return (
    <>
      <div className="pagetitle">
        <div>
          <h1>Classwork</h1>
          <p>
            {user.role === "student"
              ? "Instructions and deadlines from your class teacher."
              : "Publish assignments and deadlines to your class."}
          </p>
        </div>
        {user.role !== "student" && selected && (
          <button className="primary" onClick={() => setEdit("new")}>
            <Plus />
            Post assignment
          </button>
        )}
      </div>
      {classes.length > 0 && (
        <div className="filters panel">
          <ClassSelect />
        </div>
      )}
      <div className="segments">
        {["Upcoming", "All"].map((f) => (
          <button
            className={f === filter ? "sel" : ""}
            onClick={() => setFilter(f)}
            key={f}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="feed">
        {list.map((r) => (
          <section className="panel feedcard" key={r.id}>
            <span className="datebox">
              <small>{dateLabel(r.data.date, { month: "short" })}</small>
              <b>{+r.data.date.slice(-2)}</b>
            </span>
            <div>
              <small>
                {r.data.subject} · Due {dateLabel(r.data.date)}
              </small>
              <h2>{r.data.title}</h2>
              <p>{r.data.detail}</p>
            </div>
            {user.role !== "student" && (
              <button
                className="iconbtn"
                aria-label={"Edit " + r.data.title}
                onClick={() => setEdit(r)}
              >
                <Pencil size={17} />
              </button>
            )}
          </section>
        ))}
        {!list.length && (
          <div className="panel">
            <Empty>No assignments in this view.</Empty>
          </div>
        )}
      </div>
      {edit && (
        <EditForm
          title={old ? "Edit assignment" : "Post assignment"}
          button={old ? "Save assignment" : "Publish to class"}
          close={() => setEdit(null)}
          build={(f) => ({
            id: old?.id || newId("assignment"),
            kind: "assignment",
            scope: old?.scope || selected,
            version: old?.version || 0,
            data: {
              title: v(f, "title"),
              subject: v(f, "subject"),
              date: v(f, "date"),
              detail: v(f, "detail"),
            },
          })}
        >
          <Label text="Title">
            <input
              name="title"
              required
              defaultValue={old?.data.title}
              maxLength={90}
            />
          </Label>
          <div className="formgrid">
            <Label text="Subject">
              <input
                name="subject"
                required
                defaultValue={old?.data.subject}
                maxLength={90}
              />
            </Label>
            <Label text="Due date">
              <input
                type="date"
                name="date"
                required
                defaultValue={old?.data.date || today}
              />
            </Label>
          </div>
          <Label text="Instructions">
            <textarea
              rows={4}
              name="detail"
              required
              defaultValue={old?.data.detail}
              maxLength={1800}
            />
          </Label>
        </EditForm>
      )}
    </>
  );
}
export function myRows(
  records: Entry[],
  studentId: string,
  kind: "marks" | "attendance",
) {
  return records
    .filter(
      (e) =>
        e.kind === kind &&
        Object.hasOwn(e.data.values, studentId) &&
        (kind !== "marks" || e.data.released === true),
    )
    .sort((a, b) => b.data.date.localeCompare(a.data.date));
}
export function MyAcademic({ marks }: { marks: boolean }) {
  const { classes, records } = useSchool(),
    student = classes[0]?.data.students[0];
  if (!student) return <Empty>Your student profile is not linked.</Empty>;
  const rows = myRows(records, student.id, marks ? "marks" : "attendance");
  return (
    <>
      <div className="pagetitle">
        <div>
          <h1>{marks ? "My results" : "My attendance"}</h1>
          <p>
            {marks
              ? "Assessment scores released by your teachers."
              : "Your recorded attendance over the last 30 days."}
          </p>
        </div>
      </div>
      <section className="panel">
        <div className="panelhead">
          <h2>
            {marks ? <NotebookPen /> : <ClipboardList />}
            {classes[0].data.name} · {student.name}
          </h2>
        </div>
        {rows.length ? (
          <div className="scrolltable">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  {marks ? (
                    <>
                      <th>Assessment</th>
                      <th>Subject</th>
                      <th>Result</th>
                    </>
                  ) : (
                    <th>Status</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {dateLabel(r.data.date, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    {marks ? (
                      <>
                        <td>{r.data.exam}</td>
                        <td>{r.data.subject}</td>
                        <td>
                          <strong>
                            {r.data.values[student.id] === "AB"
                              ? "Absent"
                              : r.data.values[student.id] + " / " + r.data.max}
                          </strong>
                        </td>
                      </>
                    ) : (
                      <td>
                        <span
                          className={
                            "status-tag st" + r.data.values[student.id]
                          }
                        >
                          {statusNames[r.data.values[student.id]]}
                        </span>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>
            {marks
              ? "Your scores will appear when a teacher releases an assessment."
              : "Your class register has no entries for this period."}
          </Empty>
        )}
      </section>
    </>
  );
}
