// Saeed Alaediny @ 2025
import { exec } from "child_process";
import { promisify } from "util";
import { writeFile, unlink, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { storagePut } from "../storage";
import { nanoid } from "nanoid";
import type { VideoScene } from "../../drizzle/schema";
import type { VisualAsset } from "./visualGenerator";

const execAsync = promisify(exec);

export interface VideoCompositionResult {
  videoUrl: string;
  videoFileKey: string;
  duration: number;
  fileSize: number;
}

/**
 * Compose final video from audio and visual assets using FFmpeg
 * This is a simplified version for MVP - creates a slideshow-style video
 */
export async function composeVideo(
  audioUrl: string,
  scenes: Array<{ scene: VideoScene; visual: VisualAsset }>,
  projectId: number
): Promise<VideoCompositionResult> {
  
  const tempDir = `/tmp/video-${projectId}-${nanoid()}`;
  
  try {
    // Create temp directory
    if (!existsSync(tempDir)) {
      await mkdir(tempDir, { recursive: true });
    }
    
    // Download audio file
    const audioPath = path.join(tempDir, "audio.mp3");
    const audioResponse = await fetch(audioUrl);
    const audioBuffer = Buffer.from(await audioResponse.arrayBuffer());
    await writeFile(audioPath, audioBuffer);
    
    // For MVP: Create a simple video with static images/text
    // Each scene gets equal time based on audio duration
    const audioDuration = await getAudioDuration(audioPath);
    const sceneDuration = audioDuration / scenes.length;
    
    // Generate images for each scene
    const imagePaths: string[] = [];
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      if (!scene) continue;
      
      const imagePath = path.join(tempDir, `scene-${i}.png`);
      
      if (scene.visual.type === "text") {
        // Create text image using ImageMagick or canvas
        await createTextImage(
          scene.visual.data.text || scene.scene.scriptText,
          imagePath,
          scene.visual.data.backgroundColor || "#FDB022",
          scene.visual.data.color || "#FFFFFF"
        );
      } else if (scene.visual.url) {
        // Download existing image
        const imageResponse = await fetch(scene.visual.url);
        const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
        await writeFile(imagePath, imageBuffer);
      }
      
      imagePaths.push(imagePath);
    }
    
    // Create video using FFmpeg
    const outputPath = path.join(tempDir, "output.mp4");
    await createVideoFromImages(imagePaths, audioPath, outputPath, sceneDuration);
    
    // Upload to S3
    const videoBuffer = await import("fs/promises").then(fs => fs.readFile(outputPath));
    const fileKey = `videos/${projectId}-${nanoid()}.mp4`;
    const { url: videoUrl } = await storagePut(fileKey, videoBuffer, "video/mp4");
    
    // Get file size
    const stats = await import("fs/promises").then(fs => fs.stat(outputPath));
    const fileSize = stats.size;
    
    // Cleanup temp files
    await cleanupTempDir(tempDir);
    
    return {
      videoUrl,
      videoFileKey: fileKey,
      duration: Math.round(audioDuration),
      fileSize
    };
    
  } catch (error) {
    console.error("[VideoComposer] Error composing video:", error);
    // Cleanup on error
    await cleanupTempDir(tempDir).catch(() => {});
    throw new Error(`Failed to compose video: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Get audio duration using FFprobe
 */
async function getAudioDuration(audioPath: string): Promise<number> {
  try {
    const { stdout } = await execAsync(
      `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${audioPath}"`
    );
    return parseFloat(stdout.trim());
  } catch (error) {
    console.error("[VideoComposer] Error getting audio duration:", error);
    // Fallback to estimated duration
    return 300; // 5 minutes default
  }
}

/**
 * Create a text image using ImageMagick
 */
async function createTextImage(
  text: string,
  outputPath: string,
  backgroundColor: string,
  textColor: string
): Promise<void> {
  
  // Truncate text if too long
  const displayText = text.length > 200 ? text.substring(0, 197) + "..." : text;
  
  // Escape special characters for shell
  const escapedText = displayText.replace(/"/g, '\\"').replace(/'/g, "\\'");
  
  try {
    // Use ImageMagick to create text image
    await execAsync(
      `convert -size 1920x1080 xc:"${backgroundColor}" ` +
      `-gravity center -pointsize 60 -fill "${textColor}" ` +
      `-font Arial-Bold -annotate +0+0 "${escapedText}" ` +
      `"${outputPath}"`
    );
  } catch (error) {
    console.error("[VideoComposer] ImageMagick not available, using fallback");
    // Fallback: Create a simple colored rectangle (requires FFmpeg only)
    await execAsync(
      `ffmpeg -f lavfi -i color=c=${backgroundColor}:s=1920x1080:d=1 -frames:v 1 "${outputPath}"`
    );
  }
}

/**
 * Create video from images and audio using FFmpeg
 */
async function createVideoFromImages(
  imagePaths: string[],
  audioPath: string,
  outputPath: string,
  sceneDuration: number
): Promise<void> {
  
  // Create concat file for FFmpeg
  const concatFilePath = path.join(path.dirname(outputPath), "concat.txt");
  const concatContent = imagePaths
    .map(imgPath => `file '${imgPath}'\nduration ${sceneDuration}`)
    .join("\n");
  
  await writeFile(concatFilePath, concatContent);
  
  // Run FFmpeg to create video
  const ffmpegCommand = 
    `ffmpeg -f concat -safe 0 -i "${concatFilePath}" ` +
    `-i "${audioPath}" ` +
    `-c:v libx264 -pix_fmt yuv420p -preset fast ` +
    `-c:a aac -b:a 128k -shortest ` +
    `-y "${outputPath}"`;
  
  try {
    await execAsync(ffmpegCommand);
  } catch (error) {
    console.error("[VideoComposer] FFmpeg error:", error);
    throw new Error("FFmpeg failed to create video");
  }
}

/**
 * Compose simple video from audio and single thumbnail (MVP version)
 * Creates a video with static thumbnail image and audio overlay
 */
export async function composeSimpleVideo(
  audioUrl: string,
  thumbnailUrl: string,
  projectId: number
): Promise<VideoCompositionResult> {
  
  const tempDir = `/tmp/video-simple-${projectId}-${nanoid()}`;
  
  try {
    // Create temp directory
    if (!existsSync(tempDir)) {
      await mkdir(tempDir, { recursive: true });
    }
    
    console.log("[VideoComposer] Downloading audio from:", audioUrl);
    
    // Download audio file
    const audioPath = path.join(tempDir, "audio.mp3");
    const audioResponse = await fetch(audioUrl);
    if (!audioResponse.ok) {
      throw new Error(`Failed to download audio: ${audioResponse.statusText}`);
    }
    const audioBuffer = Buffer.from(await audioResponse.arrayBuffer());
    await writeFile(audioPath, audioBuffer);
    
    console.log("[VideoComposer] Downloading thumbnail from:", thumbnailUrl);
    
    // Download thumbnail image
    const imagePath = path.join(tempDir, "thumbnail.png");
    const imageResponse = await fetch(thumbnailUrl);
    if (!imageResponse.ok) {
      throw new Error(`Failed to download thumbnail: ${imageResponse.statusText}`);
    }
    const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
    await writeFile(imagePath, imageBuffer);
    
    // Get audio duration
    const audioDuration = await getAudioDuration(audioPath);
    console.log("[VideoComposer] Audio duration:", audioDuration, "seconds");
    
    // Create video using FFmpeg: static image + audio
    const outputPath = path.join(tempDir, "output.mp4");
    
    console.log("[VideoComposer] Creating video with FFmpeg...");
    
    const ffmpegCommand = 
      `ffmpeg -loop 1 -i "${imagePath}" ` +
      `-i "${audioPath}" ` +
      `-c:v libx264 -tune stillimage -pix_fmt yuv420p ` +
      `-c:a aac -b:a 128k ` +
      `-shortest -preset fast ` +
      `-y "${outputPath}"`;
    
    await execAsync(ffmpegCommand);
    
    console.log("[VideoComposer] Video created successfully");
    
    // Upload to S3
    const videoBuffer = await import("fs/promises").then(fs => fs.readFile(outputPath));
    const fileKey = `videos/${projectId}-${nanoid()}.mp4`;
    
    console.log("[VideoComposer] Uploading to S3...");
    
    const { url: videoUrl } = await storagePut(fileKey, videoBuffer, "video/mp4");
    
    console.log("[VideoComposer] Video uploaded:", videoUrl);
    
    // Get file size
    const stats = await import("fs/promises").then(fs => fs.stat(outputPath));
    const fileSize = stats.size;
    
    // Cleanup temp files
    await cleanupTempDir(tempDir);
    
    return {
      videoUrl,
      videoFileKey: fileKey,
      duration: Math.round(audioDuration),
      fileSize
    };
    
  } catch (error) {
    console.error("[VideoComposer] Error composing simple video:", error);
    // Cleanup on error
    await cleanupTempDir(tempDir).catch(() => {});
    throw new Error(`Failed to compose video: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Cleanup temporary directory
 */
async function cleanupTempDir(dirPath: string): Promise<void> {
  try {
    const { stdout } = await execAsync(`rm -rf "${dirPath}"`);
  } catch (error) {
    console.error("[VideoComposer] Error cleaning up temp dir:", error);
  }
}

/**
 * Compose video with multiple scenes (slideshow)
 * Each scene has its own image with fade transitions
 */
export async function composeSceneBasedVideo(
  audioUrl: string,
  scenes: Array<{ scene: VideoScene; visual: VisualAsset }>,
  projectId: number
): Promise<VideoCompositionResult> {
  const tempDir = `/tmp/video-${projectId}-${nanoid()}`;
  
  try {
    await mkdir(tempDir, { recursive: true });
    
    console.log(`[VideoComposer] Creating scene-based video with ${scenes.length} scenes`);
    
    // Download audio
    const audioPath = path.join(tempDir, "audio.mp3");
    const audioResponse = await fetch(audioUrl);
    if (!audioResponse.ok) {
      throw new Error(`Failed to download audio: ${audioResponse.statusText}`);
    }
    await writeFile(audioPath, Buffer.from(await audioResponse.arrayBuffer()));
    
    // Download/create images for each scene
    const imagePaths: string[] = [];
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i]!;
      const imagePath = path.join(tempDir, `scene-${i}.png`);
      
      if (scene.visual.type === "text") {
        // Create text image using ImageMagick
        await createTextImage(
          scene.visual.data.text || scene.scene.scriptText,
          imagePath,
          scene.visual.data.backgroundColor || "#FDB022",
          scene.visual.data.color || "#FFFFFF"
        );
      } else if (scene.visual.url) {
        // Download existing image
        const imageResponse = await fetch(scene.visual.url);
        if (!imageResponse.ok) {
          console.warn(`[VideoComposer] Failed to download image for scene ${i}, creating text fallback`);
          await createTextImage(
            scene.scene.scriptText,
            imagePath,
            "#FDB022",
            "#FFFFFF"
          );
        } else {
          await writeFile(imagePath, Buffer.from(await imageResponse.arrayBuffer()));
        }
      } else {
        // Fallback: create text image
        await createTextImage(
          scene.scene.scriptText,
          imagePath,
          "#FDB022",
          "#FFFFFF"
        );
      }
      
      imagePaths.push(imagePath);
    }
    
    // Build FFmpeg filter complex for slideshow with fade transitions
    let filterComplex = "";
    let inputs = "";
    
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i]!;
      const duration = scene.scene.duration / 1000; // convert ms to seconds
      
      inputs += `-loop 1 -t ${duration} -i "${imagePaths[i]}" `;
      
      // Scale and pad to 1920x1080, add fade transitions
      filterComplex += `[${i}:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,setsar=1`;
      
      // Add fade in at the start
      filterComplex += `,fade=t=in:st=0:d=0.5`;
      
      // Add fade out at the end (except for last scene)
      if (i < scenes.length - 1) {
        filterComplex += `,fade=t=out:st=${duration - 0.5}:d=0.5`;
      }
      
      filterComplex += `[v${i}];`;
    }
    
    // Concat all scenes
    filterComplex += scenes.map((_, i) => `[v${i}]`).join('') + 
      `concat=n=${scenes.length}:v=1:a=0[outv]`;
    
    const outputPath = path.join(tempDir, "output.mp4");
    
    console.log("[VideoComposer] Building slideshow with FFmpeg...");
    
    const ffmpegCommand = 
      `ffmpeg ${inputs} -i "${audioPath}" ` +
      `-filter_complex "${filterComplex}" ` +
      `-map "[outv]" -map ${scenes.length}:a ` +
      `-c:v libx264 -preset fast -crf 23 ` +
      `-c:a aac -b:a 192k ` +
      `-pix_fmt yuv420p ` +
      `-shortest ` +
      `-y "${outputPath}"`;
    
    console.log("[VideoComposer] FFmpeg command:", ffmpegCommand.substring(0, 200) + "...");
    
    await execAsync(ffmpegCommand);
    
    console.log("[VideoComposer] Slideshow video created successfully");
    
    // Upload to S3
    const videoBuffer = await import("fs/promises").then(fs => fs.readFile(outputPath));
    const fileKey = `videos/${projectId}-${nanoid()}.mp4`;
    
    console.log("[VideoComposer] Uploading to S3...");
    
    const { url: videoUrl } = await storagePut(fileKey, videoBuffer, "video/mp4");
    
    console.log("[VideoComposer] Video uploaded:", videoUrl);
    
    // Get file size and duration
    const stats = await import("fs/promises").then(fs => fs.stat(outputPath));
    const totalDuration = scenes.reduce((sum, s) => sum + (s.scene.duration / 1000), 0);
    
    // Cleanup
    await cleanupTempDir(tempDir);
    
    return {
      videoUrl,
      videoFileKey: fileKey,
      duration: Math.round(totalDuration),
      fileSize: stats.size
    };
    
  } catch (error) {
    console.error("[VideoComposer] Error composing scene-based video:", error);
    await cleanupTempDir(tempDir).catch(() => {});
    throw new Error(`Failed to compose scene-based video: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}


/**
 * Compose video with Ken Burns effect (zoom + pan)
 * More dynamic than simple slideshow
 */
export async function composeKenBurnsVideo(
  audioUrl: string,
  scenes: Array<{ scene: VideoScene; visual: VisualAsset }>,
  projectId: number
): Promise<VideoCompositionResult> {
  const tempDir = `/tmp/video-kb-${projectId}-${nanoid()}`;
  
  try {
    await mkdir(tempDir, { recursive: true });
    
    console.log(`[KenBurns] Creating Ken Burns video with ${scenes.length} scenes`);
    
    // Download audio
    const audioPath = path.join(tempDir, "audio.mp3");
    const audioResponse = await fetch(audioUrl);
    if (!audioResponse.ok) {
      throw new Error(`Failed to download audio: ${audioResponse.statusText}`);
    }
    await writeFile(audioPath, Buffer.from(await audioResponse.arrayBuffer()));
    
    const audioDuration = await getAudioDuration(audioPath);
    
    // Download/create images for each scene
    const imagePaths: string[] = [];
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i]!;
      const imagePath = path.join(tempDir, `scene-${i}.png`);
      
      if (scene.visual.type === "text") {
        await createTextImage(
          scene.visual.data.text || scene.scene.scriptText,
          imagePath,
          scene.visual.data.backgroundColor || "#FDB022",
          scene.visual.data.color || "#FFFFFF"
        );
      } else if (scene.visual.url) {
        const imageResponse = await fetch(scene.visual.url);
        if (!imageResponse.ok) {
          console.warn(`[KenBurns] Failed to download image for scene ${i}, creating text fallback`);
          await createTextImage(scene.scene.scriptText, imagePath, "#FDB022", "#FFFFFF");
        } else {
          await writeFile(imagePath, Buffer.from(await imageResponse.arrayBuffer()));
        }
      } else {
        await createTextImage(scene.scene.scriptText, imagePath, "#FDB022", "#FFFFFF");
      }
      
      imagePaths.push(imagePath);
    }
    
    // Process each scene with Ken Burns effect
    const processedVideos: string[] = [];
    
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i]!;
      const duration = scene.scene.duration / 1000; // ms to seconds
      const fps = 30;
      const frames = Math.ceil(duration * fps);
      
      // Alternate zoom direction for variety
      const zoomIn = i % 2 === 0;
      const zoomStart = zoomIn ? 1.0 : 1.3;
      const zoomEnd = zoomIn ? 1.3 : 1.0;
      
      // Alternate pan direction
      const panRight = i % 2 === 0;
      
      const outputVideo = path.join(tempDir, `processed-${i}.mp4`);
      
      // Ken Burns filter: zoom + pan
      const kbFilter = `scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,zoompan=z='min(zoom+0.001,${zoomEnd})':d=${frames}:x='if(gte(zoom,1.3),x,x+1)':y='ih/2-(ih/zoom/2)':s=1920x1080:fps=${fps}`;
      
      const ffmpegCmd = 
        `ffmpeg -loop 1 -i "${imagePaths[i]}" ` +
        `-vf "${kbFilter}" ` +
        `-t ${duration} ` +
        `-c:v libx264 -preset fast -crf 23 ` +
        `-pix_fmt yuv420p ` +
        `-an ` +
        `-y "${outputVideo}"`;
      
      console.log(`[KenBurns] Processing scene ${i} with Ken Burns effect...`);
      await execAsync(ffmpegCmd);
      processedVideos.push(outputVideo);
    }
    
    // Create concat file
    const concatFile = path.join(tempDir, "concat.txt");
    const concatContent = processedVideos.map(v => `file '${path.basename(v)}'`).join("\n");
    await writeFile(concatFile, concatContent);
    
    // Concatenate all scenes
    const videoNoAudio = path.join(tempDir, "video-no-audio.mp4");
    await execAsync(
      `ffmpeg -f concat -safe 0 -i "${concatFile}" ` +
      `-c copy ` +
      `-y "${videoNoAudio}"`
    );
    
    // Add audio overlay
    const outputPath = path.join(tempDir, "output.mp4");
    await execAsync(
      `ffmpeg -i "${videoNoAudio}" -i "${audioPath}" ` +
      `-c:v copy -c:a aac -b:a 192k ` +
      `-shortest ` +
      `-y "${outputPath}"`
    );
    
    console.log("[KenBurns] Ken Burns video created successfully");
    
    // Upload to S3
    const videoBuffer = await import("fs/promises").then(fs => fs.readFile(outputPath));
    const fileKey = `videos/kb-${projectId}-${nanoid()}.mp4`;
    
    const { url: videoUrl } = await storagePut(fileKey, videoBuffer, "video/mp4");
    
    console.log("[KenBurns] Video uploaded:", videoUrl);
    
    // Get file size
    const stats = await import("fs/promises").then(fs => fs.stat(outputPath));
    
    // Cleanup
    await cleanupTempDir(tempDir);
    
    return {
      videoUrl,
      videoFileKey: fileKey,
      duration: Math.round(audioDuration),
      fileSize: stats.size
    };
    
  } catch (error) {
    console.error("[KenBurns] Error composing Ken Burns video:", error);
    await cleanupTempDir(tempDir).catch(() => {});
    throw new Error(`Failed to compose Ken Burns video: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}


/**
 * Compose video using Remotion (React-based motion graphics)
 * Provides highest quality with complex animations
 */
export async function composeRemotionVideo(
  audioUrl: string,
  scenesWithVisuals: Array<{ scene: any; visual: VisualAsset }>,
  projectId: number
): Promise<VideoCompositionResult> {
  console.log("[RemotionComposer] Starting Remotion video composition...");
  
  // Get __dirname equivalent in ES modules
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  
  const { renderMedia, selectComposition } = await import("@remotion/renderer");
  const { bundle } = await import("@remotion/bundler");
  const fs = await import("fs/promises");
  const os = await import("os");

  try {
    console.log(`[RemotionComposer] Starting Remotion video composition for project ${projectId}`);

    // Create temporary directory
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), `remotion-${projectId}-`));
    console.log(`[RemotionComposer] Temp directory: ${tempDir}`);

    // Download audio to get duration
    const audioPath = path.join(tempDir, "audio.mp3");
    const audioResponse = await fetch(audioUrl);
    if (!audioResponse.ok) {
      throw new Error(`Failed to download audio: ${audioResponse.statusText}`);
    }
    await writeFile(audioPath, Buffer.from(await audioResponse.arrayBuffer()));
    
    const audioDuration = await getAudioDuration(audioPath);
    console.log(`[RemotionComposer] Audio duration: ${audioDuration}s`);

    // Prepare scenes data for Remotion
    const scenes = scenesWithVisuals.map((item) => ({
      sceneNumber: item.scene.sceneNumber,
      scriptText: item.scene.scriptText || "",
      duration: item.scene.duration || 5000,
      startTime: item.scene.audioStartTime || 0,
      imageUrl: item.visual.url || "",
      visualType: item.visual.type,
    }));

    // Calculate total duration in frames (30fps)
    const fps = 30;
    const durationInFrames = Math.ceil(audioDuration * fps);

    // Bundle Remotion project
    console.log("[RemotionComposer] Bundling Remotion project...");
    const bundleLocation = await bundle({
      entryPoint: path.join(__dirname, "../remotion/index.tsx"),
      webpackOverride: (config: any) => config,
    });

    console.log(`[RemotionComposer] Bundle created at: ${bundleLocation}`);

    // Select composition
    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: "VideoComposition",
      inputProps: {
        scenes,
        audioUrl,
      },
    });

    // Override composition duration
    const finalComposition = {
      ...composition,
      durationInFrames,
      fps,
    };

    // Output path
    const outputPath = path.join(tempDir, `remotion-video-${projectId}.mp4`);

    // Render video
    console.log("[RemotionComposer] Rendering video with Remotion...");
    await renderMedia({
      composition: finalComposition,
      serveUrl: bundleLocation,
      codec: "h264",
      outputLocation: outputPath,
      inputProps: {
        scenes,
        audioUrl,
      },
      chromiumOptions: {
        headless: true,
      },
      onProgress: ({ progress }) => {
        if (Math.round(progress * 100) % 10 === 0) {
          console.log(`[RemotionComposer] Rendering progress: ${Math.round(progress * 100)}%`);
        }
      },
    });

    console.log(`[RemotionComposer] Video rendered successfully: ${outputPath}`);

    // Get file size
    const stats = await fs.stat(outputPath);
    const fileSize = stats.size;

    // Upload to S3
    console.log("[RemotionComposer] Uploading to S3...");
    const videoBuffer = await fs.readFile(outputPath);
    const fileKey = `videos/remotion-${projectId}-${nanoid()}.mp4`;
    const { url: videoUrl } = await storagePut(fileKey, videoBuffer, "video/mp4");

    console.log(`[RemotionComposer] Video uploaded: ${videoUrl}`);

    // Cleanup
    await cleanupTempDir(tempDir);
    console.log("[RemotionComposer] Cleanup completed");

    return {
      videoUrl,
      videoFileKey: fileKey,
      duration: Math.round(audioDuration),
      fileSize,
    };
  } catch (error) {
    console.error("[RemotionComposer] Error:", error);
    throw new Error(`Remotion composition failed: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}
