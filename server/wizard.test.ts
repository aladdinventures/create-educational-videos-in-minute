// Saeed Alaediny @ 2025
import { describe, expect, it, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createTestContext(user?: AuthenticatedUser): TrpcContext {
  const defaultUser: AuthenticatedUser = {
    id: 1,
    openId: "test-wizard-user",
    email: "wizard@example.com",
    name: "Wizard Test User",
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

describe("Wizard Flow - Step by Step", () => {
  let projectId: number;
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(async () => {
    const ctx = createTestContext();
    caller = appRouter.createCaller(ctx);

    // Create a new project in manual mode
    const project = await caller.video.create({
      topic: "How does artificial intelligence work? Explain machine learning basics.",
      duration: 300,
      contentStyle: "educational",
      mode: "manual"
    });

    projectId = project.id;
  });

  it("Step 1: should start in init state", async () => {
    const state = await caller.wizard.getState({ projectId });

    expect(state.currentStep).toBe("init");
    expect(state.progress).toBe(0);
    expect(state.canProceed).toBe(true);
  });

  it("Step 2: should generate script successfully", async () => {
    const result = await caller.wizard.generateScript({ projectId });

    expect(result).toBeDefined();
    expect(result.title).toBeDefined();
    expect(result.scriptContent).toBeDefined();
    expect(result.scriptContent.length).toBeGreaterThan(50);

    const state = await caller.wizard.getState({ projectId });
    expect(state.currentStep).toBe("script_review");
    expect(state.progress).toBeGreaterThan(0);
  });

  it("Step 3: should allow script editing", async () => {
    // Generate script first
    await caller.wizard.generateScript({ projectId });

    // Update script
    const newScript = "This is my edited script content for testing purposes.";
    const result = await caller.wizard.updateScript({
      projectId,
      scriptContent: newScript,
      title: "Edited Title"
    });

    expect(result.success).toBe(true);

    const state = await caller.wizard.getState({ projectId });
    expect(state.data.scriptContent).toBe(newScript);
    expect(state.data.title).toBe("Edited Title");
  });

  it("Step 4: should generate audio from script", async () => {
    // Generate and approve script
    await caller.wizard.generateScript({ projectId });

    // Generate audio
    const result = await caller.wizard.generateAudio({ projectId });

    expect(result).toBeDefined();
    expect(result.audioUrl).toBeDefined();
    expect(result.duration).toBeGreaterThan(0);

    const state = await caller.wizard.getState({ projectId });
    expect(state.currentStep).toBe("audio_review");
    expect(state.data.audioUrl).toBeDefined();
  });

  it("Step 5: should fail audio generation without script", async () => {
    // Try to generate audio without script
    await expect(
      caller.wizard.generateAudio({ projectId })
    ).rejects.toThrow("No script available");
  });

  it("Step 6: should generate visuals after audio", async () => {
    // Generate script and audio
    await caller.wizard.generateScript({ projectId });
    await caller.wizard.generateAudio({ projectId });

    // Generate visuals
    const result = await caller.wizard.generateVisuals({ projectId });

    expect(result).toBeDefined();
    expect(result.thumbnailUrl).toBeDefined();

    const state = await caller.wizard.getState({ projectId });
    expect(state.currentStep).toBe("visual_review");
    expect(state.data.thumbnailUrl).toBeDefined();
  });

  it("Step 7: should complete full wizard flow", async () => {
    // Go through all steps
    await caller.wizard.generateScript({ projectId });
    await caller.wizard.generateAudio({ projectId });
    await caller.wizard.generateVisuals({ projectId });
    await caller.wizard.renderVideo({ projectId });

    const state = await caller.wizard.getState({ projectId });
    expect(state.currentStep).toBe("completed");
    expect(state.progress).toBe(100);
  });

  it("should track progress through wizard", async () => {
    let state = await caller.wizard.getState({ projectId });
    const initialProgress = state.progress;

    await caller.wizard.generateScript({ projectId });
    state = await caller.wizard.getState({ projectId });
    expect(state.progress).toBeGreaterThan(initialProgress);

    const scriptProgress = state.progress;

    await caller.wizard.generateAudio({ projectId });
    state = await caller.wizard.getState({ projectId });
    expect(state.progress).toBeGreaterThan(scriptProgress);
  });

  it("should prevent unauthorized access to other user's project", async () => {
    const otherUserCtx = createTestContext({
      id: 999,
      openId: "other-user",
      email: "other@example.com",
      name: "Other User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    });
    const otherCaller = appRouter.createCaller(otherUserCtx);

    await expect(
      otherCaller.wizard.getState({ projectId })
    ).rejects.toThrow("Unauthorized");

    await expect(
      otherCaller.wizard.generateScript({ projectId })
    ).rejects.toThrow("Unauthorized");
  });
});

describe("Wizard Error Handling", () => {
  let projectId: number;
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(async () => {
    const ctx = createTestContext();
    caller = appRouter.createCaller(ctx);

    const project = await caller.video.create({
      topic: "Test topic for error handling",
      duration: 300,
      contentStyle: "educational",
      mode: "manual"
    });

    projectId = project.id;
  });

  it("should handle script generation errors gracefully", async () => {
    // This test verifies that errors are caught and reported
    try {
      await caller.wizard.generateScript({ projectId });
      // If it succeeds, check that state is correct
      const state = await caller.wizard.getState({ projectId });
      expect(state.currentStep).toBe("script_review");
    } catch (error) {
      // If it fails, verify error is properly structured
      expect(error).toBeDefined();
      const state = await caller.wizard.getState({ projectId });
      expect(state.currentStep).toBe("init");
    }
  });

  it("should not allow skipping steps", async () => {
    // Try to generate audio without script
    await expect(
      caller.wizard.generateAudio({ projectId })
    ).rejects.toThrow();

    // Try to generate visuals without audio
    await expect(
      caller.wizard.generateVisuals({ projectId })
    ).rejects.toThrow();
  });

  it("should handle invalid project ID", async () => {
    await expect(
      caller.wizard.getState({ projectId: 99999 })
    ).rejects.toThrow("Project not found");
  });
});

describe("Auto Mode vs Manual Mode", () => {
  it("should create project in manual mode by default", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const project = await caller.video.create({
      topic: "Test topic",
      duration: 300,
      contentStyle: "educational"
    });

    expect(project.mode).toBe("manual");
    expect(project.currentStep).toBe("init");
  });

  it("should create project in auto mode when specified", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const project = await caller.video.create({
      topic: "Test topic",
      duration: 300,
      contentStyle: "educational",
      mode: "auto"
    });

    expect(project.mode).toBe("auto");
    // Auto mode should create a processing job
    const status = await caller.video.getStatus({ projectId: project.id });
    expect(status).toBeDefined();
  });
});
