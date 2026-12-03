---
target: build-and-test
plugin: kr-compliance
adds:
  produces:
    - kr-compliance-ismsp-iac-scan
  consumes:
    - artifact: kr-compliance-ismsp-control-map
      required: false
fragments:
  - anchor: after-step:9
    order: 120
---

## fragment: after-step:9

### Step 9a (kr-compliance): ISMS-P IaC pre-check

A static check of the infrastructure-as-code against the bundled cfn-guard
rules of the `aws-iac` MCP server, keyed to ISMS-P controls. Read
`{{HARNESS_DIR}}/knowledge/aidlc-compliance-agent/kr-compliance-ismsp-method.md`
for the format and the rule-name join.

1. **Decide whether it applies.** It applies when the screening
   (`<record>/ideation/feasibility/kr-compliance-ismsp-screening.md`) or any
   Unit's control map
   (`<record>/construction/*/nfr-requirements/kr-compliance-ismsp-control-map.md`)
   says `적용: 예`, or when the person asks for it. Otherwise (neither exists,
   as in a bugfix or express run, or they all say `적용: 아니오`), write
   `kr-compliance-ismsp-iac-scan.md` with a `## 생략·한계` section saying why,
   mention at the gate that the check can run on request, and stop here.
2. **Find the templates.** CloudFormation templates in the repository, and
   CDK output in `cdk.out/*.template.json`. Run `cdk synth` only when
   `build-instructions.md` already uses it and it works without AWS
   credentials or context lookups; never run `cdk deploy`, `cdk diff`, a
   change set, or `terraform plan`/`apply` from here. Terraform is outside
   the `aws-iac` server's checks: list it under `## 생략·한계`.
3. **Scan.** For each template, call the `aws-iac` server's
   `check_cloudformation_template_compliance` with the template content.
   When the server is not available in this harness, record that under
   `## 생략·한계` and say it at the gate; do not install anything.
4. **Map to ISMS-P.** Join each finding's rule name to a control through the
   method file's rule-name join; a finding mapped by judgment carries `(판단)`.
5. **Write** `kr-compliance-ismsp-iac-scan.md` in this stage's record dir with
   `## 점검 대상`, `## 결과 요약`, `## 발견 사항` and `## 생략·한계`.

The findings are not rows of the Target Verification Matrix and do not change
this stage's failure predicate on their own. Where a security requirement row
already in the matrix depends on a finding, the finding is that row's
evidence. Fixing a template is Code Generation's work: name the finding and
the file, do not edit the IaC here. The completion summary gives the finding
count per control, so the person decides at the gate.
