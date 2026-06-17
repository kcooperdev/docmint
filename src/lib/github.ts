export interface RepoMetadata {
  name: string;
  fullName: string;
  description: string;
  homepage: string;
  stars: number;
  forks: number;
  language: string;
  topics: string[];
  license: string | null;
  defaultBranch: string;
  owner: string;
  url: string;
}

export interface RepoFile {
  path: string;
  content: string;
}

export interface RepoAnalysis {
  metadata: RepoMetadata;
  techStack: string[];
  scripts: Record<string, string>;
  envVars: string[];
  folderStructure: string;
  keyFiles: Record<string, string>;
  hasDocker: boolean;
  hasCICD: boolean;
  apiRoutes: string[];
  installCommand: string;
  devCommand: string;
  buildCommand: string;
}

function parseOwnerRepo(url: string): { owner: string; repo: string } | null {
  try {
    const u = new URL(url);
    const parts = u.pathname.replace(/^\//, "").replace(/\/$/, "").split("/");
    if (parts.length < 2) return null;
    return { owner: parts[0], repo: parts[1] };
  } catch {
    return null;
  }
}

async function githubFetch(path: string, token?: string) {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API error ${res.status}: ${text}`);
  }
  return res.json();
}

async function getFileContent(
  owner: string,
  repo: string,
  path: string,
  token?: string
): Promise<string | null> {
  try {
    const data = await githubFetch(
      `/repos/${owner}/${repo}/contents/${path}`,
      token
    );
    if (data.content) {
      return Buffer.from(data.content, "base64").toString("utf-8");
    }
    return null;
  } catch {
    return null;
  }
}

function extractEnvVars(content: string): string[] {
  const vars = new Set<string>();
  const patterns = [
    /process\.env\.([A-Z_][A-Z0-9_]*)/g,
    /os\.environ\.get\(['"]([A-Z_][A-Z0-9_]*)['"]\)/g,
    /^([A-Z_][A-Z0-9_]*)=/gm,
  ];
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(content)) !== null) {
      vars.add(match[1]);
    }
  }
  return Array.from(vars).slice(0, 20);
}

function buildFolderStructure(tree: Array<{ path: string; type: string }>): string {
  const important = tree
    .filter((f) => {
      const p = f.path;
      const depth = p.split("/").length;
      if (depth > 3) return false;
      if (p.startsWith(".git")) return false;
      if (p.includes("node_modules")) return false;
      if (p.includes(".next")) return false;
      if (p.includes("dist/") || p.includes("build/")) return false;
      return true;
    })
    .slice(0, 30);

  const lines: string[] = ["."];
  const seen = new Set<string>();

  for (const item of important) {
    const parts = item.path.split("/");
    let indent = "";
    for (let i = 0; i < parts.length; i++) {
      const partial = parts.slice(0, i + 1).join("/");
      if (!seen.has(partial)) {
        seen.add(partial);
        const isLast = i === parts.length - 1;
        const prefix = "├── ";
        lines.push(`${"│   ".repeat(i)}${prefix}${parts[i]}${item.type === "tree" && isLast ? "/" : ""}`);
      }
    }
  }

  return lines.join("\n");
}

function extractApiRoutes(tree: Array<{ path: string }>): string[] {
  return tree
    .filter((f) => {
      const p = f.path;
      return (
        p.includes("/api/") ||
        p.includes("routes/") ||
        p.endsWith("route.ts") ||
        p.endsWith("route.js") ||
        p.includes("controller") ||
        p.includes("handler")
      );
    })
    .map((f) => f.path)
    .slice(0, 15);
}

export async function analyzeRepo(repoUrl: string, token?: string): Promise<RepoAnalysis> {
  const parsed = parseOwnerRepo(repoUrl);
  if (!parsed) throw new Error("Invalid GitHub URL");

  const { owner, repo } = parsed;

  // Fetch metadata
  const repoData = await githubFetch(`/repos/${owner}/${repo}`, token);

  const metadata: RepoMetadata = {
    name: repoData.name,
    fullName: repoData.full_name,
    description: repoData.description || "",
    homepage: repoData.homepage || "",
    stars: repoData.stargazers_count,
    forks: repoData.forks_count,
    language: repoData.language || "",
    topics: repoData.topics || [],
    license: repoData.license?.spdx_id || null,
    defaultBranch: repoData.default_branch,
    owner,
    url: repoUrl,
  };

  // Fetch file tree
  const treeData = await githubFetch(
    `/repos/${owner}/${repo}/git/trees/${metadata.defaultBranch}?recursive=1`,
    token
  );
  const tree: Array<{ path: string; type: string }> = treeData.tree || [];

  // Fetch key files in parallel
  const keyFilePaths = [
    "package.json",
    "requirements.txt",
    "Pipfile",
    "pyproject.toml",
    "go.mod",
    "Cargo.toml",
    "Dockerfile",
    ".env.example",
    ".env.sample",
    "docker-compose.yml",
    "docker-compose.yaml",
    ".github/workflows/ci.yml",
    ".github/workflows/main.yml",
    "Makefile",
  ];

  const filePromises = keyFilePaths.map(async (p) => ({
    path: p,
    content: await getFileContent(owner, repo, p, token),
  }));

  const fileResults = await Promise.all(filePromises);
  const keyFiles: Record<string, string> = {};
  let envContent = "";

  for (const { path, content } of fileResults) {
    if (content) {
      keyFiles[path] = content.slice(0, 3000);
      if (path.includes(".env")) envContent += content;
    }
  }

  // Parse package.json
  let scripts: Record<string, string> = {};
  let techStack: string[] = [];
  let installCommand = "npm install";
  let devCommand = "npm run dev";
  let buildCommand = "npm run build";

  if (keyFiles["package.json"]) {
    try {
      const pkg = JSON.parse(keyFiles["package.json"]);
      scripts = pkg.scripts || {};
      const deps = { ...pkg.dependencies, ...pkg.devDependencies };
      techStack = Object.keys(deps).slice(0, 15);
      if (scripts.start) devCommand = `npm start`;
      if (scripts.dev) devCommand = `npm run dev`;
      if (scripts.build) buildCommand = `npm run build`;
    } catch {}
  }

  // Detect language-specific tech
  if (metadata.language === "Python") {
    installCommand = "pip install -r requirements.txt";
    devCommand = "python main.py";
    buildCommand = "pip install -e .";
  } else if (metadata.language === "Go") {
    installCommand = "go mod download";
    devCommand = "go run .";
    buildCommand = "go build ./...";
  } else if (metadata.language === "Rust") {
    installCommand = "cargo build";
    devCommand = "cargo run";
    buildCommand = "cargo build --release";
  }

  // Extract tech from filenames
  const fileNames = tree.map((f) => f.path.toLowerCase());
  const techMap: Record<string, string> = {
    "next.config": "Next.js",
    "vite.config": "Vite",
    "svelte.config": "SvelteKit",
    tailwind: "Tailwind CSS",
    prisma: "Prisma",
    supabase: "Supabase",
    firebase: "Firebase",
    "drizzle.config": "Drizzle ORM",
    dockerfile: "Docker",
    "docker-compose": "Docker Compose",
    ".github/workflows": "GitHub Actions",
  };
  for (const [key, value] of Object.entries(techMap)) {
    if (fileNames.some((f) => f.includes(key.toLowerCase()))) {
      techStack.push(value);
    }
  }
  if (metadata.language && !techStack.includes(metadata.language)) {
    techStack.unshift(metadata.language);
  }
  techStack = [...new Set(techStack)].slice(0, 12);

  // Extract env vars
  const envVars = extractEnvVars(envContent);

  // Folder structure
  const folderStructure = buildFolderStructure(tree);

  // API routes
  const apiRoutes = extractApiRoutes(tree);

  return {
    metadata,
    techStack,
    scripts,
    envVars,
    folderStructure,
    keyFiles,
    hasDocker: !!keyFiles["Dockerfile"] || !!keyFiles["docker-compose.yml"],
    hasCICD: tree.some((f) => f.path.includes(".github/workflows")),
    apiRoutes,
    installCommand,
    devCommand,
    buildCommand,
  };
}
