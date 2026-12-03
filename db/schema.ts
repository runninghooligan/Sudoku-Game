import { integer, sqliteTable } from "drizzle-orm/sqlite-core";
export const cells = sqliteTable("cells", {
  position: integer("position").primaryKey(),
  value: integer("value").notNull(),
});
