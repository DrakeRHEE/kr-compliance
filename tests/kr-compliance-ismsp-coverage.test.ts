// Content tests for the kr-compliance plugin: the coverage sensor's checks and
// its agreement with the shipped control catalog. Run with `bun test tests/`.
import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CONTROL_IDS, evaluate } from "../tools/aidlc-sensor-kr-compliance-ismsp-coverage.ts";

const root = join(import.meta.dir, "..");
const catalog = readFileSync(join(root, "knowledge/aidlc-compliance-agent/kr-compliance-ismsp-controls.md"), "utf-8");
const dir = mkdtempSync(join(tmpdir(), "kr-compliance-"));
let n = 0;

function write(name: string, body: string): string {
  const sub = join(dir, String(n++));
  mkdirSync(sub);
  const path = join(sub, name);
  writeFileSync(path, body);
  return path;
}

const MAP = "kr-compliance-ismsp-control-map.md";
const MATRIX = "kr-compliance-ismsp-evidence-matrix.md";
const mapHeader = "| 통제 ID | 통제 항목 | 상태 | 반영 위치 | 근거 |\n| :--- | :--- | :--- | :--- | :--- |\n";
const matrixHeader = "| 통제 ID | 통제 항목 | 구분 | 상태 | 증적 | 갭·조치 |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n";

function matrix(rows: string[]): string {
  return `# 증적\n\n## 점검 개요\n\n- 기준\n\n## 통제별 증적 매트릭스\n\n${matrixHeader}${rows.join("\n")}\n\n## 우선 조치 항목\n\n- 없음\n`;
}

const fullRows = (): string[] =>
  CONTROL_IDS.map((id) =>
    id.startsWith("1.") ? `| ${id} | 항목 | 조직 | 수동확인 | - | 위원회 회의록 제출 |` : `| ${id} | 항목 | 기술 | 충족 | build-and-test/kr-compliance-ismsp-iac-scan.md |  |`,
  );

describe("catalog", () => {
  test("sensor IDs equal the catalog's 101 controls, in order", () => {
    const ids = [...catalog.matchAll(/^\| (\d+\.\d+\.\d+) \|/gm)].map((m) => m[1]);
    expect(CONTROL_IDS.length).toBe(101);
    expect(ids).toEqual([...CONTROL_IDS]);
  });

  test("classes split 41 조직 / 39 기술 / 21 개인정보", () => {
    const classes = [...catalog.matchAll(/^\| \d+\.\d+\.\d+ \| [^|]+ \| (조직|기술|개인정보) \|/gm)].map((m) => m[1]);
    const count = (k: string) => classes.filter((c) => c === k).length;
    expect([count("조직"), count("기술"), count("개인정보")]).toEqual([41, 39, 21]);
  });
});

describe("control map", () => {
  test("적용: 아니오 with a reason passes without a table", () => {
    const r = evaluate(write(MAP, "## 적용 판단\n\n- 적용: 아니오 — 개인정보를 처리하지 않는 내부 배치 Unit\n"));
    expect(r.pass).toBe(true);
    expect(r.artifact).toBe(MAP);
  });

  test("적용: 아니오 without a reason fails", () => {
    const r = evaluate(write(MAP, "## 적용 판단\n\n- 적용: 아니오\n"));
    expect(r.pass).toBe(false);
  });

  test("a valid map passes", () => {
    const body =
      "## 적용 판단\n\n- 적용: 예\n\n## 통제 매핑\n\n" +
      mapHeader +
      "| 2.9.4 | 로그 및 접속기록 관리 | 반영 | NFR4.3 security-requirements.md | 접속기록 1년 보관 |\n" +
      "| **3.1.6** | 영상정보처리기기 설치·운영 | 해당없음 | - | 영상정보처리기기 없음 |\n" +
      "| 1.1.5 | 정책 수립 | 조직 통제 |  | 정보보호팀 정책서 |\n" +
      "| 2.7.1 | 암호정책 적용 | 미결 |  | 고유식별정보 암호화 방식 결정 필요 |\n\n## 미결 사항\n\n- 2.7.1\n";
    const r = evaluate(write(MAP, body));
    expect(r.findings).toEqual([]);
    expect(r.rows).toBe(4);
  });

  test("unknown ID, duplicate, bad status and missing cells are each reported", () => {
    const body =
      "## 적용 판단\n\n- 적용: 예\n\n## 통제 매핑\n\n" +
      mapHeader +
      "| 2.13.1 | 없음 | 반영 | NFR1.1 | x |\n" +
      "| 2.9.4 | 로그 | 반영 | - | x |\n" +
      "| 2.9.4 | 로그 | 반영 | NFR1.2 | x |\n" +
      "| 2.5.1 | 계정 | 완료 | NFR1.3 | x |\n" +
      "| 2.5.2 | 식별 | 해당없음 | - | TBD |\n";
    const r = evaluate(write(MAP, body));
    expect(r.pass).toBe(false);
    expect(r.findings.length).toBe(5);
    expect(r.message).toContain(MAP);
  });

  test("missing column is reported", () => {
    const body = "## 적용 판단\n\n- 적용: 예\n\n## 통제 매핑\n\n| 통제 ID | 상태 |\n| --- | --- |\n| 2.9.4 | 반영 |\n";
    const r = evaluate(write(MAP, body));
    expect(r.findings[0]).toContain("missing column");
  });

  test("no 적용 판단 section fails", () => {
    expect(evaluate(write(MAP, "## 통제 매핑\n\n" + mapHeader + "| 2.9.4 | x | 반영 | a | b |\n")).pass).toBe(false);
  });
});

describe("evidence matrix", () => {
  test("all 101 controls with filled cells pass", () => {
    const r = evaluate(write(MATRIX, matrix(fullRows())));
    expect(r.findings).toEqual([]);
    expect(r.rows).toBe(101);
  });

  test("a missing control is reported by ID", () => {
    const r = evaluate(write(MATRIX, matrix(fullRows().filter((row) => !row.startsWith("| 3.5.3 ")))));
    expect(r.pass).toBe(false);
    expect(r.findings.join(" ")).toContain("3.5.3");
  });

  test("status-dependent cells are enforced", () => {
    const rows = fullRows();
    rows[16] = "| 2.1.1 | 정책의 유지관리 | 조직 | 수동확인 | - | - |";
    rows[50] = "| 2.7.2 | 암호키 관리 | 기술 | 부분충족 | account-scan | |";
    rows[100] = "| 3.5.3 | 정보주체에 대한 통지 | 개인정보 | 해당없음 | [TBD] | - |";
    const r = evaluate(write(MATRIX, matrix(rows)));
    expect(r.findings.length).toBe(3);
  });
});

describe("pass-through", () => {
  test("files the sensor does not own pass untouched", () => {
    const r = evaluate(write("security-requirements.md", "# nothing\n"));
    expect(r).toEqual({ pass: true, findings_count: 0, findings: [], artifact: "", rows: 0 });
  });

  test("the CLI prints one JSON verdict", () => {
    const path = write(MAP, "## 적용 판단\n\n- 적용: 아니오 — 해당 없음\n");
    const proc = Bun.spawnSync(["bun", join(root, "tools/aidlc-sensor-kr-compliance-ismsp-coverage.ts"), "--stage", "nfr-requirements", "--output-path", path]);
    expect(proc.exitCode).toBe(0);
    expect(JSON.parse(proc.stdout.toString()).pass).toBe(true);
  });
});
