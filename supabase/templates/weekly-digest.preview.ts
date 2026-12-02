/**
 * Renders the weekly email with sample data so it can be looked at in a
 * browser or pasted into a test send. The sample people, companies and
 * stories are made up.
 *
 *   node --experimental-strip-types supabase/templates/weekly-digest.preview.ts [out.html] [--quiet-week]
 *
 * Writes the HTML to out.html (default weekly-digest.preview.html in the
 * current folder) and prints the subject, preheader and plain-text part.
 */
import { writeFileSync } from "node:fs";
import { renderWeeklyDigest, type WeeklyDigest } from "../functions/_shared/email/weekly-digest.ts";

const args = process.argv.slice(2);
const out = args.find((a) => !a.startsWith("--")) ?? "weekly-digest.preview.html";
const quiet = args.includes("--quiet-week");

const now = new Date("2026-11-27T08:00:00+10:30");
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString();

const sample: WeeklyDigest = {
  firstName: "Priya",
  role: "Data Analyst",
  place: "Adelaide",
  weekOf: "2026-11-24",
  newCount: quiet ? 0 : 14,
  jobs: quiet ? [] : [
    { title: "Data Analyst, Customer Insights", company: "Harbourline Energy", location: "Adelaide CBD", salary: "$95k – $110k", postedAt: daysAgo(1), url: "https://www.adzuna.com.au/", matched: ["SQL", "Power BI", "Stakeholder reporting"], remote: false },
    { title: "Junior Data Analyst", company: "Southgate Health Network", location: "Bedford Park", salary: "$78k – $88k", salaryEstimated: true, postedAt: daysAgo(3), url: "https://www.adzuna.com.au/", matched: ["Excel", "Python"] },
    { title: "Reporting Analyst (12-month contract)", company: "Department of Primary Industries", location: "Adelaide", salary: "$52 an hour", postedAt: daysAgo(4), url: "https://www.adzuna.com.au/", matched: ["SQL", "Tableau"], remote: true },
    { title: "Business Intelligence Analyst", company: "Torrens Freight", location: "Wingfield", salary: "$100k – $115k", postedAt: daysAgo(2), url: "https://www.adzuna.com.au/" },
    { title: "Insights Analyst", company: "Coastline Retail Group", location: "Adelaide CBD", postedAt: daysAgo(5), url: "https://www.adzuna.com.au/" },
    { title: "Data & Reporting Officer", company: "University of the South", location: "Mawson Lakes", salary: "$88k – $96k", postedAt: daysAgo(6), url: "https://www.adzuna.com.au/" },
  ],
  stories: [
    { title: "SA public sector opens 400 data and digital roles over the next year", source: "InDaily", url: "https://www.faircopy.au/job-market-news", summary: "Most sit in health and transport, and many take graduates with a portfolio rather than years of experience.", imageUrl: "https://www.faircopy.au/auth-horizon.png" },
    { title: "Analyst pay edges up 3% as Power BI skills stay in short supply", source: "Adzuna market data", url: "https://www.faircopy.au/job-market-news", summary: "Ads asking for Power BI paid about $6k more than those that didn't.", imageUrl: "https://www.faircopy.au/og-image.png" },
    { title: "Why more employers now ask for a short work sample", source: "The Conversation", url: "https://www.faircopy.au/job-market-news" },
  ],
  tracker: { applied: 6, interviews: 1, quiet: 2, next: { company: "Harbourline Energy", role: "Graduate Analyst", when: "Tuesday 2 December at 10am" } },
  market: { medianPay: "$96k", adsChange: "+8%" },
  tip: {
    title: "Rehearse “Tell me about a time you used data to change a decision”",
    body: "It comes up in almost every analyst interview. Ten minutes in Interview Prep gets you a scored answer and one thing to fix.",
    cta: "Practise it now",
    url: "https://www.faircopy.au/interview-prep",
  },
  siteUrl: "https://www.faircopy.au",
  preferencesUrl: "https://www.faircopy.au/settings",
  unsubscribeUrl: "https://www.faircopy.au/unsubscribe?t=sample",
};

const email = renderWeeklyDigest(sample, now);
writeFileSync(out, email.html);
console.log(`Subject:   ${email.subject}\nPreheader: ${email.preheader}\nWrote ${out} (${(email.html.length / 1024).toFixed(1)} KB)\n\n${email.text}`);
