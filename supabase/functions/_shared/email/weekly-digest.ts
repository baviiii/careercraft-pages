/**
 * The weekly email: new jobs for the person's role, their tracker, and the
 * market news that touches it. Marketing mail, so it is only ever sent to
 * people who opted in, and every copy carries a working unsubscribe link
 * (Spam Act 2003: consent, say who's sending, a way out that works).
 *
 * `renderWeeklyDigest` is pure: data in, { subject, preheader, html, text }
 * out. Whatever gathers the data and sends it (a cron Edge Function through
 * Resend) lives elsewhere. Preview it with
 *   node --experimental-strip-types supabase/templates/weekly-digest.preview.ts
 *
 * The HTML follows supabase/templates/README.md: tables, inline styles,
 * 600px, system fonts, one PNG mark, no SVG or JavaScript. The <style> block
 * only adds the phone layout and dark-mode guards. Every client that drops
 * it still gets a readable email.
 *
 * Job titles, companies and news headlines come from Adzuna and feeds, so
 * every string is escaped and every link must be http(s).
 */

export interface DigestJob {
  title: string;
  company: string;
  location?: string | null;
  /** Already formatted, e.g. "$95k – $110k" or "$45 an hour". */
  salary?: string | null;
  salaryEstimated?: boolean;
  /** ISO date the ad was posted. */
  postedAt?: string | null;
  url: string;
  /** Why it suits them, e.g. ["SQL", "Power BI"]: skills from their résumé the ad asks for. */
  matched?: string[];
  remote?: boolean;
}

export interface DigestStory {
  title: string;
  source: string;
  url: string;
  summary?: string | null;
  imageUrl?: string | null;
}

export interface DigestTracker {
  applied: number;
  interviews: number;
  /** Applications that haven't moved in 14 days or more. */
  quiet: number;
  /** The next interview, if one is booked. */
  next?: { company: string; role: string; when: string } | null;
}

export interface DigestMarket {
  /** e.g. "+8%" on last week, already signed. */
  adsChange?: string | null;
  /** e.g. "$102k". */
  medianPay?: string | null;
}

export interface WeeklyDigest {
  firstName?: string | null;
  role: string;
  place: string;
  /** ISO date of the Monday this week starts on. */
  weekOf: string;
  /** Total new ads this week, including the ones shown. */
  newCount: number;
  jobs: DigestJob[];
  stories: DigestStory[];
  tracker?: DigestTracker | null;
  market?: DigestMarket | null;
  tip?: { title: string; body: string; cta: string; url: string } | null;
  siteUrl: string;
  preferencesUrl: string;
  unsubscribeUrl: string;
}

export interface RenderedEmail {
  subject: string;
  preheader: string;
  html: string;
  text: string;
}

/* Palette from design-system.css, the same one the auth emails use. */
const C = {
  page: "#EFEFEA",
  paper: "#F7F7F4",
  card: "#FFFFFF",
  ink: "#14161A",
  soft: "#40454E",
  ash: "#646972",
  line: "rgba(20,22,26,0.12)",
  lineSolid: "#DCDCD5",
  cobalt: "#2A52CC",
  cobaltDeep: "#1E3D9E",
  sky: "#D7E5F7",
  skyDeep: "#B9D0EE",
  sun: "#F4D9A6",
  sage: "#3F7A5C",
  sageSoft: "#E3EEE7",
  wheat: "#8A6620",
  wheatSoft: "#F5EAD2",
};

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MAX_JOBS_FEATURED = 3;
const MAX_JOBS_MORE = 5;
const MAX_STORIES = 3;

function esc(s: string | null | undefined): string {
  return (s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Only http(s) links reach the email; anything else (javascript:, data:) becomes the site. */
function safeUrl(u: string | null | undefined, fallback: string): string {
  try {
    const url = new URL(u ?? "");
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : fallback;
  } catch {
    return fallback;
  }
}

/** Plain-text emails don't need escaping, but a stray newline would break the layout. */
function line(s: string | null | undefined): string {
  return (s ?? "").replace(/\s+/g, " ").trim();
}

function weekLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "This week";
  return `Week of ${d.toLocaleDateString("en-AU", { day: "numeric", month: "long", timeZone: "Australia/Adelaide" })}`;
}

function postedLabel(iso: string | null | undefined, now: Date): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const days = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 86_400_000));
  if (days === 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  return `Posted ${days} days ago`;
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/* ---------- building blocks ---------- */

function p(text: string, style = ""): string {
  return `<p style="margin:0; font-family:${FONT}; font-size:15px; line-height:1.6; color:${C.soft}; ${style}">${text}</p>`;
}

function sectionHead(kicker: string, title: string): string {
  return `
              <tr>
                <td style="padding:36px 32px 14px;">
                  <p style="margin:0 0 6px; font-family:${FONT}; font-size:11px; line-height:1.4; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:${C.cobalt};">${esc(kicker)}</p>
                  <h2 style="margin:0; font-family:${FONT}; font-size:21px; line-height:1.25; font-weight:700; letter-spacing:-0.02em; color:${C.ink};">${esc(title)}</h2>
                </td>
              </tr>`;
}

function button(label: string, href: string, solid = true): string {
  const bg = solid ? C.cobalt : C.card;
  const fg = solid ? C.paper : C.cobalt;
  const border = solid ? C.cobalt : C.skyDeep;
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;">
                    <tr>
                      <td style="background:${bg}; border:1px solid ${border}; border-radius:999px;">
                        <a href="${esc(href)}" style="display:inline-block; padding:11px 22px; font-family:${FONT}; font-size:14px; font-weight:600; line-height:1; color:${fg}; text-decoration:none; border-radius:999px;">${esc(label)}</a>
                      </td>
                    </tr>
                  </table>`;
}

function chip(text: string, bg: string, fg: string): string {
  return `<span style="display:inline-block; margin:0 6px 6px 0; padding:4px 10px; border-radius:999px; background:${bg}; font-family:${FONT}; font-size:12px; line-height:1.3; font-weight:600; color:${fg};">${esc(text)}</span>`;
}

function featuredJob(job: DigestJob, d: WeeklyDigest, now: Date): string {
  const href = safeUrl(job.url, d.siteUrl);
  const where = [job.location, job.remote ? "Remote friendly" : null].filter(Boolean).join(" · ");
  const posted = postedLabel(job.postedAt, now);
  const pay = job.salary ? `${esc(job.salary)}${job.salaryEstimated ? ` <span style="color:${C.ash}; font-weight:400;">(estimate)</span>` : ""}` : "";
  const matched = (job.matched ?? []).slice(0, 4);
  return `
              <tr>
                <td class="fc-pad" style="padding:0 32px 12px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.card}; border:1px solid ${C.lineSolid}; border-radius:14px; border-collapse:separate;">
                    <tr>
                      <td style="padding:20px 22px;">
                        <a href="${esc(href)}" style="font-family:${FONT}; font-size:17px; line-height:1.3; font-weight:700; letter-spacing:-0.01em; color:${C.ink}; text-decoration:none;">${esc(job.title)}</a>
                        <p style="margin:4px 0 0; font-family:${FONT}; font-size:14px; line-height:1.5; color:${C.soft};">${esc(job.company)}${where ? ` &middot; ${esc(where)}` : ""}</p>
                        ${pay ? `<p style="margin:10px 0 0; font-family:${FONT}; font-size:15px; line-height:1.4; font-weight:700; color:${C.ink};">${pay}</p>` : ""}
                        ${matched.length ? `<p style="margin:14px 0 4px; font-family:${FONT}; font-size:12px; line-height:1.4; color:${C.ash};">From your r&eacute;sum&eacute;, it asks for</p><div>${matched.map((m) => chip(m, C.sageSoft, C.sage)).join("")}</div>` : ""}
                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;">
                          <tr>
                            <td style="font-family:${FONT}; font-size:12px; line-height:1.4; color:${C.ash};">${posted ? esc(posted) : "&nbsp;"}</td>
                            <td align="right"><a href="${esc(href)}" style="font-family:${FONT}; font-size:14px; font-weight:600; color:${C.cobalt}; text-decoration:none;">Read the ad &rarr;</a></td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>`;
}

function moreJob(job: DigestJob, d: WeeklyDigest, last: boolean): string {
  const href = safeUrl(job.url, d.siteUrl);
  const meta = [job.company, job.location, job.salary].filter(Boolean).map((s) => esc(s)).join(" &middot; ");
  return `
                    <tr>
                      <td style="padding:14px 0; ${last ? "" : `border-bottom:1px solid ${C.line};`}">
                        <a href="${esc(href)}" style="font-family:${FONT}; font-size:15px; line-height:1.35; font-weight:600; color:${C.ink}; text-decoration:none;">${esc(job.title)}</a>
                        <p style="margin:3px 0 0; font-family:${FONT}; font-size:13px; line-height:1.5; color:${C.ash};">${meta}</p>
                      </td>
                      <td width="28" align="right" style="padding:14px 0; vertical-align:middle; ${last ? "" : `border-bottom:1px solid ${C.line};`}"><a href="${esc(href)}" style="font-family:${FONT}; font-size:16px; color:${C.cobalt}; text-decoration:none;">&rarr;</a></td>
                    </tr>`;
}

function story(s: DigestStory, d: WeeklyDigest, last: boolean): string {
  const href = safeUrl(s.url, d.siteUrl);
  const img = s.imageUrl ? safeUrl(s.imageUrl, "") : "";
  const text = `
                        <p style="margin:0 0 4px; font-family:${FONT}; font-size:11px; line-height:1.4; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:${C.ash};">${esc(s.source)}</p>
                        <a href="${esc(href)}" style="font-family:${FONT}; font-size:16px; line-height:1.35; font-weight:700; letter-spacing:-0.01em; color:${C.ink}; text-decoration:none;">${esc(s.title)}</a>
                        ${s.summary ? `<p style="margin:6px 0 0; font-family:${FONT}; font-size:14px; line-height:1.55; color:${C.soft};">${esc(s.summary)}</p>` : ""}`;
  const rule = last ? "" : `border-bottom:1px solid ${C.line};`;
  if (!img) {
    return `
                    <tr><td colspan="2" style="padding:16px 0; ${rule}">${text}</td></tr>`;
  }
  return `
                    <tr>
                      <td class="fc-stack" width="132" style="padding:16px 18px 16px 0; vertical-align:top; ${rule}">
                        <a href="${esc(href)}"><img class="fc-story-img" src="${esc(img)}" width="132" height="88" alt="" style="display:block; width:132px; height:88px; object-fit:cover; border:0; border-radius:10px; background:${C.sky};" /></a>
                      </td>
                      <td class="fc-stack" style="padding:16px 0; vertical-align:top; ${rule}">${text}</td>
                    </tr>`;
}

function stat(value: string, label: string, first: boolean): string {
  return `<td class="fc-stat" width="33%" style="padding:16px 14px; vertical-align:top; ${first ? "" : `border-left:1px solid ${C.skyDeep};`}">
                        <p style="margin:0; font-family:${FONT}; font-size:24px; line-height:1.1; font-weight:700; letter-spacing:-0.02em; color:${C.ink};">${esc(value)}</p>
                        <p style="margin:4px 0 0; font-family:${FONT}; font-size:12px; line-height:1.4; color:${C.soft};">${esc(label)}</p>
                      </td>`;
}

/* ---------- the email ---------- */

export function renderWeeklyDigest(d: WeeklyDigest, now = new Date()): RenderedEmail {
  const site = safeUrl(d.siteUrl, "https://www.faircopy.au");
  const name = line(d.firstName);
  const role = line(d.role);
  const place = line(d.place);
  const featured = d.jobs.slice(0, MAX_JOBS_FEATURED);
  const more = d.jobs.slice(MAX_JOBS_FEATURED, MAX_JOBS_FEATURED + MAX_JOBS_MORE);
  const stories = d.stories.slice(0, MAX_STORIES);
  const t = d.tracker;
  const browse = `${site.replace(/\/$/, "")}/au-jobs?query=${encodeURIComponent(role)}&location=${encodeURIComponent(place)}`;
  const trackerUrl = `${site.replace(/\/$/, "")}/tracker`;

  const subject = d.newCount > 0
    ? `${plural(d.newCount, `new ${role} role`)} in ${place} this week`
    : `Your week: ${role} in ${place}`;
  const preheader = d.newCount > 0
    ? `${featured.length ? `${featured[0].company} is hiring, and ${d.newCount - 1} more.` : ""} Plus what moved in the market.`.trim()
    : "A quiet week for new ads. Here's what moved in the market instead.";

  const greeting = name ? `Morning, ${esc(name)}.` : "Morning.";
  const lede = d.newCount > 0
    ? `${esc(plural(d.newCount, "new ad"))} for <strong style="color:${C.ink};">${esc(role)}</strong> in ${esc(place)} went up this week. ${featured.length > 1 ? `These ${featured.length} suit your r&eacute;sum&eacute; best.` : ""}`
    : `No new ads for <strong style="color:${C.ink};">${esc(role)}</strong> in ${esc(place)} this week. That happens. Here's the market instead.`;

  const stats: string[] = [];
  /* A big "0" reads as a telling-off, so a quiet week shows only the market. */
  if (d.newCount > 0) stats.push(stat(String(d.newCount), "new ads this week", true));
  if (d.market?.medianPay) stats.push(stat(d.market.medianPay, "typical advertised pay", !stats.length));
  if (d.market?.adsChange) stats.push(stat(d.market.adsChange, "ads on last week", !stats.length));

  const trackerBlock = t && (t.applied || t.interviews || t.quiet || t.next)
    ? `
              ${sectionHead("Your tracker", t.next ? "An interview coming up" : "Where your applications are")}
              <tr>
                <td class="fc-pad" style="padding:0 32px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${t.next ? C.wheatSoft : C.card}; border:1px solid ${C.lineSolid}; border-radius:14px; border-collapse:separate;">
                    <tr>
                      <td style="padding:20px 22px;">
                        ${t.next ? p(`<strong style="color:${C.ink};">${esc(t.next.role)} at ${esc(t.next.company)}</strong>, ${esc(t.next.when)}. Twenty minutes of practice the day before makes a real difference.`, "margin-bottom:14px;") : ""}
                        ${p(`${esc(plural(t.applied, "application"))} out, ${esc(plural(t.interviews, "interview"))}${t.quiet ? `, and <strong style="color:${C.wheat};">${esc(plural(t.quiet, "application"))} quiet for two weeks</strong>. A short follow-up email often gets a reply.` : "."}`, "margin-bottom:16px;")}
                        ${button(t.next ? "Practise for it" : "Open my tracker", t.next ? `${site.replace(/\/$/, "")}/interview-prep` : trackerUrl, !!t.next)}
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>`
    : "";

  const tip = d.tip
    ? `
              <tr>
                <td class="fc-pad" style="padding:36px 32px 0;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.ink}; border-radius:14px; border-collapse:separate;">
                    <tr>
                      <td style="padding:24px 24px 26px;">
                        <p style="margin:0 0 8px; font-family:${FONT}; font-size:11px; line-height:1.4; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:${C.sun};">One thing for this week</p>
                        <p style="margin:0 0 8px; font-family:${FONT}; font-size:19px; line-height:1.3; font-weight:700; letter-spacing:-0.02em; color:${C.paper};">${esc(d.tip.title)}</p>
                        <p style="margin:0 0 18px; font-family:${FONT}; font-size:14px; line-height:1.6; color:#C9CCD2;">${esc(d.tip.body)}</p>
                        <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;"><tr><td style="background:${C.paper}; border-radius:999px;"><a href="${esc(safeUrl(d.tip.url, site))}" style="display:inline-block; padding:11px 22px; font-family:${FONT}; font-size:14px; font-weight:600; line-height:1; color:${C.ink}; text-decoration:none; border-radius:999px;">${esc(d.tip.cta)}</a></td></tr></table>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>`
    : "";

  const html = `<!doctype html>
<html lang="en" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta name="color-scheme" content="light only" />
    <meta name="supported-color-schemes" content="light only" />
    <title>${esc(subject)}</title>
    <style>
      :root { color-scheme: light only; }
      a { text-decoration: none; }
      @media only screen and (max-width: 520px) {
        .fc-pad { padding-left: 16px !important; padding-right: 16px !important; }
        .fc-hero { padding: 28px 20px 24px !important; }
        .fc-hero h1 { font-size: 26px !important; }
        .fc-stat { display: block !important; width: auto !important; border-left: 0 !important; border-top: 1px solid ${C.skyDeep} !important; padding: 12px 4px !important; }
        .fc-stat:first-child { border-top: 0 !important; }
        .fc-stack { display: block !important; width: 100% !important; padding-right: 0 !important; }
        .fc-stack:first-child { padding-bottom: 0 !important; border-bottom: 0 !important; }
        .fc-story-img { width: 100% !important; height: auto !important; max-height: 180px !important; }
      }
    </style>
  </head>
  <body style="margin:0; padding:0; background:${C.page}; -webkit-text-size-adjust:100%;">
    <div style="display:none; max-height:0; overflow:hidden; opacity:0; mso-hide:all;">${esc(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page};">
      <tr>
        <td align="center" style="padding:24px 12px 40px;">
          <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%; max-width:600px; background:${C.paper}; border:1px solid ${C.line}; border-radius:18px; border-collapse:separate; overflow:hidden;">

            <!-- Masthead -->
            <tr>
              <td class="fc-pad" style="padding:22px 32px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="vertical-align:middle;">
                      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                        <td style="vertical-align:middle; padding-right:10px;"><img src="https://www.faircopy.au/brand/faircopy-mark-email.png" width="34" height="34" alt="" style="display:block; width:34px; height:34px; border:0;" /></td>
                        <td style="vertical-align:middle; font-family:${FONT}; font-size:19px; font-weight:700; letter-spacing:-0.02em; color:${C.ink};">Faircopy</td>
                      </tr></table>
                    </td>
                    <td align="right" style="vertical-align:middle; font-family:${FONT}; font-size:12px; line-height:1.4; color:${C.ash};">${esc(weekLabel(d.weekOf))}</td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Hero: the homepage's sky, as flat colour (Outlook ignores gradients and gets the fallback) -->
            <tr>
              <td class="fc-pad" style="padding:0 20px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${C.sky}" style="background:${C.sky}; background-image:linear-gradient(180deg, ${C.skyDeep} 0%, ${C.sky} 55%, #F3E8D3 100%); border-radius:16px; border-collapse:separate;">
                  <tr>
                    <td class="fc-hero" style="padding:36px 32px 30px;">
                      <p style="margin:0 0 10px; font-family:${FONT}; font-size:11px; line-height:1.4; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:${C.cobaltDeep};">Your week &middot; ${esc(role)} &middot; ${esc(place)}</p>
                      <h1 style="margin:0 0 12px; font-family:${FONT}; font-size:32px; line-height:1.1; font-weight:800; letter-spacing:-0.035em; color:${C.ink};">${greeting}</h1>
                      ${p(lede, "font-size:16px; margin-bottom:22px;")}
                      ${stats.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:rgba(255,255,255,0.55); border:1px solid ${C.skyDeep}; border-radius:12px; border-collapse:separate;">
                        <tr>
                          ${stats.join("")}
                        </tr>
                      </table>` : ""}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            ${featured.length ? sectionHead("Worth a look first", "Picked for your résumé") : ""}
            ${featured.map((j) => featuredJob(j, d, now)).join("")}

            ${more.length ? `
              <tr>
                <td class="fc-pad" style="padding:20px 32px 0;">
                  <p style="margin:0; font-family:${FONT}; font-size:13px; line-height:1.4; font-weight:700; color:${C.ink};">Also new</p>
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${more.map((j, i) => moreJob(j, d, i === more.length - 1)).join("")}
                  </table>
                </td>
              </tr>` : ""}

            ${d.newCount > 0 ? `
              <tr>
                <td class="fc-pad" style="padding:20px 32px 0;">
                  ${button(`See all ${d.newCount} on Faircopy`, browse, true)}
                </td>
              </tr>` : ""}

            ${trackerBlock}

            ${stories.length ? `
              ${sectionHead("In the market", `What moved for ${role}`)}
              <tr>
                <td class="fc-pad" style="padding:0 32px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${stories.map((s, i) => story(s, d, i === stories.length - 1)).join("")}
                  </table>
                </td>
              </tr>` : ""}

            ${tip}

            <!-- Footer: who sent it, why, and the way out -->
            <tr>
              <td class="fc-pad" style="padding:36px 32px 30px;">
                <div style="height:1px; background:${C.line}; margin:0 0 20px;"></div>
                <p style="margin:0 0 10px; font-family:${FONT}; font-size:12px; line-height:1.6; color:${C.ash};">You get this because you turned on the weekly email in Faircopy. It follows the role and place in your profile: <strong style="color:${C.soft};">${esc(role)}, ${esc(place)}</strong>.</p>
                <p style="margin:0 0 16px; font-family:${FONT}; font-size:12px; line-height:1.6; color:${C.ash};">
                  <a href="${esc(safeUrl(d.preferencesUrl, site))}" style="color:${C.soft}; text-decoration:underline;">Change role or place</a> &nbsp;&middot;&nbsp;
                  <a href="${esc(safeUrl(d.unsubscribeUrl, site))}" style="color:${C.soft}; text-decoration:underline;">Unsubscribe</a>
                </p>
                <p style="margin:0; font-family:${FONT}; font-size:12px; line-height:1.6; color:${C.ash};">Faircopy &middot; Adelaide, South Australia &middot; <a href="mailto:support@faircopy.au" style="color:${C.ash};">support@faircopy.au</a><br />Job ads via Adzuna. Pay marked estimate is Adzuna&rsquo;s guess, not the employer&rsquo;s.</p>
              </td>
            </tr>
          </table>
          <!--[if mso]></td></tr></table><![endif]-->
        </td>
      </tr>
    </table>
  </body>
</html>`;

  /* The plain-text part: some people read mail as text, and spam filters
     score an email that has no text part worse. */
  const textParts: string[] = [
    `${name ? `Morning, ${name}.` : "Morning."}`,
    d.newCount > 0
      ? `${plural(d.newCount, "new ad")} for ${role} in ${place} went up this week.`
      : `No new ads for ${role} in ${place} this week.`,
    "",
  ];
  if (featured.length) {
    textParts.push("WORTH A LOOK FIRST");
    for (const j of featured) {
      textParts.push(`- ${line(j.title)}, ${line(j.company)}${j.location ? `, ${line(j.location)}` : ""}${j.salary ? ` (${line(j.salary)}${j.salaryEstimated ? ", estimate" : ""})` : ""}`);
      textParts.push(`  ${safeUrl(j.url, site)}`);
    }
    textParts.push("");
  }
  if (more.length) {
    textParts.push("ALSO NEW");
    for (const j of more) textParts.push(`- ${line(j.title)}, ${line(j.company)}: ${safeUrl(j.url, site)}`);
    textParts.push("");
  }
  if (d.newCount > 0) textParts.push(`See all ${d.newCount}: ${browse}`, "");
  if (t && (t.applied || t.interviews || t.quiet || t.next)) {
    textParts.push("YOUR TRACKER");
    if (t.next) textParts.push(`Interview: ${line(t.next.role)} at ${line(t.next.company)}, ${line(t.next.when)}.`);
    textParts.push(`${plural(t.applied, "application")} out, ${plural(t.interviews, "interview")}${t.quiet ? `, ${t.quiet} quiet for two weeks` : ""}.`);
    textParts.push(trackerUrl, "");
  }
  if (stories.length) {
    textParts.push("IN THE MARKET");
    for (const s of stories) textParts.push(`- ${line(s.title)} (${line(s.source)}): ${safeUrl(s.url, site)}`);
    textParts.push("");
  }
  if (d.tip) textParts.push(`ONE THING FOR THIS WEEK: ${line(d.tip.title)}`, line(d.tip.body), safeUrl(d.tip.url, site), "");
  textParts.push(
    "--",
    `You get this because you turned on the weekly email in Faircopy (${role}, ${place}).`,
    `Change role or place: ${safeUrl(d.preferencesUrl, site)}`,
    `Unsubscribe: ${safeUrl(d.unsubscribeUrl, site)}`,
    "Faircopy, Adelaide, South Australia. support@faircopy.au",
  );

  return { subject, preheader, html, text: textParts.join("\n") };
}
