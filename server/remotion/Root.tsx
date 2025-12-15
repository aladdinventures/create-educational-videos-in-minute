import React from "react";
import { Composition } from "remotion";
import { VideoComposition } from "./compositions/VideoComposition";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="VideoComposition"
        component={VideoComposition as any}
        durationInFrames={3000} // 100 seconds at 30fps
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          scenes: [],
          audioUrl: "",
        }}
      />
    </>
  );
};
