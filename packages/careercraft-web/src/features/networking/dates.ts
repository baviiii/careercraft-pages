/**
 * Days as Networking counts them: Sydney's calendar day, and each event's date
 * as the plain YYYY-MM-DD the coach read from its listing, so nothing shifts
 * with the viewer's own time zone.
 */
import type { NetEvent } from "@/lib/careerCoach";

type When = NetEvent["when"];

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Today in Australia, as the coach counts it (Sydney's day). */
export const auToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

/** A YYYY-MM-DD as midnight UTC, so the weekday and month are the listing's own. */
export function utc(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d || 1));
}

/** Whole days from one date to another. */
export const daysBetween = (from: string, to: string) => Math.round((utc(to).getTime() - utc(from).getTime()) / 86_400_000);

export const weekdayOf = (iso: string) => DAYS[utc(iso).getUTCDay()]!;

/** Still to come: on or after today, or in a month after this one when only the month is known. */
export function upcoming(e: NetEvent, today: string): boolean {
  if (!e?.when?.date) return false;
  return e.when.precision === "day" ? e.when.date >= today : e.when.date.slice(0, 7) > today.slice(0, 7);
}

/** The last day it could be on: its day, or the end of its month when only the month is known. */
export function lastDayOf(when: When): string {
  if (when.precision === "day") return when.date;
  const d = utc(`${when.date.slice(0, 7)}-01`);
  d.setUTCMonth(d.getUTCMonth() + 1, 0);
  return d.toISOString().slice(0, 10);
}

/**
 * Over: past its day, or past its whole month when only the month is known.
 * Not the opposite of `upcoming`: the city page lists a month-only event only
 * for a month to come, but one already in someone's plan stays ahead of them
 * until its month is out.
 */
export function passed(e: NetEvent, today: string): boolean {
  return lastDayOf(e.when) < today;
}

/** How soon a dated event is: "Today", "Tomorrow", "In 5 days", "In 3 weeks". */
export function countdown(when: When, today: string): string | null {
  if (when.precision !== "day") return null;
  const d = daysBetween(today, when.date);
  if (d < 0) return null;
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d < 14) return `In ${d} days`;
  return `In ${Math.round(d / 7)} weeks`;
}

/** "Tuesday 1 December 2026", or "January 2027" when only the month is known. */
export function longDate(when: When): string {
  const opts: Intl.DateTimeFormatOptions =
    when.precision === "day"
      ? { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }
      : { month: "long", year: "numeric", timeZone: "UTC" };
  return new Intl.DateTimeFormat("en-AU", opts).format(utc(when.date));
}

/** "December", or "January 2027" when it isn't this year. */
export function monthName(month: string, today: string): string {
  const name = new Intl.DateTimeFormat("en-AU", { month: "long", timeZone: "UTC" }).format(utc(`${month}-01`));
  return month.slice(0, 4) === today.slice(0, 4) ? name : `${name} ${month.slice(0, 4)}`;
}

/** The month after a YYYY-MM. */
export function nextMonth(month: string): string {
  const d = utc(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString().slice(0, 7);
}
