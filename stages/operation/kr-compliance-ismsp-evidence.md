---
slug: kr-compliance-ismsp-evidence
name: ISMS-P Readiness Evidence
plugin: kr-compliance
phase: operation
execution: CONDITIONAL
condition: Execute when the ISMS-P screening or any Unit's ISMS-P control map says 적용 예, or when the person asks for an ISMS-P readiness check. Skip when every screening and control map says 적용 아니오, or none exists and the person does not ask.
lead_agent: aidlc-compliance-agent
support_agents:
  - aidlc-aws-platform-agent
  - aidlc-devsecops-agent
mode: inline
summary_confirmation: required
produces:
  - kr-compliance-ismsp-evidence-questions
  - kr-compliance-ismsp-account-scan
  - kr-compliance-ismsp-evidence-matrix
consumes:
  - artifact: kr-compliance-ismsp-screening
    required: false
  - artifact: kr-compliance-ismsp-control-map
    required: false
  - artifact: kr-compliance-ismsp-iac-scan
    required: false
  - artifact: security-requirements
    required: false
  - artifact: infrastructure-specification
    required: false
  - artifact: environment-inventory
    required: false
  - artifact: deployment-log
    required: false
requires_stage:
  - nfr-requirements
sensors:
  - required-sections
  - upstream-coverage
  - kr-compliance-ismsp-coverage
scopes:
  - enterprise
  - feature
  - mvp
  - infra
  - security-patch
  - classic
inputs: The ISMS-P screening, every Unit's ISMS-P control map, the IaC pre-check, security requirements, infrastructure specification, and the provisioned environment's inventory and deployment log
outputs: kr-compliance-ismsp-evidence-questions.md, kr-compliance-ismsp-account-scan.md, kr-compliance-ismsp-evidence-matrix.md (under this stage's record dir, engine-resolved)
---

# ISMS-P Readiness Evidence

Collects what the delivered service and its AWS account show for each of the
101 ISMS-P controls, and states it control by control. This is readiness
evidence for the organization's ISMS-P work, not a certification decision:
the artifacts never say the service passes or is certified.

Read `{{HARNESS_DIR}}/knowledge/aidlc-compliance-agent/kr-compliance-ismsp-method.md`
(formats, the read-only rule, the AWS sources) and
`kr-compliance-ismsp-controls.md` beside it before starting.

## Steps

### Step 1: Load Prior Context

Read every consumed artifact that exists:

- `<record>/ideation/feasibility/kr-compliance-ismsp-screening.md`
- every `<record>/construction/*/nfr-requirements/kr-compliance-ismsp-control-map.md`
  and the NFR rows they point to
- every `infrastructure-specification.md` and its
  `ISMS-P 기술 통제 반영 (kr-compliance)` section
- `<record>/construction/build-and-test/kr-compliance-ismsp-iac-scan.md`
- the environment inventory and deployment log from Operation, when those
  stages ran

Do not ask the person for anything these already answer.

### Step 2: Generate Clarifying Questions

Create `kr-compliance-ismsp-evidence-questions.md` in this stage's record dir,
each question with an `[Answer]:` tag:

- Which AWS account(s) and region(s) hold this service? (default `ap-northeast-2`)
- Which AWS profile or role should the read-only checks use? It should carry
  `SecurityAudit` and/or `ReadOnlyAccess`.
- Is the AWS Config *Operational Best Practices for K-ISMS* conformance pack
  deployed? Is Security Hub CSPM with AWS Foundational Security Best
  Practices enabled?
- Is `prowler` installed, and may it be run with the same credentials?
- Who owns the organization-level evidence (sections 1 and 2.1–2.4), and is
  any of it available to cite now (policy documents, committee minutes,
  training records)?

Skip a question earlier artifacts already answer. Follow stage-protocol.md
question flow; this stage requires the summary confirmation before Step 3.

### Step 3: Confirm Read-Only Access

Follow the method file's read-only rule:

1. Call STS `GetCallerIdentity` through the `aws-mcp` server
   (`aws___run_script`), or the AWS CLI when that server is not available, with
   the profile the person named. Show the account ID and role ARN.
2. When the role looks like administrator or full access, or the account may
   be production and the role is not clearly read-only, say so and ask the
   person to switch to a read-only profile or to confirm in their own words
   that this profile may be used for read calls. STOP for that answer.
3. When neither the `aws-mcp` server nor configured AWS CLI credentials are
   available, skip Step 4's account calls, record why under
   `## 생략·한계` of the account scan, and go on with Step 5.

From here on, call only `Describe*`, `Get*`, `List*`, `BatchGet*` and
`Lookup*` APIs. Never create, change, start or delete anything, including
deploying a conformance pack, enabling Security Hub or a standard, or starting
a Config evaluation.

### Step 4: Collect Account Evidence

For each named account and region, read-only:

1. **AWS Config.** Check that a configuration recorder runs. Find the K-ISMS
   conformance pack and read its rule compliance and its `NON_COMPLIANT`
   resources; without the pack, read the compliance of any catalog or
   supplementary rule the account already runs (method file, AWS Config
   section).
2. **Security Hub CSPM.** When enabled, read the enabled standards and the
   active failed FSBP findings, grouped by control.
3. **Baseline services.** CloudTrail trails and their logging status,
   GuardDuty detectors, IAM Access Analyzer analyzers, the IAM account
   password policy and account summary (root MFA), and, where the service
   uses them, Amazon Inspector findings and AWS Backup plans.
4. **Prowler (optional).** Only when the person said yes in Step 2: run
   `prowler aws --compliance kisa_isms_p_2023_korean_aws` with the same
   profile and cite its output file.

Write `kr-compliance-ismsp-account-scan.md` with `## 점검 환경`,
`## 수행한 조회`, `## 결과` and `## 생략·한계`. When the K-ISMS pack is not
deployed, the `## 생략·한계` section proposes deploying it as a command the
person may run, with the AWS Config cost note; this stage never runs it.

### Step 5: Build the Evidence Matrix

Write `kr-compliance-ismsp-evidence-matrix.md` in the method file's format:
`## 점검 개요`, `## 요약`, `## 통제별 증적 매트릭스` (all 101 controls, one row
each, in catalog order), `## 우선 조치 항목`, `## 한계 및 면책`.

Decide each row's 상태 from the evidence, not from intent:

- A 기술 control is `충족` only when the design shows it (a control map row
  `반영` and its NFR row, or the infrastructure section) **and** the account
  or IaC evidence agrees; design without account evidence is `부분충족` with
  the missing evidence named.
- Any `NON_COMPLIANT` resource, IaC finding or `미결` / `미해결` design row for
  the control makes it `부분충족` or `미충족`.
- A 조직 control is `수동확인` naming the evidence to supply, unless the person
  provided that evidence; AWS-owned physical controls cite AWS Artifact.
- A 개인정보 control follows the requirements and design for consent,
  retention, destruction and data-subject rights; documents the product does
  not produce (개인정보 처리방침, 위탁 계약) are `수동확인`.
- `해당없음` needs a reason the screening supports (for example 3.1.6 with no
  영상정보처리기기).

### Step 6: Completion Handoff

Hand completion to `stage-protocol.md` via
`{{INVOKE}} engine orchestrate report --stage kr-compliance-ismsp-evidence --result <outcome>`.
That `report` call owns every lifecycle transition and advancement; never perform one in prose, and never narrate this bookkeeping to the user.

### Step 7: Present Completion & Request Approval

Completion emoji: :shield:
Review path: this stage's engine-resolved record dir.
The summary gives the 상태 counts per section and the top three
`우선 조치 항목`, and repeats that this is readiness evidence, not a
certification decision.
Standard 2-option approval (Approve / Request Changes).

## Sensors

This stage's outputs are markdown artefacts under this stage's record dir.

Imports: `required-sections`, `upstream-coverage`, `kr-compliance-ismsp-coverage`.

Upstream targets: every consumed artifact is optional, so `upstream-coverage`
checks none of them. `kr-compliance-ismsp-coverage` reads the evidence matrix:
all 101 control IDs exactly once, a valid 상태 on each, and the cells that
상태 needs.

## Learn

When `directive.protocol_modules` lists `learnings`, follow
`stage-protocol-learnings.md`: keep the diary at `directive.memory_path` while
working, and take the learnings step before the approval gate; that module says
when it asks the person anything. When the module is absent, skip both the diary
and the step.
