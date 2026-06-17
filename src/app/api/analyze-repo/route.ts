import { NextRequest, NextResponse } from "next/server";
import { analyzeRepo } from "@/lib/github";

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "GitHub URL is required" }, { status: 400 });
    }

    if (!url.includes("github.com")) {
      return NextResponse.json({ error: "URL must be a GitHub repository" }, { status: 400 });
    }

    const token = process.env.GITHUB_TOKEN;
    const analysis = await analyzeRepo(url, token);

    return NextResponse.json({ analysis });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to analyze repository";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
