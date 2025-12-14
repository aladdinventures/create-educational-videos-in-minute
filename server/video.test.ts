// Saeed Alaediny @ 2025
import { describe, expect, it, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb, createVideoProject, createProcessingJob } from "./db";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createTestContext(user?: AuthenticatedUser): TrpcContext {
  const defaultUser: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user: user || defaultUser,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("video.create", () => {
  it("creates a video project with valid input", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.video.create({
      topic: "How does photosynthesis work in plants?",
      duration: 300,
      contentStyle: "educational"
    });

    expect(result).toBeDefined();
    expect(result.topic).toBe("How does photosynthesis work in plants?");
    expect(result.duration).toBe(300);
    expect(result.contentStyle).toBe("educational");
    expect(result.status).toBe("draft");
    expect(result.userId).toBe(ctx.user!.id);
  });

  it("rejects topic that is too short", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.video.create({
        topic: "Short",
        duration: 300,
        contentStyle: "educational"
      })
    ).rejects.toThrow();
  });

  it("rejects duration outside valid range", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.video.create({
        topic: "Valid topic that is long enough",
        duration: 30, // Too short
        contentStyle: "educational"
      })
    ).rejects.toThrow();

    await expect(
      caller.video.create({
        topic: "Valid topic that is long enough",
        duration: 2000, // Too long
        contentStyle: "educational"
      })
    ).rejects.toThrow();
  });
});

describe("video.list", () => {
  it("returns user's video projects", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create a test project
    await caller.video.create({
      topic: "Test topic for listing",
      duration: 300,
      contentStyle: "educational"
    });

    const result = await caller.video.list();

    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });
});

describe("video.get", () => {
  it("returns project details for authorized user", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create a test project
    const created = await caller.video.create({
      topic: "Test topic for getting",
      duration: 300,
      contentStyle: "educational"
    });

    const result = await caller.video.get({ id: created.id });

    expect(result).toBeDefined();
    expect(result.id).toBe(created.id);
    expect(result.topic).toBe("Test topic for getting");
  });

  it("rejects access to other user's project", async () => {
    const ctx1 = createTestContext({
      id: 1,
      openId: "user1",
      email: "user1@example.com",
      name: "User 1",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    });
    const caller1 = appRouter.createCaller(ctx1);

    // Create project as user1
    const created = await caller1.video.create({
      topic: "User 1's project",
      duration: 300,
      contentStyle: "educational"
    });

    // Try to access as user2
    const ctx2 = createTestContext({
      id: 2,
      openId: "user2",
      email: "user2@example.com",
      name: "User 2",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    });
    const caller2 = appRouter.createCaller(ctx2);

    await expect(
      caller2.video.get({ id: created.id })
    ).rejects.toThrow("Unauthorized");
  });
});

describe("video.getStats", () => {
  it("returns user statistics", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const stats = await caller.video.getStats();

    expect(stats).toBeDefined();
    expect(typeof stats.totalVideos).toBe("number");
    expect(typeof stats.completedVideos).toBe("number");
    expect(typeof stats.processingVideos).toBe("number");
    expect(typeof stats.failedVideos).toBe("number");
    expect(typeof stats.totalDuration).toBe("number");
  });
});

describe("settings", () => {
  it("returns default settings for new user", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const settings = await caller.settings.get();

    expect(settings).toBeDefined();
    expect(settings.defaultDuration).toBe(300);
    expect(settings.defaultContentStyle).toBe("educational");
    expect(settings.emailNotifications).toBe(true);
  });

  it("updates user settings", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.settings.update({
      defaultDuration: 600,
      defaultContentStyle: "professional"
    });

    expect(result.success).toBe(true);

    const updated = await caller.settings.get();
    expect(updated.defaultDuration).toBe(600);
    expect(updated.defaultContentStyle).toBe("professional");
  });
});
