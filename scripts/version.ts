import { execFileSync } from "node:child_process";

export interface GitInfo {
  branch: string | null;
  sha: string;
  dirty: boolean;
}

export type GitRunner = (args: string[]) => string;

const defaultGitRunner: GitRunner = (args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });

export function isReleaseBuild(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.CI === "true" || env.RELEASE === "1" || env.RELEASE === "true";
}

export function readGitInfo(run: GitRunner = defaultGitRunner): GitInfo | null {
  try {
    const sha = run(["rev-parse", "--short", "HEAD"]).trim();
    if (!sha) return null;

    const rawBranch = run(["rev-parse", "--abbrev-ref", "HEAD"]).trim();
    const branch = rawBranch && rawBranch !== "HEAD" ? rawBranch : null;
    const dirty = run(["status", "--porcelain"]).trim().length > 0;

    return { branch, sha, dirty };
  } catch {
    return null;
  }
}

export function formatDisplayVersion(
  baseVersion: string,
  options: { release: boolean; git: GitInfo | null },
): string {
  if (options.release) {
    return baseVersion;
  }

  if (!options.git) {
    return `${baseVersion}-dev`;
  }

  const ref = options.git.branch
    ? `${options.git.branch}@${options.git.sha}`
    : options.git.sha;
  const dirtyMark = options.git.dirty ? "*" : "";

  return `${baseVersion}-dev (${ref}${dirtyMark})`;
}

export function getDisplayVersion(
  baseVersion: string,
  env: Record<string, string | undefined> = process.env,
  run: GitRunner = defaultGitRunner,
): string {
  const release = isReleaseBuild(env);
  const git = release ? null : readGitInfo(run);
  return formatDisplayVersion(baseVersion, { release, git });
}
