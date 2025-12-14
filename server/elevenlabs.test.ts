import { describe, it, expect } from "vitest";
import axios from "axios";

describe("ElevenLabs API Validation", () => {
  it("should validate ELEVENLABS_API_KEY by fetching voices", async () => {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    
    expect(apiKey, "ELEVENLABS_API_KEY must be set").toBeDefined();
    expect(apiKey?.length, "ELEVENLABS_API_KEY must not be empty").toBeGreaterThan(0);

    try {
      // Test API key by fetching available voices
      const response = await axios.get(
        "https://api.elevenlabs.io/v1/voices",
        {
          headers: {
            "xi-api-key": apiKey!
          },
          timeout: 10000
        }
      );

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty("voices");
      expect(Array.isArray(response.data.voices)).toBe(true);
      expect(response.data.voices.length).toBeGreaterThan(0);

      console.log(`✅ ElevenLabs API key is valid. Found ${response.data.voices.length} voices.`);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const message = error.response?.data?.detail?.message || error.message;
        
        if (status === 401) {
          throw new Error("Invalid ElevenLabs API key. Please check your key at https://elevenlabs.io/app/settings/api-keys");
        } else if (status === 429) {
          throw new Error("ElevenLabs API rate limit exceeded. Please try again later.");
        } else {
          throw new Error(`ElevenLabs API error (${status}): ${message}`);
        }
      }
      throw error;
    }
  }, 15000); // 15 second timeout
});
