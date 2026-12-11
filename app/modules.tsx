"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  UsersRound,
  Plus,
  Search,
  Pencil,
  CalendarDays,
  MapPin,
  Clock3,
  Flag,
  Trophy,
  Megaphone,
  School,
  BookOpen,
  Download,
  UserRoundPlus,
  Shield,
} from "lucide-react";
import {
  CLANS,
  defaultNames,
  getNames,
  standings,
  todayIST,
  dateLabel,
  newId,
  type Classroom,
  type Entry,
  type Command,
  type Kind,
} from "@/lib/school";
import { useSchool } from "./context";
import { Label, Modal, Empty, ErrorLine, badge, download } from "./ui";
import { hour } from "./dashboard";
export function EditForm({
  title,
  button = "Save changes",
  close,
  build,
  children,
  done,
}: {
  title: string;
  button?: string;
  close: () => void;
  build: (f: FormData) => Command;
  children: ReactNode;
  done?: (id: string) => void;
}) {
  const { save } = useSchool(),
    [err, setErr] = useState(""),
    [pending, setPending] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setPending(true);
    setErr("");
    try {
      const c = build(fd);
      await save(c);
      close();
      done?.(c.id);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setPending(false);
    }
  }
  return (
    <Modal
      title={title}
      close={() => {
        if (!pending) close();
      }}
    >
      <form className="modalbody" onSubmit={submit}>
        {children}
        <ErrorLine msg={err} />
        <div className="actions">
          <button
            className="secondary"
            type="button"
            onClick={close}
            disabled={pending}
          >
            Cancel
          </button>
          <button className="primary" disabled={pending}>
            {pending ? "Saving…" : button}
          </button>
        </div>
      </form>
    </Modal>
  );
}
const val = (f: FormData, k: string) => String(f.get(k) || "").trim();
export function Directory() {
  const { classes, records, selected, select, user, demo } = useSchool();
  const names = getNames(records),
    cls = classes.find((x) => x.id === selected);
  const [dialog, show] = useState(""),
    [studentId, setStudentId] = useState(""),
    [query, search] = useState(""),
    admin = user.role === "admin";
  const editing = cls?.data.students.find((s) => s.id === studentId);
  const filtered =
    cls?.data.students.filter((s) =>
      (s.name + " " + s.roll + " " + names[s.clan])
        .toLowerCase()
        .includes(query.toLowerCase()),
    ) || [];
  return (
    <>
      <div className="pagetitle">
        <div>
          <h1>Classes & students</h1>
          <p>Class teachers, student rolls and clan memberships.</p>
        </div>
        {admin && (
          <button className="primary" onClick={() => show("new")}>
            <Plus />
            Add class
          </button>
        )}
      </div>
      {cls ? (
        <>
          <div className="filters panel">
            <Label text="Class">
              <select value={selected} onChange={(e) => select(e.target.value)}>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.data.name}
                  </option>
                ))}
              </select>
            </Label>
            <div className="teacherlabel">
              <small>Class teacher</small>
              <strong>{cls.data.teacherName || "Unassigned"}</strong>
            </div>
            {admin && (
              <button
                className="secondary compact"
                onClick={() => show("edit")}
              >
                <Pencil />
                Edit class
              </button>
            )}
          </div>
          <section className="panel">
            <div className="panelhead">
              <h2>
                <UsersRound />
                Student directory
              </h2>
              {admin && (
                <button
                  className="secondary compact"
                  onClick={() => {
                    setStudentId("");
                    show("student");
                  }}
                >
                  <Plus />
                  Add student
                </button>
              )}
            </div>
            <div className="toolrow">
              <label className="search">
                <Search size={17} />
                <input
                  aria-label="Find a student"
                  placeholder="Search name, roll or clan"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <button
                className="textbtn"
                onClick={() =>
                  download("class-roll.csv", [
                    ["Roll", "Name", "Clan"],
                    ...filtered.map((s) => [s.roll, s.name, names[s.clan]]),
                  ])
                }
              >
                <Download size={15} />
                Export
              </button>
            </div>
            {filtered.length ? (
              <div className="scrolltable">
                <table>
                  <thead>
                    <tr>
                      <th>Roll</th>
                      <th>Student name</th>
                      <th>Clan</th>
                      {admin && <th aria-label="Edit student" />}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s) => (
                      <tr key={s.id}>
                        <td>{s.roll}</td>
                        <td>
                          <strong>{s.name}</strong>
                        </td>
                        <td>
                          <span className={"clanpill " + s.clan}>
                            <i />
                            {names[s.clan]}
                          </span>
                        </td>
                        {admin && (
                          <td>
                            <button
                              className="iconbtn"
                              aria-label={"Edit " + s.name}
                              onClick={() => {
                                setStudentId(s.id);
                                show("student");
                              }}
                            >
                              <Pencil size={16} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>
                {query
                  ? "No students match your search."
                  : "Add the first student to this class."}
              </Empty>
            )}
          </section>
        </>
      ) : (
        <div className="panel">
          <Empty>
            {admin
              ? "Add a class, assign its teacher, then enter the student roll."
              : "Your assigned classes will appear here."}
          </Empty>
        </div>
      )}
      {(dialog === "new" || dialog === "edit") && (
        <ClassEditor
          record={dialog === "edit" ? cls : undefined}
          close={() => show("")}
          done={select}
        />
      )}
      {dialog === "student" && cls && (
        <EditForm
          title={editing ? "Edit student" : "Add student"}
          button={editing ? "Save student" : "Add student"}
          close={() => show("")}
          build={(f) => {
            const student = {
              id: editing?.id || newId("student"),
              name: val(f, "name"),
              roll: val(f, "roll"),
              loginEmail: val(f, "loginEmail").toLowerCase(),
              clan: val(f, "clan"),
              joined: editing ? editing.joined : val(f, "joined"),
            };
            return {
              id: cls.id,
              kind: "class",
              scope: "",
              version: cls.version,
              data: {
                ...cls.data,
                students: editing
                  ? cls.data.students.map((s) =>
                      s.id === editing.id ? student : s,
                    )
                  : [...cls.data.students, student],
              },
            };
          }}
        >
          <Label text="Student name">
            <input
              name="name"
              required
              defaultValue={editing?.name}
              maxLength={90}
            />
          </Label>
          <div className="formgrid">
            <Label text="Roll number">
              <input
                name="roll"
                required
                defaultValue={editing?.roll}
                maxLength={30}
              />
            </Label>
            <Label text="Clan">
              <select name="clan" defaultValue={editing?.clan}>
                {CLANS.map((k) => (
                  <option value={k} key={k}>
                    {names[k]}
                  </option>
                ))}
              </select>
            </Label>
          </div>
          <Label text="Student sign-in email (optional)">
            <input
              name="loginEmail"
              type="email"
              maxLength={254}
              defaultValue={editing?.loginEmail || ""}
              placeholder="Individual school email"
            />
          </Label>
          <p className="help">
            Share the portal with this student as a viewer. Their account can
            read their own attendance, released results and class schedule.
          </p>
          {!editing && (
            <Label text="On the class roll from">
              <input
                name="joined"
                type="date"
                required
                defaultValue={todayIST()}
              />
            </Label>
          )}
        </EditForm>
      )}
    </>
  );
}
function ClassEditor({
  record,
  close,
  done,
}: {
  record?: Entry<Classroom>;
  close: () => void;
  done: (s: string) => void;
}) {
  const [id] = useState(() => record?.id || newId("class"));
  const { demo } = useSchool();
  return (
    <EditForm
      title={record ? "Edit class" : "Add class"}
      button={record ? "Save class" : "Create class"}
      close={close}
      done={done}
      build={(f) => ({
        id,
        kind: "class",
        scope: "",
        version: record?.version || 0,
        data: {
          name: val(f, "name"),
          teacherName: val(f, "teacherName"),
          email: val(f, "email").toLowerCase(),
          students: record?.data.students || [],
        },
      })}
    >
      <Label text="Class and section">
        <input
          name="name"
          required
          placeholder="Class 8 · A"
          defaultValue={record?.data.name}
          maxLength={90}
        />
      </Label>
      <Label text="Class teacher">
        <input
          name="teacherName"
          placeholder="Teacher’s full name"
          defaultValue={record?.data.teacherName}
          maxLength={90}
        />
      </Label>
      <Label text="Teacher’s sign-in email">
        <input
          type="email"
          name="email"
          defaultValue={record?.data.email}
          placeholder="teacher@school.edu"
        />
      </Label>
      <p className="help">
        To give a teacher access, share the app with them as a viewer and assign
        the same sign-in email here.
      </p>
    </EditForm>
  );
}
export function Community({
  notices,
  details,
}: {
  notices: boolean;
  details: (r: Entry) => void;
}) {
  const { records, user } = useSchool(),
    [filter, setFilter] = useState("Upcoming"),
    [edit, setEdit] = useState<Entry | "new" | null>(null);
  const today = todayIST(),
    kind = notices ? "notice" : "event",
    list = records
      .filter(
        (r) =>
          r.kind === kind &&
          (notices ||
            filter === "All events" ||
            (filter === "Upcoming"
              ? r.data.date >= today
              : r.data.date < today)),
      )
      .sort((a, b) =>
        notices || filter === "Past"
          ? b.data.date.localeCompare(a.data.date)
          : (a.data.date + a.data.time).localeCompare(
              b.data.date + b.data.time,
            ),
      );
  return (
    <>
      <div className="pagetitle">
        <div>
          <h1>{notices ? "Noticeboard" : "School events"}</h1>
          <p>
            {notices
              ? user.role === "student"
                ? "Announcements shared with students."
                : "School-wide and staff-only announcements."
              : "Plan school activities and keep track of the calendar."}
          </p>
        </div>
        {user.role !== "student" && (
          <button className="primary" onClick={() => setEdit("new")}>
            <Plus />
            {notices ? "Post notice" : "Create event"}
          </button>
        )}
      </div>
      {!notices && (
        <div className="segments">
          {["Upcoming", "Past", "All events"].map((n) => (
            <button
              className={n === filter ? "sel" : ""}
              onClick={() => setFilter(n)}
              key={n}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      <section className="feed">
        {list.map((r) => (
          <article className="panel feedcard" key={r.id}>
            {notices ? (
              <span className="iconwell green">
                <Megaphone />
              </span>
            ) : (
              <span
                className={
                  "datebox " + r.data.category.toLowerCase().split(" ")[0]
                }
              >
                <small>{dateLabel(r.data.date, { month: "short" })}</small>
                <b>{Number(r.data.date.slice(-2))}</b>
              </span>
            )}
            <div>
              <small>
                {notices
                  ? dateLabel(r.data.date, {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : r.data.category}
              </small>
              <h2>
                <button className="headingbtn" onClick={() => details(r)}>
                  {r.data.title}
                </button>
              </h2>
              {!notices && (
                <div className="metaline">
                  <Clock3 />
                  {hour(r.data.time)}
                  <MapPin />
                  {r.data.place}
                </div>
              )}
              <p>{r.data.detail}</p>
              {user.role !== "student" && (
                <small className="audience">
                  {r.data.audience === "school"
                    ? "Staff and students"
                    : "Staff only"}
                </small>
              )}
            </div>
            {(user.role === "admin" || user.id === r.author) && (
              <button
                className="iconbtn editentry"
                onClick={() => setEdit(r)}
                aria-label={"Edit " + r.data.title}
              >
                <Pencil size={17} />
              </button>
            )}
          </article>
        ))}
        {!list.length && (
          <div className="panel">
            <Empty>
              {notices
                ? "No staff notices have been posted."
                : "No events in this view."}
            </Empty>
          </div>
        )}
      </section>
      {edit && (
        <CommunityEditor
          notices={notices}
          record={edit === "new" ? undefined : edit}
          close={() => setEdit(null)}
        />
      )}
    </>
  );
}
function CommunityEditor({
  notices,
  record,
  close,
}: {
  notices: boolean;
  record?: Entry;
  close: () => void;
}) {
  const kind = notices ? "notice" : "event",
    d = record?.data || {},
    [id] = useState(() => record?.id || newId(kind));
  return (
    <EditForm
      title={(record ? "Edit " : notices ? "Post " : "Create ") + kind}
      button={
        record ? "Save changes" : notices ? "Post notice" : "Create event"
      }
      close={close}
      build={(f) => ({
        id,
        kind,
        scope: "",
        version: record?.version || 0,
        data: {
          title: val(f, "title"),
          audience: val(f, "audience"),
          date: notices ? d.date || todayIST() : val(f, "date"),
          detail: val(f, "detail"),
          ...(!notices
            ? {
                time: val(f, "time"),
                place: val(f, "place"),
                category: val(f, "category"),
              }
            : {}),
        },
      })}
    >
      <Label text="Audience">
        <select name="audience" defaultValue={d.audience || "staff"}>
          <option value="staff">Staff only</option>
          <option value="school">Staff and students</option>
        </select>
      </Label>
      <Label text={notices ? "Notice title" : "Event title"}>
        <input name="title" required maxLength={90} defaultValue={d.title} />
      </Label>
      {!notices && (
        <>
          <div className="formgrid">
            <Label text="Date">
              <input
                name="date"
                type="date"
                required
                defaultValue={d.date || todayIST()}
              />
            </Label>
            <Label text="Time (IST)">
              <input
                name="time"
                type="time"
                required
                defaultValue={d.time || "09:00"}
              />
            </Label>
          </div>
          <Label text="Venue">
            <input
              name="place"
              required
              defaultValue={d.place}
              maxLength={90}
            />
          </Label>
          <Label text="Category">
            <select name="category" defaultValue={d.category}>
              {[
                "Academic",
                "Sports",
                "Cultural",
                "Meeting",
                "Clan activity",
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Label>
        </>
      )}
      <Label text={notices ? "Announcement" : "Details"}>
        <textarea
          name="detail"
          rows={4}
          required={notices}
          defaultValue={d.detail}
          maxLength={notices ? 1800 : 1200}
        />
      </Label>
    </EditForm>
  );
}
export function ReadRecord({
  record,
  close,
}: {
  record: Entry;
  close: () => void;
}) {
  const d = record.data;
  return (
    <Modal title={d.title} close={close}>
      <div className="modalbody">
        <div className="metaline">
          <CalendarDays />
          {dateLabel(d.date, {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </div>
        {record.kind === "event" && (
          <>
            <div className="metaline">
              <Clock3 />
              {hour(d.time)} IST
            </div>
            <div className="metaline">
              <MapPin />
              {d.place}
            </div>
          </>
        )}
        <p className="preserve">{d.detail}</p>
      </div>
    </Modal>
  );
}
export function Clans() {
  const { records, user } = useSchool(),
    ranks = standings(records),
    names = getNames(records),
    nRec = records.find((r) => r.kind === "names"),
    admin = user.role === "admin";
  const [dialog, setDialog] = useState(""),
    [awardId, setAwardId] = useState("");
  const awards = records
    .filter((r) => r.kind === "award")
    .sort(
      (a, b) =>
        b.data.date.localeCompare(a.data.date) ||
        b.updated.localeCompare(a.updated),
    );
  return (
    <>
      <div className="pagetitle">
        <div>
          <h1>School clans</h1>
          <p>Standings and points awarded across the four clans.</p>
        </div>
        {admin && (
          <div className="actiongroup">
            <button className="secondary" onClick={() => setDialog("names")}>
              <Pencil />
              Rename clans
            </button>
            <button
              className="primary"
              onClick={() => {
                setAwardId(newId("award"));
                setDialog("award");
              }}
            >
              <Plus />
              Award points
            </button>
          </div>
        )}
      </div>
      <div className="clancards">
        {ranks.map((r) => (
          <div key={r.key} className={"panel clancard " + r.key}>
            <div className="clanemblem">
              <Shield />
            </div>
            <h2>{r.name}</h2>
            <b>{r.points}</b>
            <small>points</small>
          </div>
        ))}
      </div>
      {user.role !== "student" && (
        <section className="panel">
          <div className="panelhead">
            <h2>
              <Trophy />
              Points history
            </h2>
          </div>
          {awards.length ? (
            <div className="scrolltable">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Clan</th>
                    <th>Activity</th>
                    <th>Points</th>
                  </tr>
                </thead>
                <tbody>
                  {awards.map((a) => (
                    <tr key={a.id}>
                      <td>{dateLabel(a.data.date)}</td>
                      <td>
                        <span className={"clanpill " + a.data.clan}>
                          <i />
                          {names[a.data.clan]}
                        </span>
                      </td>
                      <td>{a.data.reason}</td>
                      <td>
                        <strong>+{a.data.points}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>Points will appear here when an activity is recorded.</Empty>
          )}
        </section>
      )}
      {dialog === "names" && (
        <EditForm
          title="Rename clans"
          close={() => setDialog("")}
          build={(f) => ({
            id: "clan_names",
            kind: "names",
            scope: "",
            version: nRec?.version || 0,
            data: Object.fromEntries(CLANS.map((k) => [k, val(f, k)])),
          })}
        >
          {CLANS.map((k) => (
            <Label key={k} text={defaultNames[k]}>
              <input name={k} required maxLength={90} defaultValue={names[k]} />
            </Label>
          ))}
        </EditForm>
      )}
      {dialog === "award" && (
        <EditForm
          title="Award clan points"
          button="Award points"
          close={() => setDialog("")}
          build={(f) => ({
            id: awardId,
            kind: "award",
            scope: "",
            version: 0,
            data: {
              clan: val(f, "clan"),
              points: Number(val(f, "points")),
              reason: val(f, "reason"),
              date: val(f, "date"),
            },
          })}
        >
          <Label text="Clan">
            <select name="clan">
              {CLANS.map((k) => (
                <option key={k} value={k}>
                  {names[k]}
                </option>
              ))}
            </select>
          </Label>
          <div className="formgrid">
            <Label text="Points">
              <input name="points" type="number" min={1} max={1000} required />
            </Label>
            <Label text="Date awarded">
              <input
                type="date"
                name="date"
                defaultValue={todayIST()}
                required
              />
            </Label>
          </div>
          <Label text="Activity or reason">
            <input name="reason" required maxLength={90} />
          </Label>
        </EditForm>
      )}
    </>
  );
}
