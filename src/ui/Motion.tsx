import React, { useEffect, useRef, useState } from "react";
import { Modal, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { spring, timing } from "../theme/motion";

export function Scene({
  children,
  scene,
  animateOnMount = false,
  fade = false,
}: {
  children: React.ReactNode;
  scene: string;
  animateOnMount?: boolean;
  fade?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(animateOnMount ? 0 : 1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (!animateOnMount) return;
    }
    progress.value = 0;
    progress.value = reducedMotion
      ? withTiming(1, timing.fade)
      : withSpring(1, spring.smooth);
  }, [scene, progress, animateOnMount, reducedMotion]);
  const style = useAnimatedStyle(() => ({
    opacity: fade || reducedMotion ? progress.value : 1,
    transform: [{ translateY: reducedMotion ? 0 : 20 * (1 - progress.value) }],
  }));
  return <Animated.View testID="page-scene" style={[{ flex: 1 }, style]}>{children}</Animated.View>;
}

export function MotionModal({
  visible,
  onClose,
  children,
  drawer = false,
  transformOrigin = "top right",
  onClosed,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  drawer?: boolean;
  transformOrigin?: string;
  onClosed?: () => void;
}) {
  const [mounted, setMounted] = useState(visible);
  const [animating, setAnimating] = useState(false);
  const closed = useRef(onClosed);
  closed.current = onClosed;
  const first = useRef(true);
  const closing = useRef(onClose);
  closing.current = onClose;
  const requestClose = () => closing.current();
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const drag = useSharedValue(0);
  const closeVelocity = useSharedValue(0);
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (!visible) return;
    }
    setAnimating(true);
    if (visible) {
      setMounted(true);
      drag.value = 0;
      closeVelocity.value = 0;
    }
    const finish = (completed?: boolean) => {
      if (!completed) return;
      setAnimating(false);
      if (!visible) {
        setMounted(false);
        closed.current?.();
      }
    };
    progress.value = reducedMotion
      ? withTiming(visible ? 1 : 0, timing.fade, (done) => runOnJS(finish)(done))
      : withSpring(visible ? 1 : 0, { ...spring.sheet, velocity: visible ? 0 : closeVelocity.value }, (done) => runOnJS(finish)(done));
  }, [visible, reducedMotion, progress, drag]);

  const pan = Gesture.Pan()
    .enabled(drawer)
    .activeOffsetY(8)
    .failOffsetX([-12, 12])
    .onUpdate((event) => { drag.value = Math.max(0, event.translationY); })
    .onEnd((event) => {
      if (event.translationY > 90 || event.velocityY > 800) {
        closeVelocity.value = event.velocityY / Math.max(height, 1);
        runOnJS(requestClose)();
      } else {
        drag.value = withSpring(0, { ...spring.smooth, velocity: event.velocityY });
      }
    })
    .onFinalize((event, success) => {
      if (!success) drag.value = withSpring(0, { ...spring.smooth, velocity: event.velocityY });
    });

  const backdropStyle = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [0, 1], [0, drawer ? 0.4 : 0.15]) }));
  const surfaceStyle = useAnimatedStyle(() => ({
    opacity: reducedMotion || !drawer ? progress.value : 1,
    transform: drawer
      ? [{ translateY: drag.value + (reducedMotion ? 0 : (1 - progress.value) * Math.max(height, 900)) }]
      : [{ translateX: reducedMotion ? 0 : (1 - progress.value) * Math.min(width, 720) }],
  }));

  return (
    <Modal transparent visible={mounted} animationType="none" onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }, backdropStyle]} />
          <GestureDetector gesture={pan}>
            <Animated.View
              needsOffscreenAlphaCompositing={!drawer}
              renderToHardwareTextureAndroid={!drawer || animating}
              collapsable={false}
              style={[{ flex: 1, transformOrigin }, surfaceStyle]}
            >
              {children}
            </Animated.View>
          </GestureDetector>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const SLIDE_PARALLAX = 0.08;
export function SlidePage({
  visible,
  backgroundColor,
  children,
  testID,
  progress: externalProgress,
  onSettled,
}: {
  visible: boolean;
  backgroundColor: string;
  children: React.ReactNode;
  testID?: string;
  progress?: SharedValue<number>;
  onSettled?: (visible: boolean) => void;
}) {
  const [mounted, setMounted] = useState(visible);
  const [animating, setAnimating] = useState(false);
  const reducedMotion = useReducedMotion();
  const settled = useRef(onSettled);
  settled.current = onSettled;
  const { width } = useWindowDimensions();
  const internalProgress = useSharedValue(0);
  const progress = externalProgress ?? internalProgress;
  const screen = Math.min(width, 720);

  useEffect(() => {
    if (visible && !mounted) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    setAnimating(true);
    const finish = (completed?: boolean) => {
      if (!completed) return;
      setAnimating(false);
      settled.current?.(visible);
      if (!visible) setMounted(false);
    };
    progress.value = reducedMotion
      ? withTiming(visible ? 1 : 0, timing.fade, (done) => runOnJS(finish)(done))
      : withSpring(visible ? 1 : 0, spring.smooth, (done) => runOnJS(finish)(done));
  }, [visible, mounted, progress, reducedMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: reducedMotion ? progress.value : 1,
    transform: [{ translateX: reducedMotion ? 0 : (1 - progress.value) * screen }],
  }));
  if (!mounted) return null;
  return (
    <Animated.View
      testID={testID}
      collapsable={false}
      renderToHardwareTextureAndroid={animating}
      accessibilityViewIsModal={visible}
      aria-hidden={!visible}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
      pointerEvents={visible ? "auto" : "none"}
      style={[StyleSheet.absoluteFill, { backgroundColor }, style]}
    >
      {children}
    </Animated.View>
  );
}

export function slideUnderlayX(progress: SharedValue<number>, width: number) {
  "worklet";
  const screen = Math.min(width, 720);
  return -progress.value * screen * SLIDE_PARALLAX;
}
