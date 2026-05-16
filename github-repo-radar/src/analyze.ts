import type { RadarSignals, RepoRadarSnapshot, RepoSegment } from "./types.js";

export const TRACKED_FILES = new Set([
  "package.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "package-lock.json",
  "pyproject.toml",
  "requirements.txt",
  "Cargo.toml",
  "go.mod",
  "composer.json",
  "Dockerfile",
  "docker-compose.yml",
  "Makefile",
  "tsconfig.json",
]);

const AUDIT_STUB =
  "Act as a senior repository auditor. Analyze this repo for architecture, stack, risks, missing tests, setup clarity, security issues, and improvement priorities anchored in observable repo evidence rather than guesses. Deliver the answer with prioritized actions and rationale.";

export function parseGithubRepoPath(pathname: string): RepoSegment | null {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;
  const owner = decodeURIComponent(parts[0]);
  const repo = decodeURIComponent(parts[1].replace(/\.git$/, ""));
  if (!owner || !repo) return null;
  return { owner, repo };
}

function filenameFromGithubHref(rawHref: string): string | null {
  try {
    const pathParts = new URL(rawHref).pathname.split("/").filter(Boolean);
    const blobIdx = pathParts.indexOf("blob");
    if (blobIdx >= 0 && pathParts[blobIdx + 2]) {
      const leaf = pathParts[pathParts.length - 1];
      return leaf ? decodeURIComponent(leaf) : null;
    }
    const treeIdx = pathParts.indexOf("tree");
    if (treeIdx >= 0 && pathParts[treeIdx + 2]) {
      const leaf = pathParts[pathParts.length - 1];
      return leaf ? decodeURIComponent(leaf) : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function collectVisibleFilenames(doc: Document): string[] {
  const bucket = new Set<string>();
  doc.querySelectorAll<HTMLAnchorElement>("a[href*='/blob/'],a[href*='/tree/']").forEach((anchor) => {
    const leaf = filenameFromGithubHref(anchor.href);
    if (leaf?.length && !leaf.includes("..")) bucket.add(leaf);
  });
  return [...bucket];
}

export function extractReadme(doc: Document, limit = 15000): string {
  let best = "";
  doc.querySelectorAll<HTMLElement>("article.markdown-body, #readme .markdown-body, .react-markdown").forEach((node) => {
    const collapsed = tighten(node.innerText || "");
    if (collapsed.length > best.length) best = collapsed;
  });
  return clampReadme(best, limit);
}

export function extractLanguages(doc: Document): string[] {
  const bucket = new Set<string>();
  doc.querySelectorAll<HTMLAnchorElement>('a[href*="/search?l="]').forEach((anchor) => {
    try {
      const q = new URL(anchor.href).searchParams.get("l");
      if (q) bucket.add(decodeURIComponent(q));
    } catch {
      /* ignore malformed anchors */
    }
  });
  doc.querySelectorAll<HTMLElement>('span[itemprop="programmingLanguage"]').forEach((el) => {
    const text = el.textContent?.trim();
    if (text) bucket.add(text);
  });
  return [...bucket].slice(0, 14);
}

function tighten(input: string): string {
  return input
    .replace(/\r/g, "")
    .replace(/\t/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/\s+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function clampReadme(text: string, limit: number): string {
  if (text.length <= limit) return text;
  return `${text.slice(0, limit)}\n\n<!-- truncated locally -->`;
}

export function buildSignals(files: string[], readme: string): RadarSignals {
  const lower = files.map((file) => file.toLowerCase());
  const manifests = (...names: string[]) => names.some((name) => lower.includes(name.toLowerCase()));

  const languages = classifyLanguage(lower, readme);

  let appLikelyShape = "General repository";
  if (manifests("next.config.js", "next.config.ts", "next.config.mjs")) {
    appLikelyShape = "Next.js flavored web workload";
  } else if (manifests("vite.config.ts", "vite.config.js")) {
    appLikelyShape = "Vite SPA / toolkit";
  } else if (manifests("Cargo.toml")) {
    appLikelyShape = "Rust crates";
  } else if (manifests("go.mod")) {
    appLikelyShape = "Go module layout";
  } else if (manifests("pyproject.toml", "requirements.txt")) {
    appLikelyShape = "Python service / library";
  } else if (manifests("composer.json")) {
    appLikelyShape = "PHP project";
  }

  let dependencyStyle = "Mixed / heuristic";
  if (manifests("pnpm-lock.yaml")) dependencyStyle = "pnpm locks";
  if (manifests("yarn.lock")) dependencyStyle = "Yarn-managed";
  if (manifests("package-lock.json")) dependencyStyle = "npm lock-managed";
  if (manifests("go.mod")) dependencyStyle += " • Go modules";
  if (manifests("pyproject.toml")) dependencyStyle += " • pyproject";
  if (manifests("requirements.txt")) dependencyStyle += " • requirements pinned";

  return {
    languageFrameworkGuess: languages,
    appLikelyShape,
    dependencyStyle,
    buildTestHints: sniffBuild(lower),
    deployHints: sniffDeploy(lower),
    risks: sniffRisks(lower, readme),
  };
}

export function bulletsFromSignals(signal: RadarSignals): string[] {
  const lines = [
    `language / framework cues — ${signal.languageFrameworkGuess}`,
    `likely shape — ${signal.appLikelyShape}`,
    `dependency stance — ${signal.dependencyStyle}`,
  ];
  if (signal.buildTestHints.length)
    lines.push(`build/test hints — ${signal.buildTestHints.join(", ")}`);
  if (signal.deployHints.length)
    lines.push(`deploy hints — ${signal.deployHints.join(", ")}`);
  if (signal.risks.length) lines.push(`risk flags — ${signal.risks.join("; ")}`);
  return lines;
}

export function compileAuditMarkdown(snapshot: RepoRadarSnapshot): string {
  const hits = snapshot.files.filter((f) => TRACKED_FILES.has(f));
  const readme = snapshot.readme.trim() || "(empty excerpt)";
  const notes = snapshot.architectureNotes.map((n) => `- ${n}`).join("\n");

  const body = `# GitHub Repo Radar — ${snapshot.owner}/${snapshot.repo}

URL: ${snapshot.url}

Manifest hits glimpsed (${hits.length})
${hits.length ? hits.map((f) => `- ${f}`).join("\n") : "- none from DOM skim"}

Detected languages (${snapshot.languages.length})
${
    snapshot.languages.length
      ? snapshot.languages.map((l) => `- ${l}`).join("\n")
      : "- unavailable"
}

## README excerpt

${readme}

## Architecture notes

${notes}

## Auditor prompt

\`\`\`
${snapshot.auditPrompt.trim()}
\`\`\`
`;

  return body;
}

export function compileAuditPrompt(
  bones: Omit<RepoRadarSnapshot, "auditPrompt" | "architectureNotes">
): string {
  const hits = bones.files.filter((f) => TRACKED_FILES.has(f));
  const langs = bones.languages.length ? bones.languages.join(", ") : "unknown";

  const prompt = `${AUDIT_STUB}

Repo: ${bones.owner}/${bones.repo}
Repo URL: ${bones.url}

Languages surfaced in GitHub sidebar: ${langs}
Manifest guesses from breadcrumbs: ${hits.join(", ") || "unknown"}

README excerpt (possibly truncated):

"""
${bones.readme.trim()}
"""
`;

  return prompt.trim();
}

export function collectSnapshot(href: string, doc: Document): RepoRadarSnapshot {
  const path = parseGithubRepoPath(new URL(href).pathname);
  if (!path) throw new Error("outside_repo");

  const files = collectVisibleFilenames(doc);
  const readme = extractReadme(doc);
  const languages = extractLanguages(doc);
  const signals = buildSignals(files, readme);
  const bones: Omit<RepoRadarSnapshot, "auditPrompt" | "architectureNotes"> = {
    ...path,
    url: href,
    readme,
    files,
    languages,
    signals,
  };
  const architectureNotes = bulletsFromSignals(signals);
  const auditPrompt = compileAuditPrompt(bones);
  return { ...bones, architectureNotes, auditPrompt };
}

function classifyLanguage(lower: string[], readme: string): string {
  if (has(lower, "Cargo.toml")) return "Rust (Cargo manifest)";
  if (has(lower, "go.mod")) return "Go (module file)";
  if (has(lower, "package.json")) return "JavaScript / TypeScript (package manifest)";
  if (has(lower, "pyproject.toml", "requirements.txt")) return "Python (pyproject/requirements)";
  if (has(lower, "composer.json")) return "PHP (composer)";
  const proseHints = readmeLanguage(readme);
  return proseHints.length ? proseHints : "Unknown / inspect checkout";
}

function has(lower: string[], ...names: string[]): boolean {
  const basket = lower;
  return names.some((candidate) =>
    basket.some((entry) => entry === candidate.toLowerCase())
  );
}

function readmeLanguage(readme: string): string {
  const tags: string[] = [];
  if (/typescript|\btsx\b|\bjsx\b/i.test(readme))
    tags.push("TypeScript mentioned in readme");
  if (/python|django|fastapi|pandas/i.test(readme)) tags.push("Python mentioned in readme");
  if (/rust\b/i.test(readme)) tags.push("Rust mentioned in readme");
  return tags.join(" • ");
}

function sniffBuild(lower: string[]): string[] {
  const hits: string[] = [];
  if (lower.some((file) => file === "Makefile" || file === "makefile")) hits.push("Makefile");
  lower.forEach((file) => {
    if (/jest|vitest|pytest|playwright|cypress|gradle|gradle\.kts|mocha|rspec/i.test(file)) hits.push(file);
  });
  return [...new Set(hits)].slice(0, 6);
}

function sniffDeploy(lower: string[]): string[] {
  const cues: string[] = [];
  if (lower.some((file) => file === "dockerfile")) cues.push("Dockerfile builds");
  if (lower.some((file) => file.startsWith("docker-compose"))) cues.push("docker-compose asset");
  lower.forEach((file) => {
    if (/\.tf$/i.test(file)) cues.push(file);
    if (/helm/i.test(file)) cues.push(file);
  });
  return [...new Set(cues)].slice(0, 5);
}

function sniffRisks(lower: string[], readme: string): string[] {
  const warns: string[] = [];
  const docker = lower.some((file) => file === "dockerfile");
  const compose = lower.some((file) => file.startsWith("docker-compose"));
  if (docker && !compose) warns.push("Docker without compose snippet — onboarding may drift.");

  const testSignal = lower.some((file) => /jest|vitest|cypress|playwright|rspec/i.test(file));
  if (!testSignal) warns.push("No obvious automated harness hinted by filenames.");

  if (!readme.trim()) warns.push("README excerpt empty via DOM skim — validate docs.");

  lower.forEach((file) => {
    if (/^\.env$/i.test(file)) warns.push(`${file} listed`);
    if (/id_rsa/i.test(file)) warns.push(`${file} looks sensitive`);
  });

  return [...new Set(warns)].slice(0, 5);
}
