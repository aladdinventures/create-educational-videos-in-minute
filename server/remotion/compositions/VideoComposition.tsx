import React from "react";
import { AbsoluteFill, Sequence, Audio, useVideoConfig } from "remotion";
import { SceneComponent } from "../components/SceneComponent";

export interface Scene {
  sceneNumber: number;
  scriptText: string;
  duration: number; // milliseconds
  startTime: number; // milliseconds (audioStartTime)
  imageUrl: string;
  visualType: "text" | "icon" | "illustration";
}

export interface VideoCompositionProps {
  scenes: Scene[];
  audioUrl: string;
}

export const VideoComposition: React.FC<VideoCompositionProps> = ({
  scenes,
  audioUrl,
}) => {
  const { fps } = useVideoConfig();

  // Convert milliseconds to frames
  const msToFrames = (ms: number) => Math.floor((ms / 1000) * fps);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* Audio track */}
      {audioUrl && <Audio src={audioUrl} />}

      {/* Render each scene as a Sequence */}
      {scenes.map((scene, index) => {
        const startFrame = msToFrames(scene.startTime);
        const durationFrames = msToFrames(scene.duration);

        return (
          <Sequence
            key={scene.sceneNumber}
            from={startFrame}
            durationInFrames={durationFrames}
          >
            <SceneComponent
              scene={scene}
              sceneIndex={index}
              totalScenes={scenes.length}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
