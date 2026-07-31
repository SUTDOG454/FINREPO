import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, decimal, date, time } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Astrological Data Tables

export const moonAspects = mysqlTable("moon_aspects", {
  id: int("id").autoincrement().primaryKey(),
  date: date("date").notNull(),
  time: time("time"),
  aspectType: varchar("aspect_type", { length: 255 }).notNull(),
  aspectCategory: varchar("aspect_category", { length: 64 }).notNull(),
  moonSign: varchar("moon_sign", { length: 32 }),
  moonDegree: decimal("moon_degree", { precision: 5, scale: 2 }),
  description: text("description"),
  source: varchar("source", { length: 128 }).default("astro-seek"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type MoonAspect = typeof moonAspects.$inferSelect;
export type InsertMoonAspect = typeof moonAspects.$inferInsert;

export const planetaryAspects = mysqlTable("planetary_aspects", {
  id: int("id").autoincrement().primaryKey(),
  planet1: varchar("planet1", { length: 64 }).notNull(),
  planet2: varchar("planet2", { length: 64 }).notNull(),
  aspectType: varchar("aspect_type", { length: 64 }).notNull(),
  orb: decimal("orb", { precision: 4, scale: 2 }),
  interpretation: text("interpretation"),
  strengthScore: int("strength_score"),
  keywords: json("keywords"),
  source: varchar("source", { length: 128 }).default("framework"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PlanetaryAspect = typeof planetaryAspects.$inferSelect;
export type InsertPlanetaryAspect = typeof planetaryAspects.$inferInsert;

export const asteroids = mysqlTable("asteroids", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 128 }).notNull().unique(),
  number: int("number"),
  archetype: varchar("archetype", { length: 255 }),
  keywords: json("keywords"),
  delineation: text("delineation"),
  glyph: varchar("glyph", { length: 512 }),
  source: varchar("source", { length: 128 }).default("framework"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Asteroid = typeof asteroids.$inferSelect;
export type InsertAsteroid = typeof asteroids.$inferInsert;

export const technicalLayers = mysqlTable("technical_layers", {
  id: int("id").autoincrement().primaryKey(),
  layerType: varchar("layer_type", { length: 64 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  calculation: text("calculation"),
  interpretation: text("interpretation"),
  keywords: json("keywords"),
  source: varchar("source", { length: 128 }).default("framework"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TechnicalLayer = typeof technicalLayers.$inferSelect;
export type InsertTechnicalLayer = typeof technicalLayers.$inferInsert;

export const frameworkEntries = mysqlTable("framework_entries", {
  id: int("id").autoincrement().primaryKey(),
  category: varchar("category", { length: 64 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  keywords: json("keywords"),
  description: text("description"),
  rulerships: json("rulerships"),
  dignities: json("dignities"),
  shadowTraits: text("shadow_traits"),
  vocational: text("vocational"),
  health: text("health"),
  compatibility: text("compatibility"),
  interpretation: text("interpretation"),
  source: varchar("source", { length: 128 }).default("framework"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FrameworkEntry = typeof frameworkEntries.$inferSelect;
export type InsertFrameworkEntry = typeof frameworkEntries.$inferInsert;

export const synastryOverlays = mysqlTable("synastry_overlays", {
  id: int("id").autoincrement().primaryKey(),
  innerChartName: varchar("inner_chart_name", { length: 128 }).notNull(),
  outerChartName: varchar("outer_chart_name", { length: 128 }).notNull(),
  planetName: varchar("planet_name", { length: 128 }).notNull(),
  innerHouse: int("inner_house"),
  outerHouse: int("outer_house"),
  interpretation: text("interpretation"),
  direction: varchar("direction", { length: 32 }).notNull(),
  source: varchar("source", { length: 128 }).default("framework"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SynastryOverlay = typeof synastryOverlays.$inferSelect;
export type InsertSynastryOverlay = typeof synastryOverlays.$inferInsert;

export const searchIndex = mysqlTable("search_index", {
  id: int("id").autoincrement().primaryKey(),
  searchableText: text("searchable_text").notNull(),
  dataType: varchar("data_type", { length: 64 }).notNull(),
  dataId: int("data_id").notNull(),
  category: varchar("category", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SearchIndexEntry = typeof searchIndex.$inferSelect;
export type InsertSearchIndexEntry = typeof searchIndex.$inferInsert;
