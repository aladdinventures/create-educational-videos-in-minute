// Saeed Alaediny @ 2025
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import {
  createVideoProject,
  getUserVideoProjects,
  getVideoProjectById,
  createProcessingJob,
  getProcessingJobByProjectId,
  getProjectScenes,
  getUserSettings,
  upsertUserSettings
} from "./db";
import {
  generateScriptStep,
  updateScriptStep,
  generateAudioStep,
  generateVisualsStep,
  renderFinalVideoStep,
  getWizardState
} from "./services/wizardSteps";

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

  video: router({
    // Create a new video project
    create: protectedProcedure
      .input(z.object({
        topic: z.string().min(10).max(500),
        duration: z.number().min(60).max(1800), // 1-30 minutes in seconds
        contentStyle: z.string().default("educational"),
        mode: z.enum(["manual", "auto"]).default("manual")
      }))
      .mutation(async ({ ctx, input }) => {
        // Create video project
        const project = await createVideoProject({
          userId: ctx.user.id,
          title: `Video about ${input.topic.substring(0, 50)}`,
          topic: input.topic,
          duration: input.duration,
          contentStyle: input.contentStyle,
          mode: input.mode,
          currentStep: "init",
          status: "draft",
          progress: 0
        });

        // If auto mode, create processing job
        if (input.mode === "auto") {
          await createProcessingJob({
            projectId: project.id,
            jobType: "video_generation",
            status: "pending",
            priority: 5
          });
        }

        return project;
      }),

    // Get user's video projects
    list: protectedProcedure
      .query(async ({ ctx }) => {
        return getUserVideoProjects(ctx.user.id);
      }),

    // Get single project details
    get: protectedProcedure
      .input(z.object({
        id: z.number()
      }))
      .query(async ({ ctx, input }) => {
        const project = await getVideoProjectById(input.id);
        
        if (!project) {
          throw new Error("Project not found");
        }
        
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new Error("Unauthorized");
        }
        
        return project;
      }),

    // Get project with scenes
    getWithScenes: protectedProcedure
      .input(z.object({
        id: z.number()
      }))
      .query(async ({ ctx, input }) => {
        const project = await getVideoProjectById(input.id);
        
        if (!project) {
          throw new Error("Project not found");
        }
        
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new Error("Unauthorized");
        }
        
        const scenes = await getProjectScenes(input.id);
        
        return {
          project,
          scenes
        };
      }),

    // Get processing status
    getStatus: protectedProcedure
      .input(z.object({
        projectId: z.number()
      }))
      .query(async ({ ctx, input }) => {
        const project = await getVideoProjectById(input.projectId);
        
        if (!project) {
          throw new Error("Project not found");
        }
        
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new Error("Unauthorized");
        }
        
        const job = await getProcessingJobByProjectId(input.projectId);
        
        return {
          status: project.status,
          progress: project.progress,
          currentStep: job?.currentStep || "Initializing...",
          error: project.errorMessage,
          videoUrl: project.videoUrl,
          thumbnailUrl: project.thumbnailUrl
        };
      }),

    // Get user statistics
    getStats: protectedProcedure
      .query(async ({ ctx }) => {
        const projects = await getUserVideoProjects(ctx.user.id);
        
        const totalVideos = projects.length;
        const completedVideos = projects.filter(p => p.status === "completed").length;
        const processingVideos = projects.filter(p => 
          ["generating_script", "generating_audio", "generating_visuals", "rendering"].includes(p.status)
        ).length;
        const failedVideos = projects.filter(p => p.status === "failed").length;
        
        const totalDuration = projects
          .filter(p => p.videoDurationActual)
          .reduce((sum, p) => sum + (p.videoDurationActual || 0), 0);
        
        return {
          totalVideos,
          completedVideos,
          processingVideos,
          failedVideos,
          totalDuration: Math.floor(totalDuration / 60), // in minutes
        };
      }),
  }),

  // Wizard step-by-step APIs
  wizard: router({
    // Get current wizard state
    getState: protectedProcedure
      .input(z.object({
        projectId: z.number()
      }))
      .query(async ({ ctx, input }) => {
        const project = await getVideoProjectById(input.projectId);
        
        if (!project) {
          throw new Error("Project not found");
        }
        
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new Error("Unauthorized");
        }
        
        return getWizardState(input.projectId);
      }),

    // Step 1: Generate script
    generateScript: protectedProcedure
      .input(z.object({
        projectId: z.number()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await getVideoProjectById(input.projectId);
        
        if (!project) {
          throw new Error("Project not found");
        }
        
        if (project.userId !== ctx.user.id) {
          throw new Error("Unauthorized");
        }
        
        return generateScriptStep(input.projectId);
      }),

    // Step 2: Update script after editing
    updateScript: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        scriptContent: z.string().min(10),
        title: z.string().optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await getVideoProjectById(input.projectId);
        
        if (!project) {
          throw new Error("Project not found");
        }
        
        if (project.userId !== ctx.user.id) {
          throw new Error("Unauthorized");
        }
        
        await updateScriptStep(input.projectId, input.scriptContent, input.title);
        return { success: true };
      }),

    // Get available ElevenLabs voices
    getElevenLabsVoices: protectedProcedure
      .query(async () => {
        const apiKey = process.env.ELEVENLABS_API_KEY;
        
        if (!apiKey) {
          return { voices: [] };
        }
        
        try {
          const axios = (await import("axios")).default;
          const response = await axios.get(
            "https://api.elevenlabs.io/v1/voices",
            {
              headers: {
                "xi-api-key": apiKey
              }
            }
          );
          
          return { voices: response.data.voices };
        } catch (error) {
          console.error("[ElevenLabs] Failed to fetch voices:", error);
          return { voices: [] };
        }
      }),

    // Step 3: Generate audio
    generateAudio: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        provider: z.enum(["elevenlabs", "llm"]).default("elevenlabs"),
        voiceId: z.string().optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await getVideoProjectById(input.projectId);
        
        if (!project) {
          throw new Error("Project not found");
        }
        
        if (project.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new Error("Unauthorized");
        }
        
        return generateAudioStep(input.projectId, input.provider, input.voiceId);
      }),

    // Step 4: Generate visuals
    generateVisuals: protectedProcedure
      .input(z.object({
        projectId: z.number()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await getVideoProjectById(input.projectId);
        
        if (!project) {
          throw new Error("Project not found");
        }
        
        if (project.userId !== ctx.user.id) {
          throw new Error("Unauthorized");
        }
        
        return generateVisualsStep(input.projectId);
      }),

    // Step 5: Render final video
    renderVideo: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        videoRenderMode: z.enum(["slideshow", "kenburns", "remotion"]).optional()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await getVideoProjectById(input.projectId);
        
        if (!project) {
          throw new Error("Project not found");
        }
        
        if (project.userId !== ctx.user.id) {
          throw new Error("Unauthorized");
        }
        
        return renderFinalVideoStep(input.projectId, input.videoRenderMode);
      }),

    // Regenerate a specific scene
    regenerateScene: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        sceneNumber: z.number()
      }))
      .mutation(async ({ ctx, input }) => {
        const project = await getVideoProjectById(input.projectId);
        
        if (!project) {
          throw new Error("Project not found");
        }
        
        if (project.userId !== ctx.user.id) {
          throw new Error("Unauthorized");
        }
        
        const { regenerateSceneImage } = await import("./services/wizardSteps");
        return regenerateSceneImage(input.projectId, input.sceneNumber);
      }),
  }),

  settings: router({
    // Get user settings
    get: protectedProcedure
      .query(async ({ ctx }) => {
        const settings = await getUserSettings(ctx.user.id);
        
        if (!settings) {
          // Return default settings
          return {
            userId: ctx.user.id,
            defaultDuration: 300,
            defaultContentStyle: "educational",
            defaultVoice: "default",
            emailNotifications: true
          };
        }
        
        return settings;
      }),

    // Update user settings
    update: protectedProcedure
      .input(z.object({
        defaultDuration: z.number().min(60).max(1800).optional(),
        defaultContentStyle: z.string().optional(),
        defaultVoice: z.string().optional(),
        emailNotifications: z.boolean().optional()
      }))
      .mutation(async ({ ctx, input }) => {
        await upsertUserSettings({
          userId: ctx.user.id,
          ...input
        });
        
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
