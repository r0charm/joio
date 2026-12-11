// The --report file: the agent-format findings of every tool, grouped by file as a markdown checklist an agent can work through.
// Each finding carries its location, rule, message, fix hint and the source line, so the agent needs no second lookup.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse, summarize } from "./findings.mjs";

const LIMIT = 10;
// A count table, capped: the rows past the limit collapse into one line, so a large repo's summary stays short.
const table = (head, rows) => {
  // One row over the limit is shown as it is: "… 1 more" would not be shorter.
  const cut = rows.length > LIMIT + 1 ? LIMIT : rows.length;
  const shown = rows.slice(0, cut);
  const rest = rows.slice(cut);
  const out = [`| ${head} | Count |`, "| --- | --- |", ...shown.map(([name, n]) => `| ${name} | ${n} |`)];
  if (rest.length > 0) out.push(`| … ${rest.length} more | ${rest.reduce((sum, [, n]) => sum + n, 0)} |`);
  return out;
};

const sourceLine = (target, file, n) => {
  const path = join(target, file);
  return existsSync(path) ? (readFileSync(path, "utf8").split("\n")[n - 1] ?? "").trim() : "";
};

export const toMarkdown = (text, target) => {
  const findings = parse(text);
  const byFile = Map.groupBy(findings, (f) => f.file);
  const out = [
    "# slopdash report",
    "",
    findings.length === 0 ? "No findings." : `${findings.length} findings in ${byFile.size} files. Fix each one, then rerun \`slopdash . --report <file>\` until there are none.`,
  ];
  if (findings.length > 0) {
    const { rules, files } = summarize(findings);
    out.push("", "## Summary", "", ...table("Rule", rules), "", ...table("File", files));
  }
  for (const [file, list] of [...byFile].sort(([a], [b]) => a.localeCompare(b))) {
    out.push("", `## ${file}`, "");
    for (const f of list.sort((a, b) => a.line - b.line || a.col - b.col)) {
      out.push(`- [ ] \`${f.line}:${f.col}\` **${f.rule}**: ${f.message}`);
      const code = sourceLine(target, file, f.line);
      if (code !== "") out.push(`  - code: \`${code.replaceAll("`", "'")}\``);
      if (f.help !== undefined) out.push(`  - fix: ${f.help}`);
    }
  }
  return out.join("\n") + "\n";
};
