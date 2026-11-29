/* ───────────────────────────────────────────────────────────
   The shell the "Grow" pages share: Interview Prep (practice), Learning
   (study and direction) and Networking (people in the job). A hero, then
   tabs whose highlight slides to the one picked while its page fades up.
   Same shape on every page, so moving between them reads as one place; the
   tone tells them apart.
   ─────────────────────────────────────────────────────────── */

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import "./grow.css";

export type GrowTone = "cobalt" | "sage" | "wheat";

const ease = [0.2, 0.8, 0.2, 1] as const;

export function GrowHero({
  tone,
  eyebrow,
  title,
  children,
}: {
  tone: GrowTone;
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  const still = useReducedMotion();
  return (
    <motion.section
      initial={still ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease }}
      className={`cc-hero gr-hero gr-hero--${tone} text-[color:var(--cc-ink)]`}
    >
      <div className="relative px-6 pb-8 pt-8 md:px-10 md:pt-10">
        <div className={`cc-eyebrow cc-tone-${tone}`}>{eyebrow}</div>
        <h1 className="mt-5 max-w-2xl cc-font-display text-[2.4rem] leading-[0.96] tracking-[-0.035em] md:text-[3.1rem]">
          {title}
        </h1>
        {children}
      </div>
    </motion.section>
  );
}

/** The word in a hero title that carries the page's colour. */
export const GrowAccent = ({ children }: { children: ReactNode }) => (
  <span className="cc-italic-wonk gr-accent">{children}</span>
);

/** Fades in after the hero, so the page arrives in one movement. */
export function GrowRise({ delay = 0.08, children }: { delay?: number; children: ReactNode }) {
  const still = useReducedMotion();
  return (
    <motion.div
      initial={still ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease, delay }}
    >
      {children}
    </motion.div>
  );
}

export interface GrowTab<T extends string> {
  id: T;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  content: ReactNode;
}

export function GrowTabs<T extends string>({
  name,
  tone,
  tabs,
  value,
  onChange,
  ready = true,
}: {
  /** Keeps each page's sliding highlight its own. */
  name: string;
  /** False until the role is settled: every panel is keyed on it, so it
      mounts once, for the right job, rather than twice. */
  ready?: boolean;
  tone: GrowTone;
  tabs: GrowTab<T>[];
  value: T;
  onChange: (tab: T) => void;
}) {
  const still = useReducedMotion();

  // Too many tabs for a phone scroll sideways: the picked one is brought into
  // the strip (straight there on arrival, gliding after). Only the strip
  // moves, never the page, and only when the tab is out of sight.
  const listRef = useRef<HTMLDivElement>(null);
  const arrived = useRef(false);
  useEffect(() => {
    const list = listRef.current;
    const picked = list?.querySelector<HTMLElement>('[data-state="active"]');
    if (!list || !picked) return;
    const strip = list.getBoundingClientRect();
    const tab = picked.getBoundingClientRect();
    const glide = arrived.current && !still;
    arrived.current = true;
    if (tab.left >= strip.left && tab.right <= strip.right) return;
    const left = list.scrollLeft + tab.left - strip.left - (strip.width - tab.width) / 2;
    list.scrollTo({ left, behavior: glide ? "smooth" : "auto" });
  }, [value, still]);

  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as T)} className="mt-6 pb-16">
      <TabsList
        ref={listRef}
        className={`cc-tabs gr-tabs gr-tabs--${tone} h-auto max-w-full justify-start overflow-x-auto p-[0.35rem] [scrollbar-width:none]`}
      >
        {tabs.map(({ id, label, icon: Icon }) => (
          <TabsTrigger
            key={id}
            value={id}
            className="cc-tab gr-tab rounded-[0.85rem] shadow-none data-[state=active]:bg-transparent data-[state=active]:shadow-none"
          >
            {value === id && (
              <motion.span
                layoutId={`${name}-tab`}
                className="gr-tab__pill"
                transition={still ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40 }}
                aria-hidden
              />
            )}
            <Icon className="gr-tab__icon h-3.5 w-3.5" aria-hidden />
            {label}
          </TabsTrigger>
        ))}
      </TabsList>

      {tabs.map(({ id, content }) => (
        <TabsContent key={id} value={id} className="cc-tabs-panel mt-6 focus-visible:ring-0">
          {ready ? (
            <motion.div
              initial={still ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, ease }}
            >
              {content}
            </motion.div>
          ) : (
            <div className="gr-wait" aria-busy="true" aria-label="Loading" />
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}
