"use client";
import { useRef, useState } from "react";
import {
  ClipboardCheck,
  Download,
  Upload,
  Plus,
  Check,
  FileSpreadsheet,
  BookOpen,
  CalendarDays,
} from "lucide-react";
import {
  todayIST,
  newId,
  statusNames,
  parseMarksCSV,
  dateLabel,
  type Entry,
  type Classroom,
  type Student,
} from "@/lib/school";
import { useSchool } from "./context";
import { Empty, ErrorLine, Label, download } from "./ui";
export function Registers({ marks }: { marks: boolean }) {
  const s = useSchool(),
    cls = s.classes.find((c) => c.id === s.selected),
    [sheet, pick] = useState("");
  const saved = s.records
    .filter((r) => r.kind === "marks" && r.scope === cls?.id)
    .sort((a, b) => b.data.date.localeCompare(a.data.date));
  const record = marks
    ? saved.find((r) => r.id === sheet)
    : s.records.find(
        (r) =>
          r.kind === "attendance" &&
          r.scope === cls?.id &&
          r.data.date === s.day,
      );
  return (
    <>
      <div className="pagetitle">
        <div>
          <h1>{marks ? "Marks register" : "Attendance"}</h1>
          <p>
            {marks
              ? "Record an assessment or upload marks from a CSV file."
              : "Mark the class roll and submit the daily attendance register."}
          </p>
        </div>
      </div>
      {!cls ? (
        <div className="panel">
          <Empty>
            {s.user.role === "admin" ? (
              <button
                className="secondary"
                onClick={() => s.go("Classes & students")}
              >
                Set up a class
              </button>
            ) : (
              "Your administrator can assign you a class."
            )}
          </Empty>
        </div>
      ) : (
        <>
          <div className="filters panel">
            <Label text="Class">
              <select
                value={cls.id}
                onChange={(e) => {
                  s.select(e.target.value);
                  pick("");
                }}
              >
                {s.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.data.name}
                  </option>
                ))}
              </select>
            </Label>
            {marks ? (
              <Label text="Assessment sheet">
                <select value={sheet} onChange={(e) => pick(e.target.value)}>
                  <option value="">New assessment</option>
                  {saved.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.data.exam} · {r.data.subject} ·{" "}
                      {dateLabel(r.data.date)}
                    </option>
                  ))}
                </select>
              </Label>
            ) : (
              <Label text="Attendance date">
                <input
                  type="date"
                  max={todayIST()}
                  value={s.day}
                  onChange={(e) => e.target.value && s.setDay(e.target.value)}
                />
              </Label>
            )}
          </div>
          {s.busy ? (
            <div className="panel inset" role="status">
              Loading register…
            </div>
          ) : (
            <Sheet
              key={[marks, cls.id, s.day, sheet, record?.version || 0].join(
                ".",
              )}
              marks={marks}
              cls={cls}
              record={record}
              onSaved={(id) => {
                if (marks) pick(id);
              }}
            />
          )}
        </>
      )}
    </>
  );
}
function Sheet({
  marks,
  cls,
  record,
  onSaved,
}: {
  marks: boolean;
  cls: Entry<Classroom>;
  record?: Entry;
  onSaved: (s: string) => void;
}) {
  const { save, day, demo, notify, go } = useSchool(),
    prior = record?.data;
  const [values, change] = useState<Record<string, string>>(() =>
      Object.fromEntries(
        Object.entries(prior?.values || {}).map(([k, v]) => [k, String(v)]),
      ),
    ),
    [exam, setExam] = useState(prior?.exam || ""),
    [subject, setSubject] = useState(prior?.subject || ""),
    [released, setReleased] = useState(prior?.released === true),
    [search, setSearch] = useState(""),
    [onlyUnmarked, setOnlyUnmarked] = useState(false),
    [max, setMax] = useState(String(prior?.max || 100)),
    [examDay, setExamDay] = useState(prior?.date || todayIST());
  const [err, error] = useState(""),
    [working, setWork] = useState(false),
    [id] = useState(
      () => record?.id || (marks ? newId("mark") : "att_" + cls.id + "_" + day),
    ),
    upload = useRef<HTMLInputElement>(null);
  const date = marks ? examDay : day;
  const students = cls.data.students.filter(
    (s) =>
      !s.joined || s.joined <= date || Object.hasOwn(prior?.values || {}, s.id),
  );
  const count = students.filter(
    (s) => values[s.id] !== undefined && values[s.id] !== "",
  ).length;
  async function importFile(file?: File) {
    if (!file) return;
    try {
      if (file.size > 200000) throw Error("Upload a CSV smaller than 200 KB.");
      if (!(Number(max) > 0))
        throw Error("Enter maximum marks before importing.");
      const data = parseMarksCSV(await file.text(), students, Number(max));
      change(
        Object.fromEntries(
          Object.entries(data).map(([k, v]) => [k, String(v)]),
        ),
      );
      error("");
      notify("CSV loaded. Review the scores and save the sheet.");
    } catch (e) {
      error((e as Error).message);
    } finally {
      if (upload.current) upload.current.value = "";
    }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setWork(true);
    error("");
    try {
      const vals = Object.fromEntries(
        students
          .filter((s) => values[s.id] !== undefined && values[s.id] !== "")
          .map((s) => [
            s.id,
            marks && values[s.id].toUpperCase() !== "AB"
              ? Number(values[s.id])
              : values[s.id].toUpperCase(),
          ]),
      );
      await save({
        id,
        kind: marks ? "marks" : "attendance",
        scope: cls.id,
        version: record?.version || 0,
        data: marks
          ? { exam, subject, date, max: Number(max), values: vals, released }
          : { date, values: vals },
      });
      onSaved(id);
    } catch (e) {
      error((e as Error).message);
    } finally {
      setWork(false);
    }
  }
  return (
    <form className="panel sheet" onSubmit={submit}>
      <div className="panelhead">
        <h2>
          {marks ? <FileSpreadsheet /> : <ClipboardCheck />}
          {marks
            ? record
              ? "Assessment marks"
              : "New assessment"
            : cls.data.name + " register"}
        </h2>
        <span className={"badge " + (record ? "submitted" : "pending")}>
          {record
            ? marks
              ? record.data.released
                ? "Released"
                : "Private draft"
              : "Saved"
            : marks
              ? "New sheet"
              : "Unsubmitted"}
        </span>
      </div>
      {marks && (
        <div className="formgrid sheetmeta">
          <Label text="Assessment">
            <input
              required
              maxLength={90}
              placeholder="e.g. Term 1"
              value={exam}
              onChange={(e) => setExam(e.target.value)}
            />
          </Label>
          <Label text="Subject">
            <input
              required
              maxLength={90}
              placeholder="e.g. Mathematics"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </Label>
          <Label text="Maximum marks">
            <input
              type="number"
              min={1}
              max={1000}
              required
              value={max}
              onChange={(e) => setMax(e.target.value)}
            />
          </Label>
          <Label text="Assessment date">
            <input
              type="date"
              required
              value={examDay}
              onChange={(e) => setExamDay(e.target.value)}
            />
          </Label>
        </div>
      )}
      {students.length > 0 ? (
        <>
          <div className="toolrow">
            <span>
              {count} of {students.length}{" "}
              {marks ? "scores entered" : "students marked"}
            </span>
            <div>
              {marks ? (
                <>
                  <button
                    type="button"
                    className="secondary compact"
                    onClick={() =>
                      download("marks-template.csv", [
                        ["roll", "marks"],
                        ...students.map((s) => [s.roll, ""]),
                      ])
                    }
                  >
                    <Download />
                    Template
                  </button>
                  <button
                    type="button"
                    className="secondary compact"
                    onClick={() => upload.current?.click()}
                  >
                    <Upload />
                    Import CSV
                  </button>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    hidden
                    ref={upload}
                    onChange={(e) => importFile(e.target.files?.[0])}
                  />
                </>
              ) : (
                <button
                  type="button"
                  className="secondary compact"
                  onClick={() =>
                    change((v) => ({
                      ...Object.fromEntries(students.map((s) => [s.id, "P"])),
                      ...Object.fromEntries(
                        Object.entries(v).filter(([, x]) => x),
                      ),
                    }))
                  }
                >
                  <Check />
                  Mark unmarked present
                </button>
              )}
            </div>
          </div>
          {marks && (
            <label className="releasebox">
              <input
                type="checkbox"
                checked={released}
                onChange={(e) => setReleased(e.target.checked)}
              />
              <span>
                <strong>Release results to students</strong>
                <small>
                  Private drafts may be incomplete. Release a complete sheet to
                  show each student their own score.
                </small>
              </span>
            </label>
          )}
          {!marks && (
            <div className="rolltools">
              <input
                aria-label="Find student on register"
                placeholder="Find by name or roll"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <label>
                <input
                  type="checkbox"
                  checked={onlyUnmarked}
                  onChange={(e) => setOnlyUnmarked(e.target.checked)}
                />{" "}
                Unmarked only
              </label>
            </div>
          )}
          <div className="scrolltable">
            <table className="rostertable">
              <thead>
                <tr>
                  <th>Roll</th>
                  <th>Student</th>
                  <th>{marks ? "Score / " + max : "Attendance status"}</th>
                </tr>
              </thead>
              <tbody>
                {students
                  .filter(
                    (s) =>
                      marks ||
                      ((s.name + " " + s.roll)
                        .toLowerCase()
                        .includes(search.toLowerCase()) &&
                        (!onlyUnmarked || !values[s.id])),
                  )
                  .map((s) => (
                    <tr key={s.id}>
                      <td>{s.roll}</td>
                      <td>
                        <strong>{s.name}</strong>
                      </td>
                      <td>
                        {marks ? (
                          <input
                            className="score"
                            aria-label={"Score for " + s.name}
                            required={released}
                            value={values[s.id] || ""}
                            placeholder="Score or AB"
                            pattern="([0-9]+([.][0-9]*)?|[.][0-9]+|[Aa][Bb])"
                            onChange={(e) =>
                              change({ ...values, [s.id]: e.target.value })
                            }
                          />
                        ) : (
                          <select
                            className={"statusselect st" + (values[s.id] || "")}
                            aria-label={"Attendance for " + s.name}
                            value={values[s.id] || ""}
                            onChange={(e) =>
                              change({ ...values, [s.id]: e.target.value })
                            }
                          >
                            <option value="">Unmarked</option>
                            {Object.entries(statusNames).map(([k, n]) => (
                              <option key={k} value={k}>
                                {n}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <div className="formend">
            <ErrorLine msg={err} />
            <div className="toolrow">
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  download(
                    (marks ? "marks" : "attendance") + "-" + date + ".csv",
                    [
                      ["Roll", "Student", marks ? "Marks" : "Status"],
                      ...students.map((s) => [
                        s.roll,
                        s.name,
                        marks
                          ? (values[s.id] ?? "")
                          : statusNames[values[s.id]] || "Unmarked",
                      ]),
                    ],
                  )
                }
              >
                <Download />
                Export CSV
              </button>
              <button className="primary" disabled={working}>
                <Check />
                {working
                  ? "Saving…"
                  : marks
                    ? released
                      ? "Save and release results"
                      : "Save private draft"
                    : "Submit attendance"}
              </button>
            </div>
          </div>
        </>
      ) : (
        <Empty>
          No students are on this class roll for the selected date.{" "}
          <button
            type="button"
            className="textbtn"
            onClick={() => go("Classes & students")}
          >
            Open class directory
          </button>
        </Empty>
      )}
    </form>
  );
}
