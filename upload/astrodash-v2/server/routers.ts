import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { getDb } from "./db";
import { eq, like, desc, sql } from "drizzle-orm";
import { moonAspects, planetaryAspects, asteroids, technicalLayers, frameworkEntries, synastryOverlays } from "../drizzle/schema";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Calendar procedures
  calendar: router({
    getMoonAspects: publicProcedure
      .input(z.object({
        limit: z.number().default(50),
        offset: z.number().default(0),
      }).optional())
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];
        
        const results = await db
          .select()
          .from(moonAspects)
          .orderBy(desc(moonAspects.date))
          .limit(input?.limit || 50)
          .offset(input?.offset || 0);
        
        return results;
      }),

    getByDate: publicProcedure
      .input(z.string())
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];
        
        const results = await db
          .select()
          .from(moonAspects)
          .where(eq(moonAspects.date, input as any))
          .orderBy(moonAspects.time);
        
        return results;
      }),
  }),

  // Aspects procedures
  aspects: router({
    getAll: publicProcedure
      .input(z.object({
        limit: z.number().default(100),
        offset: z.number().default(0),
      }).optional())
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];
        
        const results = await db
          .select()
          .from(planetaryAspects)
          .limit(input?.limit || 100)
          .offset(input?.offset || 0);
        
        return results;
      }),

    getByPlanets: publicProcedure
      .input(z.object({
        planet1: z.string(),
        planet2: z.string(),
      }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];
        
        const results = await db
          .select()
          .from(planetaryAspects)
          .where(
            sql`(planet1 = ${input.planet1} AND planet2 = ${input.planet2}) OR (planet1 = ${input.planet2} AND planet2 = ${input.planet1})`
          );
        
        return results;
      }),

    getByType: publicProcedure
      .input(z.string())
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];
        
        const results = await db
          .select()
          .from(planetaryAspects)
          .where(eq(planetaryAspects.aspectType, input));
        
        return results;
      }),
  }),

  // Asteroids procedures
  asteroids: router({
    getAll: publicProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      
      const results = await db.select().from(asteroids);
      return results;
    }),

    getByName: publicProcedure
      .input(z.string())
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return null;
        
        const result = await db
          .select()
          .from(asteroids)
          .where(eq(asteroids.name, input))
          .limit(1);
        
        return result[0] || null;
      }),
  }),

  // Technical layers procedures
  layers: router({
    getAll: publicProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      
      const results = await db.select().from(technicalLayers);
      return results;
    }),

    getByType: publicProcedure
      .input(z.string())
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];
        
        const results = await db
          .select()
          .from(technicalLayers)
          .where(eq(technicalLayers.layerType, input));
        
        return results;
      }),
  }),

  // Framework procedures
  framework: router({
    getAll: publicProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      
      const results = await db.select().from(frameworkEntries);
      return results;
    }),

    getByCategory: publicProcedure
      .input(z.string())
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];
        
        const results = await db
          .select()
          .from(frameworkEntries)
          .where(eq(frameworkEntries.category, input));
        
        return results;
      }),

    getZodiacSigns: publicProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      
      const results = await db
        .select()
        .from(frameworkEntries)
        .where(eq(frameworkEntries.category, "zodiac_sign"));
      
      return results;
    }),

    getPlanets: publicProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      
      const results = await db
        .select()
        .from(frameworkEntries)
        .where(eq(frameworkEntries.category, "planet"));
      
      return results;
    }),

    getHouses: publicProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      
      const results = await db
        .select()
        .from(frameworkEntries)
        .where(eq(frameworkEntries.category, "house"));
      
      return results;
    }),
  }),

  // Synastry procedures
  synastry: router({
    getOverlays: publicProcedure
      .input(z.object({
        innerChart: z.string(),
        outerChart: z.string(),
      }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];
        
        const results = await db
          .select()
          .from(synastryOverlays)
          .where(
            sql`(inner_chart_name = ${input.innerChart} AND outer_chart_name = ${input.outerChart})`
          );
        
        return results;
      }),

    getExample: publicProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      
      const results = await db
        .select()
        .from(synastryOverlays)
        .where(
          sql`(inner_chart_name = 'Jenny' AND outer_chart_name = 'Jimmy')`
        );
      
      return results;
    }),
  }),

  // Search procedures
  search: router({
    global: publicProcedure
      .input(z.object({
        query: z.string(),
        category: z.string().optional(),
        limit: z.number().default(50),
      }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];
        
        const searchTerm = `%${input.query}%`;
        
        // Search across all data types
        const moonAspectsResults = await db
          .select()
          .from(moonAspects)
          .where(like(moonAspects.description, searchTerm))
          .limit(input.limit);
        
        const aspectsResults = await db
          .select()
          .from(planetaryAspects)
          .where(like(planetaryAspects.interpretation, searchTerm))
          .limit(input.limit);
        
        const asteroidsResults = await db
          .select()
          .from(asteroids)
          .where(like(asteroids.delineation, searchTerm))
          .limit(input.limit);
        
        const layersResults = await db
          .select()
          .from(technicalLayers)
          .where(like(technicalLayers.interpretation, searchTerm))
          .limit(input.limit);
        
        const frameworkResults = await db
          .select()
          .from(frameworkEntries)
          .where(like(frameworkEntries.interpretation, searchTerm))
          .limit(input.limit);
        
        return {
          moonAspects: moonAspectsResults,
          aspects: aspectsResults,
          asteroids: asteroidsResults,
          layers: layersResults,
          framework: frameworkResults,
        };
      }),

    suggestions: publicProcedure
      .input(z.string())
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];
        
        const searchTerm = `%${input}%`;
        
        // Get suggestions from framework entries (most relevant)
        const suggestions = await db
          .select({ name: frameworkEntries.name })
          .from(frameworkEntries)
          .where(like(frameworkEntries.name, searchTerm))
          .limit(10);
        
        return suggestions.map(s => s.name);
      }),
  }),

  // Dashboard procedures
  dashboard: router({
    getStats: publicProcedure.query(async () => {
      const db = await getDb();
      if (!db) {
        return {
          totalMoonEvents: 0,
          frameworkSections: 0,
          lastUpdated: new Date(),
        };
      }
      
      // Count total moon aspect events
      const moonEventsResult = await db
        .select({ count: sql`COUNT(*)` })
        .from(moonAspects);
      const totalMoonEvents = Number(moonEventsResult[0]?.count || 0);
      
      // Count framework sections (unique categories)
      const frameworkResult = await db
        .select({ count: sql`COUNT(DISTINCT category)` })
        .from(frameworkEntries);
      const frameworkSections = Number(frameworkResult[0]?.count || 0);
      
      // Get last updated timestamp (most recent entry)
      const lastUpdateResult = await db
        .select({ createdAt: moonAspects.createdAt })
        .from(moonAspects)
        .orderBy(desc(moonAspects.createdAt))
        .limit(1);
      const lastUpdated = lastUpdateResult[0]?.createdAt || new Date();
      
      return {
        totalMoonEvents,
        frameworkSections,
        lastUpdated,
      };
    }),
  }),
});

export type AppRouter = typeof appRouter;
