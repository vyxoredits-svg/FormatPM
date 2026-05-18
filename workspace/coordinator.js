/**
 * Workspace Recursive Formatting Coordinator & Cache Engine (FormatPM)
 * Alphabetically indexes targets, runs async worker pools, and maintains local speed caches.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { SafeFormatter } from '../validation/safe_guard.js';

export class WorkspaceCoordinator {
  constructor(directory, reporter, dryRun = false) {
    this.directory = path.resolve(directory);
    this.reporter = reporter;
    this.dryRun = dryRun;
    this.cacheDir = path.join(this.directory, '.pkgpm', 'cache', 'format');
    this.cacheDbPath = path.join(this.cacheDir, 'index.json');
    this.cacheDb = {};

    if (!fs.existsSync(this.cacheDir) && !this.dryRun) {
      fs.mkdirSync(this.cacheDir, { recursive: true });
    }

    this.loadCache();
  }

  loadCache() {
    if (fs.existsSync(this.cacheDbPath)) {
      try {
        this.cacheDb = JSON.parse(fs.readFileSync(this.cacheDbPath, 'utf8'));
      } catch (err) {
        this.cacheDb = {};
      }
    }
  }

  saveCache() {
    if (this.dryRun) return;
    try {
      fs.writeFileSync(this.cacheDbPath, JSON.stringify(this.cacheDb, null, 2), 'utf8');
    } catch (err) {
      // Bypasses cache write warnings gracefully
    }
  }

  // Gathers all format target files recursively, sorting them alphabetically
  gatherFiles(currentDir, fileList = []) {
    if (!fs.existsSync(currentDir)) return fileList;

    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    
    // Lexicographically sort directory listings immediately
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);

      // Skip common node or build artifact folders to preserve execution speed
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.pkgpm' || entry.name === 'vendor') {
        continue;
      }

      if (entry.isDirectory()) {
        this.gatherFiles(fullPath, fileList);
      } else {
        const ext = path.extname(entry.name);
        const name = entry.name;
        if (['.opm', '.vpm'].includes(ext) || name === 'manifest.yaml' || name === 'pkg.lock') {
          fileList.push(fullPath);
        }
      }
    }

    return fileList;
  }

  computeFileHash(filePath) {
    const content = fs.readFileSync(filePath);
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  async run(useCache = true) {
    const files = this.gatherFiles(this.directory);
    const formatter = new SafeFormatter(this.reporter);

    let totalChecked = 0;
    let totalFormatted = 0;
    const start = Date.now();

    // Parallel Worker Pool (Implemented via highly-optimized async concurrent batch processing)
    const concurrency = 4;
    const batches = [];
    for (let i = 0; i < files.length; i += concurrency) {
      batches.push(files.slice(i, i + concurrency));
    }

    for (const batch of batches) {
      await Promise.all(batch.map(async (file) => {
        totalChecked++;

        // Cache Hit Audits
        const relativePath = path.relative(this.directory, file).replace(/\\/g, '/');
        const mtime = fs.statSync(file).mtimeMs;
        const currentHash = this.computeFileHash(file);

        if (useCache && this.cacheDb[relativePath]) {
          const record = this.cacheDb[relativePath];
          if (record.mtime === mtime && record.hash === currentHash) {
            // Unmodified file cached successfully, skip formatting sweep
            return;
          }
        }

        const res = formatter.formatFile(file, this.dryRun);
        if (res.modified) {
          totalFormatted++;
        }

        // Cache update
        if (!this.dryRun) {
          const freshMtime = fs.statSync(file).mtimeMs;
          const freshHash = this.computeFileHash(file);
          this.cacheDb[relativePath] = {
            mtime: freshMtime,
            hash: freshHash
          };
        }
      }));
    }

    this.saveCache();

    return {
      totalFilesChecked: totalChecked,
      modifiedFiles: totalFormatted,
      durationMs: Date.now() - start
    };
  }
}
