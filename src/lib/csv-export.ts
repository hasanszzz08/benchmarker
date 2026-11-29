import { AnalysisResponse } from "@/types";

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  let text = String(value);
  // Prevent CSV formula injection in spreadsheet tools
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function toCsvRow(cells: Array<string | number | boolean | null | undefined>): string {
  return cells.map(escapeCsvCell).join(",");
}

/**
 * Generates an Excel & Google Sheets compatible CSV containing both:
 * 1) The 8-Feature Comparison Matrix
 * 2) The Weighted Competitive Profile Matrix (CPM) Scorecard
 */
export function generateCsvReport(data: AnalysisResponse): string {
  const competitors = data.competitors || [];
  const compNames = competitors.map((c) => c.name);
  const rows: string[] = [];

  // Report Metadata Header
  rows.push(toCsvRow(["BenchMarkr Competitive Intelligence Export"]));
  rows.push(toCsvRow(["Product", data.user_product?.name || "", "URL", data.user_product?.url || ""]));
  rows.push(
    toCsvRow([
      "Analyzed At",
      new Date(data.analyzed_at).toISOString(),
      "Mode",
      data.mode === "consensus"
        ? `Consensus (${data.consensus_confidence ?? 0}% agreement)`
        : data.provider_used || "AI",
    ])
  );
  rows.push("");

  // Section 1: Technical Feature Comparison Matrix
  rows.push(toCsvRow(["SECTION 1: FEATURE COMPARISON MATRIX"]));
  rows.push(
    toCsvRow([
      "Feature",
      "Category",
      "Description",
      `${data.user_product?.name || "Your Product"} (You)`,
      ...compNames,
      "Notes",
    ])
  );

  for (const feature of data.comparison_matrix?.features || []) {
    rows.push(
      toCsvRow([
        feature.feature,
        feature.category,
        feature.description,
        feature.user_product,
        ...compNames.map((name) => feature.competitors?.[name] || "Partial"),
        feature.notes || "",
      ])
    );
  }

  rows.push("");

  // Section 2: Competitive Profile Matrix (CPM) Scorecard
  rows.push(toCsvRow(["SECTION 2: COMPETITIVE PROFILE MATRIX (CPM) SCORECARD"]));
  const cpmHeaders: string[] = [
    "Key Success Factor",
    "Weight",
    `${data.user_product?.name || "Your Product"} Rating (1-4)`,
    `${data.user_product?.name || "Your Product"} Weighted Score`,
  ];
  compNames.forEach((name) => {
    cpmHeaders.push(`${name} Rating (1-4)`, `${name} Weighted Score`);
  });
  cpmHeaders.push("Rationale");
  rows.push(toCsvRow(cpmHeaders));

  for (const factor of data.cpm_scores?.factors || []) {
    const line: Array<string | number> = [
      factor.factor,
      factor.weight,
      factor.user_score,
      factor.user_weighted_score,
    ];
    compNames.forEach((name) => {
      const score = factor.competitor_scores?.[name];
      line.push(score ? score.rating : "", score ? score.weighted_score : "");
    });
    line.push(factor.rationale || "");
    rows.push(toCsvRow(line));
  }

  const totalLine: Array<string | number> = [
    "TOTAL WEIGHTED SCORE",
    1.0,
    "",
    data.cpm_scores?.totals?.user_total ?? 0,
  ];
  compNames.forEach((name) => {
    totalLine.push("", data.cpm_scores?.totals?.competitor_totals?.[name] ?? 0);
  });
  totalLine.push(`Strategic Winner: ${data.cpm_scores?.winner || ""}`);
  rows.push(toCsvRow(totalLine));

  // Prefix UTF-8 BOM for clean Excel compatibility
  return `\uFEFF${rows.join("\r\n")}`;
}
