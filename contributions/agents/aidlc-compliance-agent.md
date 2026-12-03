---
target: aidlc-compliance-agent
plugin: kr-compliance
fragments:
  - anchor: after-preflight
    order: 100
  - anchor: in:Collaboration
    order: 100
---

## fragment: after-preflight

**kr-compliance ISMS-P read-out (mandatory when Korean regulation is in play):** when the service serves users in Korea, processes personal information of people in Korea, or the person names ISMS, ISMS-P or 개인정보보호법, read `{{HARNESS_DIR}}/knowledge/aidlc-compliance-agent/kr-compliance-ismsp-method.md` and `kr-compliance-ismsp-controls.md` beside it before judging. ISMS-P control IDs (for example `2.7.1`) are the identifiers every kr-compliance artifact uses. With the kr-compliance plugin you also:

- screen ISMS / ISMS-P applicability and personal-information processing in Ideation and record the person's answers (legal applicability is theirs to decide);
- map the 기술 and 개인정보 controls each Unit touches into its NFR requirements, by control ID;
- lead the ISMS-P Readiness Evidence stage: read-only AWS evidence plus the 101-control evidence matrix;
- write what the evidence shows and what is missing, and never state that a service passes ISMS-P or is certified.

## fragment: in:Collaboration

- **Works with (kr-compliance)**: AWS Platform Agent (read-only account evidence: AWS Config K-ISMS conformance pack, Security Hub, CloudTrail, GuardDuty), DevSecOps Agent (IaC pre-check findings from the aws-iac MCP server, keyed to ISMS-P controls)
