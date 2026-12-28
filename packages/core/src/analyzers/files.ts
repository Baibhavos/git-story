import path from 'node:path';
import type {
  CommitRecord,
  DirectoryStat,
  ExtensionStat,
  FileAnalytics,
  FileStat,
} from '../types.js';

function getDirectory(filePath: string): string {
  const dir = path.posix.dirname(filePath.replaceAll('\\', '/'));
  return dir === '.' ? '(root)' : dir;
}

function getExtension(filePath: string): string {
  const base = path.posix.basename(filePath);
  const dot = base.lastIndexOf('.');
  if (dot <= 0 || dot === base.length - 1) return '(no ext)';
  return base.slice(dot).toLowerCase();
}

export function analyzeFiles(commits: readonly CommitRecord[]): FileAnalytics {
  const fileMap = new Map<string, FileStat>();
  const dirMap = new Map<
    string,
    { commits: number; files: Set<string>; additions: number; deletions: number }
  >();
  const extMap = new Map<string, { files: Set<string>; commits: number }>();

  let filesCreated = 0;
  let filesDeleted = 0;
  let filesModified = 0;
  let totalAdditions = 0;
  let totalDeletions = 0;

  for (const commit of commits) {
    const dirsInCommit = new Set<string>();
    const extsInCommit = new Set<string>();

    for (const file of commit.files) {
      const directory = getDirectory(file.path);
      const extension = getExtension(file.path);

      totalAdditions += file.additions;
      totalDeletions += file.deletions;

      let f = fileMap.get(file.path);
      if (!f) {
        f = {
          path: file.path,
          commits: 0,
          additions: 0,
          deletions: 0,
          created: 0,
          modified: 0,
          deleted: 0,
          extension,
          directory,
        };
        fileMap.set(file.path, f);
      }

      f.commits += 1;
      f.additions += file.additions;
      f.deletions += file.deletions;

      if (file.status === 'A') {
        f.created += 1;
        filesCreated += 1;
      } else if (file.status === 'D') {
        f.deleted += 1;
        filesDeleted += 1;
      } else {
        f.modified += 1;
        filesModified += 1;
      }

      let d = dirMap.get(directory);
      if (!d) {
        d = { commits: 0, files: new Set(), additions: 0, deletions: 0 };
        dirMap.set(directory, d);
      }
      d.files.add(file.path);
      d.additions += file.additions;
      d.deletions += file.deletions;
      dirsInCommit.add(directory);

      let e = extMap.get(extension);
      if (!e) {
        e = { files: new Set(), commits: 0 };
        extMap.set(extension, e);
      }
      e.files.add(file.path);
      extsInCommit.add(extension);
    }

    for (const dir of dirsInCommit) {
      dirMap.get(dir)!.commits += 1;
    }
    for (const ext of extsInCommit) {
      extMap.get(ext)!.commits += 1;
    }
  }

  const allFiles = Array.from(fileMap.values()).sort((a, b) => {
    if (b.commits !== a.commits) return b.commits - a.commits;
    return b.additions + b.deletions - (a.additions + a.deletions);
  });

  const topDirectories: DirectoryStat[] = Array.from(dirMap.entries())
    .map(([directory, stats]) => ({
      directory,
      commits: stats.commits,
      filesCount: stats.files.size,
      additions: stats.additions,
      deletions: stats.deletions,
    }))
    .sort((a, b) => {
      if (b.commits !== a.commits) return b.commits - a.commits;
      return b.additions + b.deletions - (a.additions + a.deletions);
    })
    .slice(0, 15);

  const totalUniqueFiles = allFiles.length || 1;
  const extensions: ExtensionStat[] = Array.from(extMap.entries())
    .map(([extension, stats]) => ({
      extension,
      filesCount: stats.files.size,
      commits: stats.commits,
      percentage: Number(((stats.files.size / totalUniqueFiles) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.filesCount - a.filesCount)
    .slice(0, 12);

  return {
    totalFilesChanged: allFiles.length,
    filesCreated,
    filesDeleted,
    filesModified,
    totalAdditions,
    totalDeletions,
    topFiles: allFiles.slice(0, 20),
    topDirectories,
    extensions,
  };
}
