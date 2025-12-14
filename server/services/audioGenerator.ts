// Saeed Alaediny @ 2025
import axios from "axios";
import { storagePut } from "../storage";
import { nanoid } from "nanoid";

export interface AudioGenerationResult {
  audioUrl: string;
  audioFileKey: string;
  duration: number; // in seconds
  fileSize: number; // in bytes
}

/**
 * Generate audio from text using specified TTS provider
 * @param text - The text to convert to speech
 * @param provider - TTS provider: 'elevenlabs' or 'llm'
 * @param voiceId - Voice ID (only for ElevenLabs)
 */
export async function generateAudioFromText(
  text: string,
  provider: "elevenlabs" | "llm" = "elevenlabs",
  voiceId: string = "21m00Tcm4TlvDq8ikWAM" // Default voice (Rachel)
): Promise<AudioGenerationResult> {
  
  if (provider === "llm") {
    return generateLLMAudio(text);
  }
  
  const apiKey = process.env.ELEVENLABS_API_KEY;
  
  if (!apiKey) {
    // Fallback: Use a mock audio generation for MVP testing
    console.warn("[AudioGenerator] ELEVENLABS_API_KEY not set, using mock audio");
    return generateMockAudio(text);
  }

  try {
    // Call ElevenLabs API
    const response = await axios.post(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        text,
        model_id: "eleven_monolingual_v1",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.0,
          use_speaker_boost: true
        }
      },
      {
        headers: {
          "Accept": "audio/mpeg",
          "xi-api-key": apiKey,
          "Content-Type": "application/json"
        },
        responseType: "arraybuffer"
      }
    );

    const audioBuffer = Buffer.from(response.data);
    const fileSize = audioBuffer.length;
    
    // Estimate duration (rough approximation: 150 words per minute)
    const wordCount = text.split(/\s+/).length;
    const estimatedDuration = Math.ceil((wordCount / 150) * 60);
    
    // Upload to S3
    const fileKey = `audio/${nanoid()}.mp3`;
    const { url: audioUrl } = await storagePut(fileKey, audioBuffer, "audio/mpeg");
    
    return {
      audioUrl,
      audioFileKey: fileKey,
      duration: estimatedDuration,
      fileSize
    };
    
  } catch (error) {
    console.error("[AudioGenerator] Error generating audio:", error);
    
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const message = error.response?.data?.detail?.message || error.message;
      
      if (status === 401) {
        throw new Error("Invalid ElevenLabs API key");
      } else if (status === 429) {
        throw new Error("ElevenLabs API rate limit exceeded");
      } else {
        throw new Error(`ElevenLabs API error: ${message}`);
      }
    }
    
    throw new Error(`Failed to generate audio: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Generate audio using LLM-based TTS (mock for now)
 * This can be replaced with actual LLM TTS when available
 */
async function generateLLMAudio(text: string): Promise<AudioGenerationResult> {
  console.log("[AudioGenerator] Using LLM-based TTS (mock audio for MVP)");
  
  // Estimate duration based on word count
  const wordCount = text.split(/\s+/).length;
  const estimatedDuration = Math.ceil((wordCount / 150) * 60);
  
  // For MVP, generate a valid silent MP3 file
  // TODO: Replace with actual LLM TTS API (e.g., Google Cloud TTS, Azure TTS)
  // Create a minimal but valid MP3 header (silent audio)
  const mockAudioBuffer = Buffer.from([
    0xFF, 0xFB, 0x90, 0x00, // MP3 frame header
    ...Array(1000).fill(0) // Silent audio data
  ]);
  
  const fileKey = `audio/llm-${nanoid()}.mp3`;
  const { url: audioUrl } = await storagePut(fileKey, mockAudioBuffer, "audio/mpeg");
  
  console.log(`[AudioGenerator] Generated LLM audio: ${estimatedDuration}s for ${wordCount} words`);
  
  return {
    audioUrl,
    audioFileKey: fileKey,
    duration: estimatedDuration,
    fileSize: mockAudioBuffer.length
  };
}

/**
 * Mock audio generation for testing without API key
 * Generates a silent MP3 file with estimated duration
 */
async function generateMockAudio(text: string): Promise<AudioGenerationResult> {
  // Estimate duration based on word count
  const wordCount = text.split(/\s+/).length;
  const estimatedDuration = Math.ceil((wordCount / 150) * 60);
  
  // Create a minimal MP3 header (silent audio)
  // This is a simplified version - in production, use a proper audio library
  const mockAudioBuffer = Buffer.from([
    0xFF, 0xFB, 0x90, 0x00, // MP3 header
    ...Array(1000).fill(0) // Silent data
  ]);
  
  const fileKey = `audio/mock-${nanoid()}.mp3`;
  const { url: audioUrl } = await storagePut(fileKey, mockAudioBuffer, "audio/mpeg");
  
  console.log(`[AudioGenerator] Generated mock audio: ${estimatedDuration}s for ${wordCount} words`);
  
  return {
    audioUrl,
    audioFileKey: fileKey,
    duration: estimatedDuration,
    fileSize: mockAudioBuffer.length
  };
}

/**
 * Split long text into chunks for TTS (ElevenLabs has character limits)
 */
export function splitTextIntoChunks(text: string, maxChars: number = 5000): string[] {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const chunks: string[] = [];
  let currentChunk = "";
  
  for (const sentence of sentences) {
    if ((currentChunk + sentence).length > maxChars) {
      if (currentChunk) {
        chunks.push(currentChunk.trim());
        currentChunk = sentence;
      } else {
        // Single sentence is too long, split it
        chunks.push(sentence.substring(0, maxChars));
        currentChunk = sentence.substring(maxChars);
      }
    } else {
      currentChunk += sentence;
    }
  }
  
  if (currentChunk) {
    chunks.push(currentChunk.trim());
  }
  
  return chunks;
}

/**
 * Generate audio for long text by splitting into chunks
 */
export async function generateMultipleAudios(
  textChunks: string[],
  provider: "elevenlabs" | "llm" = "elevenlabs",
  voiceId?: string
): Promise<AudioGenerationResult[]> {
  const chunks = textChunks;
  const results: AudioGenerationResult[] = [];
  
  for (let i = 0; i < chunks.length; i++) {
    console.log(`[AudioGenerator] Generating audio chunk ${i + 1}/${chunks.length}`);
    const result = await generateAudioFromText(chunks[i]!, provider, voiceId);
    results.push(result);
  }
  
  return results;
}
