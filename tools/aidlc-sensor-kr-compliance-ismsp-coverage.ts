// aidlc-sensor-kr-compliance-ismsp-coverage.ts - ADVISORY shape check for the
// kr-compliance plugin's ISMS-P control map and evidence matrix.
//
// Fired at the gate with --stage <slug> --output-path <file>. Passes through
// every file except the two artifacts it owns. Self-contained: a plugin tool
// ships in its own delta and must not import a core tool.
import { existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";

// The 101 controls of the 2023 ISMS-P certification criteria, in catalog order
// (knowledge/aidlc-compliance-agent/kr-compliance-ismsp-controls.md).
export const CONTROL_IDS: readonly string[] = [
  "1.1.1", "1.1.2", "1.1.3", "1.1.4", "1.1.5", "1.1.6",
  "1.2.1", "1.2.2", "1.2.3", "1.2.4",
  "1.3.1", "1.3.2", "1.3.3",
  "1.4.1", "1.4.2", "1.4.3",
  "2.1.1", "2.1.2", "2.1.3",
  "2.2.1", "2.2.2", "2.2.3", "2.2.4", "2.2.5", "2.2.6",
  "2.3.1", "2.3.2", "2.3.3", "2.3.4",
  "2.4.1", "2.4.2", "2.4.3", "2.4.4", "2.4.5", "2.4.6", "2.4.7",
  "2.5.1", "2.5.2", "2.5.3", "2.5.4", "2.5.5", "2.5.6",
  "2.6.1", "2.6.2", "2.6.3", "2.6.4", "2.6.5", "2.6.6", "2.6.7",
  "2.7.1", "2.7.2",
  "2.8.1", "2.8.2", "2.8.3", "2.8.4", "2.8.5", "2.8.6",
  "2.9.1", "2.9.2", "2.9.3", "2.9.4", "2.9.5", "2.9.6", "2.9.7",
  "2.10.1", "2.10.2", "2.10.3", "2.10.4", "2.10.5", "2.10.6", "2.10.7", "2.10.8", "2.10.9",
  "2.11.1", "2.11.2", "2.11.3", "2.11.4", "2.11.5",
  "2.12.1", "2.12.2",
  "3.1.1", "3.1.2", "3.1.3", "3.1.4", "3.1.5", "3.1.6", "3.1.7",
  "3.2.1", "3.2.2", "3.2.3", "3.2.4", "3.2.5",
  "3.3.1", "3.3.2", "3.3.3", "3.3.4",
  "3.4.1", "3.4.2",
  "3.5.1", "3.5.2", "3.5.3",
];

const CONTROL_MAP = "kr-compliance-ismsp-control-map.md";
const EVIDENCE_MATRIX = "kr-compliance-ismsp-evidence-matrix.md";

const MAP_STATUSES = ["반영", "미결", "조직 통제", "해당없음"];
const MATRIX_STATUSES = ["충족", "부분충족", "미충족", "수동확인", "해당없음"];
const MAP_COLUMNS = ["통제 ID", "통제 항목", "상태", "반영 위치", "근거"];
const MATRIX_COLUMNS = ["통제 ID", "통제 항목", "구분", "상태", "증적", "갭·조치"];
const EMPTY = new Set(["", "-", "—", "–", "TBD", "[TBD]"]);

export interface Result {
  pass: boolean;
  findings_count: number;
  findings: string[];
  artifact: string;
  rows: number;
  message?: string;
}

const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

function fail(msg: string): never {
  process.stderr.write(`aidlc-sensor-kr-compliance-ismsp-coverage: ${msg}\n`);
  process.exit(1);
}

function parseFlags(argv: string[]): { stage?: string; outputPath?: string } {
  const out: { stage?: string; outputPath?: string } = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--stage") out.stage = argv[++i];
    else if (argv[i] === "--output-path") out.outputPath = argv[++i];
  }
  return out;
}

const normalize = (cell: string): string =>
  cell.replace(/\*\*|`/g, "").replace(/\s+/g, " ").trim();

const isEmpty = (cell: string | undefined): boolean => EMPTY.has(normalize(cell ?? ""));

// Body of the `## <heading>` section, up to the next H2. Null when absent.
function section(text: string, heading: string): string | null {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => normalize(l.replace(/^##\s+/, "")) === heading && /^##\s/.test(l));
  if (start < 0) return null;
  const end = lines.findIndex((l, i) => i > start && /^##\s/.test(l));
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
}

function splitRow(line: string): string[] | null {
  const t = line.trim();
  if (!t.startsWith("|")) return null;
  const cells = t.replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/);
  return cells.map((c) => normalize(c.replace(/\\\|/g, "|")));
}

const isSeparator = (cells: string[]): boolean => cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));

// First pipe table in a block: its header and data rows.
function firstTable(block: string): { header: string[]; rows: string[][] } | null {
  const lines = block.split(/\r?\n/);
  for (let i = 0; i + 1 < lines.length; i++) {
    const header = splitRow(lines[i]);
    const sep = splitRow(lines[i + 1]);
    if (!header || !sep || !isSeparator(sep)) continue;
    const rows: string[][] = [];
    for (let j = i + 2; j < lines.length; j++) {
      const row = splitRow(lines[j]);
      if (!row) break;
      rows.push(row);
    }
    return { header, rows };
  }
  return null;
}

function columnIndex(header: string[], required: string[], findings: string[]): Record<string, number> | null {
  const index: Record<string, number> = {};
  const missing: string[] = [];
  for (const name of required) {
    const i = header.indexOf(name);
    if (i < 0) missing.push(name);
    else index[name] = i;
  }
  if (missing.length) {
    findings.push(`table is missing column(s): ${missing.map((m) => `"${m}"`).join(", ")}`);
    return null;
  }
  return index;
}

const KNOWN = new Set(CONTROL_IDS);

// Shared row checks: ID known and unique, status valid. Returns the IDs seen.
function checkRows(
  rows: string[][],
  col: Record<string, number>,
  statuses: string[],
  needs: (status: string, row: string[]) => string[],
  findings: string[],
): string[] {
  const seen: string[] = [];
  rows.forEach((row, n) => {
    const id = row[col["통제 ID"]] ?? "";
    const label = `row ${n + 1} (${id || "no ID"})`;
    if (!KNOWN.has(id)) findings.push(`${label}: "${id}" is not an ISMS-P control ID`);
    else if (seen.includes(id)) findings.push(`${label}: control listed more than once`);
    seen.push(id);
    const status = row[col["상태"]] ?? "";
    if (!statuses.includes(status)) {
      findings.push(`${label}: 상태 "${status}" is not one of ${statuses.join(", ")}`);
      return;
    }
    for (const column of needs(status, row)) {
      if (isEmpty(row[col[column]])) findings.push(`${label}: 상태 ${status} needs ${column}`);
    }
  });
  return seen;
}

function checkControlMap(text: string, findings: string[]): number {
  const applicability = section(text, "적용 판단");
  if (applicability === null) {
    findings.push(`missing the "## 적용 판단" section`);
    return 0;
  }
  const decision = applicability.match(/적용\s*[:：]\s*(예|아니오)\s*(.*)$/m);
  if (!decision) {
    findings.push(`"## 적용 판단" does not say "적용: 예" or "적용: 아니오 — <근거>"`);
    return 0;
  }
  if (decision[1] === "아니오") {
    if (isEmpty(decision[2].replace(/^[\s—–:-]+/, ""))) findings.push(`"적용: 아니오" needs a reason after it`);
    return 0;
  }
  const body = section(text, "통제 매핑");
  const table = body === null ? null : firstTable(body);
  if (!table) {
    findings.push(`"적용: 예" needs a "## 통제 매핑" section with a table`);
    return 0;
  }
  const col = columnIndex(table.header, MAP_COLUMNS, findings);
  if (!col) return table.rows.length;
  if (table.rows.length === 0) findings.push(`"## 통제 매핑" table has no rows`);
  checkRows(table.rows, col, MAP_STATUSES, (status) => (status === "반영" ? ["반영 위치", "근거"] : ["근거"]), findings);
  return table.rows.length;
}

function checkEvidenceMatrix(text: string, findings: string[]): number {
  const body = section(text, "통제별 증적 매트릭스");
  const table = body === null ? null : firstTable(body);
  if (!table) {
    findings.push(`missing the "## 통제별 증적 매트릭스" section with a table`);
    return 0;
  }
  const col = columnIndex(table.header, MATRIX_COLUMNS, findings);
  if (!col) return table.rows.length;
  const needs = (status: string): string[] => {
    switch (status) {
      case "충족": return ["증적"];
      case "부분충족": return ["증적", "갭·조치"];
      case "해당없음": return ["증적"];
      default: return ["갭·조치"];
    }
  };
  const seen = new Set(checkRows(table.rows, col, MATRIX_STATUSES, needs, findings));
  const missing = CONTROL_IDS.filter((id) => !seen.has(id));
  if (missing.length) findings.push(`${missing.length} control(s) have no row: ${missing.join(", ")}`);
  return table.rows.length;
}

export function evaluate(outputPath: string): Result {
  const name = basename(outputPath);
  if ((name !== CONTROL_MAP && name !== EVIDENCE_MATRIX) || !existsSync(outputPath)) {
    return { pass: true, findings_count: 0, findings: [], artifact: "", rows: 0 };
  }
  let text: string;
  try {
    text = readFileSync(outputPath, "utf-8");
  } catch (err) {
    fail(`cannot read ${outputPath}: ${errorMessage(err)}`);
  }
  const findings: string[] = [];
  const rows = name === CONTROL_MAP ? checkControlMap(text, findings) : checkEvidenceMatrix(text, findings);
  const result: Result = { pass: findings.length === 0, findings_count: findings.length, findings, artifact: name, rows };
  if (findings.length) {
    result.message = `${name} has ${findings.length} shape problem(s); first: ${findings[0]}.`;
  }
  return result;
}

export function main(argv: string[]): void {
  const flags = parseFlags(argv);
  if (!flags.outputPath) fail("--output-path is required");
  process.stdout.write(`${JSON.stringify(evaluate(flags.outputPath))}\n`);
}

if (import.meta.main) main(process.argv.slice(2));
