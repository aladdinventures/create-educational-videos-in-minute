// Saeed Alaediny @ 2025
import { getVideoProjectById, updateVideoProject, getDb } from "../db";
import { videoScenes } from "../../drizzle/schema";
import { generateVideoScript, generateSceneDescriptions, generateSceneDescriptionsWithTiming } from "./contentGenerator";
import { generateVideoThumbnail, generateSceneImages, generateSceneVisual } from "./visualGenerator";
import { generateAudioFromText } from "./audioGenerator";
import { composeSimpleVideo, composeSceneBasedVideo, composeKenBurnsVideo, composeRemotionVideo } from "./videoComposer";
import type { VisualAsset } from "./visualGenerator";
import { notifyOwner } from "../_core/notification";

/**
 * Step 1: Generate script for the video
 */
export async function generateScriptStep(projectId: number): Promise<{
  title: string;
  scriptContent: string;
  sections: any[];
}> {
  const project = await getVideoProjectById(projectId);
  if (!project) {
    throw new Error("Project not found");
  }

  try {
    // Update status
    await updateVideoProject(projectId, {
      currentStep: "script_generating",
      progress: 10
    });

    // Generate script
    const script = await generateVideoScript(
      project.topic,
      project.duration,
      project.contentStyle
    );

    // Save script to project
    await updateVideoProject(projectId, {
      title: script.title,
      scriptContent: script.fullText,
      currentStep: "script_review",
      progress: 25
    });

    return {
      title: script.title,
      scriptContent: script.fullText,
      sections: script.sections
    };
  } catch (error) {
    await updateVideoProject(projectId, {
      currentStep: "init",
      errorMessage: error instanceof Error ? error.message : "Script generation failed"
    });
    throw error;
  }
}

/**
 * Step 2: Update script after user edits
 */
export async function updateScriptStep(
  projectId: number,
  scriptContent: string,
  title?: string
): Promise<void> {
  const project = await getVideoProjectById(projectId);
  if (!project) {
    throw new Error("Project not found");
  }

  await updateVideoProject(projectId, {
    scriptContent,
    ...(title && { title }),
    currentStep: "script_review"
  });
}

/**
 * Step 3: Generate audio from approved script
 */
export async function generateAudioStep(
  projectId: number,
  provider: "elevenlabs" | "llm" = "elevenlabs",
  voiceId?: string
): Promise<{
  audioUrl: string;
  duration: number;
}> {
  const project = await getVideoProjectById(projectId);
  if (!project) {
    throw new Error("Project not found");
  }

  if (!project.scriptContent) {
    throw new Error("No script available. Please generate script first.");
  }

  try {
    await updateVideoProject(projectId, {
      currentStep: "audio_generating",
      progress: 30,
      voiceId: voiceId || project.voiceId || "21m00Tcm4TlvDq8ikWAM" // Save selected voice
    });

    const audioResult = await generateAudioFromText(
      project.scriptContent,
      provider,
      voiceId || project.voiceId || "21m00Tcm4TlvDq8ikWAM"
    );

    await updateVideoProject(projectId, {
      audioFileKey: audioResult.audioFileKey,
      audioUrl: audioResult.audioUrl,
      videoDurationActual: audioResult.duration,
      currentStep: "audio_review",
      progress: 50
    });

    return {
      audioUrl: audioResult.audioUrl,
      duration: audioResult.duration
    };
  } catch (error) {
    await updateVideoProject(projectId, {
      currentStep: "script_review",
      errorMessage: error instanceof Error ? error.message : "Audio generation failed"
    });
    throw error;
  }
}

/**
 * Step 4: Generate visuals for the video
 */
export async function generateVisualsStep(projectId: number): Promise<{
  scenes: any[];
  thumbnailUrl: string;
}> {
  const project = await getVideoProjectById(projectId);
  if (!project) {
    throw new Error("Project not found");
  }

  if (!project.scriptContent) {
    throw new Error("No script available");
  }

  try {
    await updateVideoProject(projectId, {
      currentStep: "visual_generating",
      progress: 55
    });

    // Get audio duration for timing
    const audioDuration = project.videoDurationActual || project.duration;
    
    console.log(`[WizardSteps] Generating scene timeline for ${audioDuration}s audio`);

    // Generate scene timeline with timing information
    const sceneTimeline = await generateSceneDescriptionsWithTiming(
      project.scriptContent,
      audioDuration
    );
    
    console.log(`[WizardSteps] Generated ${sceneTimeline.length} scenes`);

    // Generate images for each scene
    const sceneImages = await generateSceneImages(sceneTimeline);
    
    console.log(`[WizardSteps] Generated ${sceneImages.size} scene images`);

    // Generate thumbnail (for intro/cover)
    console.log(`[WizardSteps] Generating thumbnail for intro...`);
    const thumbnail = await generateVideoThumbnail(project.title, project.topic);
    
    // Save scenes to database
    const db = await getDb();
    if (!db) {
      throw new Error("Database not available");
    }
    
    for (const sceneData of sceneTimeline) {
      await db.insert(videoScenes).values({
        projectId,
        sceneNumber: sceneData.sceneNumber,
        scriptText: sceneData.scriptText,
        duration: Math.round(sceneData.duration * 1000), // convert to ms
        visualType: sceneData.visualType,
        visualData: JSON.stringify(sceneImages.get(sceneData.sceneNumber)?.data || {}),
        imageUrl: sceneImages.get(sceneData.sceneNumber)?.url || null,
        audioStartTime: Math.round(sceneData.startTime * 1000), // convert to ms
        audioEndTime: Math.round(sceneData.endTime * 1000) // convert to ms
      });
    }
    
    // Add thumbnail as scene #0 (intro)
    await db.insert(videoScenes).values({
      projectId,
      sceneNumber: 0, // Scene 0 = thumbnail/intro
      scriptText: project.title,
      duration: 3000, // 3 seconds for intro
      visualType: "illustration",
      visualData: JSON.stringify({}),
      imageUrl: thumbnail.url,
      audioStartTime: 0,
      audioEndTime: 3000
    });
    
    console.log(`[WizardSteps] Saved ${sceneTimeline.length + 1} scenes (including thumbnail intro) to database`);

    await updateVideoProject(projectId, {
      thumbnailUrl: thumbnail.url,
      currentStep: "visual_review",
      progress: 75
    });

    return {
      scenes: sceneTimeline.map(s => ({
        sceneNumber: s.sceneNumber,
        description: s.description,
        visualType: s.visualType
      })),
      thumbnailUrl: thumbnail.url
    };
  } catch (error) {
    await updateVideoProject(projectId, {
      currentStep: "audio_review",
      errorMessage: error instanceof Error ? error.message : "Visual generation failed"
    });
    throw error;
  }
}

/**
 * Step 5: Render final video (this would call the full video composer)
 */
export async function renderFinalVideoStep(
  projectId: number,
  videoRenderMode?: "slideshow" | "kenburns" | "remotion"
): Promise<{
  videoUrl: string;
  thumbnailUrl: string;
}> {
  const project = await getVideoProjectById(projectId);
  if (!project) {
    throw new Error("Project not found");
  }

  if (!project.audioUrl) {
    throw new Error("No audio available");
  }

  try {
    await updateVideoProject(projectId, {
      currentStep: "rendering",
      progress: 80
    });

    console.log("[RenderVideo] Starting scene-based video composition...");
    
    // Get scenes from database
    const db = await getDb();
    if (!db) {
      throw new Error("Database not available");
    }
    
    const { eq } = await import("drizzle-orm");
    const projectScenes = await db
      .select()
      .from(videoScenes)
      .where(eq(videoScenes.projectId, projectId))
      .orderBy(videoScenes.sceneNumber);
    
    console.log(`[RenderVideo] Found ${projectScenes.length} scenes for project ${projectId}`);
    
    if (projectScenes.length === 0) {
      // Fallback to simple video if no scenes
      console.log("[RenderVideo] No scenes found, using simple video composition");
      
      if (!project.thumbnailUrl) {
        throw new Error("No thumbnail available for video rendering");
      }
      
      const videoResult = await composeSimpleVideo(
        project.audioUrl,
        project.thumbnailUrl,
        projectId
      );
      
      await updateVideoProject(projectId, {
        currentStep: "completed",
        progress: 100,
        videoUrl: videoResult.videoUrl,
        videoFileKey: videoResult.videoFileKey,
        videoDurationActual: videoResult.duration,
        fileSize: videoResult.fileSize,
        completedAt: new Date()
      });
      
      return {
        videoUrl: videoResult.videoUrl,
        thumbnailUrl: project.thumbnailUrl
      };
    }
    
    // Prepare scenes with visuals
    const scenesWithVisuals = projectScenes.map(scene => ({
      scene,
      visual: {
        type: scene.visualType as "text" | "icon" | "illustration",
        url: scene.imageUrl || undefined,
        data: scene.visualData ? JSON.parse(scene.visualData) : {}
      } as VisualAsset
    }));
    
    // Determine render mode (use parameter or project default)
    const renderMode = videoRenderMode || project.videoRenderMode || "slideshow";
    
    console.log(`[RenderVideo] Using render mode: ${renderMode}`);
    
    // Compose video based on selected mode
    let videoResult;
    if (renderMode === "remotion") {
      videoResult = await composeRemotionVideo(project.audioUrl, scenesWithVisuals, projectId);
    } else if (renderMode === "kenburns") {
      videoResult = await composeKenBurnsVideo(project.audioUrl, scenesWithVisuals, projectId);
    } else {
      videoResult = await composeSceneBasedVideo(project.audioUrl, scenesWithVisuals, projectId);
    }

    console.log("[RenderVideo] Video composed successfully:", videoResult.videoUrl);

    // Update project with video URL
    await updateVideoProject(projectId, {
      currentStep: "completed",
      progress: 100,
      videoUrl: videoResult.videoUrl,
      videoFileKey: videoResult.videoFileKey,
      videoDurationActual: videoResult.duration,
      completedAt: new Date()
    });

    // Notify owner
    await notifyOwner({
      title: "Video Generated Successfully",
      content: `Video "${project.title}" has been generated successfully. Duration: ${Math.floor(videoResult.duration / 60)}m ${videoResult.duration % 60}s`
    });

    return {
      videoUrl: videoResult.videoUrl,
      thumbnailUrl: project.thumbnailUrl || ""
    };
  } catch (error) {
    await updateVideoProject(projectId, {
      currentStep: "visual_review",
      errorMessage: error instanceof Error ? error.message : "Video rendering failed"
    });
    throw error;
  }
}

/**
 * Get current wizard state
 */
export async function getWizardState(projectId: number): Promise<{
  currentStep: string;
  progress: number;
  canProceed: boolean;
  data: any;
}> {
  const project = await getVideoProjectById(projectId);
  if (!project) {
    throw new Error("Project not found");
  }

  const stepData: any = {
    title: project.title,
    topic: project.topic,
    duration: project.duration,
    contentStyle: project.contentStyle
  };

  // Add step-specific data
  if (project.currentStep === "script_review" || 
      project.currentStep === "audio_generating" ||
      project.currentStep === "audio_review" ||
      project.currentStep === "visual_generating" ||
      project.currentStep === "visual_review" ||
      project.currentStep === "rendering" ||
      project.currentStep === "completed") {
    stepData.scriptContent = project.scriptContent;
  }

  if (project.currentStep === "audio_review" ||
      project.currentStep === "visual_generating" ||
      project.currentStep === "visual_review" ||
      project.currentStep === "rendering" ||
      project.currentStep === "completed") {
    stepData.audioUrl = project.audioUrl;
    stepData.audioDuration = project.videoDurationActual;
  }

  if (project.currentStep === "visual_review" ||
      project.currentStep === "rendering" ||
      project.currentStep === "completed") {
    stepData.thumbnailUrl = project.thumbnailUrl;
    
    // Load scenes from database
    const db = await getDb();
    if (db) {
      const { eq } = await import("drizzle-orm");
      const projectScenes = await db
        .select()
        .from(videoScenes)
        .where(eq(videoScenes.projectId, projectId))
        .orderBy(videoScenes.sceneNumber);
      
      stepData.scenes = projectScenes.map(scene => ({
        sceneNumber: scene.sceneNumber,
        scriptText: scene.scriptText,
        duration: scene.duration,
        visualType: scene.visualType,
        imageUrl: scene.imageUrl,
        audioStartTime: scene.audioStartTime,
        audioEndTime: scene.audioEndTime
      }));
    }
  }

  if (project.currentStep === "completed") {
    stepData.videoUrl = project.videoUrl;
  }

  // Determine if can proceed to next step
  const canProceed = 
    (project.currentStep === "init") ||
    (project.currentStep === "script_review" && !!project.scriptContent) ||
    (project.currentStep === "audio_review" && !!project.audioUrl) ||
    (project.currentStep === "visual_review" && !!project.thumbnailUrl) ||
    (project.currentStep === "completed");

  return {
    currentStep: project.currentStep,
    progress: project.progress,
    canProceed,
    data: stepData
  };
}


/**
 * Regenerate a specific scene image
 */
export async function regenerateSceneImage(
  projectId: number,
  sceneNumber: number
): Promise<{ success: boolean; imageUrl: string }> {
  const project = await getVideoProjectById(projectId);
  if (!project) {
    throw new Error("Project not found");
  }

  // Get the scene from database
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { eq, and } = await import("drizzle-orm");
  const [scene] = await db
    .select()
    .from(videoScenes)
    .where(
      and(
        eq(videoScenes.projectId, projectId),
        eq(videoScenes.sceneNumber, sceneNumber)
      )
    )
    .limit(1);

  if (!scene) {
    throw new Error(`Scene ${sceneNumber} not found`);
  }

  console.log(`[RegenerateScene] Regenerating scene ${sceneNumber} for project ${projectId}`);

  // Generate new image for this scene
  const { generateSceneImages } = await import("./visualGenerator");
  
  const sceneData = {
    sceneNumber: scene.sceneNumber,
    description: scene.scriptText, // Use scriptText as description
    scriptText: scene.scriptText,
    visualType: scene.visualType as "text" | "icon" | "illustration",
    startTime: scene.audioStartTime / 1000,
    endTime: scene.audioEndTime / 1000,
    duration: scene.duration / 1000
  };

  const sceneImages = await generateSceneImages([sceneData]);
  const newImage = sceneImages.get(sceneNumber);

  if (!newImage || !newImage.url) {
    throw new Error("Failed to generate new scene image");
  }

  // Update scene in database
  await db
    .update(videoScenes)
    .set({
      imageUrl: newImage.url,
      visualData: JSON.stringify(newImage.data || {})
    })
    .where(
      and(
        eq(videoScenes.projectId, projectId),
        eq(videoScenes.sceneNumber, sceneNumber)
      )
    );

  console.log(`[RegenerateScene] Scene ${sceneNumber} regenerated successfully`);

  return {
    success: true,
    imageUrl: newImage.url
  };
}
