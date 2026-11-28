"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import {
  forwardRef,
  Suspense,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type MutableRefObject,
} from "react";
import {
  ACESFilmicToneMapping,
  PerspectiveCamera,
  SRGBColorSpace,
  TOUCH,
} from "three";

import { cn } from "../../ui/utils";
import { PrismScene } from "../scene/PrismScene";
import type { PrismState } from "../state/prism-state";
import {
  calculatePrismHomeView,
  type PrismHomeFrame,
} from "./prism-home-frame";
import {
  calculatePrismDiscoveryDistance,
  calculatePrismDiscoveryOffsetX,
  normalizePrismDiscoveryProgress,
} from "./prism-discovery-view";

export interface PrismStageProps {
  state: PrismState;
  homeFrame?: PrismHomeFrame;
  centersDuringDiscovery?: boolean;
  allowsCameraZoom?: boolean;
  /** Stops continuous rendering while the stage is not visible. */
  paused?: boolean;
  onInteractionStart?: () => void;
  className?: string;
}

export interface PrismStageHandle {
  realignView(): void;
  setDiscoveryProgress(progress: number): void;
}

const DEFAULT_CAMERA_DISTANCE = 3;

// Touch devices have the densest screens and the weakest GPUs, so they render fewer pixels.
const MAX_PIXEL_RATIO =
  typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches ? 1.5 : 2;

interface PrismHomeCameraProps {
  centersDuringDiscovery: boolean;
  controlsRef: MutableRefObject<ComponentRef<typeof OrbitControls> | null>;
  discoveryProgressRef: MutableRefObject<number>;
  discoveryViewRef: MutableRefObject<(() => void) | null>;
  hasInteractedRef: MutableRefObject<boolean>;
  homeFrame?: PrismHomeFrame;
  homeViewRef: MutableRefObject<(() => void) | null>;
}

// One finger is left to the page so it can always scroll; two fingers rotate.
const TOUCH_GESTURES = { TWO: TOUCH.DOLLY_ROTATE };

function PrismHomeCamera({
  centersDuringDiscovery,
  controlsRef,
  discoveryProgressRef,
  discoveryViewRef,
  hasInteractedRef,
  homeFrame,
  homeViewRef,
}: PrismHomeCameraProps) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const homeView = useMemo(
    () =>
      homeFrame
        ? calculatePrismHomeView(
            homeFrame,
            size.height > 0 ? size.width / size.height : 1,
          )
        : undefined,
    [homeFrame, size.height, size.width],
  );

  useLayoutEffect(() => {
    const perspectiveCamera = camera as PerspectiveCamera;
    if (!perspectiveCamera.isPerspectiveCamera) return;

    const applyProjection = () => {
      if (size.width <= 0 || size.height <= 0) return;
      if (homeView) {
        perspectiveCamera.setViewOffset(
          size.width,
          size.height,
          (centersDuringDiscovery
            ? calculatePrismDiscoveryOffsetX(homeView.viewOffsetX, discoveryProgressRef.current)
            : homeView.viewOffsetX) * size.width,
          homeView.viewOffsetY * size.height,
          size.width,
          size.height,
        );
      } else {
        perspectiveCamera.clearViewOffset();
      }
    };
    const homeDistance = homeView?.distance ?? DEFAULT_CAMERA_DISTANCE;
    const applyDiscoveryView = () => {
      applyProjection();
      perspectiveCamera.position.setLength(
        calculatePrismDiscoveryDistance(
          homeDistance,
          discoveryProgressRef.current,
        ),
      );
      controlsRef.current?.update();
    };
    const applyHomeView = () => {
      applyProjection();
      perspectiveCamera.position.set(
        0,
        0,
        calculatePrismDiscoveryDistance(
          homeDistance,
          discoveryProgressRef.current,
        ),
      );
      const controls = controlsRef.current;
      controls?.target.set(0, 0, 0);
      controls?.update();
      controls?.saveState();
    };

    applyProjection();
    discoveryViewRef.current = applyDiscoveryView;
    homeViewRef.current = applyHomeView;
    if (hasInteractedRef.current) {
      applyDiscoveryView();
    } else {
      applyHomeView();
    }

    return () => {
      if (discoveryViewRef.current === applyDiscoveryView) {
        discoveryViewRef.current = null;
      }
      if (homeViewRef.current === applyHomeView) homeViewRef.current = null;
    };
  }, [
    centersDuringDiscovery,
    camera,
    controlsRef,
    discoveryProgressRef,
    discoveryViewRef,
    hasInteractedRef,
    homeView,
    homeViewRef,
    size.height,
    size.width,
  ]);

  return null;
}

export const PrismStage = forwardRef<PrismStageHandle, PrismStageProps>(
  function PrismStage(
    {
      state,
      homeFrame,
      centersDuringDiscovery = false,
      allowsCameraZoom = true,
      paused = false,
      onInteractionStart,
      className = "",
    },
    ref,
  ) {
    const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
    const discoveryProgressRef = useRef(0);
    const discoveryViewRef = useRef<(() => void) | null>(null);
    const hasInteractedRef = useRef(false);
    const homeViewRef = useRef<(() => void) | null>(null);
    const [presentationTarget, setPresentationTarget] = useState(() => ({
      state,
      viewAzimuthYRad: 0,
    }));

    useLayoutEffect(() => {
      if (presentationTarget.state === state) return;

      setPresentationTarget({
        state,
        viewAzimuthYRad: controlsRef.current?.getAzimuthalAngle() ?? 0,
      });
    }, [presentationTarget.state, state]);
    useImperativeHandle(
      ref,
      () => ({
        realignView() {
          if (homeFrame) {
            homeViewRef.current?.();
          } else {
            controlsRef.current?.reset();
            discoveryViewRef.current?.();
          }
          setPresentationTarget({ state, viewAzimuthYRad: 0 });
        },
        setDiscoveryProgress(progress) {
          discoveryProgressRef.current =
            normalizePrismDiscoveryProgress(progress);
          discoveryViewRef.current?.();
        },
      }),
      [homeFrame, state],
    );

    return (
      <section
        aria-label="Interactive prism stage"
        className={cn("relative size-full bg-surface", className)}
      >
        <Canvas
          camera={{
            far: 100,
            fov: 50,
            near: 0.1,
            position: [0, 0, DEFAULT_CAMERA_DISTANCE],
          }}
          // R3F routes pointer events through this element, so OrbitControls sets
          // touch-action: none here, trapping vertical swipes. Rotation is horizontal
          // only, so the page keeps vertical panning.
          className="size-full touch-pan-y!"
          dpr={[1, MAX_PIXEL_RATIO]}
          frameloop={paused ? "demand" : "always"}
          fallback={
            <p className="m-0 grid size-full place-items-center text-foreground">
              This prism requires WebGL.
            </p>
          }
          gl={{ alpha: true, antialias: true }}
          legacy
          onCreated={({ gl }) => {
            gl.setClearColor(0x000000, 0);
            gl.outputColorSpace = SRGBColorSpace;
            gl.toneMapping = ACESFilmicToneMapping;
            gl.toneMappingExposure = 1;
            gl.useLegacyLights = true;
          }}
        >
          <directionalLight
            color={0xffffff}
            intensity={1.1}
            position={[0.6, 1.2, 2.7881]}
          />
          <directionalLight
            color={0xffffff}
            intensity={0.3}
            position={[-3, -1, 1]}
          />
          <ambientLight color={0xffffff} intensity={0.5} />
          <Suspense fallback={null}>
            <PrismScene
              state={presentationTarget.state}
              viewAzimuthYRad={presentationTarget.viewAzimuthYRad}
            />
          </Suspense>
          <OrbitControls
            ref={controlsRef}
            makeDefault
            enableDamping
            enablePan={false}
            touches={TOUCH_GESTURES}
            enableZoom={allowsCameraZoom}
            dampingFactor={0.08}
            minDistance={1.2}
            maxDistance={6}
            minPolarAngle={Math.PI / 2}
            maxPolarAngle={Math.PI / 2}
            onStart={() => {
              hasInteractedRef.current = true;
              onInteractionStart?.();
            }}
            target={[0, 0, 0]}
          />
          <PrismHomeCamera
            centersDuringDiscovery={centersDuringDiscovery}
            controlsRef={controlsRef}
            discoveryProgressRef={discoveryProgressRef}
            discoveryViewRef={discoveryViewRef}
            hasInteractedRef={hasInteractedRef}
            homeFrame={homeFrame}
            homeViewRef={homeViewRef}
          />
        </Canvas>
      </section>
    );
  },
);
