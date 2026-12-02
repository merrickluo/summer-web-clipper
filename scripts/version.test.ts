import { formatDisplayVersion, isReleaseBuild, readGitInfo } from "./version";

describe("isReleaseBuild", () => {
  test("returns true when CI=true", () => {
    expect(isReleaseBuild({ CI: "true" })).toBe(true);
  });

  test("returns true when RELEASE=1 or RELEASE=true", () => {
    expect(isReleaseBuild({ RELEASE: "1" })).toBe(true);
    expect(isReleaseBuild({ RELEASE: "true" })).toBe(true);
  });

  test("returns false for local builds without CI or RELEASE", () => {
    expect(isReleaseBuild({})).toBe(false);
    expect(isReleaseBuild({ CI: "false", RELEASE: "0" })).toBe(false);
  });
});

describe("formatDisplayVersion", () => {
  test("returns clean version for release builds", () => {
    expect(
      formatDisplayVersion("0.3.14", {
        release: true,
        git: { branch: "feat/foo", sha: "6d9cd3d", dirty: true },
      }),
    ).toBe("0.3.14");
  });

  test("returns version-dev with branch and sha for clean local build", () => {
    expect(
      formatDisplayVersion("0.3.14", {
        release: false,
        git: { branch: "feat/foo", sha: "6d9cd3d", dirty: false },
      }),
    ).toBe("0.3.14-dev (feat/foo@6d9cd3d)");
  });

  test("appends * when working tree is dirty", () => {
    expect(
      formatDisplayVersion("0.3.14", {
        release: false,
        git: { branch: "feat/foo", sha: "6d9cd3d", dirty: true },
      }),
    ).toBe("0.3.14-dev (feat/foo@6d9cd3d*)");
  });

  test("shows sha only when branch is detached / missing", () => {
    expect(
      formatDisplayVersion("0.3.14", {
        release: false,
        git: { branch: null, sha: "6d9cd3d", dirty: false },
      }),
    ).toBe("0.3.14-dev (6d9cd3d)");
  });

  test("shows sha* when detached and dirty", () => {
    expect(
      formatDisplayVersion("0.3.14", {
        release: false,
        git: { branch: null, sha: "6d9cd3d", dirty: true },
      }),
    ).toBe("0.3.14-dev (6d9cd3d*)");
  });

  test("falls back to version-dev when git info is unavailable", () => {
    expect(
      formatDisplayVersion("0.3.14", {
        release: false,
        git: null,
      }),
    ).toBe("0.3.14-dev");
  });
});

describe("readGitInfo", () => {
  test("parses branch, short sha, and clean status", () => {
    const run = (args: string[]) => {
      if (args[0] === "rev-parse" && args[1] === "--abbrev-ref") return "main\n";
      if (args[0] === "rev-parse" && args[1] === "--short") return "abc1234\n";
      if (args[0] === "status") return "";
      throw new Error(`unexpected args: ${args.join(" ")}`);
    };

    expect(readGitInfo(run)).toEqual({
      branch: "main",
      sha: "abc1234",
      dirty: false,
    });
  });

  test("treats detached HEAD as null branch and marks non-empty status as dirty", () => {
    const run = (args: string[]) => {
      if (args[0] === "rev-parse" && args[1] === "--abbrev-ref") return "HEAD\n";
      if (args[0] === "rev-parse" && args[1] === "--short") return "abc1234\n";
      if (args[0] === "status") return " M src/components/header.tsx\n";
      throw new Error(`unexpected args: ${args.join(" ")}`);
    };

    expect(readGitInfo(run)).toEqual({
      branch: null,
      sha: "abc1234",
      dirty: true,
    });
  });

  test("returns null when git command fails", () => {
    const run = () => {
      throw new Error("not a git repository");
    };

    expect(readGitInfo(run)).toBeNull();
  });
});
