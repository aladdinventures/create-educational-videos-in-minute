import React from "react";
import {
  AbsoluteFill,
  Img,
  spring,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
} from "remotion";
import type { Scene } from "../compositions/VideoComposition";

interface SceneComponentProps {
  scene: Scene;
  sceneIndex: number;
  totalScenes: number;
}

export const SceneComponent: React.FC<SceneComponentProps> = ({
  scene,
  sceneIndex,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Entrance animation (fade + scale)
  const entrance = spring({
    frame,
    fps,
    config: {
      damping: 100,
      stiffness: 200,
      mass: 0.5,
    },
  });

  const opacity = interpolate(entrance, [0, 1], [0, 1]);
  const scale = interpolate(entrance, [0, 1], [0.8, 1]);

  // Ken Burns effect (zoom + pan)
  const progress = frame / (scene.duration / 1000 * fps);
  const zoom = interpolate(progress, [0, 1], [1, 1.2], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Alternate pan direction based on scene index
  const panX = sceneIndex % 2 === 0
    ? interpolate(progress, [0, 1], [0, -10], { extrapolateRight: "clamp" })
    : interpolate(progress, [0, 1], [0, 10], { extrapolateRight: "clamp" });

  const panY = sceneIndex % 3 === 0
    ? interpolate(progress, [0, 1], [0, -10], { extrapolateRight: "clamp" })
    : 0;

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: `scale(${scale})`,
      }}
    >
      <AbsoluteFill
        style={{
          transform: `scale(${zoom}) translate(${panX}%, ${panY}%)`,
        }}
      >
        {scene.imageUrl ? (
          <Img
            src={scene.imageUrl}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        ) : (
          // Fallback: Text-based scene
          <AbsoluteFill
            style={{
              backgroundColor: "#1a1a1a",
              justifyContent: "center",
              alignItems: "center",
              padding: "80px",
            }}
          >
            <div
              style={{
                color: "#fff",
                fontSize: "48px",
                fontWeight: "bold",
                textAlign: "center",
                fontFamily: "Arial, sans-serif",
                lineHeight: 1.5,
              }}
            >
              {scene.scriptText}
            </div>
          </AbsoluteFill>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
