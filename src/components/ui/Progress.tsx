"use client";

import { ProgressBar as HeroUIProgressBar } from "@heroui/react/progress-bar";
import type { ProgressBarProps as HeroUIProgressBarProps } from "@heroui/react/progress-bar";
import { progressBarVariants } from "@heroui/styles";
import { motion, useTransform, type MotionValue } from "motion/react";

export type ProgressSize = "xs" | "sm" | "md" | "lg";
export type ProgressColor = "accent" | "default" | "success" | "warning" | "danger";

export interface ProgressProps
  extends Omit<
    HeroUIProgressBarProps,
    | "children"
    | "className"
    | "color"
    | "maxValue"
    | "minValue"
    | "size"
    | "value"
  > {
  value?: number;
  /**
   * A live value drawn straight to the fill, bypassing React renders. Use it for
   * progress that changes every frame; `value` then only feeds assistive tech.
   */
  fillProgress?: MotionValue<number>;
  maxValue?: number;
  minValue?: number;
  label?: string;
  isIndeterminate?: boolean;
  size?: ProgressSize;
  color?: ProgressColor;
  className?: string;
}

function clamp(value: number, minValue: number, maxValue: number) {
  return Math.min(Math.max(value, minValue), maxValue);
}

/** Scales the fill on the compositor instead of animating its width through layout. */
function LiveFill({
  color,
  minValue,
  maxValue,
  progress,
  size,
}: {
  color: ProgressColor;
  minValue: number;
  maxValue: number;
  progress: MotionValue<number>;
  size: "sm" | "md" | "lg";
}) {
  const scaleX = useTransform(progress, [minValue, maxValue], [0, 1], { clamp: true });

  return (
    <motion.div
      className={progressBarVariants({ color, size }).fill()}
      data-slot="progress-bar-fill"
      style={{ scaleX, transformOrigin: "left", width: "100%", transition: "none" }}
    />
  );
}

export function Progress({
  value = 0,
  fillProgress,
  minValue = 0,
  maxValue = 100,
  label,
  isIndeterminate = false,
  size = "md",
  color = "accent",
  className,
  "aria-label": ariaLabel,
  ...props
}: ProgressProps) {
  const normalizedValue = clamp(value, minValue, maxValue);
  const heroUISize = size === "xs" ? "sm" : size;
  const trackClassName = size === "xs" ? "h-0.5" : undefined;

  return (
    <HeroUIProgressBar
      {...props}
      aria-label={ariaLabel ?? label ?? "Progress"}
      className={className}
      color={color}
      maxValue={maxValue}
      minValue={minValue}
      size={heroUISize}
      value={isIndeterminate ? undefined : normalizedValue}
    >
      <HeroUIProgressBar.Track className={trackClassName}>
        {fillProgress ? (
          <LiveFill
            color={color}
            maxValue={maxValue}
            minValue={minValue}
            progress={fillProgress}
            size={heroUISize}
          />
        ) : (
          <HeroUIProgressBar.Fill />
        )}
      </HeroUIProgressBar.Track>
    </HeroUIProgressBar>
  );
}
