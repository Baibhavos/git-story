# Publishing & GitHub Repository Setup

## 1. Setting Up the GitHub Repository

```bash
git init -b main
git add .
git commit -m "feat: initial git-story monorepo"
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/git-story.git
git push -u origin main
```

To release the GitHub Action so others can reference `YOUR_GITHUB_USERNAME/git-story@v1`:

1. Make sure `packages/github-action/dist/index.js` and `packages/github-action/git-wrapped.jpg` are built and committed (or published to a dedicated action tag/repo containing `action.yml`, `dist/index.js`, and `git-wrapped.jpg`).
2. Tag the release:
   ```bash
   git tag -a v1.0.0 -m "Release v1.0.0"
   git tag -fa v1 -m "Update v1 major tag"
   git push origin main --tags
   ```

## 2. Publishing to npm

For the full versioning, security-check, and release procedure, see the [npm publishing guide](./npm-publishing.md).

To publish the same packages under the GitHub account namespace, see the [GitHub Packages publishing guide](./github-packages-publishing.md).

This monorepo contains:

- `@baibhav.kumar/git-story-core` — core Git analysis engine
- `@baibhav.kumar/git-story-renderer` — HTML/SVG/Wrapped report renderer
- `@baibhav.kumar/git-wrapped` — CLI package (depends on core + renderer; installs the `git-wrapped` command and `git-story` alias)

Before publishing:

```bash
npm run clean
npm run build
npm run typecheck
npm run lint
npm test
```

Verify package contents with dry runs:

```bash
npm publish -w "@baibhav.kumar/git-story-core" --dry-run
npm publish -w "@baibhav.kumar/git-story-renderer" --dry-run
npm publish -w "@baibhav.kumar/git-wrapped" --dry-run
```

Publish in dependency order (ensure you are logged in with `npm login` and have permission to publish under `@baibhav.kumar`):

```bash
npm publish -w "@baibhav.kumar/git-story-core"
npm publish -w "@baibhav.kumar/git-story-renderer"
npm publish -w "@baibhav.kumar/git-wrapped"
```

> **Note:** npm rejected the unscoped `git-wrapped` name as too similar to an existing package. The CLI is published as `@baibhav.kumar/git-wrapped`; its primary command is `git-wrapped`, with `git-story` retained as an alias.

## 3. Running Benchmarks

To benchmark against 1,000 / 10,000 / 100,000 commits locally without polluting the repo, run a quick script against a temporary repository or any large local clone (e.g. Linux, TypeScript, or Node.js):

```bash
node -e "
  const { analyzeRepository } = await import('./packages/core/dist/index.js');
  const start = performance.now();
  const r = await analyzeRepository({ repoPath: '/path/to/large/repo', period: 'all' });
  console.log({ commits: r.commits.totalInHistory, ms: Math.round(performance.now() - start) });
" --input-type=module
```
