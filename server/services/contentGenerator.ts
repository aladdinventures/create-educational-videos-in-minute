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
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "video_script",
          strict: true,
          schema: {
            type: "object",
            properties: {
              title: { type: "string" },
              sections: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    type: { type: "string", enum: ["intro", "main", "conclusion"] },
                    text: { type: "string" },
                    duration: { type: "integer" },
                    keyPoints: {
                      type: "array",
                      items: { type: "string" }
                    }
                  },
                  required: ["type", "text", "duration", "keyPoints"],
                  additionalProperties: false
                }
              }
            },
            required: ["title", "sections"],
            additionalProperties: false
          }
        }
      }
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error("No choices returned from LLM");
    }
    
    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new Error("No content generated from LLM");
    }

    const parsed = JSON.parse(content) as { title: string; sections: ScriptSection[] };
    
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

Return JSON array with format:
[
  {
    "sceneNumber": 1,
    "description": "Simple visual description",
    "visualType": "icon" | "text" | "illustration"
  }
]`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "scene_descriptions",
          strict: true,
          schema: {
            type: "object",
            properties: {
              scenes: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    sceneNumber: { type: "integer" },
                    description: { type: "string" },
                    visualType: { type: "string", enum: ["icon", "text", "illustration"] }
                  },
                  required: ["sceneNumber", "description", "visualType"],
                  additionalProperties: false
                }
              }
            },
            required: ["scenes"],
            additionalProperties: false
          }
        }
      }
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error("No choices returned from LLM for scene descriptions");
    }
    
    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new Error("No scene descriptions generated");
    }

    const parsed = JSON.parse(content) as { scenes: Array<{ sceneNumber: number; description: string; visualType: string }> };
    return parsed.scenes;
    
  } catch (error) {
    console.error("[ContentGenerator] Error generating scene descriptions:", error);
    throw new Error(`Failed to generate scene descriptions: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
