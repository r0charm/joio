// The finding model: what slopdash knows about one problem, whichever tool reported it.
// Tools print in the agent format (one line per finding); parse turns those lines into findings, summarize counts them.
// Everything that builds on findings (the report, and later baselines, --since and SARIF) imports from here.

const TSC = /^(.+?)\((\d+),(\d+)\): (error|warning) (TS\d+): (.*)$/;
const OXLINT = /^(.+?):(\d+):(\d+): (error|warning) (\S+?): (.*?)(?: help: (.*))?$/;

/** @typedef {{ file: string, line: number, col: number, level: string, rule: string, message: string, help?: string }} Finding */

/** @returns {Finding[]} */
export const parse = (text) =>
  text.split("\n").flatMap((line) => {
    const t = TSC.exec(line);
    if (t) return [{ file: t[1], line: +t[2], col: +t[3], level: t[4], rule: `tsc(${t[5]})`, message: t[6] }];
    const o = OXLINT.exec(line);
    return o ? [{ file: o[1], line: +o[2], col: +o[3], level: o[4], rule: o[5], message: o[6], help: o[7] }] : [];
  });

// [name, count] pairs, most frequent first, ties by name.
const tally = (findings, key) =>
  [...Map.groupBy(findings, key)].map(([name, list]) => [name, list.length]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

export const summarize = (findings) => ({ total: findings.length, rules: tally(findings, (f) => f.rule), files: tally(findings, (f) => f.file) });
