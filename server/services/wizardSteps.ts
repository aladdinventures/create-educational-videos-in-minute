// Saeed Alaediny @ 2025
import { getVideoProjectById, updateVideoProject } from "../db";
import { generateVideoScript, generateSceneDescriptions } from "./contentGenerator";
import { generateAudioFromText } from "./audioGenerator";
import { generateSceneVisual, generateVideoThumbnail } from "./visualGenerator";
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
  provider: "elevenlabs" | "llm" = "elevenlabs"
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
      progress: 30
    });

    const audioResult = await generateAudioFromText(project.scriptContent, provider);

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

    // Parse script sections (simplified - in production, store sections separately)
    const sections = project.scriptContent.split("\n\n").map((text, i) => ({
      type: (i === 0 ? "intro" : "main") as "intro" | "main" | "conclusion",
      text,
      duration: Math.floor(project.duration / 3),
      keyPoints: []
    }));

    // Generate scene descriptions
    const sceneDescriptions = await generateSceneDescriptions(sections);

    // Generate thumbnail
    const thumbnail = await generateVideoThumbnail(project.title, project.topic);

    await updateVideoProject(projectId, {
      thumbnailUrl: thumbnail.url,
      currentStep: "visual_review",
      progress: 75
    });

    return {
      scenes: sceneDescriptions,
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
export async function renderFinalVideoStep(projectId: number): Promise<{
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

    // For MVP: Create simple video with thumbnail + audio
    // This creates a video with static thumbnail image and audio overlay
    console.log("[RenderVideo] Starting video composition...");
    
    if (!project.thumbnailUrl) {
      throw new Error("No thumbnail available for video rendering");
    }

    // Import video composer
    const { composeSimpleVideo } = await import("./videoComposer");
    
    // Compose video with audio and thumbnail
    const videoResult = await composeSimpleVideo(
      project.audioUrl,
      project.thumbnailUrl,
      projectId
    );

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
