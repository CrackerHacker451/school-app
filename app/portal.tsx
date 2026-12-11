"use client";
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  CalendarClock,
  ClipboardList,
  BriefcaseBusiness,
  GraduationCap,
  ClipboardCheck,
  NotebookPen,
  UsersRound,
  CalendarDays,
  Shield,
  Megaphone,
  PanelLeft,
  ChevronRight,
  MapPin,
  School,
  Layers3,
  Wifi,
  Info,
  Building2,
  Bell,
  Menu,
  Check,
  LoaderCircle,
  BookOpen,
} from "lucide-react";
import { examples, demoUser } from "@/lib/demo";
import { history, sampleScope, roleNames, type Trend } from "@/lib/views";
import { Timetable, Classwork, MyAcademic } from "./learning";
import {
  check,
  todayIST,
  type Entry,
  type User,
  type Classroom,
  type Command,
} from "@/lib/school";
import { Context, type PageName } from "./context";
import Dashboard from "./dashboard";
import { Modal, ErrorLine } from "./ui";
import { Registers } from "./registers";
import { Directory, Community, Clans, ReadRecord } from "./modules";
const links = [
  { text: "Overview", icon: LayoutDashboard, group: "Workspace" },
  { text: "Attendance", icon: ClipboardCheck },
  { text: "Marks register", icon: NotebookPen },
  { text: "Classes & students", icon: UsersRound },
  { text: "Timetable", icon: CalendarClock, group: "Academics" },
  { text: "Classwork", icon: ClipboardList },
  { text: "Events", icon: CalendarDays, group: "School life" },
  { text: "Clans", icon: Shield },
  { text: "Noticeboard", icon: Megaphone },
] as const;
const slug = (s: string) =>
  s.toLowerCase().replace(/ & /g, "-").replaceAll(" ", "-");
export default function Portal() {
  const [page, setPage] = useState<PageName>("Overview"),
    [mobile, setMobile] = useState(false),
    [access, setAccess] = useState(false),
    [detail, setDetail] = useState<Entry | null>(null);
  const [samples, setSamples] = useState<Entry[]>(() => examples()),
    [live, setLive] = useState(false),
    [ready, setReady] = useState(false),
    [signed, setSigned] = useState(false),
    [user, setUser] = useState<User | null>(null),
    [records, setRecords] = useState<Entry[]>([]),
    [serverTrend, setServerTrend] = useState<Trend[]>([]),
    [demoRole, setDemoRole] = useState<User["role"]>("admin");
  const [selected, select] = useState(""),
    [day, setDay] = useState(todayIST),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [reload, refresh] = useState(0),
    [toast, notify] = useState("");
  const seq = useRef(0),
    main = useRef<HTMLElement>(null);
  useEffect(() => {
    const f = () => {
      const p =
        links.find((l) => slug(l.text) === window.location.hash.slice(1))
          ?.text || "Overview";
      setPage(p);
      setMobile(false);
      if (p === "Overview") setDay(todayIST());
      window.scrollTo(0, 0);
    };
    f();
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  const demoRoles: Record<User["role"], User> = {
    admin: { ...demoUser, name: "Demo principal" },
    teacher: {
      id: "sample-teacher",
      name: "Kavita Sharma",
      email: "teacher@example.test",
      role: "teacher",
    },
    student: {
      id: "sample-student",
      name: "Aarav Joshi",
      role: "student",
      email: "student@example.test",
      classId: "c1",
      studentId: "c1s0",
    },
  };
  const who = live && user ? user : demoRoles[demoRole];
  const currentPage =
    who.role === "student" && page === "Classes & students" ? "Overview" : page;
  const navLabel = (p: PageName) =>
    who.role === "student" && p === "Marks register"
      ? "My results"
      : who.role === "student" && p === "Attendance"
        ? "My attendance"
        : p;
  const all = live ? records : sampleScope(samples, demoRole),
    classes = all
      .filter((r) => r.kind === "class")
      .sort((a, b) =>
        a.data.name.localeCompare(b.data.name, undefined, { numeric: true }),
      ) as Entry<Classroom>[];
  const actual = classes.some((c) => c.id === selected)
    ? selected
    : classes[0]?.id || "";
  useEffect(() => {
    const abort = new AbortController(),
      ticket = ++seq.current;
    setLoading(true);
    setError("");
    fetch(
      "/api/school?day=" +
        encodeURIComponent(day) +
        "&scope=" +
        encodeURIComponent(page === "Marks register" ? actual : "") +
        "&summary=" +
        (page === "Overview" ? "1" : "0"),
      { cache: "no-store", signal: abort.signal },
    )
      .then(async (r) => {
        const v = (await r.json()) as {
          error?: string;
          signedIn: boolean;
          user: User | null;
          records: Entry[];
          trend?: Trend[];
        };
        if (!r.ok)
          throw Error(v.error || "Could not load the school workspace.");
        if (ticket !== seq.current) return;
        setSigned(v.signedIn);
        setUser(v.user);
        setRecords(v.records);
        setServerTrend(v.trend || []);
        if (!ready) {
          const pref = localStorage.getItem("rsis-mode");
          if (
            v.user &&
            (pref === "live" ||
              v.user.role !== "admin" ||
              (!pref && v.records.some((x: Entry) => x.kind === "class")))
          )
            setLive(true);
        }
        setReady(true);
      })
      .catch((e) => {
        if (!abort.signal.aborted) {
          setError(e.message);
          setReady(true);
        }
      })
      .finally(() => {
        if (ticket === seq.current && !abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [
    day,
    page === "Marks register" ? actual : "",
    reload,
    live,
    page === "Overview",
  ]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => notify(""), 4200);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(() => {
    if (!mobile) return;
    const fn = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobile(false);
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [mobile]);
  const go = (p: PageName, cls?: string) => {
    if (cls) select(cls);
    setPage(p);
    setMobile(false);
    if (p === "Overview") setDay(todayIST());
    if (location.hash !== "#" + slug(p)) location.hash = slug(p);
    window.scrollTo(0, 0);
  };
  const mode = (v: boolean) => {
    setLive(v);
    localStorage.setItem("rsis-mode", v ? "live" : "sample");
    select("");
    setDay(todayIST());
    setAccess(false);
    go("Overview");
  };
  const previewRole = (role: User["role"]) => {
    setDemoRole(role);
    select("");
    setDetail(null);
    setAccess(false);
    setDay(todayIST());
    go("Overview");
  };
  async function save(c: Command) {
    if (!live) {
      const old = samples.find((r) => r.id === c.id);
      if ((old?.version || 0) !== c.version)
        throw Error("The sample record changed. Reopen it before saving.");
      const data = check(
        c,
        who.role,
        classes.find((x) => x.id === c.scope),
      );
      const row = {
        ...c,
        data,
        author: old?.author || who.id,
        updated: new Date().toISOString(),
        version: c.version + 1,
      };
      setSamples((list) => [row, ...list.filter((r) => r.id !== c.id)]);
      notify("Saved in the sample workspace");
      return;
    }
    const r = await fetch("/api/school", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(c),
    });
    const v = (await r.json()) as { error?: string; record: Entry };
    if (!r.ok) throw Error(v.error || "Save failed. Retry your submission.");
    setRecords((rs) => [v.record, ...rs.filter((x) => x.id !== c.id)]);
    notify("Saved to the school server");
  }
  return (
    <Context.Provider
      value={{
        records: all,
        trend: live ? serverTrend : history(all),
        classes,
        user: who,
        demo: !live,
        day,
        setDay,
        selected: actual,
        select,
        go,
        save,
        notify,
        busy: loading && live,
      }}
    >
      <div className="shell">
        {mobile && (
          <button
            className="shade"
            onClick={() => setMobile(false)}
            aria-label="Close navigation"
          />
        )}
        <aside className={"sidebar " + (mobile ? "opened" : "")}>
          <div className="wordmark">
            <img src="/crest.png" alt="" />
            <div>
              Ramanlal Shorawala<span>International School</span>
            </div>
          </div>
          <nav aria-label="School navigation">
            {links
              .filter(
                (l) =>
                  who.role !== "student" || l.text !== "Classes & students",
              )
              .map((l) => (
                <div key={l.text}>
                  {"group" in l && <p className="navgroup">{l.group}</p>}
                  <button
                    aria-current={currentPage === l.text ? "page" : undefined}
                    className={
                      "navlink " + (currentPage === l.text ? "active" : "")
                    }
                    onClick={() => go(l.text)}
                  >
                    <l.icon />
                    {navLabel(l.text)}
                  </button>
                </div>
              ))}
          </nav>
          <div className="sidefoot">
            <button className="spacebtn" onClick={() => setAccess(true)}>
              <i>
                <Layers3 />
              </i>
              <span>
                <b>{live ? "School workspace" : "Sample workspace"}</b>
                <small>
                  {live ? "Manage workspace" : "Open live workspace"}
                </small>
              </span>
              <ChevronRight size={15} />
            </button>
            <div className="location">
              <MapPin size={14} />
              Rawal, Mathura
            </div>
          </div>
        </aside>
        <main ref={main}>
          <header className="topbar">
            <div className="breadcrumbs">
              <button
                className="mobilemenu iconbtn"
                onClick={() => setMobile(true)}
                aria-label="Open navigation"
              >
                <Menu />
              </button>
              <School size={18} />
              <span>School workspace</span>
              <ChevronRight size={14} />
              <b>{navLabel(currentPage)}</b>
            </div>
            <div className="topright">
              {!live && (
                <div className="previewroles">
                  <span>Preview as</span>
                  <div role="group" aria-label="Preview role">
                    {(["admin", "teacher", "student"] as const).map((r) => (
                      <button
                        key={r}
                        aria-pressed={demoRole === r}
                        onClick={() => previewRole(r)}
                      >
                        {roleNames[r]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <button
                className="bell iconbtn"
                onClick={() => go("Noticeboard")}
                aria-label="Open noticeboard"
              >
                <Bell size={19} />
              </button>
              <span className="divider" />
              <button className="account" onClick={() => setAccess(true)}>
                <b className="avatar">
                  {who.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()}
                </b>
                <span>{live ? roleNames[who.role] : "Demo"}</span>
              </button>
            </div>
          </header>
          <article className="content">
            {live && error ? (
              <div className="panel inset">
                <ErrorLine msg={error} />
                <button
                  className="secondary"
                  onClick={() => refresh((v) => v + 1)}
                >
                  Retry
                </button>
              </div>
            ) : live && !user ? (
              <div className="panel inset">
                <h2>School access required</h2>
                <button className="secondary" onClick={() => setAccess(true)}>
                  Workspace access
                </button>
              </div>
            ) : currentPage === "Overview" ? (
              <Dashboard details={setDetail} />
            ) : currentPage === "Timetable" ? (
              <Timetable />
            ) : currentPage === "Classwork" ? (
              <Classwork />
            ) : who.role === "student" &&
              (currentPage === "Attendance" ||
                currentPage === "Marks register") ? (
              <MyAcademic marks={currentPage === "Marks register"} />
            ) : page === "Attendance" || page === "Marks register" ? (
              <Registers key={page} marks={page === "Marks register"} />
            ) : page === "Classes & students" ? (
              <Directory />
            ) : page === "Clans" ? (
              <Clans />
            ) : (
              <Community
                key={page}
                notices={page === "Noticeboard"}
                details={setDetail}
              />
            )}
          </article>
        </main>
      </div>
      {detail && <ReadRecord record={detail} close={() => setDetail(null)} />}
      {access && (
        <Modal title="Workspace access" close={() => setAccess(false)}>
          <div className="modalbody">
            <h3>{live ? "Live school workspace" : "Sample workspace"}</h3>
            <p>
              {live
                ? "School records are saved on the server."
                : "The sample classes, students and scores are fictional. Sample changes last until you refresh."}
            </p>
            <ErrorLine msg={error} />
            {!live && user && (
              <>
                <p>
                  Signed in as <strong>{user.name}</strong>.{" "}
                  {user.role === "admin"
                    ? "Open the live workspace to set up classes, teachers and clans."
                    : user.role === "student"
                      ? "Open your personal academic dashboard."
                      : "Open your assigned class registers."}
                </p>
                <button className="primary" onClick={() => mode(true)}>
                  <Building2 />
                  Open live workspace
                </button>
              </>
            )}
            {!live &&
              !user &&
              (loading ? (
                <p>Checking your school access…</p>
              ) : error ? (
                <button
                  className="secondary"
                  onClick={() => refresh((v) => v + 1)}
                >
                  Retry connection
                </button>
              ) : signed ? (
                <p>
                  Ask the principal to link your sign-in email to your class or
                  student profile.
                </p>
              ) : (
                <a
                  className="primary"
                  href="/signin-with-chatgpt?return_to=%2F"
                  target="_top"
                >
                  Sign in to school workspace
                </a>
              ))}
            {live && (
              <button className="secondary" onClick={() => mode(false)}>
                Explore sample workspace
              </button>
            )}
            {signed && (
              <a
                className="logout"
                href="/signout-with-chatgpt?return_to=%2F"
                target="_top"
              >
                Sign out
              </a>
            )}
          </div>
        </Modal>
      )}
      {toast && (
        <div role="status" className="toast">
          <Check size={17} />
          {toast}
        </div>
      )}
    </Context.Provider>
  );
}
