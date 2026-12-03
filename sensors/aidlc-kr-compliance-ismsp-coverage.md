---
id: kr-compliance-ismsp-coverage
kind: deterministic
command: bun {{HARNESS_DIR}}/tools/aidlc-sensor-kr-compliance-ismsp-coverage.ts
default_severity: advisory
fire_on: gate
description: Checks the shape of the ISMS-P control map and evidence matrix - known control IDs, one row each, a valid status, the cells that status needs, and all 101 controls in the evidence matrix (kr-compliance plugin, advisory)
category: document-shape
matches: "**/kr-compliance-ismsp-{control-map,evidence-matrix}.md"
input_schema:
  output_path: string
  stage_slug: string
output_schema:
  pass: boolean
  findings_count: integer
  findings: string[]
  artifact: string
  rows: integer
  message: string
timeout_seconds: 10
---

# kr-compliance-ismsp-coverage sensor

ADVISORY, fired at the gate. Reads one of the two kr-compliance artifacts it
owns and passes every other file through untouched.

## `kr-compliance-ismsp-control-map.md` (NFR Requirements, per Unit)

- `## 적용 판단` holds `적용: 예` or `적용: 아니오 — <근거>`. With `아니오` and a
  reason, the check passes without a table.
- With `예`, `## 통제 매핑` holds a table with the columns `통제 ID`,
  `통제 항목`, `상태`, `반영 위치`, `근거` and at least one row.
- Every 통제 ID is one of the 101 ISMS-P controls and appears once.
- 상태 is `반영`, `미결`, `조직 통제` or `해당없음`; 근거 is never empty; a `반영`
  row names its 반영 위치.

## `kr-compliance-ismsp-evidence-matrix.md` (ISMS-P Readiness Evidence)

- `## 통제별 증적 매트릭스` holds a table with the columns `통제 ID`,
  `통제 항목`, `구분`, `상태`, `증적`, `갭·조치`.
- All 101 ISMS-P control IDs appear exactly once, and no other ID.
- 상태 is `충족`, `부분충족`, `미충족`, `수동확인` or `해당없음`. `충족` needs
  증적; `부분충족` needs 증적 and 갭·조치; `미충족` and `수동확인` need 갭·조치;
  `해당없음` needs its reason in 증적.

An empty cell is blank, `-`, `—`, `TBD` or `[TBD]`. The check reads shape
only; whether a status is right is the gate's judgment.

## Advisory note

A failed result is reported at the gate, not enforced. To enforce it, change
`default_severity` to `blocking` in this manifest and rebuild the plugin.
