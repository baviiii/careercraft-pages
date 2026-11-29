/**
 * "Add to calendar" for an event with a known day: a standard .ics file made
 * in the browser, which every calendar app opens, or Google Calendar's own
 * "new event" page filled in. It's an all-day entry, because the time the
 * search showed is only text ("6–8 pm") and its time zone isn't known; the
 * time goes in the description, with the listing's words and the link.
 */
import type { NetEvent } from "@/lib/careerCoach";

/** Text as the format wants it: backslashes, commas, semicolons and line breaks escaped. */
const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** A character's size in the file's UTF-8: an emoji is four bytes. */
const bytesOf = (ch: string) => {
  const c = ch.codePointAt(0) ?? 0;
  return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
};

/**
 * Long lines folded as the format asks: at 75 bytes (the first line) and 74
 * after each fold's leading space, never inside a character.
 */
export function fold(line: string): string {
  const parts: string[] = [];
  let part = "";
  let bytes = 0;
  for (const ch of line) {
    const size = bytesOf(ch);
    if (bytes + size > (parts.length ? 74 : 75)) {
      parts.push(part);
      part = "";
      bytes = 0;
    }
    part += ch;
    bytes += size;
  }
  parts.push(part);
  return parts.join("\r\n ");
}

const nextDay = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

/** What the entry says: the time as the listing gave it, the listing's words, and the link. */
const detailsOf = (e: NetEvent) => [e.when.time && `Time: ${e.when.time} (check the page)`, e.about, e.url].filter(Boolean).join("\n\n");

export function eventIcs(e: NetEvent, now = new Date()): string {
  const day = e.when.date.replace(/-/g, "");
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const uid = `${day}-${e.url.replace(/[^a-z0-9]/gi, "").slice(-40)}@faircopy.au`;
  const details = detailsOf(e);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Faircopy//Networking//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${day}`,
    `DTEND;VALUE=DATE:${nextDay(e.when.date).replace(/-/g, "")}`,
    `SUMMARY:${icsText(e.title)}`,
    `DESCRIPTION:${icsText(details)}`,
    `URL:${e.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .map(fold)
    .join("\r\n");
}

/** Hands the event to the browser as a file to open or save. */
export function addToCalendar(e: NetEvent): void {
  const url = URL.createObjectURL(new Blob([eventIcs(e)], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${e.title.replace(/[^\w\s-]/g, "").trim().slice(0, 60) || "event"}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

/** Google Calendar's "new event" page with this one filled in, for people who use it rather than a calendar app. */
export function googleCalendarUrl(e: NetEvent): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${e.when.date.replace(/-/g, "")}/${nextDay(e.when.date).replace(/-/g, "")}`,
    details: detailsOf(e),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
