---
target: nfr-requirements
plugin: kr-compliance
adds:
  produces:
    - kr-compliance-ismsp-control-map
  consumes:
    - artifact: kr-compliance-ismsp-screening
      required: false
  sensors:
    - kr-compliance-ismsp-coverage
fragments:
  - anchor: after-step:2
    order: 120
  - anchor: after-step:5
    order: 120
---

## fragment: after-step:2

### Step 2a (kr-compliance): ISMS-P lens on this Unit

Read `kr-compliance-ismsp-method.md` and `kr-compliance-ismsp-controls.md`
in `{{HARNESS_DIR}}/knowledge/aidlc-compliance-agent/`, and the screening at
`<record>/ideation/feasibility/kr-compliance-ismsp-screening.md` when it
exists.

- Screening says `적용: 아니오`: nothing more here; Step 5a writes the one-section
  control map.
- No screening (Feasibility did not run): when an earlier Unit's control map
  in this intent already records the screening answers, reuse them and say so.
  Otherwise add the method file's screening questions 1 and 2 to this stage's
  questions file (Step 3), once for the intent.
- Otherwise walk the 기술 (2.5–2.12) and 개인정보 (3.x) controls of the catalog
  against this Unit: which ones its functions, data and infrastructure touch.
  For each decision a touched control needs and the artifacts do not answer,
  add a question in Step 3: for example the 접속기록 retention period (2.9.4),
  how passwords and 고유식별정보 are stored (2.7.1), the retention period and
  destruction method of personal data (3.4.1), the region that stores it
  (3.3.4).

## fragment: after-step:5

### Step 5a (kr-compliance): ISMS-P control map

1. Carry each touched control into this Unit's NFR files as a requirement and
   name the control ID on the row, for example
   `NFR4.3 — 개인정보 접속기록 1년 이상 보관 (ISMS-P 2.9.4)`. Derived IDs follow
   this stage's own rule (inception NFR ID plus a sub-number). A control with
   no inception NFR to sit under gets no invented ID: it is `미결` in the
   control map and named at the gate.
2. Write `kr-compliance-ismsp-control-map.md` in this Unit's nfr-requirements
   dir, in the format of the method file: `## 적용 판단`, `## 통제 매핑`,
   `## 미결 사항`. List every 기술 and 개인정보 control this Unit touches, and
   the 조직 controls its requirements depend on; leave out the rest. When
   `적용: 아니오`, the file holds the `## 적용 판단` section only.
3. The completion summary names this Unit's count of `미결` controls.

The `kr-compliance-ismsp-coverage` check reads the control map at the gate:
known control IDs, one row each, a valid 상태, and the cells that 상태 needs.
