import { Easing } from "react-native-reanimated";

export const spring = {
  smooth: { stiffness: 158, damping: 25, mass: 1 },
  snappy: { stiffness: 250, damping: 25, mass: 1 },
  sheet: { stiffness: 300, damping: 30, mass: 1, overshootClamping: true },
} as const;

export const timing = {
  ios: { duration: 450, easing: Easing.bezier(0.32, 0.72, 0, 1) },
  fade: { duration: 200, easing: Easing.out(Easing.cubic) },
} as const;

export const pressMotion = {
  scale: 0.97,
  duration: 120,
  spring: spring.snappy,
} as const;
