import { CLANS, offsetDay, todayIST, type Entry, type User } from "./school";
export const demoUser: User = {
  id: "sample-admin",
  role: "admin",
  name: "Demo administrator",
  email: "",
};
export function examples(day = todayIST()): Entry[] {
  const out: Entry[] = [];
  const rec = (id: string, kind: Entry["kind"], data: any, scope = "") =>
    out.push({
      id,
      kind,
      scope,
      data,
      version: 1,
      author: "sample-admin",
      updated: day + "T03:30:00Z",
    });
  const first = [
    "Aarav",
    "Ananya",
    "Kabir",
    "Diya",
    "Ishaan",
    "Meera",
    "Dev",
    "Riya",
    "Arjun",
    "Naina",
    "Vihaan",
    "Sara",
    "Dhruv",
    "Kavya",
    "Aditya",
    "Tara",
    "Rohan",
    "Ira",
    "Ved",
    "Siya",
    "Yash",
    "Avni",
    "Neel",
    "Tanvi",
    "Om",
    "Pihu",
    "Vivaan",
    "Anika",
    "Ansh",
    "Aditi",
  ];
  const last = [
    "Joshi",
    "Sharma",
    "Verma",
    "Singh",
    "Patel",
    "Mehta",
    "Gupta",
    "Shah",
    "Kapoor",
    "Rao",
    "Saini",
    "Jain",
  ];
  ["6 · A", "7 · A", "8 · A", "9 · A"].forEach((name, i) => {
    const id = "c" + (i + 1);
    const students = Array.from({ length: [30, 28, 26, 28][i] }, (_, j) => ({
      id: id + "s" + j,
      roll: String(j + 1).padStart(2, "0"),
      name:
        first[(j + i * 3) % first.length] +
        " " +
        last[(j + i * 5) % last.length],
      clan: CLANS[(j + i) % 4],
    }));
    rec(id, "class", {
      name: "Class " + name,
      email: i === 0 ? "teacher@example.test" : "",
      teacherName: ["Kavita Sharma", "Amit Verma", "Priya Joshi", "Neha Singh"][
        i
      ],
      students,
    });
    if (i === 0)
      rec(
        "demo_marks",
        "marks",
        {
          released: true,
          exam: "Term 1",
          subject: "Mathematics",
          date: offsetDay(day, -4),
          max: 50,
          values: Object.fromEntries(
            students.map((s, j) => [s.id, j === 8 ? "AB" : 32 + (j % 18)]),
          ),
        },
        id,
      );
    if (i === 1 || i === 2)
      rec(
        "att_" + id + "_" + day,
        "attendance",
        {
          date: day,
          values: Object.fromEntries(
            students.map((s, j) => [s.id, j === 4 ? "A" : j === 8 ? "L" : "P"]),
          ),
        },
        id,
      );
  });
  [
    ["Inter-clan Athletics Meet", "Sports", 2, "09:00", "School grounds"],
    ["Science Exhibition", "Academic", 5, "10:30", "Science block"],
    ["Winter Cultural Assembly", "Cultural", 8, "08:30", "Assembly hall"],
  ].forEach(([title, category, n, time, place], i) =>
    rec("event" + i, "event", {
      title,
      category,
      audience: "school",
      date: offsetDay(day, Number(n)),
      time,
      place,
      detail: [
        "Track and field events for all four clans.",
        "Class projects and working models on display.",
        "Music and performances by the school clans.",
      ][i],
    }),
  );
  [
    [
      "Assessment marks due",
      "Class teachers can submit term assessment marks from the Marks register.",
    ],
    [
      "Athletics team entries",
      "Please confirm your class entries before the inter-clan meet.",
    ],
  ].forEach(([title, detail], i) =>
    rec("notice" + i, "notice", { title, detail, date: offsetDay(day, -i) }),
  );
  [240, 215, 185, 205].forEach((points, i) =>
    rec("award" + i, "award", {
      clan: CLANS[i],
      points,
      reason: "Sample term activity points",
      date: day,
    }),
  );
  for (const c of out.filter((r) => r.kind === "class")) {
    const num = Number(c.id.slice(1)),
      ss = c.data.students;
    if (num === 1) {
      c.data.email = "teacher@example.test";
      ss[0].loginEmail = "student@example.test";
    }
    const subjects = ["Mathematics", "English", "Science", "Social science"];
    const times = [
      ["08:30", "09:15"],
      ["09:20", "10:05"],
      ["10:25", "11:10"],
      ["11:15", "12:00"],
    ];
    rec(
      "tt_" + c.id,
      "timetable",
      {
        lessons: [1, 2, 3, 4, 5, 6].flatMap((weekday) =>
          times
            .slice(0, weekday === 6 ? 2 : 4)
            .map(([start, end], j) => ({
              id: "p" + weekday + j,
              day: weekday,
              start,
              end,
              subject: subjects[(j + weekday + num) % 4],
              room: "Room " + (100 + num),
            })),
        ),
      },
      c.id,
    );
    for (let n = 1; n <= 13; n++) {
      const date = offsetDay(day, -n);
      if (new Date(date + "T12:00Z").getUTCDay() === 0) continue;
      rec(
        "att_" + c.id + "_" + date,
        "attendance",
        {
          date,
          values: Object.fromEntries(
            ss.map((v: { id: string }, j: number) => [
              v.id,
              (j * 7 + n * 3 + num) % 29 < 1 + ((n * 11) % 5)
                ? "A"
                : (j + n) % 17 === 0
                  ? "L"
                  : "P",
            ]),
          ),
        },
        c.id,
      );
    }
    rec(
      "task_math_" + c.id,
      "assignment",
      {
        title: "Linear equations practice",
        subject: "Mathematics",
        date: offsetDay(day, 2),
        detail:
          "Complete questions 1–8 from the class worksheet. Show each step and bring your notebook to the next lesson.",
      },
      c.id,
    );
    if (num === 1) {
      rec(
        "task_sci_" + c.id,
        "assignment",
        {
          title: "Prepare the observation table",
          subject: "Science",
          date: offsetDay(day, 4),
          detail:
            "Record three observations from the classroom experiment and write a one-paragraph conclusion.",
        },
        c.id,
      );
      rec(
        "mark_sci",
        "marks",
        {
          released: true,
          date: offsetDay(day, -2),
          subject: "Science",
          exam: "Unit assessment",
          max: 40,
          values: Object.fromEntries(
            ss.map((v: { id: string }, j: number) => [v.id, 34 - (j % 9)]),
          ),
        },
        c.id,
      );
    }
  }
  rec("community_notice", "notice", {
    title: "Science exhibition entries",
    audience: "school",
    detail:
      "Students can register their project with the class teacher before the exhibition.",
    date: day,
  });
  return out;
}
