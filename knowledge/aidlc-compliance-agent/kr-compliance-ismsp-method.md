# ISMS-P Readiness Method (kr-compliance)

How the kr-compliance plugin carries ISMS-P (정보보호 및 개인정보보호 관리체계
인증) through AI-DLC. The control list itself is in
`kr-compliance-ismsp-controls.md` beside this file.

## What this is, and what it is not

- ISMS-P certification is granted by a designated certification body after an
  audit of the organization. AI-DLC artifacts are **readiness evidence**: what
  the product, its infrastructure and its AWS account show for each control.
- Never write that a service "passes", "complies with" or "is certified for"
  ISMS-P. Write what the evidence shows, control by control, and what is still
  missing.
- ISMS (without -P) is sections 1 and 2 of the criteria (80 controls). ISMS-P
  adds section 3, the personal-information lifecycle (21 controls), for 101.
- Whether an organization is legally required to hold ISMS (정보통신망법 제47조
  and its enforcement decree: revenue, daily-user and sector thresholds) is a
  legal judgment. Ask the person and record the answer; never decide it.

## Control classes (구분)

| 구분 | Controls | Where the evidence lives | Design-time status | Evidence-time default |
| :--- | :--- | :--- | :--- | :--- |
| 조직 | 1.x, 2.1–2.4, 2.6.5, 2.10.6, 2.10.7, 2.11.1, 2.11.4 (41) | Policies, minutes, training and HR records, contracts, office and on-premises facilities | `조직 통제` when a requirement depends on it | `수동확인` unless the person supplies evidence |
| 기술 | 2.5–2.12 except the 조직 ones above (39) | Product code, infrastructure, delivery pipeline, AWS account | `반영` / `미결` / `해당없음` | From design, IaC and account evidence |
| 개인정보 | 3.x (21) | Product features (consent, retention, destruction, rights), 개인정보 처리방침, contracts with processors | `반영` / `미결` / `해당없음` | From requirements and design, plus 수동확인 for documents |

Shared responsibility on AWS: physical security of AWS data centers (most of
2.4) and the hypervisor layer are AWS's. AWS publishes its own compliance
programs (K-ISMS among them) and audit reports through AWS Artifact; cite
those for the AWS-owned part and keep the customer-owned part (offices,
on-premises equipment, people) as `수동확인`.

## Screening questions

Ask these once per intent (Feasibility, or the first Unit's NFR Requirements
when Feasibility did not run), each with an `[Answer]:` tag, under a group
headed `ISMS-P / 개인정보 (kr-compliance)`. Skip any the intent or the space's
memory files already answer and say where the answer came from.

1. 이 서비스를 운영하는 조직이 ISMS 또는 ISMS-P 인증을 보유했거나, 의무 대상이거나, 취득할 계획인가?
   A 보유 (이 서비스가 인증 범위에 들어가는지 함께) / B 의무 대상이나 미보유 / C 자율 취득 예정 / D 해당 없음 / E 모름
2. 이 서비스가 개인정보를 처리하는가? 처리한다면 종류(일반 개인정보, 민감정보, 고유식별정보, 주민등록번호, 생체인식정보)와 정보주체 규모(5만 명 이상인지)는?
3. 개인정보 처리 업무 위탁, 제3자 제공, 국외 이전(서울 리전 밖 AWS 리전이나 해외 SaaS 포함)이 있는가?
4. 가명정보 처리, 마케팅 목적 활용, 영상정보처리기기 운영 계획이 있는가?
5. 결제·전자금융·핀테크 기능이 있는가? (2.10.4)

`적용: 예` when the answer to 1 is A, B or C, or when the service processes
personal information and the person wants an ISMS-P readiness check.
`적용: 아니오` only on D with no personal-information processing, or on the
person's explicit decision; write the reason. An E answer is `적용: 예` with an
open question owned by the person's security or legal function.

## Stage map

| Stage (phase) | What kr-compliance adds | Artifact |
| :--- | :--- | :--- |
| `feasibility` (ideation) | Screening questions; regulatory rows in the constraint register and RAID log | `kr-compliance-ismsp-screening` |
| `nfr-requirements` (construction, per Unit) | ISMS-P control IDs on NFR rows; the Unit's control map | `kr-compliance-ismsp-control-map` |
| `infrastructure-design` (construction, per Unit) | Infrastructure questions; an `## ISMS-P 기술 통제 반영 (kr-compliance)` section in `infrastructure-specification.md` | (section in a core artifact) |
| `build-and-test` (construction) | Static IaC pre-check through the `aws-iac` MCP server | `kr-compliance-ismsp-iac-scan` |
| `kr-compliance-ismsp-evidence` (operation) | Read-only AWS account scan and the 101-row evidence matrix | `kr-compliance-ismsp-account-scan`, `kr-compliance-ismsp-evidence-matrix` |

## Artifact formats

Headings and status values are exact: the `kr-compliance-ismsp-coverage`
sensor reads them. Control IDs are written bare (`2.7.1`), one per row.

### `kr-compliance-ismsp-screening.md`

- `## 적용 판단` — `- 적용: 예` or `- 적용: 아니오 — <근거>`; the answer to
  screening question 1 (A–E) and the target (ISMS 80 or ISMS-P 101).
- `## 개인정보 처리 현황` — kinds, scale, 위탁 / 제3자 제공 / 국외 이전, 가명정보,
  마케팅, 영상정보처리기기.
- `## 적용 영역` — the control groups that apply: every 기술 group when
  `적용: 예`; the 3.1–3.5 sub-areas the processing touches; 2.10.4 when there is
  payment or fintech.
- `## 미결 사항` — open questions and who owns them.

### `kr-compliance-ismsp-control-map.md` (per Unit)

- `## 적용 판단` — `- 적용: 예` or `- 적용: 아니오 — <근거>`. With `아니오`, the
  file holds this section only.
- `## 통제 매핑` — one table:

  `| 통제 ID | 통제 항목 | 상태 | 반영 위치 | 근거 |`

  상태 is exactly one of:
  - `반영` — an NFR row of this Unit carries the control; 반영 위치 names the NFR
    ID and file (e.g. `NFR4.3 security-requirements.md`).
  - `미결` — the control applies and no requirement covers it yet, or it needs a
    decision; it is named at the gate.
  - `조직 통제` — the control applies and is met at organization level outside
    the product; 근거 names the owner or the document.
  - `해당없음` — the control does not touch this Unit; 근거 says why.

  근거 is never empty. List every 기술 and 개인정보 control the Unit touches,
  plus the 조직 controls its requirements depend on; leave out the rest.
- `## 미결 사항` — each `미결` control with the decision it needs.

### `kr-compliance-ismsp-iac-scan.md`

- `## 점검 대상` — templates scanned (path, how produced: authored, `cdk synth`
  output), and the tool (`aws-iac` `check_cloudformation_template_compliance`).
- `## 결과 요약` — counts by ISMS-P control and severity.
- `## 발견 사항` — `| 통제 ID | 규칙 | 리소스 | 템플릿 | 심각도 | 조치 제안 |`;
  a control mapped by judgment rather than by the catalog carries `(판단)`
  after the ID.
- `## 생략·한계` — what was not scanned and why (no IaC, Terraform, MCP server
  unavailable, synth needs credentials).

### `kr-compliance-ismsp-account-scan.md`

- `## 점검 환경` — account ID, regions, caller ARN, the read-only role or
  policy, the date and time, the tool path (aws-mcp, AWS CLI, Prowler).
- `## 수행한 조회` — each API call made and its one-line result.
- `## 결과` — per source (Config conformance pack or rules, Security Hub,
  CloudTrail / GuardDuty / IAM / Access Analyzer baseline): compliant and
  non-compliant counts, and the non-compliant resource IDs.
- `## 생략·한계` — sources not available and why.

Resource IDs and ARNs are fine to record. Never copy secrets, access keys,
tokens or personal data into any artifact.

### `kr-compliance-ismsp-evidence-matrix.md`

- `## 점검 개요` — scope (service, Units, accounts, regions), 기준일, the
  criteria version (2023 ISMS-P criteria, 101 controls), and the inputs read.
- `## 요약` — counts per 상태 for each of sections 1, 2 and 3.
- `## 통제별 증적 매트릭스` — exactly 101 rows, one per control:

  `| 통제 ID | 통제 항목 | 구분 | 상태 | 증적 | 갭·조치 |`

  상태 is exactly one of:
  - `충족` — evidence shows the control is implemented for this service;
    증적 names it (artifact path, Config rule result, IaC finding-free scan).
  - `부분충족` — evidence exists with gaps; both 증적 and 갭·조치 are filled.
  - `미충족` — evidence shows it is not implemented, or the design left it
    `미결`; 갭·조치 says what to do.
  - `수동확인` — AI-DLC cannot see the evidence; 갭·조치 names the evidence
    the person must supply (e.g. "정보보호 위원회 회의록").
  - `해당없음` — the control does not apply to this service; 증적 holds the
    reason.
- `## 우선 조치 항목` — the `미충족` and `부분충족` controls, highest risk
  first, each with a suggested owner.
- `## 한계 및 면책` — this is readiness evidence, not a certification
  decision; AWS's conformance pack is a sample mapping; the criteria version.

An empty cell is blank, `-`, `—`, `TBD` or `[TBD]`.

## AWS evidence sources

### MCP servers

AI-DLC ships these in the project's MCP configuration (`.mcp.json` on Claude
Code; `.kiro/settings/mcp.json`, disabled by default, on Kiro). Both need
`uvx`; `aws-mcp` also needs AWS credentials.

- `aws-mcp` (AWS MCP Server through `mcp-proxy-for-aws`): `aws___run_script`
  runs Python with AWS API access under the caller's IAM credentials;
  `aws___search_documentation` / `aws___read_documentation` read AWS docs.
- `aws-iac`: `check_cloudformation_template_compliance` runs the server's
  bundled cfn-guard rules (Guard Rules Registry, Control Tower proactive
  controls) on a template; it has no framework selector.
  `validate_cloudformation_template` runs cfn-lint.

`aws-mcp` signs with the AWS profile its MCP configuration names (`--profile`
after the endpoint URL, or `AWS_PROFILE` in the server's `env`), and its
default region is the `AWS_REGION` metadata (AI-DLC ships `us-east-1`; the
server has no Seoul endpoint). So in `aws___run_script`, create every client
with an explicit `region_name` (for example `ap-northeast-2`), and when the
person names a profile the MCP configuration does not use, either they change
the configuration and restart the session, or run the read calls with the AWS
CLI and `--profile`. With the proxy's `--read-only` flag, tools that may write
are hidden; if `aws___run_script` is hidden too, use the AWS CLI.

When a server is missing or disabled, use the AWS CLI if it is configured;
otherwise record the skip in `## 생략·한계`. Never install or enable a server,
a CLI or a tool yourself.

### Read-only rule

1. Before any account call, run STS `GetCallerIdentity` and show the account
   ID and role ARN to the person.
2. Use read-only credentials: a role with `SecurityAudit` and/or
   `ReadOnlyAccess`. When the role name or its policies suggest administrator
   or full access (`Admin`, `AdministratorAccess`, `*FullAccess`), say so and
   ask the person to switch to a read-only profile, or to confirm in their own
   words that this profile may be used for read calls.
3. When the account cannot be told apart from production, treat it as
   production.
4. Call only `Describe*`, `Get*`, `List*`, `BatchGet*` and `Lookup*` APIs.
   Never call anything that creates, changes, starts or deletes: no
   `put-conformance-pack`, `put-config-rule`, `start-config-rules-evaluation`,
   `enable-security-hub`, `batch-enable-standards`, `create-detector`, tagging,
   or remediation. Deploying the K-ISMS conformance pack is a proposal to the
   person, with its cost (AWS Config bills each rule evaluation and each
   conformance-pack evaluation), never an action.

### AWS Config — K-ISMS conformance pack

- AWS's sample pack *Operational Best Practices for K-ISMS*
  (`Operational-Best-Practices-for-KISMS.yaml` in `awslabs/aws-config-rules`)
  maps 22 ISMS-P controls (1.2.1, 2.1.3, 2.3.3, 2.5.1, 2.5.3–2.5.5, 2.6.6,
  2.6.7, 2.7.1, 2.7.2, 2.8.5, 2.8.6, 2.9.1–2.9.4, 2.10.3, 2.10.5, 2.10.8,
  2.11.2, 2.11.3) to 88 AWS Config managed rules. It has no section 3 control
  and nothing for encryption at rest under 2.7.1.
- Deployed pack: `DescribeConformancePacks` (match on a name containing `KISMS`
  or `K-ISMS`, or ask), then `DescribeConformancePackCompliance`, then
  `GetConformancePackComplianceDetails` for `NON_COMPLIANT` resources. Rule
  names inside a pack carry a suffix: match a rule to the catalog by prefix.
- No pack: `DescribeConfigRules` and `DescribeComplianceByConfigRule` for any
  catalog rule the account already runs (match `Source.SourceIdentifier`, e.g.
  `ACCESS_KEYS_ROTATED` is `access-keys-rotated`).
- No AWS Config recorder: the AWS-derived rows stay `수동확인`, and the gate
  names the gap.

### Supplementary checks (this plugin's judgment, outside the pack)

| 통제 | AWS Config managed rule or source |
| :--- | :--- |
| 2.7.1 암호정책 적용 (저장 시 암호화) | `s3-bucket-server-side-encryption-enabled`, `rds-storage-encrypted`, `encrypted-volumes`, `efs-encrypted-check`, `dynamodb-table-encrypted-kms`, `cloudwatch-log-group-encrypted`, `cloud-trail-encryption-enabled` |
| 2.5.1 사용자 계정 관리 | `iam-no-inline-policy-check`; IAM Access Analyzer findings |
| 2.6.4 데이터베이스 접근 | `rds-instance-public-access-check`, `rds-snapshots-public-prohibited` |
| 2.11.2 취약점 점검 및 조치 | `ecr-private-image-scanning-enabled`; Amazon Inspector findings |
| 2.10.9 악성코드 통제 | GuardDuty Malware Protection and Amazon Inspector findings |
| 2.9.6 시간 동기화 | Amazon Time Sync Service (AWS-owned); instance NTP configuration is the customer's (`수동확인`) |

Mark evidence that comes from this table `(보완 점검)`.

### Security Hub CSPM

Security Hub CSPM has no Korean standard. When AWS Foundational Security Best
Practices (FSBP) is enabled, its failed findings are supporting evidence,
mapped by control prefix as a starting point and then by judgment:

| FSBP control prefix | ISMS-P area |
| :--- | :--- |
| `IAM.` | 2.5 인증 및 권한관리 |
| `EC2.` (security groups, public access) | 2.6.1, 2.6.7 |
| `SSM.`, `EC2.` (patching, managed instances) | 2.10.8 |
| `S3.`, `RDS.`, `DynamoDB.`, `EFS.` (public access) | 2.6 접근통제 |
| `S3.`, `RDS.`, `EFS.`, `KMS.` (encryption) | 2.7 암호화 적용 |
| `CloudTrail.`, `CloudWatch.` | 2.9.4, 2.9.5 |
| `RDS.`, `DynamoDB.`, `Backup.` (backup, Multi-AZ) | 2.9.3, 2.12.1 |
| `ELB.`, `CloudFront.`, `APIGateway.` (TLS) | 2.10.5 |
| `WAF.` | 2.10.1 |
| `GuardDuty.` | 2.11.3 |
| `Inspector.`, `ECR.` | 2.11.2 |
| `Config.` | 2.9.1 |

### IaC rule names

Many cfn-guard rules the `aws-iac` server bundles come from the Guard Rules
Registry and are named after AWS Config managed rules in upper snake case
(`S3_BUCKET_SSL_REQUESTS_ONLY`). Lower-case the name, replace `_` with `-`,
and look it up in the catalog's K-ISMS column or the supplementary table above.
A rule with no match (Control Tower proactive controls such as `CT.S3.PR.1`,
or anything else) is mapped by judgment and marked `(판단)`.

### Prowler (optional)

When the open-source `prowler` CLI is already installed, the person may
choose to run `prowler aws --compliance kisa_isms_p_2023_korean_aws` with the
same read-only credentials; it reports results keyed by ISMS-P control. Ask
before running it (it can take long on a large account), never install it,
and cite its output file as evidence.

## Korean privacy technical baselines

From 개인정보의 안전성 확보조치 기준 (개인정보보호위원회 고시), for NFR rows and
design decisions. Check the current 고시 before relying on a number.

- 접속기록: keep at least 1 year; at least 2 years for systems with 50,000 or
  more data subjects or that process 고유식별정보 or 민감정보; review at least
  monthly (2.9.4, 2.9.5).
- Passwords are stored with one-way encryption; 고유식별정보 and 생체인식정보
  are stored encrypted (2.7.1).
- Personal information sent over networks is encrypted (2.10.5).
- 주민등록번호 is not collected without a legal basis (3.1.3).
- Personal information stored outside Korea (a non-Seoul AWS region, an
  overseas SaaS) is a 국외 이전 under 3.3.4: the design needs the notice or
  consent path.
