# Publishing to GitHub Packages

The npm packages in this repository use the `@baibhav.kumar` scope. GitHub Packages requires an npm package scope that matches the GitHub account owner, so this guide publishes parallel packages under `@baibhavos` without changing the existing npm package names.

The GitHub Packages versions and artifacts are generated from the same source packages:

- `@baibhavos/git-story-core`
- `@baibhavos/git-story-renderer`
- `@baibhavos/git-wrapped`

## Authenticate

Create a GitHub personal access token (classic) with `read:packages` and `write:packages` scopes. Do not put the token in the repository or share it in chat.

From the repository root, log in to GitHub Packages:

```powershell
npm login --scope=@baibhavos --auth-type=legacy --registry=https://npm.pkg.github.com
npm whoami --registry=https://npm.pkg.github.com
```

Use your GitHub username and the token as the password when npm prompts. npm stores the credential in your user-level `.npmrc`.

## Build and prepare the parallel packages

```powershell
npm ci
npm run clean
npm run build
npm run prepare:github-packages
```

This creates `.github-packages\core`, `.github-packages\renderer`, and `.github-packages\cli`. It copies the built files and package assets, changes the package scope and internal import/dependency names to `@baibhavos`, and configures the GitHub Packages registry. The generated directory is ignored by Git.

Review package contents before publishing:

```powershell
npm pack --dry-run .github-packages\core
npm pack --dry-run .github-packages\renderer
npm pack --dry-run .github-packages\cli
```

## Publish in dependency order

Run these from the repository root. The versions are taken from each source package manifest:

```powershell
npm publish .github-packages\core --registry=https://npm.pkg.github.com
npm publish .github-packages\renderer --registry=https://npm.pkg.github.com
npm publish .github-packages\cli --registry=https://npm.pkg.github.com
```

Enter credentials only in the npm prompt if requested. The first publication is private by default. To make each package public, open its package page on GitHub, choose **Package settings**, and change visibility to **Public**.

## Verify and install

Verify each published version:

```powershell
npm view @baibhavos/git-story-core version --registry=https://npm.pkg.github.com
npm view @baibhavos/git-story-renderer version --registry=https://npm.pkg.github.com
npm view @baibhavos/git-wrapped version --registry=https://npm.pkg.github.com
```

To install the CLI from GitHub Packages, configure the scope in the consuming project's `.npmrc`:

```ini
@baibhavos:registry=https://npm.pkg.github.com
```

Then install it as usual:

```powershell
npm install -g @baibhavos/git-wrapped
```

The existing `@baibhav.kumar/*` packages on npm remain unchanged and can continue to be installed from npmjs.org.
