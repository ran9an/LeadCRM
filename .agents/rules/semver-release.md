# Semantic Versioning & Release Package Rule

Whenever committing and pushing changes to `origin/main` for **Aloka CRM**:

1. **Always bump the version using `major.minor.patch` (SemVer):**
   - **MAJOR (`X.0.0`)** — breaking database schema, API contract, auth, or workflow changes.
   - **MINOR (`x.Y.0`)** — new backwards-compatible features or major UI module redesigns.
   - **PATCH (`x.y.Z`)** — backwards-compatible bug fixes, visual polish, or small updates.
   - Run `npm version <X.Y.Z> --no-git-tag-version` so both `package.json` and `package-lock.json` stay in sync.

2. **Update every versioned release artifact together:**
   - `src/data/crm-version.ts` — update `CRM_VERSION` (`"vX.Y.Z"`), `CRM_RELEASE_DATE`, and prepend a `CRM_CHANGELOG` entry categorized into `new` (Added), `improved` (Updated/Changed), and `fixed` (Fixed).
   - `CHANGELOG.md` — prepend matching `## [vX.Y.Z] — YYYY-MM-DD` section with **Added**, **Changed (Updated)**, and **Fixed** bullets.
   - `docs/releases/vX.Y.Z.md` — create the dedicated release notes file for this tag (used automatically by `.github/workflows/release.yml`).

3. **Create and push the annotated Git release tag:**
   - Commit message format: `chore(release): vX.Y.Z — <short summary>` (or include version bump in the release commit).
   - Create annotated tag: `git tag -a vX.Y.Z -F docs/releases/vX.Y.Z.md`
   - Push branch **and** tag together: `git push origin main --follow-tags` (or `git push origin main` + `git push origin vX.Y.Z`).
   - GitHub Actions (`.github/workflows/release.yml`) will automatically publish the **GitHub Release** package for `vX.Y.Z` using `docs/releases/vX.Y.Z.md`.
