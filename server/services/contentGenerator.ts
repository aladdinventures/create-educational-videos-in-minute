// Saeed Alaediny @ 2025
import { invokeLLM } from "../_core/llm";

export interface ScriptSection {
  type: "intro" | "main" | "conclusion";
  text: string;
  duration: number; // estimated seconds
  keyPoints: string[];
}

export interface GeneratedScript {
  title: string;
  sections: ScriptSection[];
  totalDuration: number;
  fullText: string;
}

/**
 * Generate a complete video script based on topic and duration
 */
export async function generateVideoScript(
  topic: string,
  targetDuration: number, // in seconds
  contentStyle: string = "educational"
): Promise<GeneratedScript> {
  
  const durationMinutes = Math.floor(targetDuration / 60);
  const wordsPerMinute = 150; // Average speaking rate
  const targetWords = durationMinutes * wordsPerMinute;
  
  const systemPrompt = `You are an expert content creator specializing in educational video scripts. 
Your scripts are engaging, well-structured, and optimized for visual presentation with 2D animations.

Style: ${contentStyle}
Target Duration: ${durationMinutes} minutes
Target Word Count: ~${targetWords} words

Create a script that:
1. Has a compelling hook in the first 10 seconds
2. Is divided into clear sections with smooth transitions
3. Uses simple, conversational language
4. Includes specific examples and analogies
5. Has natural pauses for visual elements
6. Ends with a memorable conclusion

Format your response as JSON with this structure:
{
  "title": "Engaging video title",
  "sections": [
    {
      "type": "intro",
      "text": "Full script text for this section",
      "duration": 30,
      "keyPoints": ["point 1", "point 2"]
    },
    {
      "type": "main",
      "text": "Full script text for main content",
      "duration": 240,
      "keyPoints": ["point 1", "point 2", "point 3"]
    },
    {
      "type": "conclusion",
      "text": "Full script text for conclusion",
      "duration": 30,
      "keyPoints": ["summary point"]
    }
  ]
}`;

  const userPrompt = `Create a ${durationMinutes}-minute video script about: "${topic}"

Make it engaging, informative, and suitable for 2D animation visualization.`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: systemPrompt + "\n\nIMPORTANT: Return ONLY valid JSON, no other text." },
        { role: "user", content: userPrompt }
      ]
    });

    if (!response.choices || response.choices.length === 0) {
      console.error("[ContentGenerator] LLM response:", JSON.stringify(response, null, 2));
      throw new Error("No choices returned from LLM");
    }
    
    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      console.error("[ContentGenerator] Invalid content:", content);
      throw new Error("No content generated from LLM");
    }

    // Extract JSON from response (in case there's extra text)
    let jsonContent = content.trim();
    const jsonMatch = jsonContent.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonContent = jsonMatch[0];
    }

    const parsed = JSON.parse(jsonContent) as { title: string; sections: ScriptSection[] };
    
    // Calculate total duration and create full text
    const totalDuration = parsed.sections.reduce((sum, s) => sum + s.duration, 0);
    const fullText = parsed.sections.map(s => s.text).join("\n\n");
    
    return {
      title: parsed.title,
      sections: parsed.sections,
      totalDuration,
      fullText
    };
    
  } catch (error) {
    console.error("[ContentGenerator] Error generating script:", error);
    throw new Error(`Failed to generate script: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Generate visual scene descriptions for each section
 */
export async function generateSceneDescriptions(
  scriptSections: ScriptSection[]
): Promise<Array<{ sceneNumber: number; description: string; visualType: string }>> {
  
  const systemPrompt = `You are a visual director for educational videos. 
For each script section, create a simple, clear visual description that can be represented with:
- Simple 2D icons and illustrations
- Text overlays with key points
- Basic animations (fade, slide, zoom)
- Solid color backgrounds

Keep descriptions simple and achievable with basic 2D graphics.`;

  const userPrompt = `Create visual scene descriptions for these script sections:

${scriptSections.map((s, i) => `Section ${i + 1} (${s.type}): ${s.text.substring(0, 200)}...`).join('\n\n')}

Return JSON object with this exact format:
{
  "scenes": [
    {
      "sceneNumber": 1,
      "description": "Simple visual description",
      "visualType": "icon"
    },
    {
      "sceneNumber": 2,
      "description": "Another visual description",
      "visualType": "text"
    }
  ]
}

visualType must be one of: "icon", "text", or "illustration"`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: systemPrompt + "\n\nIMPORTANT: Return ONLY valid JSON, no other text." },
        { role: "user", content: userPrompt }
      ]
    });

    if (!response.choices || response.choices.length === 0) {
      console.error("[ContentGenerator] LLM response for scenes:", JSON.stringify(response, null, 2));
      throw new Error("No choices returned from LLM for scene descriptions");
    }
    
    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      console.error("[ContentGenerator] Invalid scene content:", content);
      throw new Error("No scene descriptions generated");
    }

    // Extract JSON from response
    let jsonContent = content.trim();
    
    // Remove markdown code blocks if present
    jsonContent = jsonContent.replace(/```json\s*/g, '').replace(/```\s*/g, '');
    
    // Try to find JSON object or array
    const jsonMatch = jsonContent.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (jsonMatch) {
      jsonContent = jsonMatch[0];
    }
    
    console.log("[ContentGenerator] Parsing JSON:", jsonContent.substring(0, 500));

    const parsed = JSON.parse(jsonContent);
    
    // Handle both formats: { scenes: [...] } or direct array [...]
    if (Array.isArray(parsed)) {
      return parsed as Array<{ sceneNumber: number; description: string; visualType: string }>;
    } else if (parsed.scenes && Array.isArray(parsed.scenes)) {
      return parsed.scenes as Array<{ sceneNumber: number; description: string; visualType: string }>;
    } else {
      throw new Error("Invalid JSON format: expected array or object with 'scenes' property");
    }
    
  } catch (error) {
    console.error("[ContentGenerator] Error generating scene descriptions:", error);
    throw new Error(`Failed to generate scene descriptions: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export interface SceneTimeline {
  sceneNumber: number;
  scriptText: string;
  startTime: number; // seconds
  endTime: number;   // seconds
  duration: number;  // seconds
  visualType: "text" | "icon" | "illustration";
  description: string;
}

/**
 * Generate scene timeline with timing information
 * Divides script into 5-8 scenes with accurate timing based on audio duration
 */
export async function generateSceneDescriptionsWithTiming(
  script: string,
  audioDuration: number
): Promise<SceneTimeline[]> {
  const prompt = `Given the following educational video script and total audio duration, 
divide it into 5-8 scenes with timing information.

Script:
${script}

Total Audio Duration: ${audioDuration} seconds

For each scene, provide:
1. Scene number (starting from 1)
2. Script text (the exact portion of the script for this scene)
3. Start time (in seconds, starting from 0)
4. End time (in seconds)
5. Duration (end time - start time)
6. Visual type (choose from: "text", "icon", "illustration")
7. Visual description (what should be shown in this scene)

IMPORTANT:
- Divide the script evenly based on natural sentence breaks
- Ensure total duration matches the audio duration
- Each scene should be 5-12 seconds long
- Choose visual types that match the content

Return ONLY valid JSON with this exact structure:
{
  "scenes": [
    {
      "sceneNumber": 1,
      "scriptText": "...",
      "startTime": 0,
      "endTime": 8.5,
      "duration": 8.5,
      "visualType": "illustration",
      "description": "..."
    }
  ]
}`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: "You are an expert video editor. Return only valid JSON, no markdown formatting." },
        { role: "user", content: prompt }
      ]
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No content returned from LLM");
    }

    console.log("[ContentGenerator] LLM response for scene timeline:", typeof content === 'string' ? content.substring(0, 200) : JSON.stringify(content).substring(0, 200));

    // Parse JSON (with same cleanup as generateSceneDescriptions)
    let jsonContent = typeof content === 'string' ? content.trim() : JSON.stringify(content);
    
    // Remove markdown code blocks
    jsonContent = jsonContent.replace(/```json\s*/g, '').replace(/```\s*/g, '');
    
    // Try to extract JSON
    const jsonMatch = jsonContent.match(/\{[\s\S]*\}/) || jsonContent.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error("No JSON found in LLM response");
    }
    
    const parsed = JSON.parse(jsonMatch[0]);
    
    // Handle both formats
    const scenes = Array.isArray(parsed) ? parsed : (parsed.scenes || []);
    
    if (!scenes || scenes.length === 0) {
      throw new Error("No scenes found in parsed JSON");
    }

    console.log(`[ContentGenerator] Generated ${scenes.length} scenes with timing`);
    return scenes;
    
  } catch (error) {
    console.error("[ContentGenerator] Error generating scene timeline:", error);
    
    // Fallback: split script by sentences
    return fallbackSceneGeneration(script, audioDuration);
  }
}

/**
 * Fallback scene generation when LLM fails
 * Splits script into scenes based on sentences
 */
function fallbackSceneGeneration(script: string, totalDuration: number): SceneTimeline[] {
  console.log("[ContentGenerator] Using fallback scene generation");
  
  const sentences = script.match(/[^.!?]+[.!?]+/g) || [script];
  const targetSceneCount = Math.min(8, Math.max(5, sentences.length));
  const sentencesPerScene = Math.ceil(sentences.length / targetSceneCount);
  
  const scenes: SceneTimeline[] = [];
  let currentTime = 0;
  
  for (let i = 0; i < targetSceneCount; i++) {
    const start = i * sentencesPerScene;
    const end = Math.min((i + 1) * sentencesPerScene, sentences.length);
    const sceneText = sentences.slice(start, end).join(' ').trim();
    
    if (!sceneText) continue;
    
    const wordCount = sceneText.split(/\s+/).length;
    const duration = Math.max(5, Math.min(12, (wordCount / 150) * 60));
    
    scenes.push({
      sceneNumber: i + 1,
      scriptText: sceneText,
      startTime: currentTime,
      endTime: currentTime + duration,
      duration,
      visualType: i % 3 === 0 ? "illustration" : (i % 3 === 1 ? "icon" : "text"),
      description: `Visual for: ${sceneText.substring(0, 50)}...`
    });
    
    currentTime += duration;
  }
  
  // Adjust timing to match total duration
  if (scenes.length > 0) {
    const totalSceneDuration = scenes[scenes.length - 1]!.endTime;
    const ratio = totalDuration / totalSceneDuration;
    
    scenes.forEach((scene, i) => {
      scene.startTime = scene.startTime * ratio;
      scene.endTime = scene.endTime * ratio;
      scene.duration = scene.endTime - scene.startTime;
    });
  }
  
  return scenes;
}
