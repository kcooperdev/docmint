import type { ReadmeSection, Tone } from "./readme-generator";
import type { RepoAnalysis } from "./github";

export async function enhanceSectionsWithAI(
  sections: ReadmeSection[],
  analysis: RepoAnalysis,
  tone: Tone,
  apiKey: string
): Promise<ReadmeSection[]> {
  const toneInstructions: Record<Tone, string> = {
    professional: "Use clear, professional language. Be authoritative and concise.",
    friendly: "Use warm, approachable language. Feel free to use occasional humor and enthusiasm.",
    minimal: "Be extremely concise. No fluff. Short sentences only.",
    technical: "Use precise technical language. Include implementation details and technical depth.",
  };

  const context = `
Repository: ${analysis.metadata.fullName}
Description: ${analysis.metadata.description}
Language: ${analysis.metadata.language}
Tech Stack: ${analysis.techStack.join(", ")}
Stars: ${analysis.metadata.stars}
Has Docker: ${analysis.hasDocker}
Has CI/CD: ${analysis.hasCICD}
API Routes: ${analysis.apiRoutes.length > 0 ? analysis.apiRoutes.join(", ") : "none"}
Folder Structure:
${analysis.folderStructure}
  `.trim();

  const enhanced = [...sections];

  // Only enhance description and features with AI
  for (let i = 0; i < enhanced.length; i++) {
    const section = enhanced[i];
    if (!["description", "features"].includes(section.type)) continue;

    const prompt = `You are a technical writer creating a README section.

Context:
${context}

Tone: ${tone}
${toneInstructions[tone]}

Write the "${section.title}" section for this README. The section content should be in Markdown format (no heading needed, just the body content). Keep it focused and accurate based on the repository context.

Current draft:
${section.content}

Improved version (markdown body only, no h2 heading):`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 400,
        temperature: 0.7,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content?.trim();
      if (content) {
        enhanced[i] = { ...section, content };
      }
    }
  }

  return enhanced;
}
