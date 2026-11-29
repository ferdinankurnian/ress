import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme, type Palette } from "./theme";
import { spring, timing } from "../theme/motion";

const f = theme.font;

// Sonner-style notifications: floating cards stacked at the top center of the
// screen. Call toast() from anywhere — even outside React components — and the
// newest card drops in while older ones collapse upward. The front card
// dismisses on tap or on a swipe up; the rest dismiss themselves after a beat.
type ToastItem = { id: number; message: string };
const listeners = new Set<(message: string) => void>();
let nextId = 1;

/** Show a brief notification at the top center of the screen. */
export function toast(message: string) {
  if (!message) return;
  for (const listener of listeners) listener(message);
}

const MAX_STACK = 3;
const LIFETIME = 4000;
const SWIPE_DISMISS = 70;
const EXIT_TRAVEL = -120;

export function Toaster({
  colors: c,
  dark,
}: {
  colors: Palette;
  dark: boolean;
}) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  useEffect(() => {
    const listener = (message: string) =>
      setToasts((current) => [
        ...current.slice(-(MAX_STACK - 1)),
        { id: nextId++, message },
      ]);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  const insets = useSafeAreaInsets();
  if (!toasts.length) return null;
  return (
    <View
      pointerEvents="box-none"
      style={[styles.host, { top: (insets.top || 12) + 12 }]}
    >
      {toasts.map((item, index) => (
        <ToastCard
          key={item.id}
          message={item.message}
          colors={c}
          dark={dark}
          depth={toasts.length - 1 - index}
          onDismiss={() =>
            setToasts((current) =>
              current.filter((shown) => shown.id !== item.id),
            )
          }
        />
      ))}
    </View>
  );
}

function ToastCard({
  message,
  colors: c,
  dark,
  depth,
  onDismiss,
}: {
  message: string;
  colors: Palette;
  dark: boolean;
  depth: number;
  onDismiss: () => void;
}) {
  const progress = useSharedValue(0);
  const lift = useSharedValue(depth);
  const drag = useSharedValue(0);
  const reducedMotion = useReducedMotion();
  const exiting = useRef(false);
  const dragging = useRef(false);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    progress.value = reducedMotion ? withTiming(1, timing.fade) : withSpring(1, spring.smooth);
  }, [progress]);

  useEffect(() => {
    lift.value = withSpring(depth, spring.smooth);
  }, [depth, lift]);

  function finish(velocityY = 0) {
    if (exiting.current) return;
    exiting.current = true;
    const done = (completed?: boolean) => { if (completed) onDismissRef.current(); };
    if (reducedMotion) {
      progress.value = withTiming(0, timing.fade, (completed) => runOnJS(done)(completed));
    } else {
      progress.value = withSpring(0, spring.smooth, (completed) => runOnJS(done)(completed));
      drag.value = withSpring(EXIT_TRAVEL, { ...spring.smooth, velocity: velocityY });
    }
  }

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      timer = setTimeout(() => {
        if (dragging.current) schedule();
        else finish();
      }, LIFETIME);
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);

  const finishOnJS = (velocityY: number) => finish(velocityY);
  const setDragging = (value: boolean) => { dragging.current = value; };
  const pan = Gesture.Pan()
    .enabled(!exiting.current && depth === 0)
    .activeOffsetY(-6)
    .failOffsetX([-12, 12])
    .onBegin(() => runOnJS(setDragging)(true))
    .onUpdate((event) => { drag.value = Math.min(0, event.translationY); })
    .onEnd((event) => {
      runOnJS(setDragging)(false);
      if (event.translationY < -SWIPE_DISMISS || event.velocityY < -800) runOnJS(finishOnJS)(event.velocityY);
      else drag.value = withSpring(0, { ...spring.smooth, velocity: event.velocityY });
    })
    .onFinalize((event, success) => {
      runOnJS(setDragging)(false);
      if (!success) drag.value = withSpring(0, { ...spring.smooth, velocity: event.velocityY });
    });
  const cardStyle = useAnimatedStyle(() => ({
    transform: reducedMotion ? [] : [
      { translateY: -16 * (1 - progress.value) - 12 * lift.value + drag.value },
      { scale: interpolate(lift.value, [0, 1, 2], [1, 0.94, 0.88], "clamp") },
    ],
    opacity: reducedMotion ? progress.value : interpolate(lift.value, [0, 1, 2], [1, 0.65, 0.3], "clamp") * interpolate(drag.value, [EXIT_TRAVEL, 0], [0, 1], "clamp"),
  }));
  return (
    <View pointerEvents="box-none" style={styles.slot}>
      <GestureDetector gesture={pan}><Animated.View
        pointerEvents={depth === 0 ? "auto" : "none"}
        collapsable={false}
        style={[{
        }, cardStyle]}
      >
        <Pressable
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          accessibilityLabel={message}
          onPress={() => finish()}
          style={[
            styles.card,
            {
              backgroundColor: dark ? c.surface : c.white,
              borderColor: c.rule,
              boxShadow: "0 12px 32px rgba(0, 0, 0, 0.18)",
            },
          ]}
        >
          <Text numberOfLines={3} style={[styles.message, { color: c.ink }]}>
            {message}
          </Text>
        </Pressable>
      </Animated.View></GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 100,
  },
  slot: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  card: {
    width: "100%",
    maxWidth: 356,
    marginHorizontal: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  message: { fontFamily: f.medium, fontSize: 14, lineHeight: 19 },
});
