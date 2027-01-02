# AGENTS.md: Scales.os

Read this first. It is the single source of truth for any coding agent (OpenChamber/OpenCode,
Claude, Dyad). If code and this file disagree, trust the code and fix this file in the same commit.

Scales.os is a practice log for piano technique: scales, arpeggios, a metronome, and PDF method
books. The repo is **public**: no secrets, personal data or private infrastructure details in it.

## Tech stack
- React + TypeScript + Vite. Source in `src/`, `@/` aliases `src/`. Package manager: `pnpm`.
- Supabase for auth, Postgres, storage and two edge functions. No server of our own.
- **Routes live in `src/components/AuthRouter.tsx`**, not `App.tsx` (which only mounts providers).
  It has a signed-in tree and a public tree; a new route usually needs both, plus a title entry.
- **UI: shadcn/ui + Radix + Tailwind.** Use shadcn primitives; never hand-roll a control shadcn
  provides. Do NOT edit `src/components/ui/`; wrap it in a new component.
- Icons `lucide-react`, validation `zod`, charts `recharts`, state React context.
- Required env vars are validated in `src/lib/env.ts` (ASCII only). Optional `VITE_*` vars
  (checkout, analytics, support, admin) are read in their own `src/lib` file. Never commit secrets.

## Where the rules live (reuse these, do not re-derive)
These were once copied into several components and drifted apart, which showed users
contradictory numbers.

| Question | Use |
| --- | --- |
| Is a requirement mastered? Which technique is it? | `isRequirementMet`, `getRequirementCategory` in `lib/mastery.ts` |
| Readable name for a scale id | `formatScaleId` in `lib/mastery.ts` |
| Current streak, or which day a session belongs to | `computeStreak`, `localDayKey` in `lib/streak.ts` |
| Next tempo goal, clamping, auto-nudge | `lib/tempo.ts` |
| Permutation ids, grades, review intervals, electives | `lib/scales.ts` |
| Scale/arpeggio, hand and category colours | `lib/utils.ts` |
| Free limit and prices | `lib/plan.ts` (the database enforces the limit) |

## Data behaviour to know before changing anything
- **Days are local, never UTC.** Do not use `toISOString().slice(0, 10)` for a practice day.
- **Streaks come from the practice log.** The `practice_streaks` row is refreshed on save, so it
  goes stale when a streak lapses; do not display it as the current streak.
- **Session minutes are claimed once.** The header timer and "Save progress" share one clock.
  Call `claimSessionMinutes()` before logging and `releaseSessionMinutes(n)` if the save fails.
- **Await writes, then report.** `addLogEntry` and `clearPracticeData` resolve to a success
  boolean. Show a success toast only when it is `true`.
- **Permutation ids are stored data.** `getScalePermutationId` builds the keys already saved in
  the database. Renaming an articulation, direction, hands, rhythm, accent or octave option
  orphans users' history. Older "Hands separately" ids still exist and are read as a fallback.
- **Electives are in `localStorage`** (`scales.user_electives`), so they do not sync between devices.
- In `ScalesContext`, import `lib/scales` storage helpers under an alias. A wrapper that shared its
  helper's name once called itself forever, and electives silently never saved.
- The grade curriculum is thousands of permutations. Memoise anything that scans it.

### Known behaviour awaiting a product decision (do not change silently)
- A newly mastered scale is offered as "Review due" at once, although the comment in
  `ScalesContext` says the first review is 3 days later.
- "Clear practice data" leaves `practice_streaks` and `scale_review_schedule` rows behind.

## Database and deploys
- The Supabase project is **shared with another app**. Only touch Scales-owned tables (listed in
  `BILLING.md`), and never delete from `auth.users`.
- The project ref is the one pinned in `scripts/deploy-supabase.sh`. Use that script for edge functions.
- Migrations are applied by hand, in filename order (two files start `0008_`). Supabase's own
  bookkeeping is empty, so the folder is the record. Add a new numbered file; never edit an applied one.
- A new user-owned table also needs RLS, an entry in the `delete-account` function, and a decision
  about "Clear practice data".
- **Pushing to `main` deploys to production.** `deploy.yml` and `ci.yml` run side by side, so a red
  CI run does not stop the deploy. Run every check locally first.

## UI and aesthetic rules
- **Look**: warm paper background, near-black ink, deep indigo primary. Terracotta marks arpeggios
  (`--folder-arpeggio`), indigo marks scales. Light theme only.
- **Typography**: page and hero titles use the serif `font-display`; everything else is the sans
  stack. Small labels use `.eyebrow` or `text-xs font-bold uppercase tracking-wider text-muted-foreground`.
  Numbers use `.tnum`. Avoid `font-mono` for prose, `text-glow`, `animate-pulse`.
- **Colour tokens**: `primary` for actions and active states. `accent` is shadcn's quiet
  hover/selected wash, so keep it pale. Use `highlight` for decorative second-accent details
  (streaks, badges). No pure `#000`, no raw hex.
- **Spacing**: 4px/8px grid, `gap-*` and `space-y-*`. `Button` already has `gap-2`, so icons inside
  it take no `mr-*`/`ml-*`. Menu items and toggles do not.
- **Width**: wrap pages in `PageContainer`; its default width lines up with the header.
- **Cards**: `.surface` / `.surface-interactive`. Icon chips: `rounded-lg bg-primary/10 p-2 text-primary`.
- **Borders and shadows**: `border border-border/60`, `shadow-sm`, `shadow-md` on hover. No `border-2`
  or `shadow-inner`; `shadow-lg` only on floating panels.
- **Motion**: `transition-all duration-200`, `active:scale-[0.98]` on buttons, visible focus ring
  (`focus-scale` convention), respect `prefers-reduced-motion`.
- **Tabs**: a `TabsContent` with `flex` or `grid` also needs `data-[state=inactive]:hidden`,
  otherwise closed tabs still take up space.
- **Copy**: Australian/British spelling ("practise" is the verb, "practice" the noun), sentence
  case, singular and plural handled ("1 day", "2 days"), plain error messages.
- Small single-purpose components. Extract to `src/components/` rather than growing large files.

## Process
- After changes run `pnpm typecheck`, `pnpm test`, `pnpm lint` and `pnpm build`.
- Put logic in `src/lib/` with a `.test.ts` beside it. Vitest runs in Node, so components are not
  covered by tests: check UI changes in a browser at 390px and 1280px wide, including empty states
  and horizontal overflow. If no browser is available, say so instead of claiming it was checked.
- Do a polish pass on every UI change: whitespace, weight hierarchy, hover/active/focus, spacing.
- Follow-ups for the owner go in the central Actionables store through the `act` CLI, where it is
  installed (`act list --search scales` first, to avoid duplicates). Never edit its data file by
  hand. Without `act`, list them in your final message. Commits cite items as "act 342".
