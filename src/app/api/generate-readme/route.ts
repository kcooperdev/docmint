import { NextRequest, NextResponse } from "next/server";
import { generateReadmeSections, sectionsToMarkdown } from "@/lib/readme-generator";
import type { Tone } from "@/lib/readme-generator";
import type { RepoAnalysis } from "@/lib/github";

export async function POST(req: NextRequest) {
  try {
    const { analysis, tone = "professional" } = await req.json() as {
      analysis: RepoAnalysis;
      tone: Tone;
    };

    if (!analysis) {
      return NextResponse.json({ error: "Analysis data is required" }, { status: 400 });
    }

    // If OpenAI is available, enhance sections with AI
    const sections = generateReadmeSections(analysis, tone);

    const openaiKey = process.env.OPENAI_API_KEY;
    if (openaiKey) {
      try {
        const { enhanceSectionsWithAI } = await import("@/lib/openai");
        const enhanced = await enhanceSectionsWithAI(sections, analysis, tone, openaiKey);
        const markdown = sectionsToMarkdown(enhanced);
        return NextResponse.json({ sections: enhanced, markdown });
      } catch (aiErr) {
        console.warn("AI enhancement failed, using template generation:", aiErr);
      }
    }

    const markdown = sectionsToMarkdown(sections);
    return NextResponse.json({ sections, markdown });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate README";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
