import React from "react";
import { Composition, Still } from "remotion";
import { LaunchVideo } from "./LaunchVideo";
import { Cover16x9 } from "./Cover16x9";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="LaunchVideo"
        component={LaunchVideo}
        durationInFrames={1200}
        fps={30}
        width={1920}
        height={1080}
      />
      <Still
        id="Cover16x9"
        component={Cover16x9}
        width={1920}
        height={1080}
      />
    </>
  );
};
