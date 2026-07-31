import { describe, it, expect, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("Dashboard API", { timeout: 30000 }, () => {
  it(
    "should return dashboard stats",
    async () => {
      const ctx = createPublicContext();
      const caller = appRouter.createCaller(ctx);

      const stats = await caller.dashboard.getStats();

      expect(stats).toBeDefined();
      expect(stats.totalMoonEvents).toBeGreaterThanOrEqual(0);
      expect(stats.frameworkSections).toBeGreaterThanOrEqual(0);
      expect(stats.lastUpdated).toBeInstanceOf(Date);
    },
    { timeout: 30000 }
  );

  it(
    "should retrieve moon aspects",
    async () => {
      const ctx = createPublicContext();
      const caller = appRouter.createCaller(ctx);

      const aspects = await caller.calendar.getMoonAspects();

      expect(Array.isArray(aspects)).toBe(true);
    },
    { timeout: 30000 }
  );

  it(
    "should retrieve planetary aspects",
    async () => {
      const ctx = createPublicContext();
      const caller = appRouter.createCaller(ctx);

      const aspects = await caller.aspects.getAll();

      expect(Array.isArray(aspects)).toBe(true);
    },
    { timeout: 30000 }
  );

  it(
    "should retrieve asteroids",
    async () => {
      const ctx = createPublicContext();
      const caller = appRouter.createCaller(ctx);

      const asteroids = await caller.asteroids.getAll();

      expect(Array.isArray(asteroids)).toBe(true);
    },
    { timeout: 30000 }
  );

  it(
    "should retrieve technical layers",
    async () => {
      const ctx = createPublicContext();
      const caller = appRouter.createCaller(ctx);

      const layers = await caller.layers.getAll();

      expect(Array.isArray(layers)).toBe(true);
    },
    { timeout: 30000 }
  );

  it(
    "should retrieve framework entries",
    async () => {
      const ctx = createPublicContext();
      const caller = appRouter.createCaller(ctx);

      const entries = await caller.framework.getAll();

      expect(Array.isArray(entries)).toBe(true);
    },
    { timeout: 30000 }
  );

  it(
    "should retrieve synastry overlays",
    async () => {
      const ctx = createPublicContext();
      const caller = appRouter.createCaller(ctx);

      const overlays = await caller.synastry.getExample();

      expect(Array.isArray(overlays)).toBe(true);
    },
    { timeout: 30000 }
  );
});
