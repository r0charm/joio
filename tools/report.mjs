// The --report file: the agent-format findings of every tool, grouped by file as a markdown checklist an agent can work through.
// Each finding carries its location, rule, message, fix hint and the source line, so the agent needs no second lookup.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const TSC = /^(.+?)\((\d+),(\d+)\): (error|warning) (TS\d+): (.*)$/;
const OXLINT = /^(.+?):(\d+):(\d+): (error|warning) (\S+?): (.*?)(?: help: (.*))?$/;

export const parse = (text) =>
  text.split("\n").flatMap((line) => {
    const t = TSC.exec(line);
    if (t) return [{ file: t[1], line: +t[2], col: +t[3], level: t[4], rule: `tsc(${t[5]})`, message: t[6] }];
    const o = OXLINT.exec(line);
    return o ? [{ file: o[1], line: +o[2], col: +o[3], level: o[4], rule: o[5], message: o[6], help: o[7] }] : [];
  });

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
