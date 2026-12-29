import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
const outputRoot = path.join(repositoryRoot, '.github-packages');
const registry = 'https://npm.pkg.github.com';
const packageNames = new Map([
  ['@baibhav.kumar/git-story-core', '@baibhavos/git-story-core'],
  ['@baibhav.kumar/git-story-renderer', '@baibhavos/git-story-renderer'],
  ['@baibhav.kumar/git-wrapped', '@baibhavos/git-wrapped'],
]);
const packages = [
  { directory: 'core', name: '@baibhavos/git-story-core' },
  { directory: 'renderer', name: '@baibhavos/git-story-renderer' },
  { directory: 'cli', name: '@baibhavos/git-wrapped' },
];

function rewriteDependencyNames(dependencies = {}) {
  return Object.fromEntries(
    Object.entries(dependencies).map(([name, version]) => [
      packageNames.get(name) ?? name,
      version,
    ]),
  );
}

function rewritePackageSpecifiers(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      rewritePackageSpecifiers(entryPath);
      continue;
    }
    if (!/\.(?:js|mjs|cjs|d\.ts|map)$/.test(entry.name)) continue;

    let contents = fs.readFileSync(entryPath, 'utf8');
    for (const [npmName, githubName] of packageNames) {
      contents = contents.replaceAll(npmName, githubName);
    }
    fs.writeFileSync(entryPath, contents);
  }
}

fs.rmSync(outputRoot, { recursive: true, force: true });

for (const item of packages) {
  const sourceDirectory = path.join(repositoryRoot, 'packages', item.directory);
  const outputDirectory = path.join(outputRoot, item.directory);
  const sourceManifest = JSON.parse(
    fs.readFileSync(path.join(sourceDirectory, 'package.json'), 'utf8'),
  );
  fs.mkdirSync(outputDirectory, { recursive: true });

  for (const file of sourceManifest.files ?? []) {
    const sourcePath = path.join(sourceDirectory, file);
    if (!fs.existsSync(sourcePath)) {
      throw new Error(`Missing ${file} in ${sourceDirectory}; build the npm packages first.`);
    }
    fs.cpSync(sourcePath, path.join(outputDirectory, file), { recursive: true });
  }

  const manifest = {
    ...sourceManifest,
    name: item.name,
    publishConfig: { registry },
  };
  if (sourceManifest.dependencies) {
    manifest.dependencies = rewriteDependencyNames(sourceManifest.dependencies);
  }
  fs.writeFileSync(
    path.join(outputDirectory, 'package.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );

  const readmePath = path.join(outputDirectory, 'README.md');
  if (fs.existsSync(readmePath)) {
    let readme = fs.readFileSync(readmePath, 'utf8');
    for (const [npmName, githubName] of packageNames) {
      readme = readme.replaceAll(npmName, githubName);
    }
    readme = readme.replace(
      'https://unpkg.com/@baibhavos/git-wrapped/',
      'https://unpkg.com/@baibhav.kumar/git-wrapped/',
    );
    fs.writeFileSync(readmePath, readme);
  }

  rewritePackageSpecifiers(path.join(outputDirectory, 'dist'));
}
