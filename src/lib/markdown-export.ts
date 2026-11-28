import { AnalysisResponse } from "@/types";

export function generateMarkdownReport(data: AnalysisResponse): string {
  const {
    user_product,
    competitors,
    comparison_matrix,
    cpm_scores,
    battlecards,
    executive_summary,
    strategic_recommendations,
    analyzed_at,
  } = data;

  const dateStr = new Date(analyzed_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Table headers for comparison matrix
  const compHeaders = competitors.map((c) => `**${c.name}**`).join(" | ");
  const compAlign = competitors.map(() => ":---:").join(" | ");

  const matrixRows = comparison_matrix.features
    .map((f) => {
      const compCells = competitors
        .map((c) => {
          const val = f.competitors[c.name] || "-";
          if (val === "Yes") return "✅ Yes";
          if (val === "No") return "❌ No";
          return "⚠️ Partial";
        })
        .join(" | ");
      const userCell =
        f.user_product === "Yes"
          ? "✅ Yes"
          : f.user_product === "No"
          ? "❌ No"
          : "⚠️ Partial";
      return `| **${f.feature}** <br><sub>*${f.category}*</sub> | ${userCell} | ${compCells} |`;
    })
    .join("\n");

  // CPM Factors Table
  const cpmCompHeaders = competitors
    .map((c) => `**${c.name}** (R / WS)`)
    .join(" | ");
  const cpmCompAlign = competitors.map(() => ":---:").join(" | ");

  const cpmRows = cpm_scores.factors
    .map((f) => {
      const compCells = competitors
        .map((c) => {
          const score = f.competitor_scores[c.name];
          if (!score) return "-";
          return `${score.rating}/4 (${score.weighted_score.toFixed(2)})`;
        })
        .join(" | ");
      return `| **${f.factor}** | ${(f.weight * 100).toFixed(0)}% | ${f.user_score}/4 (${f.user_weighted_score.toFixed(2)}) | ${compCells} |`;
    })
    .join("\n");

  const cpmTotalsComp = competitors
    .map((c) => `**${(cpm_scores.totals.competitor_totals[c.name] || 0).toFixed(2)}**`)
    .join(" | ");

  // Competitor profiles
  const competitorSections = competitors
    .map(
      (c) => `
### 🏢 ${c.name} (${c.category} Competitor)
- **URL**: ${c.url}
- **Target ICP**: ${c.target_icp}
- **Positioning**: ${c.positioning}
- **Pricing Model**: ${c.pricing_model}
- **Core Strengths**:
${c.strengths.map((s) => `  - ✅ ${s}`).join("\n")}
- **Critical Weaknesses**:
${c.weaknesses.map((w) => `  - ⚠️ ${w}`).join("\n")}
- **Winning Angle**:
  > *${c.winning_angle}*
`
    )
    .join("\n---\n");

  // Battlecards
  const battlecardSections = battlecards
    .map(
      (b) => `
### ⚔️ Battlecard: Against ${b.competitor_name}
> **Quick Pitch / Killshot**:
> *"${b.quick_pitch}"*

#### 🎯 Trap Question (Discovery)
> "${b.trap_question}"
*Purpose: Subtly guides the buyer to uncover their critical capability or pricing limit.*

#### 💣 Landmine Question (Architecture & Scale)
> "${b.landmine_question}"
*Purpose: Plants doubt regarding their scalability, long-term costs, or vendor lock-in.*

#### 📊 Proof Point to Cite
> "${b.proof_point}"

#### 🛡️ Objection Handling Script
\`\`\`text
${b.objection_script}
\`\`\`

**When We Win:**
${b.when_we_win.map((w) => `- 🏆 ${w}`).join("\n")}

**When They Win (Watch-outs):**
${b.when_they_win.map((w) => `- ⚠️ ${w}`).join("\n")}
`
    )
    .join("\n---\n");

  // Recommendations
  const recs = strategic_recommendations
    .map((r, i) => `${i + 1}. **${r}**`)
    .join("\n");

  const engineLabel = data.model_used
    ? `${data.provider_used ? `${data.provider_used} / ` : ""}${data.model_used}`
    : "Multi-Model AI";

  return `# 🚀 Tech Competitor Analysis Report: ${user_product.name}
**Generated**: ${dateStr} via BenchMarkr (Powered by Jina Reader & ${engineLabel})
**Subject Product URL**: [${user_product.url}](${user_product.url})

---

## 📌 Executive Summary
${executive_summary}

### 🎯 Subject Product Profile: ${user_product.name}
- **Positioning**: ${user_product.positioning}
- **Target ICP**: ${user_product.target_icp}
- **Key Differentiators**:
${user_product.key_differentiators.map((d) => `  - 💎 ${d}`).join("\n")}

---

## 📊 Tab 1: Overview & 8-Feature Comparison Matrix

### Competitor Landscape
${competitorSections}

### Technical Feature Comparison Matrix
| Feature & Category | **${user_product.name} (You)** | ${compHeaders} |
| :--- | :---: | ${compAlign} |
${matrixRows}

*Legend: ✅ Yes = Production ready & native | ⚠️ Partial = Incomplete or addon required | ❌ No = Not supported*

---

## 📈 Tab 2: CPM (Competitive Profile Matrix) Scorecard
The Competitive Profile Matrix evaluates competitors across 6 strategic Key Success Factors (KSFs), with weights summing to 1.00 and scores from 1 (Major Weakness) to 4 (Major Strength).

| Key Success Factor | Weight | **${user_product.name}** (R / WS) | ${cpmCompHeaders} |
| :--- | :---: | :---: | ${cpmCompAlign} |
${cpmRows}
| **Total Weighted Score** | **1.00** | **${cpm_scores.totals.user_total.toFixed(2)}** | ${cpmTotalsComp} |

🏆 **CPM Winner**: **${cpm_scores.winner}**
**Strategic CPM Insights**:
${cpm_scores.insights}

---

## 🛡️ Tab 3: Sales Battlecards & Objection Playbooks
${battlecardSections}

---

## 🎯 Strategic Action Recommendations
${recs}

---
*Generated by BenchMarkr — Competitive Intelligence Platform*
`;
}
