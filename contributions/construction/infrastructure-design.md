---
target: infrastructure-design
plugin: kr-compliance
adds:
  consumes:
    - artifact: kr-compliance-ismsp-control-map
      required: false
fragments:
  - anchor: after-step:2
    order: 120
  - anchor: after-step:4
    order: 120
---

## fragment: after-step:2

### Step 2a (kr-compliance): ISMS-P infrastructure questions

Read this Unit's control map,
`<record>/construction/{unit-name}/nfr-requirements/kr-compliance-ismsp-control-map.md`.
When it is absent or says `적용: 아니오`, skip this step and Step 4a.

Otherwise add questions only for what the control map and the NFR files
leave open:

- the region that stores and processes personal information (outside the
  Seoul region is a 국외 이전, 3.3.4)
- how production is separated from development and test, and whether by
  account (2.8.3)
- the administrator access path (for example SSM Session Manager instead of a
  bastion host) and its MFA (2.6.6, 2.5.3)
- log retention and the tamper-resistant log store (2.9.4)
- backup frequency and retention, and the disaster-recovery targets
  (2.9.3, 2.12.1)

## fragment: after-step:4

### Step 4a (kr-compliance): ISMS-P technical controls in the design

For each 2.5–2.12 control the control map lists as `반영` or `미결`, decide the
infrastructure mechanism that implements it, using
`{{HARNESS_DIR}}/knowledge/aidlc-compliance-agent/kr-compliance-ismsp-controls.md`
and the method file beside it. Record the decisions in
`infrastructure-specification.md` (Step 5) under one extra H2 section titled
`ISMS-P 기술 통제 반영 (kr-compliance)`, holding one table with the columns
`| 통제 ID | 설계 결정 | 리소스·설정 | 점검 방법 |`.

점검 방법 names the AWS Config managed rule when the catalog or the method
file's supplementary table has one (it becomes account evidence in
Operation), otherwise the test or review that shows the control works. Prefer
mechanisms those rules can observe.

A control the design cannot implement keeps its row with `미해결` in 설계 결정
and is named at the gate; never drop it. Do not edit the control map: it is
an approved artifact of NFR Requirements.
