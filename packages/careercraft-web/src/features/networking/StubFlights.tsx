/**
 * What's in the air after "Going": the stub, flying from the ticket it tore
 * off to its slot in Your plan (flight.ts), with a tug first as if torn along
 * the perforation, then shrinking into place; and a burst of paper bits off
 * the button. When the plan is off screen the stub flies up out of view. With
 * reduced motion there's none of it: the plan simply has the event.
 */
import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";

import { DateStub } from "./EventTicket";
import { arrive, LANDING, useFlights, type Flight } from "./flight";
import type { Tone } from "./hosts";

/** A scrap of paper off the button. */
interface Bit {
  dx: number;
  dy: number;
  fall: number;
  spin: number;
  tone: Tone;
  round: boolean;
  size: number;
}

interface Course extends Flight {
  dx: number;
  dy: number;
  scale: number;
  lands: boolean;
  bits: Bit[];
}

const BITS = 12;
const BIT_TONES: Tone[] = ["wheat", "cobalt", "sage", "clay"];

/** Round the button, a little upward, each its own way. */
function burst(): Bit[] {
  return Array.from({ length: BITS }, (_, i) => {
    const angle = (i / BITS) * Math.PI * 2 + Math.random() * 0.45;
    const reach = 40 + Math.random() * 42;
    return {
      dx: Math.cos(angle) * reach,
      dy: Math.sin(angle) * reach * 0.75 - 16,
      fall: 22 + Math.random() * 22,
      spin: (Math.random() - 0.5) * 560,
      tone: BIT_TONES[i % BIT_TONES.length]!,
      round: i % 3 === 0,
      size: 5 + Math.round(Math.random() * 3),
    };
  });
}

export default function StubFlights() {
  const reduce = useReducedMotion();
  const [courses, setCourses] = useState<Course[]>([]);

  const onFlight = useCallback(
    (f: Flight) => {
      if (reduce) return;
      const slot = document.querySelector<HTMLElement>(`[${LANDING}]`)?.getBoundingClientRect();
      const lands = Boolean(slot && slot.height && slot.bottom > 0 && slot.top < window.innerHeight);
      const cx = f.from.left + f.from.width / 2;
      const cy = f.from.top + f.from.height / 2;
      const course: Course = {
        ...f,
        dx: slot ? slot.left + slot.width / 2 - cx : 0,
        dy: slot && lands ? slot.top + slot.height / 2 - cy : -(cy + f.from.height),
        scale: slot && lands ? Math.min(1, slot.height / f.from.height) : 0.5,
        lands,
        bits: f.spark ? burst() : [],
      };
      if (lands) arrive("bound");
      setCourses((cs) => [...cs.slice(-3), course]);
    },
    [reduce],
  );
  useFlights(onFlight);

  if (!courses.length) return null;
  return createPortal(
    <div className="cc-study cc-net nt-flights" aria-hidden>
      {courses.map((c) => (
        <div key={c.id}>
          <motion.div
            className={`nt-flight st-tone-${c.tone}`}
            style={{ left: c.from.left, top: c.from.top, width: c.from.width, height: c.from.height }}
            initial={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
            animate={{
              x: [0, -10, c.dx],
              y: [0, 8, c.dy],
              rotate: [0, -14, -3],
              scale: [1, 1.06, c.scale],
              opacity: [1, 1, c.lands ? 0.85 : 0],
            }}
            transition={{ duration: 0.95, times: [0, 0.2, 1], ease: ["easeOut", [0.5, 0, 0.12, 1]] }}
            onAnimationComplete={() => {
              if (c.lands) arrive("landed");
              setCourses((cs) => cs.filter((x) => x.id !== c.id));
            }}
          >
            <DateStub when={c.when} />
          </motion.div>
          {c.spark &&
            c.bits.map((b, i) => (
              <motion.span
                key={i}
                className={`nt-bit st-tone-${b.tone}${b.round ? " is-round" : ""}`}
                style={{ left: c.spark!.x, top: c.spark!.y, width: b.size, height: b.round ? b.size : b.size * 1.7 }}
                initial={{ x: 0, y: 0, rotate: 0, scale: 0.3, opacity: 1 }}
                animate={{ x: [0, b.dx, b.dx * 1.12], y: [0, b.dy, b.dy + b.fall], rotate: b.spin, scale: [0.3, 1, 0.85], opacity: [1, 1, 0] }}
                transition={{ duration: 0.85, times: [0, 0.42, 1], ease: ["easeOut", "easeIn"] }}
              />
            ))}
        </div>
      ))}
    </div>,
    document.body,
  );
}
