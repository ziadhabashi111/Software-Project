## What changed?
Closes #

## Requirement IDs
<!-- e.g. FLT-11, FLT-12 -->

## Verification
- [ ] Relevant tests pass
- [ ] Lint passes
- [ ] I manually checked the endpoint(s) in Swagger UI
- [ ] I read every changed line

### Frontend (delete if this PR has no frontend changes)
- [ ] Rendering strategy for each new route, and why (ISR / dynamic SSR / client component):
- [ ] `npm run lint`, `npx tsc --noEmit`, `node scripts/check-rules.mjs` and `npm run build` pass in `frontend/`
- [ ] Checked by hand as the intended role, as a guest and as a wrong role
- [ ] Loading, error and empty states; field-level errors; confirmation before destructive actions
- [ ] Works at phone width (375 px); refresh and a pasted URL work on every page
- [ ] Only my own route folder and `components/<module>/` changed; no new packages

### Verification details

## AI usage
- [ ] AI assistance used
- [ ] No AI assistance used

If used:
**Tool(s):**
**Task/prompt:**
**Accepted:**
**Changed/rejected:**

- [ ] Relevant entry added to `AI_PROMPTS.txt`

## Security / scope
- [ ] Branch is from latest `develop`, I pulled the latest `develop` before pushing, and there are no merge conflicts
- [ ] PR targets `develop` (I did not push directly to `develop` or `main`)
- [ ] Only related changes included
- [ ] Backend validation and ownership/role checks in place
- [ ] Swagger docs updated
- [ ] No `.env`, passwords, tokens, or connection strings; `.env.example` updated if needed
- [ ] Follows `specs/travel-platform.md` and the Excel requirements
- [ ] No unapproved out-of-scope feature
- [ ] Reviewed by team leader
