import React from "react";
import { Composition, Still } from "remotion";
import { LaunchVideo } from "./LaunchVideo";
import { TeaserX22s } from "./TeaserX22s";
import { Cover16x9 } from "./Cover16x9";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="LaunchVideo"
        component={LaunchVideo}
        durationInFrames={1800}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="TeaserX22s"
        component={TeaserX22s}
        durationInFrames={660}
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
