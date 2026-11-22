-- Fay learns the Learning page (/learning), where Study, Resources,
-- Certifications, Guidance and Profile now live; they were tabs on Interview
-- Prep. Her persona lets her link only the paths it lists, so without this
-- line she can't point anyone to Learning, and says she isn't sure when asked
-- about drills or certifications (the questions her card offers there).
--
-- The line goes in after Interview Prep's, which ends with the sentence
-- below. The persona is editable in /admin/prompts: if that line was
-- reworded or extended there, or Learning is already in, nothing changes,
-- and the rest of an admin's wording is kept. Keep it in step with
-- packages/careercraft-web/src/features/assistant/tips.ts.

UPDATE public.chat_prompts
SET system_prompt = regexp_replace(
  system_prompt,
  'Keep your best examples in Stories\.\n',
  E'Keep your best examples in Stories.\n- Learning [Learning](/learning): study for the job in the Going for card. Study has a short drill a day on the skill most due, marked by the coach, plans to tick off, and videos and guides for each skill. Resources has more picked for the job, Certifications shows what you hold and what to earn next, Guidance gives a read on where you stand and a week-by-week roadmap, and Profile shows what the coach knows about you.\n'
)
WHERE name = 'fay_guide'
  AND strpos(system_prompt, '(/learning)') = 0
  AND system_prompt ~ 'Keep your best examples in Stories\.\n';
