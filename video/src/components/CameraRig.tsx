import React from "react";
import { AbsoluteFill } from "remotion";

export type CameraPose = {
  x?: number;
  y?: number;
  z?: number;
  zoom?: number;
  rotX?: number;
  rotY?: number;
  rotZ?: number;
  shakeFrame?: number;
  shakeAmp?: number;
  perspective?: number;
  origin?: string;
};

export const CameraRig: React.FC<
  CameraPose & {
    children: React.ReactNode;
    style?: React.CSSProperties;
  }
> = ({
  x = 0,
  y = 0,
  z = 0,
  zoom = 1,
  rotX = 0,
  rotY = 0,
  rotZ = 0,
  shakeFrame = -1,
  shakeAmp = 0,
  perspective = 1400,
  origin = "50% 48%",
  children,
  style,
}) => {
  let sx = 0;
  let sy = 0;
  if (shakeFrame >= 0 && shakeAmp > 0 && shakeFrame < 24) {
    const decay = Math.exp(-shakeFrame * 0.36);
    sx = Math.sin(shakeFrame * 3.1) * shakeAmp * decay;
    sy = Math.cos(shakeFrame * 4.3) * shakeAmp * 0.72 * decay;
  }

  return (
    <AbsoluteFill
      style={{
        perspective,
        perspectiveOrigin: origin,
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformStyle: "preserve-3d",
          transform: `translate3d(${x + sx}px, ${y + sy}px, ${z}px) scale(${zoom}) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg)`,
          willChange: "transform",
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

export const DepthLayer: React.FC<{
  z: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ z, children, style }) => {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: `translateZ(${z}px)`,
        transformStyle: "preserve-3d",
        ...style,
      }}
    >
      {children}
    </div>
  );
};
