import { useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Loader2 } from "lucide-react";

interface VoiceSelectorProps {
  selectedVoiceId: string;
  onVoiceChange: (voiceId: string) => void;
}

export function VoiceSelector({ selectedVoiceId, onVoiceChange }: VoiceSelectorProps) {
  const { data: voicesData, isLoading } = trpc.wizard.getElevenLabsVoices.useQuery();

  const voices = voicesData?.voices || [];

  // Popular voices with descriptions
  const popularVoices = [
    { voice_id: "21m00Tcm4TlvDq8ikWAM", name: "Rachel", description: "American, Female, Clear" },
    { voice_id: "pNInz6obpgDQGcFmaJgB", name: "Adam", description: "American, Male, Deep" },
    { voice_id: "ErXwobaYiN019PkySvjV", name: "Antoni", description: "American, Male, Warm" },
    { voice_id: "EXAVITQu4vr4xnSDxMaL", name: "Bella", description: "American, Female, Young" },
    { voice_id: "TxGEqnHWrfWFTfGW9XjX", name: "Josh", description: "American, Male, Deep" },
  ];

  // Use API voices if available, otherwise fallback to popular voices
  const availableVoices = voices.length > 0 ? voices : popularVoices;

  return (
    <div className="space-y-2">
      <Label className="text-sm font-semibold">Select Voice:</Label>
      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading voices...
        </div>
      ) : (
        <Select value={selectedVoiceId} onValueChange={onVoiceChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a voice" />
          </SelectTrigger>
          <SelectContent>
            {availableVoices.map((voice: any) => (
              <SelectItem key={voice.voice_id} value={voice.voice_id}>
                {voice.name} {voice.description && `- ${voice.description}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <p className="text-xs text-muted-foreground">
        Choose a voice for your video narration. Different voices have different tones and styles.
      </p>
    </div>
  );
}
