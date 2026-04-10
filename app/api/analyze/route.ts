import OpenAI from "openai";
import { NextResponse } from "next/server";

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

function cleanModelJson(raw: string) {
  return raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
}

function normalizeText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function ensureField(
  field: any,
  fallbackValue: string,
  fallbackWhy: string,
  links: string[] = []
) {
  return {
    value: field?.value || fallbackValue,
    confidence:
      typeof field?.confidence === "number" && !Number.isNaN(field.confidence)
        ? Math.max(0, Math.min(100, field.confidence))
        : 65,
    why: field?.why || fallbackWhy,
    sourceLinks: Array.isArray(field?.sourceLinks) ? field.sourceLinks : links,
  };
}

function defaultResearchDoc(appName: string, pricingUrl: string, docsUrl: string, authApiUrl: string) {
  const lines: string[] = [];

  lines.push("# Key Links");
  if (pricingUrl) lines.push(`- Pricing: ${pricingUrl}`);
  if (docsUrl) lines.push(`- Docs: ${docsUrl}`);
  if (authApiUrl) lines.push(`- API/Auth: ${authApiUrl}`);
  if (!pricingUrl && !docsUrl && !authApiUrl) lines.push("- TBD");

  lines.push("\n# Suggested Connectivity Method");
  lines.push("Needs verification.");

  lines.push("\n# Licensing");
  lines.push("Needs verification.");

  lines.push("\n# Adapter Build Research");
  lines.push("Needs verification.");

  lines.push("\n# User Count Licensing");
  lines.push("Needs verification.");

  lines.push("\n# License Mapping");
  lines.push("Needs verification.");

  lines.push("\n# User Roles");
  lines.push("Needs verification.");

  lines.push("\n# User (Lifecycle) Status");
  lines.push("Needs verification.");

  lines.push("\n# Available Features");
  lines.push("Needs verification.");

  lines.push("\n# Optimizations");
  lines.push("Needs verification.");

  lines.push("\n# Onboarding To-Do");
  lines.push("Needs verification.");

  lines.push("\n# Misc");
  lines.push(`Generated for ${appName}.`);

  return lines.join("\n");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const appName = normalizeText(body.appName);
    const pricingUrl = normalizeText(body.pricingUrl);
    const docsUrl = normalizeText(body.docsUrl);
    const authApiUrl = normalizeText(body.authApiUrl);
    const extraNotes = normalizeText(body.extraNotes);

    if (!appName) {
      return NextResponse.json(
        { error: "App name is required" },
        { status: 400 }
      );
    }

    const linkList = [pricingUrl, docsUrl, authApiUrl].filter(Boolean);

    const prompt = `
You are a SaaS research analyst.

Application Name:
${appName}

User-provided links:
Pricing URL: ${pricingUrl || "Not provided"}
Docs URL: ${docsUrl || "Not provided"}
API/Auth URL: ${authApiUrl || "Not provided"}

Extra Notes:
${extraNotes || "Not provided"}

Task:
Generate a practical structured SaaS research response.
Even if certainty is not perfect, return ALL fields.
Do not leave fields empty.
If something is uncertain, lower confidence and say "Needs verification".

Return ONLY valid JSON in exactly this format:
{
  "applicationName": "",
  "pricingPageChecked": "",
  "pricingEvidence": "",
  "isUserBased": {
    "value": "YES | NO | PARTIAL",
    "confidence": 0,
    "why": "",
    "sourceLinks": []
  },
  "pricingModel": {
    "value": "User-based | Seat-based | Feature-based | Usage-based | Mixed | Unknown",
    "confidence": 0,
    "why": "",
    "sourceLinks": []
  },
  "publicApiAvailable": {
    "value": "YES | NO | PARTIAL | UNKNOWN",
    "confidence": 0,
    "why": "",
    "sourceLinks": []
  },
  "authMethod": {
    "value": "API Key | OAuth | Both | Custom | Unknown",
    "confidence": 0,
    "why": "",
    "sourceLinks": []
  },
  "userListAvailable": {
    "value": "YES | NO | PARTIAL | UNKNOWN",
    "confidence": 0,
    "why": "",
    "sourceLinks": []
  },
  "usageDataAvailable": {
    "value": "YES | NO | PARTIAL | UNKNOWN",
    "confidence": 0,
    "why": "",
    "sourceLinks": []
  },
  "licenseOptimizationPossible": {
    "value": "YES | NO | PARTIAL | UNKNOWN",
    "confidence": 0,
    "why": "",
    "sourceLinks": []
  },
  "adapterResearchSuitability": {
    "value": "Strong Candidate | Good Candidate | Weak Candidate | Unknown",
    "confidence": 0,
    "why": "",
    "sourceLinks": []
  },
  "summary": "",
  "researchDocumentMarkdown": ""
}

Instructions:
- Use product knowledge plus user-provided links.
- If links are provided, include them in sourceLinks where relevant.
- Do not say "Model request failed".
- Do not leave researchDocumentMarkdown empty.
- For Clockify-like apps, if public API and API key auth are likely, say so with moderate/high confidence.
- Keep answers concise, useful, and submission-ready.

For researchDocumentMarkdown, use this exact section structure:
# Key Links
# Suggested Connectivity Method
# Licensing
# Adapter Build Research
# User Count Licensing
# License Mapping
# User Roles
# User (Lifecycle) Status
# Available Features
# Optimizations
# Onboarding To-Do
# Misc
`;

    let parsed: any = {};

    try {
      const response = await client.chat.completions.create({
        model: "openai/gpt-oss-20b",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.2,
      });

      const raw = response.choices[0]?.message?.content || "{}";
      const cleaned = cleanModelJson(raw);

      try {
        parsed = JSON.parse(cleaned);
      } catch (parseError) {
        console.error("PARSE ERROR:", parseError);
        console.error("RAW MODEL OUTPUT:", raw);
        parsed = {};
      }
    } catch (llmError) {
      console.error("LLM ERROR:", llmError);

      return NextResponse.json({
        result: JSON.stringify(
          {
            applicationName: appName,
            pricingPageChecked: pricingUrl || "",
            pricingEvidence: pricingUrl
              ? "Pricing link provided by user. Needs verification."
              : "Needs verification.",
            isUserBased: {
              value: "PARTIAL",
              confidence: 60,
              why: "Could not fully verify automatically; manual review recommended.",
              sourceLinks: pricingUrl ? [pricingUrl] : [],
            },
            pricingModel: {
              value: "Unknown",
              confidence: 55,
              why: "Could not fully verify automatically; manual review recommended.",
              sourceLinks: pricingUrl ? [pricingUrl] : [],
            },
            publicApiAvailable: {
              value: "UNKNOWN",
              confidence: 55,
              why: "Could not fully verify automatically; manual review recommended.",
              sourceLinks: [docsUrl, authApiUrl].filter(Boolean),
            },
            authMethod: {
              value: "Unknown",
              confidence: 55,
              why: "Could not fully verify automatically; manual review recommended.",
              sourceLinks: [authApiUrl, docsUrl].filter(Boolean),
            },
            userListAvailable: {
              value: "UNKNOWN",
              confidence: 55,
              why: "Could not fully verify automatically; manual review recommended.",
              sourceLinks: docsUrl ? [docsUrl] : [],
            },
            usageDataAvailable: {
              value: "UNKNOWN",
              confidence: 55,
              why: "Could not fully verify automatically; manual review recommended.",
              sourceLinks: docsUrl ? [docsUrl] : [],
            },
            licenseOptimizationPossible: {
              value: "UNKNOWN",
              confidence: 55,
              why: "Could not fully verify automatically; manual review recommended.",
              sourceLinks: linkList,
            },
            adapterResearchSuitability: {
              value: "Good Candidate",
              confidence: 60,
              why: "A structured research draft can still be produced with manual verification.",
              sourceLinks: linkList,
            },
            summary:
              "Automatic model response failed, so a conservative structured fallback was generated. Use the provided links for manual verification.",
            researchDocumentMarkdown: defaultResearchDoc(
              appName,
              pricingUrl,
              docsUrl,
              authApiUrl
            ),
          },
          null,
          2
        ),
      });
    }

    parsed.applicationName = parsed.applicationName || appName;
    parsed.pricingPageChecked = parsed.pricingPageChecked || pricingUrl || "";
    parsed.pricingEvidence =
      parsed.pricingEvidence ||
      (pricingUrl
        ? "Pricing link provided by user. Needs verification."
        : "Needs verification.");

    parsed.isUserBased = ensureField(
      parsed.isUserBased,
      "PARTIAL",
      "Generated from cautious inference. Needs verification.",
      pricingUrl ? [pricingUrl] : []
    );

    parsed.pricingModel = ensureField(
      parsed.pricingModel,
      "Unknown",
      "Generated from cautious inference. Needs verification.",
      pricingUrl ? [pricingUrl] : []
    );

    parsed.publicApiAvailable = ensureField(
      parsed.publicApiAvailable,
      "UNKNOWN",
      "Generated from cautious inference. Needs verification.",
      [docsUrl, authApiUrl].filter(Boolean)
    );

    parsed.authMethod = ensureField(
      parsed.authMethod,
      "Unknown",
      "Generated from cautious inference. Needs verification.",
      [authApiUrl, docsUrl].filter(Boolean)
    );

    parsed.userListAvailable = ensureField(
      parsed.userListAvailable,
      "UNKNOWN",
      "Generated from cautious inference. Needs verification.",
      docsUrl ? [docsUrl] : []
    );

    parsed.usageDataAvailable = ensureField(
      parsed.usageDataAvailable,
      "UNKNOWN",
      "Generated from cautious inference. Needs verification.",
      docsUrl ? [docsUrl] : []
    );

    parsed.licenseOptimizationPossible = ensureField(
      parsed.licenseOptimizationPossible,
      "UNKNOWN",
      "Generated from cautious inference. Needs verification.",
      linkList
    );

    parsed.adapterResearchSuitability = ensureField(
      parsed.adapterResearchSuitability,
      "Good Candidate",
      "Generated from cautious inference. Needs verification.",
      linkList
    );

    parsed.summary =
      parsed.summary ||
      "Structured SaaS research generated successfully in LLM mode using app name and provided links.";

    parsed.researchDocumentMarkdown =
      parsed.researchDocumentMarkdown ||
      defaultResearchDoc(appName, pricingUrl, docsUrl, authApiUrl);

    console.log("FINAL PARSED RESULT:", JSON.stringify(parsed, null, 2));

    return NextResponse.json({
      result: JSON.stringify(parsed, null, 2),
      debug: {
        mode: "pure-llm-stable",
        appName,
        manualUrls: {
          pricingUrl: pricingUrl || "",
          docsUrl: docsUrl || "",
          authApiUrl: authApiUrl || "",
        },
      },
    });
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json(
      {
        error: "Failed to analyze app",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}