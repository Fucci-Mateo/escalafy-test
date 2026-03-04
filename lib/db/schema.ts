import {
  pgTable,
  serial,
  varchar,
  timestamp,
  date,
  integer,
  numeric,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const organization = pgTable("organization", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  metaAccountId: varchar("meta_account_id", { length: 100 }),
  googleAccountId: varchar("google_account_id", { length: 100 }),
  storeId: varchar("store_id", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const metaAdsData = pgTable(
  "meta_ads_data",
  {
    id: serial("id").primaryKey(),
    accountId: varchar("account_id", { length: 100 }).notNull(),
    date: date("date").notNull(),
    spend: numeric("spend", { precision: 12, scale: 2 }).notNull(),
    impressions: integer("impressions").notNull(),
  },
  (table) => [index("meta_account_date_idx").on(table.accountId, table.date)],
);

export const googleAdsData = pgTable(
  "google_ads_data",
  {
    id: serial("id").primaryKey(),
    accountId: varchar("account_id", { length: 100 }).notNull(),
    date: date("date").notNull(),
    spend: numeric("spend", { precision: 12, scale: 2 }).notNull(),
    impressions: integer("impressions").notNull(),
  },
  (table) => [index("google_account_date_idx").on(table.accountId, table.date)],
);

export const storeData = pgTable(
  "store_data",
  {
    id: serial("id").primaryKey(),
    storeId: varchar("store_id", { length: 100 }).notNull(),
    date: date("date").notNull(),
    revenue: numeric("revenue", { precision: 12, scale: 2 }).notNull(),
    orders: integer("orders").notNull(),
    fees: numeric("fees", { precision: 12, scale: 2 }).notNull(),
  },
  (table) => [index("store_id_date_idx").on(table.storeId, table.date)],
);
