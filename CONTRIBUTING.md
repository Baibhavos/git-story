# Contributing to Git Story

Thank you for contributing to **Git Story**!

## Development Setup

Requirements:
- Node.js `>= 20`
- Git `>= 2.30`
- npm `>= 10`

```bash
npm install
npm run build
npm test
npm run typecheck
npm run lint
```

## Architecture

- `packages/core` (`@baibhav.kumar/git-story-core`) — Local Git engine, timeframe resolution, alias mapping, privacy filters, milestone detection, native config validation.
- `packages/renderer` (`@baibhav.kumar/git-story-renderer`) — Zero-runtime-dependency HTML, SVG, JSON, and repository Wrapped report renderer.
- `packages/cli` (`@baibhav.kumar/git-wrapped`) — Commander.js CLI and interactive `init` wizard; installs the `git-wrapped` command.
- `packages/github-action` (`@git-story/github-action`) — Bundled Node 20 GitHub Action runner and `action.yml`.

## Commit Conventions

Use [Conventional Commits](https://www.conventionalcommits.org/):
- `feat:` new feature
- `fix:` bug fix
- `docs:` documentation updates
- `refactor:` code refactoring
- `test:` test additions or updates
- `chore:` maintenance and tooling

## Pull Request Checklist

1. Add or update automated tests under `tests/`.
2. Ensure no external network requests or telemetry are introduced.
3. Never build shell commands using unsanitized user input.
4. Pass `npm run build`, `npm run typecheck`, `npm run lint`, and `npm test`.
