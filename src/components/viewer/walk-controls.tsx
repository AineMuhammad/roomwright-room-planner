"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Plan, Vec2 } from "@/lib/plan/types";
import { walk } from "@/lib/plan/walk";

export const EYE_HEIGHT = 1.6;
const SPEED = 1.8;
const TURN_SPEED = 1.8;
const LOOK_SENSITIVITY = 0.004;

/** Movement requested by on-screen buttons (-1, 0 or 1 per axis), merged with keyboard input. */
export type WalkInput = { forward: number; turn: number };

const KEYS: Record<string, Partial<WalkInput>> = {
  KeyW: { forward: 1 },
  ArrowUp: { forward: 1 },
  KeyS: { forward: -1 },
  ArrowDown: { forward: -1 },
  KeyA: { turn: 1 },
  ArrowLeft: { turn: 1 },
  KeyD: { turn: -1 },
  ArrowRight: { turn: -1 },
};

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/**
 * First-person controls: WASD / arrow keys to walk and turn, drag to look
 * around. Walls block movement except through doors.
 */
export function WalkControls({ plan, start, input }: { plan: Plan; start: Vec2; input: React.RefObject<WalkInput> }) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const pressed = useRef(new Set<string>());
  const position = useRef<Vec2>(start);
  const yaw = useRef(0);
  const pitch = useRef(0);
  const planRef = useRef(plan);

  useEffect(() => {
    planRef.current = plan;
  }, [plan]);

  useEffect(() => {
    position.current = start;
    yaw.current = Math.PI;
    pitch.current = 0;
  }, [start]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.code in KEYS && !isTyping(event.target)) {
        pressed.current.add(event.code);
        event.preventDefault();
      }
    };
    const up = (event: KeyboardEvent) => pressed.current.delete(event.code);
    const element = gl.domElement;
    let last: { x: number; y: number } | null = null;
    const pointerDown = (event: PointerEvent) => {
      last = { x: event.clientX, y: event.clientY };
      element.setPointerCapture(event.pointerId);
    };
    const pointerMove = (event: PointerEvent) => {
      if (!last) return;
      yaw.current -= (event.clientX - last.x) * LOOK_SENSITIVITY;
      pitch.current = Math.max(-1.2, Math.min(1.2, pitch.current - (event.clientY - last.y) * LOOK_SENSITIVITY));
      last = { x: event.clientX, y: event.clientY };
    };
    const pointerUp = () => (last = null);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    element.addEventListener("pointerdown", pointerDown);
    element.addEventListener("pointermove", pointerMove);
    element.addEventListener("pointerup", pointerUp);
    element.addEventListener("pointercancel", pointerUp);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      element.removeEventListener("pointerdown", pointerDown);
      element.removeEventListener("pointermove", pointerMove);
      element.removeEventListener("pointerup", pointerUp);
      element.removeEventListener("pointercancel", pointerUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    let forward = input.current?.forward ?? 0;
    let turn = input.current?.turn ?? 0;
    for (const code of pressed.current) {
      forward += KEYS[code]?.forward ?? 0;
      turn += KEYS[code]?.turn ?? 0;
    }
    forward = Math.max(-1, Math.min(1, forward));
    turn = Math.max(-1, Math.min(1, turn));
    yaw.current += turn * TURN_SPEED * dt;
    if (forward !== 0) {
      // Camera looks down -z at yaw 0; plan y maps to world z.
      const step = forward * SPEED * dt;
      position.current = walk(planRef.current, position.current, {
        x: -Math.sin(yaw.current) * step,
        y: -Math.cos(yaw.current) * step,
      });
    }
    camera.position.set(position.current.x, EYE_HEIGHT, position.current.y);
    camera.rotation.set(pitch.current, yaw.current, 0, "YXZ");
  });

  return null;
}
