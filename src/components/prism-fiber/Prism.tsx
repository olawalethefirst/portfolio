"use client";

import { forwardRef } from "react";

import {
  PrismStage,
  type PrismStageHandle,
} from "./stage/PrismStage";
import type { PrismHomeFrame } from "./stage/prism-home-frame";
import type { PrismState } from "./state/prism-state";

export interface PrismProps {
  state: PrismState;
  homeFrame?: PrismHomeFrame;
  centersDuringDiscovery?: boolean;
  allowsCameraZoom?: boolean;
  paused?: boolean;
  onInteractionStart?: () => void;
  className?: string;
}

export type PrismHandle = PrismStageHandle;

export const Prism = forwardRef<PrismHandle, PrismProps>(function Prism(
  { state, homeFrame, centersDuringDiscovery, allowsCameraZoom, paused, onInteractionStart, className },
  ref,
) {
  return (
    <PrismStage
      ref={ref}
      className={className}
      allowsCameraZoom={allowsCameraZoom}
      paused={paused}
      homeFrame={homeFrame}
      centersDuringDiscovery={centersDuringDiscovery}
      onInteractionStart={onInteractionStart}
      state={state}
    />
  );
});
