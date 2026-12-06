# Concerns

Known issues parked on purpose. **None of these crash anything** — they're
decisions to make when there's time, not bugs to chase now.

Add to this file rather than fixing mid-ship.

---

## 1. Guests get more résumé parses than free accounts

**Found:** 2026-09-19, while opening `parse-resume` to guests.

| Who | Text parses |
|---|---|
| Guest, no account | 10 per hour, forever |
| Free account | **3 per month** |

The free-plan number comes from `plan_limits` (seeded in
`supabase/migrations/20260821000100_plans_and_limits.sql`): free plan,
resource `parse-resume`, `monthly_limit 3`, `hourly_limit 3`.

Guest limits are in `supabase/functions/parse-resume/index.ts`
(`GUEST_HOURLY_PER_IP = 10`, `GUEST_HOURLY_TOTAL = 500`).

**Why it matters:** signing up is currently a downgrade for this feature.
Anyone who hits the wall learns to log out instead.

**Not urgent because:** nothing breaks, and until there's real signup traffic
nobody hits 3/month anyway.

**Decide later:** raise the free plan's `parse-resume` limits (a small
migration), or lower the guest allowance below the free plan's. Leaning
towards raising free — a parse is cheap and it's the moment someone decides
the product works.

---

## 2. Azure Document Intelligence — dead code paths, live credentials

**Found:** 2026-09-19.

No code calls Azure DI anymore. It was removed with the decommissioned
CareerCraft Azure estate; `parse-resume` uses gpt-4o-mini vision instead.
Verified: no `analyzeDocument`, no `prebuilt-*`, no DI endpoint call anywhere
in the repo.

**But the setup plumbing still references it:**

- `set-supabase-secrets.ps1` (lines ~32-34) and `set-supabase-secrets.sh`
  (~29-31) still push `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT` and `_KEY` to
  Supabase.
- `.env.example:20` is the only one that's correct — says REMOVED.

**Half resolved 2026-09-27:** `supabase/RAG-ENV-SETUP.md` claimed at line 112
that `parse-resume` used Azure Document Intelligence. That file is deleted —
along with the rest of the Azure-Functions-RAG docs, which described a
retrieval path the code no longer has. Only the two secrets scripts are left.

**Why it matters:** setting up a fresh environment from these scripts/docs
provisions and wires a service nothing uses. Relevant now that Azure has been
recommissioned a different way — the stale docs describe the old shape.

**Not urgent because:** setting an unused secret costs nothing and breaks
nothing.

**Decide later:** strip DI from the two secrets scripts. Unrelated:
`DocumentIntelligenceVisualizer` in
`CareerExplorer.tsx` / `TryUs.tsx` is a Horus-era React component, same words,
nothing to do with Azure DI — leave it alone.

---

## 3. The CI typecheck gate doesn't check anything

**Found:** 2026-09-20.

`.github/workflows/deploy.yml:59` runs `npm run typecheck`, which is
`tsc --noEmit` with no project flag. That resolves to `tsconfig.json`, which
has `"files": []` and only project references — so it compiles **zero files**
and always passes.

The real check is `npx tsc --noEmit -p tsconfig.app.json`, which currently
reports **14 errors** (all pre-existing, spread across `useEnterpriseRAG`,
`usePersonalization`, `usePlansAdmin`, `pdfExport`, `resumeParser`,
`UserManagement`, `Settings`, `NextGenInsights`).

**Confirmed again 2026-09-27**, and it bites: `npm run typecheck` passed clean
immediately after a dead-code sweep that had deleted a component still imported
by `DocumentIntelligenceVisualizer`. `npx vite build` caught it in 2.5 seconds
with an `UNRESOLVED_IMPORT`. Until the script is fixed, **`vite build` is the
gate** — never trust `typecheck` to tell you a deletion was safe.

**Why it matters:** this is how a real bug survived — `creative.tsx` passed
`maxLines` as a prop instead of a style, react-pdf silently ignored it, and
the only thing reporting it was a typecheck nobody was running.

**Not urgent because:** the errors are pre-existing and none of them crash at
runtime today.

**Decide later:** point `typecheck` at `tsconfig.app.json` — but fix or
baseline the 14 errors first, or CI starts failing every deploy immediately.

---

## 4. Smaller notes from the same change

- **Guest résumés go to Azure with no account.** Names, phones, emails, and
  referees' contact details — referees being third parties who never agreed to
  anything. The privacy policy should cover guest processing. This is the one
  here with legal rather than technical consequences.
- **The regex fallback hides breakage.** If `parse-resume` is misconfigured,
  guests silently get bad parses instead of errors. Watch `[parse-resume]`
  logs after deploying rather than assuming silence = working.
- **Per-IP rate limiting may be soft.** The IP comes from `x-forwarded-for`.
  Unverified whether Supabase replaces or appends it — if it appends, the
  10/hour per-IP limit is forgeable. The global 500/hour bucket is the one
  that actually holds, so cost stays capped either way.
- **The global bucket is deniable.** One attacker burning 500/hour drops every
  real guest to the regex fallback. Deliberate trade: caps money, not
  availability.
- **No alerting on any of it.** Nothing tells you when the global cap
  saturates.
- **60k accepted, 15k actually read.** `JsonBodySchema` takes up to 60,000
  characters but the prompt only sees `MAX_INPUT_CHARS` (15,000 — roughly a
  5-6 page résumé, so ~3.5x a normal one). A longer paste is silently
  truncated with no signal. Either stop accepting more than is read, or tell
  the user it was cut.
- **No test runner exists.** `careercraft-web` has no vitest/jest configured
  at all, so "add tests for the guest vs auth branching" means standing up the
  harness first — not a quick win. Untested: `optionalUser`, guest/auth
  branching, rate-limit keys, and the references/awards/volunteer/publications
  mapper.

---

## 5. The only in-repo chat guardrails were dead code

**Found:** 2026-09-27, during the dead-code sweep.

`src/lib/careerGuardrails.ts` held `CAREER_SYSTEM_DISCLAIMER` and
`CAREER_SAFETY_RULES` — explicit refusals for medical, legal and financial
advice, plus "do not invent SA Government programs". Nothing imported it, and
that text existed nowhere else in the repo. So those rules were not being
applied anywhere. Deleted with the rest of the dead code.

Live prompts come from the database via `promptLoader.ts`, falling back to
`FALLBACK_CAREER_PROMPT` in that same file. The fallback covers tone, sourcing
and structure — it does **not** carry any refusal rules.

**Why it matters:** the chat surface will answer a medical or legal question if
the DB prompt does not tell it not to, and the repo no longer contains the text
that says it shouldn't.

**Not urgent because:** the DB prompt may well carry equivalent rules — it is
admin-editable and has been edited. This is unverified, not known-broken.

**Decide later:** read the live `career` prompt row in Supabase. If it has no
refusal section, paste one in — it is a text edit in `/admin`, not a deploy.
The deleted wording is recoverable from git history if you want it verbatim.

---

## 6. `strictNullChecks` is off, so optional fields are unenforced

**Found:** 2026-09-27, while making `SkillDemand.demand` optional.

`packages/careercraft-web/tsconfig.json` sets `strictNullChecks: false` (also
`noImplicitAny: false`, `noUnusedLocals: false`, `noUnusedParameters: false`).

Marking a field optional therefore changes **nothing** the compiler checks.
`skill.growth.toFixed(1)` on `growth?: number` compiles clean and throws at
runtime. Three such sites existed in the intelligence panels and had to be
found by grep; one of them — `ExecutiveSummary`'s `topCareer?.growth.toFixed(1)`
— optional-chained the object but not the field, and had been printing
`NaN% projected growth` in production for as long as any career lacked a figure.

Combined with #3 (the typecheck script compiles zero files), the
practical position is that **nothing** checks nullability in this codebase.

**Why it matters:** the honest-data work depends on absent figures being
absent. Every `?` added to a type is a promise the compiler is not keeping, so
each one needs a manual sweep of its readers.

**Not urgent because:** turning `strictNullChecks` on now would surface a large
backlog at once, and the 14 errors in #3 are not even being read yet.

**Decide later:** fix #3 first so the gate runs at all. Then enable
`strictNullChecks` and work the list down, or enable it for `src/contexts` and
`src/components/intelligence` only, where the honest-data invariants live.

---

## 7. The 20-industry list still flattens the profile

**Found:** 2026-09-30, while adding meaning-based ranking.

`INDUSTRIES` in `useUserProfile.ts:727` is 20 fixed values, and
`normalizeIndustry` forces the AI's inference onto one of them at onboarding.
A résumé reading "aged care nursing" is stored as `Healthcare`; the original
wording is gone before anything downstream sees it.

**Measured impact — small, and smallest where it matters:**

| Case | With the signal | Without | Cost |
|---|---|---|---|
| Strong match (all signals) | 98 strong | 97 strong | **1 pt** |
| Good match | 93 strong | 91 strong | **2 pts** |
| Career changer | 71 good | 62 good | 9 pts |
| **Partial match** | **79 strong** | **72 good** | **7 pts — band flips** |

`matchLevel`'s saturating curve is why. Ten raw points are worth 1–2 match
points on a job that already fits and 8–25 on one that barely does — so the
signal matters *least* at the top of the list, which is the part users read.

It is also additive-only: a miss costs 10 points and can never award them
wrongly or hide a job. And the embedding barely depends on it — industry is one
word out of roughly twenty-five in the profile text, while the job titles and
skills that actually identify someone go through as free text.

**Why it matters anyway:** the one case that moves is a *partial* match flipping
good → strong, which is the middle of the range where people make judgement
calls. And the profile feeds jobs, news, trends and résumé advice alike, so the
flattening is inherited everywhere rather than being local to one screen.

**Not urgent because:** it is a 1–2 point effect on the results anyone actually
looks at, similarity now covers the thin-signal cases that used to depend on it,
and `industryMatches` scores 14/14 against the category labels it was tested on.

**Decide later — cheapest fix first, and it is nearly free.** `persona.vertical`
already holds the unflattened sector ("Public Health", "Aged Care", "FinTech"):
extracted by `onboard-analyze`, kept by `normalize.ts:267`, persisted inside
`ai_persona` (`onboarding-api.ts:179`), and already read at
`usePersonalization.ts:417` for the accent theme. Nothing else uses it. Adding
it to `getProfileEmbeddingText` is about two lines and recovers the lost nuance
with no migration, no new AI call and no list to maintain.

Only if that proves insufficient: let `industry` be free text, or widen the
list. Both are larger than the problem currently justifies.

**Related:** `AustralianJobs.tsx:89` declares its own second `INDUSTRIES` list —
10 values, different from the canonical 20 — which can drift from it. Also
`industryMatches`'s synonym list was written against Adzuna category labels that
were *predicted, not observed*; their `/categories` endpoint needs a key. The
jobs page logs unmatched categories in dev so the real ones surface.

---

## 8. Résumé content that doesn't fit the 12 sections is dropped

**Found:** 2026-10-11, while rebuilding the cover letter page.

The builder (`ResumeData`, `features/resume-builder/types.ts:94`) has 12 fixed
sections: contact, summary, experience, education, skills, projects,
certifications, referees, languages, awards, volunteering, publications. Users
can add as many *entries* as they like, but not a section of their own. The
parser, the import mapper and the shared reader (`formatResumeDataAsText`)
all carry those 12, so the main path is sound. What falls through:

- **No custom section.** Work rights / visa status, Working With Children or
  police checks, memberships, interests, availability have nowhere to live.
- **The parser discards them on upload.** `parse-resume` is told "if something
  cannot be placed in a proper field, leave it out". A WWCC survives only if the
  model files it under certifications; "Working rights: Permanent Resident" is
  simply gone.
- **Smaller field drops.** Education's field of study is stored in the
  `location` slot (`mapEdgeParsedToAIResumeData`), and its achievements and
  start date are dropped. The shared reader leaves out the website, volunteer
  dates, award and publication descriptions, certification expiry, and referees
  entirely (possibly on purpose, to keep referee contact details away from the
  model, but nothing says so).

**Why it matters:** the builder's promise is that anyone can put down whatever
their career has. And personalisation reads the résumé through the same reader,
so it inherits the gaps. Two that matter for matching are lost entirely: **work
rights** (not captured anywhere, though work-rights filtering is part of the
Australian positioning) and **languages** (on the résumé, never stored on the
profile).

**Not urgent because:** nothing crashes, the 12 sections cover most résumés, and
the AI features still get the core of every résumé.

**Decide later, cheapest first:**
1. Parser puts unplaced content into an "Other" bucket instead of deleting it;
   the reader prints every field; field of study gets its own slot. Invisible,
   small.
2. A custom section with the user's own heading in the builder. Every template
   and its react-pdf port would need to render it, so size how much the
   templates share first.
3. Work rights and languages on the profile: onboarding extracts them, Settings
   edits them, job matching filters on work rights.

---

## 9. Deleting an account leaves its coach conversations in Horus

**Found:** 2026-10-12, while making "Delete account" actually delete.

`delete-account` (edge function) + `delete_user_data()` (migration
20261012010000) remove every row Faircopy holds for the user, then the login.
But the career coach runs on Horus, which stores each conversation itself
(`ChatSession` / `ChatMessage` in horus-platform's schema). Horus has no
endpoint to delete a session, so those conversations stay there after the
Faircopy account is gone. They aren't linked to the user by id on Horus's side,
but the messages can contain anything the person typed.

**Why it matters:** the privacy policy promises deletion. It now says plainly
that coach conversations are held by the AI service and are removed on request
via privacy@faircopy.au, so the promise is honest, but it's manual.

**Not urgent because:** the policy is accurate, requests can be handled by hand,
and there are no users yet.

**Decide later:** add `DELETE /api/sdk/chat/sessions` to Horus (tenant-scoped,
by session id), have Faircopy remember the coach session ids it creates, and call
it from `delete-account` before `delete_user_data()`. Then drop the
"email us" line from the policy.

---

## 10. Purple-to-cyan gradient buttons

**Found:** 2026-10-11, rebuilding the job tracker. **Partly fixed 2026-10-14.**

`CraftButton` (components/craft/AppPrimitives.tsx) used to add `ds-btn
ds-btn-primary`, which design-system.css (loaded after craft.css) painted as a
#635bff → #14b8ff gradient pill with spaced mono capitals. It now renders the
cobalt `cc-action` pill, so every Craft dialog matches the tracker and Browse
Jobs. TrackerButton is gone.

**Still there:** the shadcn `Button` (components/ui/button.tsx) default and
`hero` variants also use `ds-btn-primary`. About 30 files use it, mostly the
older Career Insights, Market News and landing components with their own dark
styling.

**Decide later:** recolour those when each page gets its redesign, rather than
changing the shared shadcn button blind.

---

## 11. The job tracker's "email automation" settings did nothing

**Found:** 2026-10-11, rewording the tracker.

The tracker had an "Automation settings" strip and dialog (email sync,
confidence threshold, auto-apply). There is no inbox connection: nothing reads
`email_sync_enabled`, and auto-apply never fires because the only caller (the
"Got an email about this job?" box) always sends `requireConfirm: true`. The
strip and dialog are removed from the page; the settings table, the
`get_settings` / `save_settings` actions in `job-email-events`, and
`useJobAutomation`'s settings functions are still there, unused.

**Cleaned up 2026-10-14:** the get_settings / save_settings actions, the
settings code in useJobAutomation and the JobAutomationSettings type are
gone; classify_email only ever suggests a stage now. The
`job_automation_settings` table is still in the database, unused.

**Decide later:** drop the table in a migration (it holds only switch
positions). If inbox sync is ever built (Gmail API, or a forwarding
address), design its settings around what it really does.

---

## 12. Market News invents its trends, and isn't Australian-first

**Resolved 2026-10-18:** page rebuilt as `features/market-news/`. News now
comes from Australian publishers' RSS feeds (`job-news/feeds.ts`; the Currents
key had been dead since April), and Analytics/Insights became one "Your
market" tab of Adzuna's own AU figures (`job-news/market.ts`). Leftovers are
in #16. Original note kept below.

**Found:** 2026-10-14, cleaning up the old job feed.

The page (`/job-market-news`, pages/JobMarketNews.tsx) has three tabs:

- **News** comes from Currents API, searched by keyword ("Australia recruitment
  hiring", "Australia wages salary" and seven more topics), English only, cached
  in `news_articles`. Keyword search means "articles mentioning Australia",
  which can be overseas outlets; it's newest-first with no Australian-first
  ordering. The 6-hourly refresh (`.github/workflows/news-refresh.yml`) has
  been failing for lack of `SUPABASE_SERVICE_ROLE_KEY`, so news only refreshes
  when someone opens the page on a stale cache.
- **"Analytics"** (TrendsTab, job-news `fetch_trends`) shows growth figures
  from a hard-coded table ("AI +85%", "Recruiter -15%"); any role not in the
  table gets `Math.random() > 0.5 ? 5 : -3`. It also still pulls Arbeitnow
  (European) and unfiltered Remotive listings into "Australian" counts.
- **Insights** (InsightsTab, `fetch_insights`) gives skills a rule-made
  "growth" (15/8/3%) and shows fixed sentences to everyone: "Tech sector
  showing 12% growth in job postings this month", "Learn React & TypeScript".

**Why it matters:** these are presented as market facts. Same honesty problem
Browse Jobs had.

**Not urgent because:** few people reach that page yet, and the fix is a page
rebuild, not a patch. Deliberately out of scope while the current batch ships.

**Decide later (proposed):**
- News: keep world news but tag each article Australian or World and show
  Australian first; check whether Currents can filter by country; add the
  GitHub secret so the refresh runs.
- Replace "Analytics" and "Insights" with one honest "What's in today's ads"
  view from Australian Adzuna listings (counts, most-asked-for skills, pay
  where listed), and start saving a daily snapshot so real, dated trends exist
  after a few weeks.
- Look at what articles actually come through (signed-in, read-only) before
  designing.

---

## 13. No usage analytics or error monitoring

**Found:** 2026-10-11 overnight review (FAIRCOPY-REVIEW.md, 3.2); discussed
again 2026-10-14.

Nothing records sign-ups, what people use, where they drop off, or when
something breaks, in the browser or the edge functions.

**Why it matters:** the soft launch exists to learn exactly this.

**Not urgent because:** there are no users yet. Do it before the soft launch.

**Decide later (proposed):**
- PostHog for usage (free tier is plenty; session replay shows where people
  get stuck) plus Sentry for errors (free tier). The user creates both
  accounts and supplies the public project keys.
- Track about ten moments: signed up, finished onboarding, built a résumé,
  exported a PDF, ran an ATS check, wrote a cover letter, saved a job, moved
  a job, started interview practice, used the coach.
- Gotchas: allow their domains in the CSP in vercel.json (the root one; the package copy was removed 2026-10-24) or they're
  silently blocked; say in the privacy policy that both store data in the US
  or EU; mask résumé text and form inputs in session replays.
- Roughly half a day to a day for both.

---

## 14. Email forwarding for the tracker (idea, parked)

**Discussed:** 2026-10-14, after removing the email-automation settings (#11).

Each user gets a private address (e.g. `jobs-<code>@faircopy.au`). When a
recruiter replies to their own inbox, they can forward it there; Faircopy reads
only that email, matches it to a tracked job and suggests the stage ("SA
Health replied: looks like an interview invite. Move to Interview?").

Nothing is tracked automatically: people apply and receive replies with their
own email as now, and only what they choose to forward is read.

**How it would work:** Cloudflare Email Routing (already handling faircopy.au)
→ a free Cloudflare email worker → a Supabase function that reuses
job-email-events' classifier → a suggestion in Up next. A private address per
user, one line in the privacy policy. About 1-2 days; $0 to run. The fiddly
part is matching an email to the right job (agencies, odd sender names), with
"which job is this about?" as the fallback.

**Not urgent because:** the "Got an email about this job?" paste box already
does the useful part by hand, so forwarding adds little until people use the
tracker weekly.

**Decided 2026-10-14: don't build it.** Forwarding a reply is about as much
work as opening the tracker and tapping "Got an interview" on the card, so it
moves the task rather than removing it; most people wouldn't bother. Only
connecting the inbox (Gmail/Outlook) removes the work, and that needs
Google's security review and a lot of user trust. Off the table for now.

**Better direction, later:** keep the update one tap and let Faircopy do the
remembering. Up next already nudges ("No word from Hays in 16 days"). A
weekly "Any news on these 3 jobs?" email with one-tap buttons per job
(Interview / No reply yet / Didn't work out) would update the tracker without
opening the app. Needs faircopy.au mail to stop landing in spam first.

---

## 15. "Show more" skips results when a search uses profile phrasings

**Found:** 2026-10-14, code review of the Browse Jobs rebuild.

job-search runs up to three phrasings of the profile role (`terms`), merges
them, and keeps the first page's worth (50). The rest of terms two and three
on page 1 are dropped, and "Show more" asks every term for page 2, so up to
~100 matching ads in the middle can never be reached. It affects Browse Jobs
(only on the profile's own role) and the tracker's Find more jobs.

**Not urgent because:** page 1 still shows the 50 best-merged results, and an
explicit search (anything typed) uses one term and pages correctly.

**Decide later:** return the whole merged set for page 1 when there are
several terms, or page each term separately on the client. Check
attachSimilarity's batch size before returning more than 50.

---

## 16. Leftovers from the Market News rebuild

**Found:** 2026-10-18, rebuilding Market News.

- **`news-refresh.yml` is now redundant, and couldn't work anyway.** fetch_news
  re-reads the feeds itself when stored news is over 3 hours old. The workflow
  also sends the service-role key, which job-news' `requireUser` rejects with
  401, so it would fail even with the secret set. Delete it, or give
  prefetch_news a service-role path if a scheduled refresh is ever wanted.
- **Adzuna's stats endpoints are untested against live keys.** histogram,
  top_companies, geodata and history are parsed defensively (a block that
  doesn't parse is hidden, not faked), but the local `.env` keys for Adzuna and
  Currents both fail auth, so the shapes were never checked against a live
  response. Open "Your market" once after deploying.
- **102 old Currents rows in `news_articles`** (all April 2026, mostly
  non-Australian). Hidden by fetch_news' 90-day window; safe to delete.
- **Dead job-news actions:** `analyze_trends`, `fetch_jobs`,
  `fetch_news_legacy`, `get_categories`, `get_salary_data` have no caller in the
  web app. `fetch_au_jobs` still mixes Remotive/Arbeitnow listings and feeds
  useJobCounts / CareerExplorer / MarketTrends.
- **CSP `connect-src`** in the root vercel.json still lists currentsapi, remotive and
  arbeitnow, which the browser no longer calls.
- **Stories are re-embedded on every request.** fetch_news sends each page
  of stories (30) to Horus for "closeness to you" every time, though stored
  stories never change. Saving each story's embedding once, at refresh, would
  cut that to the profile alone.

**Not urgent because:** none of these show anything wrong to a user.


---

## 17. Bullet rewrite can add a number that wasn't in the bullet

**Found:** 2026-10-19, checking claims for the public tool pages.

`supabase/functions/rewrite-resume/index.ts` (BULLET_SYSTEM) tells the model
"Results can be approximate: '~20 users', 'around 30%'". Fed "Responsible for
wound care", it may come back with a percentage the person never achieved.
The tool page (/tools/bullet-rewrite) says so plainly and tells people to
check every number, rather than claiming it never invents figures.

**Not urgent because:** the person reviews and copies every rewrite by hand,
and the page is honest about it.

**Decide later:** drop the approximate-results line, or have the rewrite mark
an invented figure (e.g. "[add your number]") instead of filling one in.

---

## 18. Signed-in pages still load the PDF renderer and pdf.js up front

**Resolved 2026-10-24:** the ATS check, cover letters, My Résumés and
onboarding now load them on demand too; text parsing moved to
`lib/resumeParseApi.ts`. Original note kept below.

**Found:** 2026-10-21, speed pass on the public pages.

The résumé builder now loads `lib/pdfExport` (~830 KB gzipped) and
`lib/resumeParser` (pdf.js + mammoth, ~130 KB) only when they're used.
AnalysisPage, CoverLetterPage, MyResumesPage and OnboardingPage still import
them statically, so those pages download both on first open.

**Not urgent because:** they're behind sign-in, so they don't affect search
or first impressions, and the files are cached after the first visit.

**Decide later:** the same change as the builder: `await import(...)` inside
the upload, parse and export handlers.

---

## 19. Deleting an account deletes its AI spend history

**Found:** 2026-11-04, building `/admin/usage`.

`token_usage_ledger.user_id` is `ON DELETE CASCADE`, and `delete_user_data`
lists the ledger too. So when someone deletes their account, every call they
made disappears from the ledger, and past totals on `/admin/usage` (tokens,
estimated cost, spend by plan) drop after the fact.

**Why it matters:** for auditing, last month's cost should not change because
a user left this month. It will not match the provider invoice.

**Not urgent because:** there are a handful of accounts and almost no
deletions, and estimated cost is already an estimate.

**Decide later:** change the foreign key to `ON DELETE SET NULL` (and take the
ledger out of `delete_user_data`). The rows keep tokens, model and feature but
lose any link to the person, so the privacy promise still holds. Those rows
then show up under "No user" alongside test scripts; add a
`metadata.deleted_account` flag if the two need telling apart.

## 20. Gaps left in bans and IP blocks

**Found:** 2026-11-06, in the review of the admin user-management change.

What a ban or an IP block does not reach yet:

- **Storage and Realtime.** The data API gate (`check_request`) only runs for
  PostgREST. A banned user's access token keeps working against Storage and
  Realtime until it expires. That is an hour at most: their sessions are
  ended, so the token can't be refreshed.
- **Interview coach traffic through the MCP server.** It reaches Horus without
  going through our edge functions, so only a ban stops it, not an IP block.
- **Every signed-in edge call makes two `access_check` lookups.** `handler()`
  checks the IP, then `verifyUserToken` checks the user. Each is cached for
  30 s per isolate, but a cold isolate pays two database round trips before
  the function runs. One `access_check(ip, userId)` call per request would
  halve that.
- **Blocking an edge function's own outbound address.** Edge functions call the
  data API with the user's token, so `check_request` sees their outbound
  address. Block a range that happens to include one and user-scoped database
  calls from that function start failing. Supabase doesn't publish those
  ranges (Deno Deploy), and blocks are limited to /16 or narrower, so this is
  unlikely. Don't block hosting-provider ranges.

**Why it matters:** a ban is close to total but not quite, and every request
pays a little extra time.

**Not urgent because:** every account action and AI feature goes through the
gated paths, and the round trips are cached.

---

## 21. Learning → Resources leans on Hacker News, and lets a launch through

**Resolved for Resources 2026-12-04:** the kit (`build_resource_kit`, live
since 2026-11-29) no longer uses Hacker News or Reddit posts at all: its shelf
of checked books, courses and practice replaced them (see #27). Still open: the
last bullet below. `find_proven_resources` and `get_proven_tips` stay for MCP
clients, and `findEvidence`'s on-topic-but-not-evidence thread is still the
"proof" on interview feedback, certification moves and concept explanations.
Original note kept below.

**Found:** 2026-11-27, answering where the Resources tab's links come from.

The tab calls the coach's `find_proven_resources` (interview-coach-mcp,
`src/tools/proof.ts`). The list fills in this order: a Hacker News search
(tech jobs only), then the career knowledge base, Reddit (no Reddit app key on
the Lambda, so blocked), Hacker News again, and Wikipedia (which gives no
resources). It never uses the web search or YouTube that Study's rows use.

- The second Hacker News pass (`adapters/research/hackernews-research.ts`)
  doesn't drop "Show HN" launches; the first does (`isLaunch`). For
  "Full-Stack Developer" the first pass kept nothing and the second let
  through "Show HN: Interviews Chat – Never bomb another job interview with
  this AI copilot", shown as "Community-recommended for this field".
- The coach's own suggestions only run when nothing at all was found, so one
  weak result like that stops them.
- A proven tip with no post behind it gets a popular Hacker News thread about
  "<job> interview", picked by a hash of the tip (`findEvidence` in
  `adapters/grounding/hackernews-client.ts`). It's on the topic, not evidence
  for that tip, but it shows as the tip's source.

**Why it matters:** the tab says "Community-vetted material" and "the real
source behind each one". A product launch and a thread picked at random are
neither.

**Not urgent because:** nothing breaks, and Study's rows already give good
per-skill links from the web search and YouTube.

**Decide later:** whether Resources uses Study's web search and YouTube, folds
into Study, or becomes where Guidance's gaps point. The `isLaunch` filter is a
one-line fix whichever way it goes.

---

## 22. Signing out leaves the last person's results in the page's cache

**Found:** 2026-11-29, in the review of the Resources kit.

Signing out navigates to `/auth` without reloading, and nothing clears
react-query's cache (`App.tsx`: 5 min fresh, kept 30 min). Many query keys
don't include the user: `["coach-saved", type, job, level]` (saved Guidance,
study plans, kits) and `MY_RESOURCES_KEY`, among others. If someone else signs
in on the same tab and opens a page for the same job, they see the last
person's cached result until it's fetched again, which is up to 5 minutes for
a fresh entry. Some queries already avoid this with `staleTime: 0, gcTime: 0`
(practiceData's stories and answers). The Resources kit clears its own
in-memory builds on `SIGNED_OUT`.

**Why it matters:** a shared or library computer can show one learner's
Guidance gaps or saved links to the next.

**Not urgent because:** it takes a sign-out and a different sign-in in the same
tab within minutes, for the same job. The fix is one `queryClient.clear()` on
`SIGNED_OUT` in `App.tsx`, but every page's loading behaviour after sign-in
should be checked when it's added.

---

## 23. The coach's other REST routes stop at the MCP SDK's 60 s

**Found:** 2026-11-29, in the review of the Resources kit.

interview-coach-mcp's REST bridge (`callTool` in `src/server.ts`) uses the MCP
SDK's 60 s request timeout unless a route sets its own. Only
`/api/resources/kit` does (240 s). A tool that runs past 60 s returns a 500 to
the page while it keeps running, and it may still save its result. The Lambda
allows 300 s (`mcp_timeout_seconds`).

**Why it matters:** a slow model call (each may take up to `LLM_TIMEOUT_MS`,
60 s) plus research can pass 60 s on Guidance or the study plan, and the page
shows an error for work that finished.

**Not urgent because:** no route is known to pass 60 s in normal use.

**2026-12-02:** Networking's two builds now have 240 s too, but
`/api/linkedin` and `/api/networking/prep` run on the 60 s default with the
deep model. A real LinkedIn try took about 10 s, so this is headroom, not a
seen failure. Both save their result, so a reload shows what timed out.

## 24. Web searches aren't covered by the per-person AI cap

**Found:** 2026-12-02, in the review of main after the Networking and LinkedIn
pushes.

The coach's web searches (Networking's events, Groups to join, the Resources
kit, Study's web links) go straight to the AWS AgentCore web search on
Faircopy's AWS account. Horus's per-person daily cap only counts model calls,
so searches sit outside it. Their limits are `allowNewSearch` (6 new builds an
hour per learner, per feature) and the 60-a-minute rate limiter, and both live
in the memory of each Lambda copy: several copies at once multiply them, and a
cold start resets them. The code says so (`tools/videos.ts`).

**Why it matters:** one person with a free account and a script could run far
more searches than the hourly limit suggests, on the AWS bill.

**Not urgent because:** it needs a signed-in, email-confirmed account,
remembered searches cost nothing, and at today's traffic there are few copies.

**Decide later:** a shared counter (a Supabase RPC like `consume_plan_quota`,
or searches counted in the usage ledger) before paid marketing or a uni pilot.

## 25. Networking and LinkedIn: not yet seen on real data, and model leftovers

**Found:** 2026-12-02, in the review of main after the Networking and LinkedIn
pushes.

- Groups to join hasn't been seen with real Facebook, Reddit or LinkedIn
  search results: the AWS sign-in on the dev machine had expired. The first
  live visit to Networking builds them.
- The LinkedIn page's PDF reading was tested on a made-up two-page PDF laid
  out like LinkedIn's, not on a real "Save to PDF" file.
- An event pick's "why" can claim what the event covers from the learner's
  gaps rather than the listing (seen: a GDG night said to cover "prop mutation
  risks").
- "From the listing" is clipped to 420 characters in the coach before the
  site strips Markdown, so picture and link syntax uses up some of them.
- LinkedIn's "fix on your LinkedIn" list can still end with a small date
  nitpick.

**Why it matters:** quality, not correctness. Nothing here breaks a page.

**Decide later:** look at real group results after a few live visits; the
"why" and the clipping are both small coach fixes (prompt rule, clean before
clipping).

## 26. The weekly email's switch is on by default

**Found:** 2026-12-02, looking at the weekly email renderer another session
wrote (`supabase/functions/_shared/email/weekly-digest.ts`, not committed yet).

Settings' `email_weekly_digest` defaults to `true` (`useUserProfile.ts` and
migration `20251214000001`). The renderer says it's only ever sent to people
who opted in, as the Spam Act 2003 requires, but a switch that starts on isn't
an opt-in: ACMA doesn't count a box ticked for you as consent.

**Why it matters:** mailing everyone on the default would be marketing without
consent, and spam complaints would hurt faircopy.au's already weak mail
reputation.

**Not urgent because:** nothing sends the email yet.

**Decide later:** when the sender is built, mail only people who turned it on
themselves (keep an opted-in time), or flip the default with a migration.

## 27. Resources' shelf is thin with the coach's model, and needs Open Library up

**Resolved 2026-12-06** by Resources v3 (#28): the coach no longer names things from memory; it chooses among real search results, on Sonnet 4.6. What's left is in #28.

**Found:** 2026-12-03, trying the shelf step on five jobs before building the
page (developer, registered nurse, electrician, accountant, primary teacher).

The coach's model (Claude Haiku 4.5 through Horus, for both "fast" and "deep")
names real classics for some jobs (*Learning React*, *The Pragmatic
Programmer*, Tomlinson on differentiation, *Storytelling with Data*, react.dev,
the ATO's GST pages) but makes up many courses, apps and pages (an "ISBAR
Handover Simulator", "RxCalc", a React problem set on LeetCode). The checks drop
what they can't confirm, so a shelf ends up with about 1 to 4 things per job,
mostly books and official sites, where it has room for 10.

- A book is only kept when openlibrary.org answers. It was down for hours on
  2026-12-03 (covers.openlibrary.org and archive.org still answered). A
  refresh whose shelf comes back empty keeps the saved one, but a first build
  during an outage has no books.
- The page check fetches each named page. Sites that turn the checker away
  (ahpra.gov.au and nursingmidwiferyboard.gov.au answer "Request Rejected") or
  draw their page with script (freecodecamp.org/learn) only get in through the
  search fallback, at most 4 searches a build.
- The checks prove a thing exists under that name, not that it fits
  Australia: the trial kept a real UK wiring book for an Australian
  electrician. The prompt now asks for Australian editions of anything about a
  licence, code, law or clinical standard.

**Why it matters:** the shelf is the part meant to make Resources feel
generous; a thin one is honest but less useful.

**Not urgent because:** nothing unchecked reaches the page, and the gaps card
and the Australian picks still fill the bookcase.

**Decide later:** a stronger model for this one call (a Horus setting), a small
hand-checked starter shelf for the commonest jobs, or Open Library's subject
search to choose books from instead of naming them. The kit's `_meta.shelf`
says how many were named, kept and found by search: look at a week of real
builds first.

## 28. Resources v3: what the first runs showed, and what to watch

**Found:** 2026-12-06, building the shelf from real sources (books from Open
Library, courses and articles from the web search, Microsoft Learn's catalogue)
with Sonnet 4.6 choosing among them (`npm run kit-eval` in the coach).

- **The eval's web half hasn't run yet.** The coach's web search signs its
  requests with AWS keys; the laptop's `horus` SSO session had expired, so the
  local eval only had Open Library. Live builds use the Lambda's own role and
  aren't affected. Run `aws sso login --profile horus`, export the credentials,
  then `npm run kit-eval -- --out kit-report.md` to score courses, articles,
  practice and bodies.
- **Open Library is slow at times.** On 2026-12-06 its work records
  (`/works/…json`, where a book's description comes from) took over 15 s, and a
  burst of searches timed out. Books then show without a description, or a
  build has no books; the rest of the shelf still fills, and a refresh that
  comes back empty keeps the saved shelf.
- **Sonnet 5.5 needs a Horus change first.** Horus forces JSON with a forced
  tool call (`packages/core/src/inference/ai-sdk-json.ts`); Sonnet 5.5 (and
  Fable 5.1, Opus 5.5) reject forced tool use. Before pointing
  `HORUS_MODEL_TASKS` at it, give Horus a structured-output path. Haiku 5.5
  still accepts forced tools.
- **Pictures come from the items' own sites.** An opened course or article
  shows its page's preview image, loaded by the learner's browser from that
  site (the CSP already allows `https:` images, and `referrerPolicy` is
  `no-referrer`). That tells the site an address looked at the picture. Covers
  from Open Library were already this way.
- **Any caller of Horus can name the task.** `HORUS_MODEL_TASKS` keys on the
  task name a caller sends, so a Faircopy call could ask for
  `study.curate_kit` to get Sonnet. Each call still counts against the plan's
  quota, and Faircopy is Horus's only tenant; key overrides by tenant before
  there's a second.

**Not urgent because:** nothing on the shelf is invented, and each gap falls
back gracefully.
