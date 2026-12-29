# Publishing to npm

This guide publishes the three public npm packages in this monorepo:

- `@baibhav.kumar/git-story-core`
- `@baibhav.kumar/git-story-renderer`
- `@baibhav.kumar/git-wrapped`

The GitHub Action package is distributed through GitHub, not npm.

## Prerequisites

- Node.js 20 or newer and npm.
- An npm account with publish access to the `@baibhav.kumar` scope.
- npm two-factor authentication available if prompted.

Log in and confirm the account:

```bash
npm login
npm whoami
```

## Prepare a release

1. Start from the repository root and install the lockfile's dependencies:

   ```bash
   npm ci
   ```

2. Check for vulnerabilities, then build and run all checks:

   ```bash
   npm audit
   npm audit --omit=dev
   npm run clean
   npm run build
   npm run typecheck
   npm run lint
   npm test
   ```

   Resolve any audit findings before publishing.

3. Confirm the current published versions:

   ```bash
   npm view @baibhav.kumar/git-story-core version
   npm view @baibhav.kumar/git-story-renderer version
   npm view @baibhav.kumar/git-wrapped version
   ```

4. Choose the next versions according to semantic versioning. Update each package's `version` in its `package.json`, and update every internal dependency pin in the renderer, CLI, and GitHub Action manifests to match. The CLI's `.version()` in `packages/cli/src/index.ts` must match its package version. Update `package-lock.json` by running `npm install`.

   The `0.2.0` release in this repository removes the core package's exported Zod schemas and replaces Zod validation with native checks. This is a breaking change for consumers of those schema exports, so the core version is advanced from `0.1.0` to `0.2.0`.

5. Review the release changes and verify each package's contents:

   ```bash
   git diff --check
   npm pack --dry-run -w "@baibhav.kumar/git-story-core"
   npm pack --dry-run -w "@baibhav.kumar/git-story-renderer"
   npm pack --dry-run -w "@baibhav.kumar/git-wrapped"
   ```

## Publish

Publish the packages in dependency order so each dependent package can resolve the new version:

```bash
npm publish -w "@baibhav.kumar/git-story-core"
npm publish -w "@baibhav.kumar/git-story-renderer"
npm publish -w "@baibhav.kumar/git-wrapped"
```

npm may ask for a one-time password. Enter it when prompted; do not add credentials to the repository or command history.

## Verify the release

Check that npm serves the new versions and that the CLI can run:

```bash
npm view @baibhav.kumar/git-story-core version
npm view @baibhav.kumar/git-story-renderer version
npm view @baibhav.kumar/git-wrapped version
npx --yes @baibhav.kumar/git-wrapped@latest --help
```

npm package versions are immutable. If a release has a problem, publish a corrected version; use `npm deprecate` to warn users about a broken release rather than trying to overwrite or unpublish it.
