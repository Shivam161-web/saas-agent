"use client";

import { useMemo, useState } from "react";

type FieldData = {
  value?: string;
  confidence?: number;
  why?: string;
  sourceLinks?: string[];
};

type AnalysisResult = {
  applicationName?: string;
  pricingPageChecked?: string;
  pricingEvidence?: string;
  summary?: string;
  researchDocumentMarkdown?: string;
  isUserBased?: FieldData;
  pricingModel?: FieldData;
  publicApiAvailable?: FieldData;
  authMethod?: FieldData;
  userListAvailable?: FieldData;
  usageDataAvailable?: FieldData;
  licenseOptimizationPossible?: FieldData;
  adapterResearchSuitability?: FieldData;
};

function getBadgeClasses(value?: string) {
  const v = (value || "").toLowerCase();

  if (v.includes("yes") || v.includes("strong")) {
    return "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30";
  }

  if (v.includes("no") || v.includes("weak")) {
    return "bg-red-500/20 text-red-300 border border-red-500/30";
  }

  if (v.includes("partial")) {
    return "bg-yellow-500/20 text-yellow-300 border border-yellow-500/30";
  }

  if (v.includes("unknown") || v.includes("not available")) {
    return "bg-gray-500/20 text-gray-300 border border-gray-500/30";
  }

  if (v.includes("mixed") || v.includes("good")) {
    return "bg-blue-500/20 text-blue-300 border border-blue-500/30";
  }

  return "bg-gray-500/20 text-gray-300 border border-gray-500/30";
}

function displayValue(value?: string) {
  if (!value) return "N/A";
  if (value.toLowerCase() === "unknown") return "Not Available";
  return value;
}

function Badge({ value }: { value?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getBadgeClasses(
        value
      )}`}
    >
      {displayValue(value)}
    </span>
  );
}

function SourceLinks({ links }: { links?: string[] }) {
  if (!links || links.length === 0) return null;

  return (
    <div className="mt-4">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
        Sources
      </p>
      <div className="flex flex-wrap gap-2">
        {links.map((link, index) => (
          <a
            key={`${link}-${index}`}
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs text-cyan-300 transition hover:bg-cyan-400/20 hover:text-cyan-200"
          >
            🔗 Open Source
          </a>
        ))}
      </div>
    </div>
  );
}

function DetailCard({
  title,
  data,
}: {
  title: string;
  data?: FieldData;
}) {
  if (!data) return null;

  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-cyan-400/20 hover:bg-white/[0.07]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <Badge value={data.value} />
      </div>

      <p className="text-sm leading-6 text-gray-300">
        {data.why || "No explanation available."}
      </p>

      <SourceLinks links={data.sourceLinks} />
    </div>
  );
}

function QuickStat({
  title,
  value,
}: {
  title: string;
  value?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
      <p className="mb-2 text-xs uppercase tracking-wide text-gray-400">
        {title}
      </p>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-white">{displayValue(value)}</p>
        <Badge value={value} />
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="animate-pulse rounded-3xl border border-white/10 bg-white/5 p-6">
        <div className="mb-4 h-8 w-60 rounded bg-white/10" />
        <div className="mb-3 h-4 w-40 rounded bg-white/10" />
        <div className="h-4 w-full rounded bg-white/10" />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse rounded-3xl border border-white/10 bg-white/5 p-5"
          >
            <div className="mb-4 h-6 w-40 rounded bg-white/10" />
            <div className="mb-2 h-4 w-full rounded bg-white/10" />
            <div className="mb-2 h-4 w-5/6 rounded bg-white/10" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const [appName, setAppName] = useState("");
  const [pricingUrl, setPricingUrl] = useState("");
  const [docsUrl, setDocsUrl] = useState("");
  const [authApiUrl, setAuthApiUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  const analyze = async () => {
    if (!appName.trim()) return;

    setLoading(true);
    setResult("");

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appName,
          pricingUrl,
          docsUrl,
          authApiUrl,
        }),
      });

      const data = await res.json();
      setResult(data.result || data.error || "No result");
    } catch {
      setResult("Error occurred");
    } finally {
      setLoading(false);
    }
  };

  const parsed = useMemo(() => {
    try {
      return JSON.parse(result) as AnalysisResult;
    } catch {
      return null;
    }
  }, [result]);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.16),_transparent_25%),radial-gradient(circle_at_bottom_right,_rgba(59,130,246,0.12),_transparent_25%),linear-gradient(to_bottom_right,_#020617,_#000000,_#111827)] px-6 py-10 text-white">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 overflow-hidden rounded-[32px] border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-xl">
          <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-xs font-medium text-cyan-300">
                ✨ Premium SaaS Intelligence Interface
              </div>

              <h1 className="mb-4 text-4xl font-bold leading-tight md:text-6xl">
                AI SaaS
                <span className="bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                  {" "}
                  Research Agent
                </span>
              </h1>

              <p className="max-w-2xl text-base leading-7 text-gray-300 md:text-lg">
                Analyze pricing model, public API availability, authentication
                method, user visibility, usage signals, and adapter research
                suitability with source-backed output.
              </p>
            </div>

            <div className="grid w-full max-w-sm grid-cols-2 gap-3">
              <QuickStat title="Use Case" value="Adapter Research" />
              <QuickStat title="Mode" value="LLM Assisted" />
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-black/30 p-4">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-4 md:flex-row">
                <input
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      analyze();
                    }
                  }}
                  placeholder="Enter app name, for example: Bitly, Clockify, Notion"
                  className="flex-1 rounded-2xl border border-white/10 bg-white px-5 py-4 text-black outline-none ring-0 placeholder:text-gray-500"
                />

                <button
                  onClick={analyze}
                  disabled={loading}
                  className="rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-4 font-semibold text-black transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Analyzing..." : "Analyze SaaS"}
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <input
                  type="text"
                  value={pricingUrl}
                  onChange={(e) => setPricingUrl(e.target.value)}
                  placeholder="Pricing URL (optional)"
                  className="rounded-2xl border border-white/10 bg-white px-4 py-3 text-black outline-none placeholder:text-gray-500"
                />

                <input
                  type="text"
                  value={docsUrl}
                  onChange={(e) => setDocsUrl(e.target.value)}
                  placeholder="Docs URL (optional)"
                  className="rounded-2xl border border-white/10 bg-white px-4 py-3 text-black outline-none placeholder:text-gray-500"
                />

                <input
                  type="text"
                  value={authApiUrl}
                  onChange={(e) => setAuthApiUrl(e.target.value)}
                  placeholder="API/Auth URL (optional)"
                  className="rounded-2xl border border-white/10 bg-white px-4 py-3 text-black outline-none placeholder:text-gray-500"
                />
              </div>
            </div>
          </div>
        </div>

        {loading && <LoadingSkeleton />}

        {!loading && !parsed && result && (
          <div className="rounded-3xl border border-red-500/20 bg-red-500/10 p-6 text-red-200">
            <p className="mb-2 text-lg font-semibold">Unable to render result</p>
            <pre className="whitespace-pre-wrap break-words text-sm">{result}</pre>
          </div>
        )}

        {!loading && parsed && (
          <div className="space-y-8">
            <div className="rounded-[32px] border border-white/10 bg-white/5 p-6 shadow-xl backdrop-blur-xl">
              <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="mb-2 text-sm uppercase tracking-[0.2em] text-cyan-300">
                    Analysis Result
                  </p>
                  <h2 className="text-3xl font-bold">
                    {parsed.applicationName || "Application"}
                  </h2>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge value={parsed.isUserBased?.value} />
                  <Badge value={parsed.publicApiAvailable?.value} />
                  <Badge value={parsed.adapterResearchSuitability?.value} />
                </div>
              </div>

              <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <QuickStat title="User Based" value={parsed.isUserBased?.value} />
                <QuickStat title="Public API" value={parsed.publicApiAvailable?.value} />
                <QuickStat title="Auth Method" value={parsed.authMethod?.value} />
                <QuickStat
                  title="Suitability"
                  value={parsed.adapterResearchSuitability?.value}
                />
              </div>

              <div className="space-y-4 rounded-3xl border border-white/10 bg-black/20 p-5">
                {parsed.pricingPageChecked && (
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
                      Pricing Page Checked
                    </p>
                    <a
                      href={parsed.pricingPageChecked}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all text-cyan-300 underline"
                    >
                      {parsed.pricingPageChecked}
                    </a>
                  </div>
                )}

                {parsed.pricingEvidence && (
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
                      Pricing Evidence
                    </p>
                    <p className="text-sm leading-7 text-gray-300">
                      {parsed.pricingEvidence}
                    </p>
                  </div>
                )}

                {parsed.summary && (
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
                      Summary
                    </p>
                    <p className="text-sm leading-7 text-gray-300">
                      {parsed.summary}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <DetailCard title="User Based" data={parsed.isUserBased} />
              <DetailCard title="Pricing Model" data={parsed.pricingModel} />
              <DetailCard title="Public API Available" data={parsed.publicApiAvailable} />
              <DetailCard title="Authentication Method" data={parsed.authMethod} />
              <DetailCard title="User List Availability" data={parsed.userListAvailable} />
              <DetailCard title="Usage / Activity Data" data={parsed.usageDataAvailable} />
              <DetailCard
                title="License Optimization Potential"
                data={parsed.licenseOptimizationPossible}
              />
              <DetailCard
                title="Adapter Research Suitability"
                data={parsed.adapterResearchSuitability}
              />
            </div>

            {parsed.researchDocumentMarkdown && (
              <div className="rounded-[32px] border border-white/10 bg-white/5 p-6 shadow-xl backdrop-blur-xl">
                <p className="mb-2 text-sm uppercase tracking-[0.2em] text-cyan-300">
                  Research Document Draft
                </p>
                <pre className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-200">
                  {parsed.researchDocumentMarkdown}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}