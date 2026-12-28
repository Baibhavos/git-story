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

1. Make sure `packages/github-action/dist/index.js` is built and committed (or published to a dedicated action tag/repo containing `action.yml` and `dist/index.js`).
2. Tag the release:
   ```bash
   git tag -a v1.0.0 -m "Release v1.0.0"
   git tag -fa v1 -m "Update v1 major tag"
   git push origin main --tags
   ```

## 2. Publishing to npm

This monorepo contains:

- `@git-story/core` — core Git analysis engine
- `@git-story/renderer` — HTML/SVG/Wrapped report renderer
- `git-story` — CLI package (depends on core + renderer)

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
npm publish -w @git-story/core --dry-run
npm publish -w @git-story/renderer --dry-run
npm publish -w git-story --dry-run
```

Publish in dependency order (ensure you are logged in with `npm login` and have scope ownership for `@git-story`):

```bash
npm publish -w @git-story/core --access public
npm publish -w @git-story/renderer --access public
npm publish -w git-story --access public
```

> **Note:** If `@git-story` scope is unavailable on npm, rename the internal packages to your own scope (e.g., `@yourname/git-story-core`) and update workspace dependencies before publishing.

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
