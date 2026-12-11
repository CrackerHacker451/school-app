import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export const records = sqliteTable(
  "records",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(),
    scope: text("scope").notNull(),
    teacher: text("teacher").notNull(),
    stamp: text("stamp").notNull(),
    data: text("data").notNull(),
    version: integer("version").notNull(),
    author: text("author").notNull(),
    updated: text("updated").notNull(),
  },
  (t) => [
    index("record_scope").on(t.scope, t.kind),
    index("record_teacher").on(t.teacher, t.kind),
    index("record_date").on(t.kind, t.stamp),
  ],
);
export const staff = sqliteTable("staff", {
  email: text("email").primaryKey(),
  userId: text("user_id").notNull().unique(),
});
