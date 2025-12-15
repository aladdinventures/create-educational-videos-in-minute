// Saeed Alaediny @ 2025
import { generateImage } from "../_core/imageGeneration";
import { storagePut } from "../storage";
import { nanoid } from "nanoid";

export interface VisualAsset {
  type: "image" | "text" | "icon";
  url?: string;
  fileKey?: string;
  data: {
    text?: string;
    color?: string;
    backgroundColor?: string;
    prompt?: string;
  };
}

/**
 * Generate visual assets for a scene based on description
 */
export async function generateSceneVisual(
  sceneDescription: string,
  visualType: string
): Promise<VisualAsset> {
  
  if (visualType === "text") {
    // For text-only scenes, return configuration
    return {
      type: "text",
      data: {
        text: sceneDescription,
        color: "#FFFFFF",
        backgroundColor: "#FDB022" // Yellow background like EverythingProfessor
      }
    };
  }
  
  if (visualType === "icon") {
    // For icon scenes, generate a simple illustration
    const prompt = `Simple 2D flat icon illustration: ${sceneDescription}. 
    Minimalist style, solid colors, clean lines, no text, centered on yellow background.
    Style: educational, friendly, modern flat design.`;
    
    try {
      const { url: imageUrl } = await generateImage({ prompt });
      
      if (!imageUrl) {
        throw new Error("No image URL returned");
      }
      
      // Download and re-upload to our S3 for persistence
      const response = await fetch(imageUrl);
      const imageBuffer = Buffer.from(await response.arrayBuffer());
      const fileKey = `visuals/${nanoid()}.png`;
      const { url: persistentUrl } = await storagePut(fileKey, imageBuffer, "image/png");
      
      return {
        type: "icon",
        url: persistentUrl,
        fileKey,
        data: {
          prompt,
          backgroundColor: "#FDB022"
        }
      };
    } catch (error) {
      console.error("[VisualGenerator] Error generating icon:", error);
      // Fallback to text
      return {
        type: "text",
        data: {
          text: sceneDescription,
          color: "#FFFFFF",
          backgroundColor: "#FDB022"
        }
      };
    }
  }
  
  if (visualType === "illustration") {
    // For illustration scenes, generate a more detailed image
    const prompt = `2D flat illustration for educational video: ${sceneDescription}. 
    Style: simple, clean, minimalist, like EverythingProfessor YouTube channel.
    Use yellow (#FDB022) as primary color, with simple characters and icons.
    No text in image, suitable for animation overlay.`;
    
    try {
      const { url: imageUrl } = await generateImage({ prompt });
      
      if (!imageUrl) {
        throw new Error("No image URL returned");
      }
      
      const response = await fetch(imageUrl);
      const imageBuffer = Buffer.from(await response.arrayBuffer());
      const fileKey = `visuals/${nanoid()}.png`;
      const { url: persistentUrl } = await storagePut(fileKey, imageBuffer, "image/png");
      
      return {
        type: "image",
        url: persistentUrl,
        fileKey,
        data: {
          prompt,
          backgroundColor: "#FDB022"
        }
      };
    } catch (error) {
      console.error("[VisualGenerator] Error generating illustration:", error);
      // Fallback to text
      return {
        type: "text",
        data: {
          text: sceneDescription,
          color: "#FFFFFF",
          backgroundColor: "#FDB022"
        }
      };
    }
  }
  
  // Default fallback
  return {
    type: "text",
    data: {
      text: sceneDescription,
      color: "#FFFFFF",
      backgroundColor: "#FDB022"
    }
  };
}

/**
 * Generate a thumbnail for the video
 */
export async function generateVideoThumbnail(
  title: string,
  topic: string
): Promise<{ url: string; fileKey: string }> {
  
  const prompt = `YouTube thumbnail for educational video: "${title}".
  Topic: ${topic}
  Style: Bold, eye-catching, similar to EverythingProfessor channel.
  Yellow background (#FDB022), large text, simple icons, professional.
  High contrast, readable from small size.`;
  
  try {
    const { url: imageUrl } = await generateImage({ prompt });
    
    if (!imageUrl) {
      throw new Error("No image URL returned");
    }
    
    const response = await fetch(imageUrl);
    const imageBuffer = Buffer.from(await response.arrayBuffer());
    const fileKey = `thumbnails/${nanoid()}.png`;
    const { url: persistentUrl } = await storagePut(fileKey, imageBuffer, "image/png");
    
    return {
      url: persistentUrl,
      fileKey
    };
  } catch (error) {
    console.error("[VisualGenerator] Error generating thumbnail:", error);
    throw new Error("Failed to generate thumbnail");
  }
}


/**
 * Generate images for multiple scenes
 * Creates a visual asset for each scene in the timeline
 */
export async function generateSceneImages(
  scenes: Array<{ sceneNumber: number; description: string; visualType: string }>
): Promise<Map<number, VisualAsset>> {
  const sceneImages = new Map<number, VisualAsset>();
  
  console.log(`[VisualGenerator] Generating images for ${scenes.length} scenes...`);
  
  for (const scene of scenes) {
    try {
      console.log(`[VisualGenerator] Scene ${scene.sceneNumber}: ${scene.visualType} - ${scene.description.substring(0, 50)}...`);
      
      const visual = await generateSceneVisual(
        scene.description,
        scene.visualType
      );
      
      sceneImages.set(scene.sceneNumber, visual);
      
    } catch (error) {
      console.error(`[VisualGenerator] Error generating scene ${scene.sceneNumber}:`, error);
      
      // Fallback to text visual
      sceneImages.set(scene.sceneNumber, {
        type: "text",
        data: {
          text: scene.description,
          color: "#FFFFFF",
          backgroundColor: "#FDB022"
        }
      });
    }
  }
  
  console.log(`[VisualGenerator] Successfully generated ${sceneImages.size} scene images`);
  return sceneImages;
}
