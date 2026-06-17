import type { RepoAnalysis } from "./github";

export type Tone = "professional" | "friendly" | "minimal" | "technical";

export interface ReadmeSection {
  id: string;
  type: string;
  title: string;
  content: string;
  locked: boolean;
  enabled: boolean;
}

// Packages that are tooling/config — not worth listing in a tech stack
const TOOLING_PACKAGES = new Set([
  "eslint", "prettier", "typescript", "ts-node", "tsup", "turbo",
  "husky", "lint-staged", "commitlint", "vitest", "jest", "mocha",
  "postcss", "autoprefixer", "cross-env", "dotenv", "rimraf",
  "@types/node", "@types/react", "@types/react-dom", "nodemon",
  "concurrently", "npm-run-all", "tslib", "type-fest", "zod",
  "postcss-import", "prettier-plugin-embed", "prettier-plugin-organize-imports",
  "@playwright/test", "playwright", "renovate",
]);

// Meaningful frameworks and libraries with plain descriptions
const TECH_DESCRIPTIONS: Record<string, string> = {
  // Languages
  TypeScript: "strongly-typed JavaScript",
  JavaScript: "scripting language",
  Python: "general-purpose scripting",
  Go: "compiled systems language",
  Rust: "memory-safe systems language",
  Ruby: "scripting language",
  Java: "JVM language",
  "C++": "systems language",
  // Frameworks
  "Next.js": "React framework with SSR and App Router",
  React: "UI component library",
  Vue: "progressive JavaScript framework",
  SvelteKit: "full-stack Svelte framework",
  Express: "minimal Node.js web framework",
  Fastify: "high-throughput Node.js server",
  FastAPI: "async Python API framework",
  Django: "Python web framework",
  Rails: "Ruby full-stack framework",
  "Hono": "lightweight edge-compatible HTTP framework",
  Nest: "opinionated Node.js framework",
  // Styling
  "Tailwind CSS": "utility-first CSS",
  "Framer Motion": "animation library",
  // Data
  Prisma: "type-safe ORM for PostgreSQL, MySQL, SQLite",
  Drizzle: "lightweight TypeScript ORM",
  Supabase: "Postgres with a REST and realtime API",
  Firebase: "Google's BaaS platform",
  MongoDB: "document database",
  Redis: "in-memory key-value store",
  PostgreSQL: "relational database",
  // Build / infra
  Vite: "fast ES module bundler",
  Webpack: "module bundler",
  Docker: "container runtime",
  "Docker Compose": "multi-container orchestration",
  "GitHub Actions": "CI/CD via GitHub workflows",
  Kubernetes: "container orchestration",
  Terraform: "infrastructure as code",
  // Auth
  "NextAuth.js": "authentication for Next.js",
  Clerk: "user authentication and management",
  Auth0: "identity platform",
  // Other notable
  tRPC: "end-to-end type-safe API layer",
  GraphQL: "query language for APIs",
  Stripe: "payment processing",
  "Socket.io": "real-time WebSocket communication",
  OpenAI: "AI model API",
  Langchain: "LLM application framework",
};

function curateTechStack(analysis: RepoAnalysis): string[] {
  const { techStack, metadata } = analysis;
  const seen = new Set<string>();
  const result: string[] = [];

  // Always include the primary language first
  const lang = metadata.language;
  if (lang && TECH_DESCRIPTIONS[lang]) {
    result.push(lang);
    seen.add(lang);
  }

  // Then meaningful dependencies, skipping tooling
  for (const tech of techStack) {
    if (seen.has(tech)) continue;
    if (TOOLING_PACKAGES.has(tech.toLowerCase())) continue;
    if (TECH_DESCRIPTIONS[tech]) {
      result.push(tech);
      seen.add(tech);
    }
    if (result.length >= 8) break;
  }

  return result;
}

function generateBadges(analysis: RepoAnalysis): string {
  const { metadata } = analysis;
  const badges: string[] = [];

  if (metadata.license) {
    badges.push(`[![License: ${metadata.license}](https://img.shields.io/badge/License-${metadata.license.replace(/-/g, "--")}-green.svg)](https://choosealicense.com/licenses/${metadata.license.toLowerCase()}/)`);
  }
  badges.push(`[![Stars](https://img.shields.io/github/stars/${metadata.fullName}?style=flat&color=yellow)](https://github.com/${metadata.fullName}/stargazers)`);

  if (metadata.language) {
    const langColors: Record<string, string> = {
      TypeScript: "3178C6", JavaScript: "F7DF1E", Python: "3776AB",
      Go: "00ADD8", Rust: "CE422B", Ruby: "CC342D",
    };
    const color = langColors[metadata.language] || "gray";
    badges.push(`![${metadata.language}](https://img.shields.io/badge/${metadata.language.replace(/ /g, "_")}-${color}?logo=${metadata.language.toLowerCase()}&logoColor=white)`);
  }

  if (analysis.hasCICD) {
    badges.push(`[![CI](https://github.com/${metadata.fullName}/actions/workflows/ci.yml/badge.svg)](https://github.com/${metadata.fullName}/actions)`);
  }

  return badges.join(" ");
}

function generateOverview(analysis: RepoAnalysis, tone: Tone): string {
  const { metadata } = analysis;
  const desc = metadata.description?.trim();
  const stack = curateTechStack(analysis);
  const primary = stack.slice(0, 2).join(" and ");

  if (!desc) {
    return `${metadata.name} is a ${metadata.language || "software"} project${primary ? ` built with ${primary}` : ""}.`;
  }

  if (tone === "minimal") {
    return desc;
  }

  if (tone === "friendly") {
    return `${desc}\n\nBuilt with ${primary || metadata.language || "modern tooling"}, ${metadata.name} is designed to be straightforward to set up and extend.`;
  }

  if (tone === "technical") {
    return `${desc}\n\n${metadata.name} is implemented in ${metadata.language || "multiple languages"}${primary ? `, using ${primary}` : ""}. The architecture is designed for ${analysis.hasDocker ? "containerized deployment" : "straightforward deployment"} and maintainability.`;
  }

  // professional
  return `${desc}`;
}

function generateScreenshotSection(analysis: RepoAnalysis): string | null {
  const { metadata } = analysis;

  const homepage = metadata.homepage?.trim();
  if (!homepage) return null;

  const screenshotUrl = `https://api.microlink.io/?url=${encodeURIComponent(homepage)}&screenshot=true&meta=false&embed=screenshot.url`;

  return `[![${metadata.name} preview](${screenshotUrl})](${homepage})`;
}

function generateInstallation(analysis: RepoAnalysis): string {
  const { installCommand, devCommand, hasDocker, metadata, envVars } = analysis;

  const prereqs: string[] = [];
  if (metadata.language === "Python") {
    prereqs.push("Python 3.8+", "pip");
  } else if (metadata.language === "Go") {
    prereqs.push("Go 1.21+");
  } else if (metadata.language === "Rust") {
    prereqs.push("Rust (stable toolchain)");
  } else {
    prereqs.push("Node.js 18+");
  }
  if (hasDocker) prereqs.push("Docker");

  let content = "";

  if (prereqs.length > 0) {
    content += `**Prerequisites:** ${prereqs.join(", ")}\n\n`;
  }

  content += `\`\`\`bash\ngit clone https://github.com/${analysis.metadata.fullName}\ncd ${analysis.metadata.name}\n${installCommand}\n\`\`\``;

  if (envVars.length > 0) {
    content += `\n\nCopy the example environment file and fill in the required values:\n\n\`\`\`bash\ncp .env.example .env\n\`\`\``;
  }

  if (hasDocker) {
    content += `\n\nAlternatively, use Docker:\n\n\`\`\`bash\ndocker-compose up --build\n\`\`\``;
  }

  return content;
}

function generateUsage(analysis: RepoAnalysis): string {
  const { devCommand, buildCommand, scripts } = analysis;

  let content = `\`\`\`bash\n${devCommand}\n\`\`\``;

  const meaningful = Object.entries(scripts).filter(([key]) =>
    ["dev", "build", "start", "test", "lint", "format", "migrate", "seed"].some((k) => key.includes(k))
  );

  if (meaningful.length > 1) {
    content += `\n\n| Command | Description |\n|---------|-------------|\n`;
    for (const [key, val] of meaningful) {
      content += `| \`npm run ${key}\` | \`${val}\` |\n`;
    }
  }

  return content;
}

function generateTechStack(analysis: RepoAnalysis): string {
  const stack = curateTechStack(analysis);

  if (stack.length === 0) return `Built with ${analysis.metadata.language || "modern tooling"}.`;

  return stack
    .map((tech) => {
      const desc = TECH_DESCRIPTIONS[tech];
      return desc ? `- **${tech}** — ${desc}` : `- ${tech}`;
    })
    .join("\n");
}

function generateEnvVars(analysis: RepoAnalysis): string {
  if (analysis.envVars.length === 0) return "";

  const rows = analysis.envVars
    .map((v) => `| \`${v}\` | | |`)
    .join("\n");

  return `| Variable | Description | Required |\n|----------|-------------|:--------:|\n${rows}`;
}

function generateApiDocs(analysis: RepoAnalysis): string {
  if (analysis.apiRoutes.length === 0) return "";

  const rows = analysis.apiRoutes
    .slice(0, 12)
    .map((route) => {
      const clean = route
        .replace(/src\/app\/api\//, "")
        .replace(/\/route\.(ts|js)$/, "")
        .replace(/^/, "/api/");
      return `| \`${clean}\` | |`;
    })
    .join("\n");

  return `| Endpoint | Description |\n|----------|-------------|\n${rows}`;
}

export function generateReadmeSections(analysis: RepoAnalysis, tone: Tone): ReadmeSection[] {
  const { metadata } = analysis;
  const screenshot = generateScreenshotSection(analysis);
  const apiDocs = generateApiDocs(analysis);
  const envVars = generateEnvVars(analysis);

  const sections: ReadmeSection[] = [
    {
      id: "title",
      type: "title",
      title: "Title",
      content: `# ${metadata.name}\n\n${generateBadges(analysis)}${screenshot ? `\n\n${screenshot}` : ""}`,
      locked: false,
      enabled: true,
    },
    {
      id: "overview",
      type: "overview",
      title: "Overview",
      content: generateOverview(analysis, tone),
      locked: false,
      enabled: true,
    },
    {
      id: "installation",
      type: "installation",
      title: "Getting Started",
      content: generateInstallation(analysis),
      locked: false,
      enabled: true,
    },
    {
      id: "usage",
      type: "usage",
      title: "Usage",
      content: generateUsage(analysis),
      locked: false,
      enabled: true,
    },
    {
      id: "tech-stack",
      type: "tech-stack",
      title: "Tech Stack",
      content: generateTechStack(analysis),
      locked: false,
      enabled: true,
    },
    ...(analysis.folderStructure
      ? [
          {
            id: "folder-structure",
            type: "folder-structure",
            title: "Project Structure",
            content: `\`\`\`\n${analysis.folderStructure}\n\`\`\``,
            locked: false,
            enabled: false,
          },
        ]
      : []),
    ...(apiDocs
      ? [
          {
            id: "api",
            type: "api",
            title: "API Reference",
            content: apiDocs,
            locked: false,
            enabled: analysis.apiRoutes.length > 0,
          },
        ]
      : []),
    ...(envVars
      ? [
          {
            id: "env",
            type: "env",
            title: "Environment Variables",
            content: envVars,
            locked: false,
            enabled: analysis.envVars.length > 0,
          },
        ]
      : []),
    {
      id: "contributing",
      type: "contributing",
      title: "Contributing",
      content:
        tone === "minimal"
          ? `Pull requests are welcome. For significant changes, open an issue first to discuss what you'd like to change.`
          : `Contributions are welcome. To get started:\n\n1. Fork the repository\n2. Create a feature branch: \`git checkout -b feature/your-feature\`\n3. Commit your changes: \`git commit -m 'Add your feature'\`\n4. Push and open a pull request\n\nPlease make sure your changes pass any existing tests before submitting.`,
      locked: false,
      enabled: true,
    },
    {
      id: "license",
      type: "license",
      title: "License",
      content: metadata.license
        ? `Distributed under the [${metadata.license} License](LICENSE).`
        : `This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.`,
      locked: false,
      enabled: true,
    },
  ];

  return sections;
}

export function sectionsToMarkdown(sections: ReadmeSection[]): string {
  return sections
    .filter((s) => s.enabled)
    .map((s) => {
      if (s.type === "title") return s.content;
      return `## ${s.title}\n\n${s.content}`;
    })
    .join("\n\n---\n\n");
}
