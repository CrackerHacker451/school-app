"use client";
import { createContext, useContext } from "react";
import type { Command, Entry, User, Classroom } from "@/lib/school";
export type PageName =
  | "Overview"
  | "Attendance"
  | "Marks register"
  | "Classes & students"
  | "Events"
  | "Clans"
  | "Noticeboard"
  | "Timetable"
  | "Classwork";
export type SchoolState = {
  records: Entry[];
  trend: import("@/lib/views").Trend[];
  classes: Entry<Classroom>[];
  user: User;
  demo: boolean;
  day: string;
  setDay: (s: string) => void;
  selected: string;
  select: (s: string) => void;
  go: (p: PageName, cls?: string) => void;
  save: (c: Command) => Promise<void>;
  notify: (s: string) => void;
  busy: boolean;
};
export const Context = createContext<SchoolState>(null!);
export const useSchool = () => useContext(Context);
