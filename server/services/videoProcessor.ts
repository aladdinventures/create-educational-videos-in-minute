// Saeed Alaediny @ 2025
import {
  getProcessingJobByProjectId,
  getPendingJobs,
  updateProcessingJob,
  updateVideoProject,
  getVideoProjectById,
  createVideoScene,
  getProjectScenes
} from "../db";
import { generateVideoScript, generateSceneDescriptions } from "./contentGenerator";
import { generateAudioFromText } from "./audioGenerator";
import { generateSceneVisual, generateVideoThumbnail } from "./visualGenerator";
import { composeVideo } from "./videoComposer";
import { notifyOwner } from "../_core/notification";

export interface ProcessingProgress {
  projectId: number;
  status: string;
  progress: number;
  currentStep: string;
  error?: string;
}

/**
 * Main video processing pipeline
 * Orchestrates all steps from script generation to final video
 */
export async function processVideoProject(projectId: number): Promise<void> {
  console.log(`[VideoProcessor] Starting processing for project ${projectId}`);
  
  try {
    // Get project details
    const project = await getVideoProjectById(projectId);
    if (!project) {
      throw new Error(`Project ${projectId} not found`);
    }
    
    // Update job status
    const job = await getProcessingJobByProjectId(projectId);
    if (!job) {
      throw new Error(`Processing job not found for project ${projectId}`);
    }
    
    await updateProcessingJob(job.id, {
      status: "processing",
      startedAt: new Date()
    });
    
    // Step 1: Generate script (20% progress)
    await updateProgress(projectId, "generating_script", 10, "Generating video script...");
    const script = await generateVideoScript(
      project.topic,
      project.duration,
      project.contentStyle
    );
    
    await updateVideoProject(projectId, {
      title: script.title,
      scriptContent: script.fullText,
      status: "generating_script",
      progress: 20
    });
    
    // Step 2: Generate scene descriptions (30% progress)
    await updateProgress(projectId, "generating_script", 25, "Creating scene descriptions...");
    const sceneDescriptions = await generateSceneDescriptions(script.sections);
    
    // Step 3: Generate audio (50% progress)
    await updateProgress(projectId, "generating_audio", 30, "Generating voice-over...");
    const audioResult = await generateAudioFromText(script.fullText);
    
    await updateVideoProject(projectId, {
      audioFileKey: audioResult.audioFileKey,
      audioUrl: audioResult.audioUrl,
      videoDurationActual: audioResult.duration,
      status: "generating_audio",
      progress: 50
    });
    
    // Step 4: Generate visuals for each scene (70% progress)
    await updateProgress(projectId, "generating_visuals", 55, "Creating visual assets...");
    
    const scenes = [];
    let currentTime = 0;
    const sceneDuration = Math.floor(audioResult.duration / script.sections.length);
    
    for (let i = 0; i < script.sections.length; i++) {
      const section = script.sections[i];
      const sceneDesc = sceneDescriptions[i];
      
      if (!section || !sceneDesc) continue;
      
      // Generate visual for this scene
      const visual = await generateSceneVisual(
        sceneDesc.description,
        sceneDesc.visualType
      );
      
      // Create scene in database
      const scene = await createVideoScene({
        projectId,
        sceneNumber: i + 1,
        scriptText: section.text,
        duration: sceneDuration,
        visualType: visual.type,
        visualData: JSON.stringify(visual.data),
        imageUrl: visual.url || null,
        audioStartTime: currentTime * 1000,
        audioEndTime: (currentTime + sceneDuration) * 1000
      });
      
      scenes.push({ scene, visual });
      currentTime += sceneDuration;
      
      // Update progress
      const sceneProgress = 55 + ((i + 1) / script.sections.length) * 15;
      await updateProgress(projectId, "generating_visuals", Math.round(sceneProgress), 
        `Creating visual ${i + 1}/${script.sections.length}...`);
    }
    
    await updateVideoProject(projectId, {
      status: "generating_visuals",
      progress: 70
    });
    
    // Step 5: Generate thumbnail (75% progress)
    await updateProgress(projectId, "generating_visuals", 75, "Creating thumbnail...");
    const thumbnail = await generateVideoThumbnail(script.title, project.topic);
    
    await updateVideoProject(projectId, {
      thumbnailUrl: thumbnail.url
    });
    
    // Step 6: Compose final video (90% progress)
    await updateProgress(projectId, "rendering", 80, "Rendering final video...");
    const videoResult = await composeVideo(audioResult.audioUrl, scenes, projectId);
    
    await updateVideoProject(projectId, {
      videoFileKey: videoResult.videoFileKey,
      videoUrl: videoResult.videoUrl,
      fileSize: videoResult.fileSize,
      status: "rendering",
      progress: 95
    });
    
    // Step 7: Complete (100% progress)
    await updateProgress(projectId, "completed", 100, "Video generation completed!");
    
    await updateVideoProject(projectId, {
      status: "completed",
      progress: 100,
      completedAt: new Date()
    });
    
    await updateProcessingJob(job.id, {
      status: "completed",
      completedAt: new Date(),
      currentStep: "completed"
    });
    
    // Notify owner
    await notifyOwner({
      title: "Video Generated Successfully",
      content: `Video "${script.title}" has been generated successfully. Duration: ${Math.floor(videoResult.duration / 60)} minutes.`
    });
    
    console.log(`[VideoProcessor] Successfully completed project ${projectId}`);
    
  } catch (error) {
    console.error(`[VideoProcessor] Error processing project ${projectId}:`, error);
    
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    
    // Update project and job with error
    await updateVideoProject(projectId, {
      status: "failed",
      errorMessage
    });
    
    const job = await getProcessingJobByProjectId(projectId);
    if (job) {
      await updateProcessingJob(job.id, {
        status: "failed",
        errorMessage,
        attempts: job.attempts + 1
      });
    }
    
    // Notify owner of failure
    await notifyOwner({
      title: "Video Generation Failed",
      content: `Failed to generate video for project ${projectId}: ${errorMessage}`
    });
    
    throw error;
  }
}

/**
 * Update processing progress
 */
async function updateProgress(
  projectId: number,
  status: string,
  progress: number,
  currentStep: string
): Promise<void> {
  await updateVideoProject(projectId, {
    status: status as any,
    progress
  });
  
  const job = await getProcessingJobByProjectId(projectId);
  if (job) {
    await updateProcessingJob(job.id, {
      currentStep
    });
  }
  
  console.log(`[VideoProcessor] Project ${projectId}: ${progress}% - ${currentStep}`);
}

/**
 * Background worker that processes pending jobs
 * Should be called periodically (e.g., every 30 seconds)
 */
export async function processNextJob(): Promise<boolean> {
  const pendingJobs = await getPendingJobs();
  
  if (pendingJobs.length === 0) {
    return false;
  }
  
  // Get the highest priority job
  const job = pendingJobs[0];
  if (!job) return false;
  
  console.log(`[VideoProcessor] Processing job ${job.id} for project ${job.projectId}`);
  
  try {
    await processVideoProject(job.projectId);
    return true;
  } catch (error) {
    console.error(`[VideoProcessor] Job ${job.id} failed:`, error);
    return false;
  }
}

/**
 * Start background worker loop
 * Processes jobs every 30 seconds
 */
export function startBackgroundWorker(): void {
  console.log("[VideoProcessor] Starting background worker...");
  
  // Process immediately
  processNextJob().catch(err => {
    console.error("[VideoProcessor] Worker error:", err);
  });
  
  // Then process every 30 seconds
  setInterval(() => {
    processNextJob().catch(err => {
      console.error("[VideoProcessor] Worker error:", err);
    });
  }, 30000); // 30 seconds
}
