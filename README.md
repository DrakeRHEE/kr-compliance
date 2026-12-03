# kr-compliance — AI-DLC용 한국 규제 준수 플러그인 (ISMS-P 준비도 점검)

AI-DLC로 개발을 진행하는 동안 **ISMS-P(정보보호 및 개인정보보호 관리체계 인증)
기준을 처음부터 끝까지 따라가게 해 주는 플러그인**입니다. 아이디어 단계에서
인증 대상인지 확인하고, 요구사항과 인프라 설계에 ISMS-P 통제 번호를 붙입니다.
그다음 IaC를 미리 점검하고, 마지막에는 실제 AWS 계정을 읽기 전용으로 조회해
**통제 101개 각각의 증적 매트릭스**를 만들어 줍니다.

> ⚠️ 이 플러그인의 결과물은 **인증 준비도 점검 자료**입니다. ISMS-P 인증은
> 인증기관이 조직 전체를 심사해서 결정합니다. 이 플러그인은 "인증 통과"나
> "준수함"이라고 판정하지 않습니다. 통제마다 **증거가 무엇을 보여 주는지,
> 무엇이 비어 있는지**만 기록합니다.

---

## 목차

1. [이 플러그인은 무엇을 하나요?](#1-이-플러그인은-무엇을-하나요)
2. [한눈에 보는 흐름](#2-한눈에-보는-흐름)
3. [단계별로 무엇을 하나요?](#3-단계별로-무엇을-하나요)
4. [구성 요소](#4-구성-요소)
5. [설치하기](#5-설치하기)
6. [추가 설정](#6-추가-설정)
7. [업데이트 · 끄기 · 제거](#7-업데이트--끄기--제거)
8. [자주 묻는 질문 · 문제 해결](#8-자주-묻는-질문--문제-해결)
9. [플러그인을 직접 고칠 때](#9-플러그인을-직접-고칠-때)
10. [출처와 유지보수](#10-출처와-유지보수)

---

## 1. 이 플러그인은 무엇을 하나요?

### 왜 필요한가요?

AI-DLC 코어에도 컴플라이언스 에이전트(`aidlc-compliance-agent`)가 있습니다.
하지만 이 에이전트가 아는 규제는 PCI-DSS, HIPAA, SOC 2, GDPR 같은 해외
규제뿐이고, **ISMS-P와 한국 개인정보보호법은 다루지 않습니다.**

AWS가 제공하는 도구만으로도 ISMS-P를 다 챙길 수 없습니다.

| AWS 도구 | ISMS-P 지원 범위 |
| :--- | :--- |
| AWS Config 적합성 팩 *Operational Best Practices for K-ISMS* | 101개 통제 중 **22개만** 매핑, 개인정보(3.x) 통제는 0개 |
| Security Hub CSPM | 한국 표준 없음 (FSBP, CIS, NIST, PCI 등만) |
| AWS Audit Manager | 한국 프레임워크 없음, 신규 고객도 받지 않음 |
| `aws-iac` MCP 서버 (cfn-guard) | 일반 보안 규칙만 있고, 프레임워크를 고를 수 없음 |

그래서 이 플러그인은 역할을 이렇게 나눕니다.
- **ISMS-P 지식**(통제 101개, 분류, 매핑표)은 플러그인이 직접 갖고 있습니다.
- **증거 수집**은 AI-DLC가 이미 설치해 둔 AWS MCP 서버(`aws-mcp`,
  `aws-iac`)에 맡깁니다.

### 하는 일

- **인증 대상 확인**: 이 서비스가 ISMS/ISMS-P 대상인지, 개인정보를 처리하는지
  묻고 기록합니다.
- **요구사항에 통제 번호 붙이기**: 각 Unit의 NFR 요구사항에
  `(ISMS-P 2.9.4)`처럼 해당 통제 번호를 답니다.
- **인프라 설계 반영**: 기술 통제(2.5~2.12)를 어떤 AWS 리소스와 설정으로
  구현할지 정합니다.
- **IaC 사전 점검**: CloudFormation/CDK 템플릿을 `aws-iac` MCP로 점검하고,
  발견 사항을 ISMS-P 통제 번호로 정리합니다.
- **계정 증적 수집 + 증적 매트릭스**: AWS 계정을 읽기 전용으로 조회합니다.
  그 결과로 통제 101개 각각을 충족 / 부분충족 / 미충족 / 수동확인 / 해당없음으로
  정리합니다.

### 하지 않는 일

- 인증 통과 여부를 판정하지 않습니다.
- AWS 리소스를 **절대 만들거나 바꾸지 않습니다.** 적합성 팩 배포나 Security Hub
  활성화도 사람에게 제안만 합니다.
- 조직 차원의 통제(정책서, 위원회, 교육, 인사, 물리 보안 등)를 대신 증명하지
  않습니다. 이런 통제는 "수동확인"으로 두고, 어떤 증적이 필요한지 알려 줍니다.

---

## 2. 한눈에 보는 흐름

```mermaid
flowchart LR
  subgraph IDE["Ideation"]
    F["Feasibility<br/>① 인증 대상 확인<br/>→ screening"]
  end
  subgraph CON["Construction (Unit마다)"]
    N["NFR Requirements<br/>② 통제 매핑<br/>→ control-map ✔센서"]
    I["Infrastructure Design<br/>③ 기술 통제 설계 반영"]
    B["Build and Test<br/>④ IaC 사전 점검<br/>→ iac-scan"]
  end
  subgraph OPS["Operation"]
    E["ISMS-P Readiness Evidence (신규)<br/>⑤ 계정 증적 + 101개 매트릭스<br/>→ account-scan, evidence-matrix ✔센서"]
  end
  F --> N --> I --> B --> E
```

| 순서 | 스테이지 | 종류 | 남는 산출물 |
| :--- | :--- | :--- | :--- |
| ① | `feasibility` (Ideation) | 기존 스테이지 보강 | `kr-compliance-ismsp-screening.md` |
| ② | `nfr-requirements` (Construction, Unit마다) | 기존 스테이지 보강 | `kr-compliance-ismsp-control-map.md` |
| ③ | `infrastructure-design` (Construction, Unit마다) | 기존 스테이지 보강 | `infrastructure-specification.md` 안의 섹션 |
| ④ | `build-and-test` (Construction) | 기존 스테이지 보강 | `kr-compliance-ismsp-iac-scan.md` |
| ⑤ | `kr-compliance-ismsp-evidence` (Operation 마지막) | **새 스테이지** | `kr-compliance-ismsp-account-scan.md`, `kr-compliance-ismsp-evidence-matrix.md` |

---

## 3. 단계별로 무엇을 하나요?

### ① Feasibility — 인증 대상인지 확인

**언제**: Ideation 단계의 Feasibility & Constraints 스테이지에서 실행됩니다.
`enterprise`, `feature`, `mvp` 스코프에 해당합니다.

**AI-DLC가 묻는 질문** (기존 질문 파일에 `ISMS-P / 개인정보 (kr-compliance)`
묶음으로 추가됩니다)

1. ISMS 또는 ISMS-P 인증을 보유했거나, 의무 대상이거나, 취득할 계획인가요?
   (A 보유 / B 의무 대상이나 미보유 / C 자율 취득 예정 / D 해당 없음 / E 모름)
2. 개인정보를 처리하나요? 처리한다면 종류(일반, 민감정보, 고유식별정보,
   주민등록번호, 생체인식정보)와 정보주체 규모(5만 명 이상인지)는요?
3. 처리 위탁, 제3자 제공, 국외 이전(서울 리전 밖이나 해외 SaaS 포함)이 있나요?
4. 가명정보 처리, 마케팅 활용, 영상정보처리기기 운영 계획이 있나요?
5. 결제·전자금융·핀테크 기능이 있나요?

> 의무 인증 대상인지는 법적 판단입니다. AI-DLC는 답을 기록할 뿐, 대신
> 판단하지 않습니다.

**결과**
- `kr-compliance-ismsp-screening.md`: 적용 판단(`적용: 예` / `적용: 아니오 — 근거`),
  개인정보 처리 현황, 적용 영역, 미결 사항.
- 제약 레지스터(constraint register)에 규제 항목이 추가됩니다.
  예: `개인정보 접속기록 1년 이상 보관 (ISMS-P 2.9.4)`.
- RAID 로그에 위험 항목이 추가됩니다. 예: 국외 이전 고지·동의 경로가 아직 없음,
  주민등록번호 수집 계획.

### ② NFR Requirements — Unit마다 통제 매핑

**언제**: Construction 단계에서 Unit마다 실행됩니다. Feasibility를 건너뛰었다면
이 단계에서 핵심 질문 1·2번을 대신 묻습니다(intent당 한 번).

**하는 일**
- 기술(2.5~2.12) 통제와 개인정보(3.x) 통제 중 이 Unit에 해당하는 것을
  고릅니다.
- 판단에 필요한 정보가 없으면 질문을 추가합니다. 예: 접속기록 보관 기간,
  비밀번호·고유식별정보 저장 방식, 개인정보 보유기간과 파기 방법, 저장 리전.
- NFR 요구사항 행에 통제 번호를 붙입니다.
  예: `NFR4.3 — 개인정보 접속기록 1년 이상 보관 (ISMS-P 2.9.4)`.
- 붙일 상위 NFR(inception의 NFR ID)이 없는 통제는 새 번호를 지어내지 않고
  `미결`로 남깁니다. 이 항목은 게이트에서 따로 알려 줍니다.

**산출물 예시** — `kr-compliance-ismsp-control-map.md`

```markdown
## 적용 판단
- 적용: 예

## 통제 매핑
| 통제 ID | 통제 항목 | 상태 | 반영 위치 | 근거 |
| :--- | :--- | :--- | :--- | :--- |
| 2.9.4 | 로그 및 접속기록 관리 | 반영 | NFR4.3 security-requirements.md | 접속기록 1년 보관 |
| 2.7.1 | 암호정책 적용 | 미결 | - | 고유식별정보 암호화 방식 결정 필요 |
| 3.1.6 | 영상정보처리기기 설치·운영 | 해당없음 | - | 영상정보처리기기 없음 |
| 1.1.5 | 정책 수립 | 조직 통제 | - | 정보보호팀 정책서 |

## 미결 사항
- 2.7.1: 고유식별정보 암호화 방식(KMS CMK vs 애플리케이션 암호화)
```

**자동 점검**: 게이트에서 `kr-compliance-ismsp-coverage` 센서가 형식을
검사합니다. 실제로 있는 통제 번호인지, 중복은 없는지, 상태값이 맞는지,
상태별로 채워야 하는 칸이 채워졌는지를 봅니다.

### ③ Infrastructure Design — 기술 통제를 인프라에 반영

**언제**: Construction 단계에서 Unit마다 실행됩니다. control-map이 `적용: 예`일
때만 동작합니다.

**추가 질문**: 개인정보 저장 리전, 운영·개발·시험 환경 분리(계정 분리 여부),
관리자 접근 경로(예: SSM Session Manager)와 MFA, 로그 보존 기간과 위·변조 방지
저장소, 백업 주기와 재해 복구 목표.

**결과**: `infrastructure-specification.md`에 섹션이 하나 추가됩니다.

```markdown
## ISMS-P 기술 통제 반영 (kr-compliance)
| 통제 ID | 설계 결정 | 리소스·설정 | 점검 방법 |
| :--- | :--- | :--- | :--- |
| 2.9.4 | CloudTrail 전 리전 + 로그 1년 보관 | CloudTrail, S3 Object Lock | `multi-region-cloudtrail-enabled` |
```

"점검 방법"에는 가능하면 AWS Config 규칙 이름을 적습니다. 이 규칙이 나중에
Operation 단계에서 계정 증적으로 쓰입니다. 구현하지 못하는 통제는 행을 지우지
않고 `미해결`로 남긴 뒤 게이트에서 알립니다.

### ④ Build and Test — IaC 사전 점검

**언제**: Construction 마지막의 Build and Test 스테이지에서 실행됩니다. 기존
Step 9(빌드·테스트 실행) 바로 뒤입니다.

**하는 일**
1. CloudFormation 템플릿과 CDK 출력(`cdk.out/*.template.json`)을 찾습니다.
   `cdk synth`는 자격 증명 없이 되는 경우에만 돌립니다. `deploy`, `diff`,
   `terraform plan/apply`는 하지 않습니다.
2. 템플릿마다 `aws-iac` MCP의 `check_cloudformation_template_compliance`를
   호출합니다.
3. 발견 사항의 규칙 이름을 통제 카탈로그와 맞춰 ISMS-P 통제 번호로 바꿉니다.
   예: `S3_BUCKET_SSL_REQUESTS_ONLY` → `s3-bucket-ssl-requests-only` → 2.10.5.
   카탈로그에 없으면 판단으로 매핑하고 `(판단)`이라고 표시합니다.
4. 결과를 `kr-compliance-ismsp-iac-scan.md`에 씁니다.

> 발견 사항이 있어도 그것만으로 Build and Test가 실패하지 않습니다. 통제별
> 건수를 게이트에서 보여 주고 사람이 판단합니다. 템플릿 수정은 Code Generation
> 단계의 일입니다.
>
> 적용 판단 자료가 없는 작업(예: bugfix, express)에서는 생략 기록만 남깁니다.
> 필요하면 요청해서 실행할 수 있습니다.

### ⑤ ISMS-P Readiness Evidence — 계정 증적과 101개 매트릭스 (새 스테이지)

**언제**: Operation 단계 맨 끝(Feedback & Optimization 다음)에 실행됩니다.
`enterprise`, `feature`, `mvp`, `infra`, `security-patch`, `classic` 스코프에
해당합니다. 조건부 스테이지라서 screening이나 control-map이 `적용: 예`일 때,
또는 사람이 요청할 때 실행됩니다.

**진행 순서**
1. **이전 산출물 읽기**: screening, 모든 Unit의 control-map, 인프라 명세,
   IaC 점검 결과, 환경 인벤토리, 배포 로그를 읽습니다.
2. **질문**: 대상 AWS 계정과 리전(기본 `ap-northeast-2`), 사용할 읽기 전용
   프로필, K-ISMS 적합성 팩과 Security Hub 사용 여부, Prowler 사용 여부,
   조직 통제 증적 담당자를 묻습니다. 답을 요약해 보여 주고 확인을 받습니다.
3. **읽기 전용 확인**: `GetCallerIdentity`로 계정과 역할을 먼저 보여 줍니다.
   관리자 권한으로 보이거나 운영 계정일 수 있으면 멈추고, 읽기 전용 프로필로
   바꿀지 묻습니다.
4. **계정 증적 수집** (`Describe*`, `Get*`, `List*` 호출만 사용)
   - AWS Config: K-ISMS 적합성 팩의 규칙별 준수 여부와 비준수 리소스
   - Security Hub CSPM: FSBP의 실패 항목
   - 기본 서비스: CloudTrail, GuardDuty, IAM Access Analyzer, 비밀번호 정책,
     루트 MFA, Inspector, Backup
   - (선택) Prowler `kisa_isms_p_2023_korean_aws`
   - 결과는 `kr-compliance-ismsp-account-scan.md`에 씁니다.
5. **증적 매트릭스 작성**: 통제 101개를 모두 한 행씩
   `kr-compliance-ismsp-evidence-matrix.md`에 정리합니다.

**상태를 정하는 원칙**
- 기술 통제는 **설계와 계정 증거가 모두 있어야** `충족`입니다. 설계만 있으면
  `부분충족`입니다.
- 비준수 리소스, IaC 발견 사항, 설계의 `미결`·`미해결`이 하나라도 있으면
  `부분충족` 또는 `미충족`입니다.
- 조직 통제는 기본이 `수동확인`이고, 필요한 증적을 적어 둡니다.
  예: "정보보호 위원회 회의록".
- AWS 데이터센터 물리 보안처럼 AWS 책임인 부분은 AWS Artifact를 근거로 둡니다.

**산출물 예시** — `kr-compliance-ismsp-evidence-matrix.md` 중 일부

```markdown
## 통제별 증적 매트릭스
| 통제 ID | 통제 항목 | 구분 | 상태 | 증적 | 갭·조치 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1.1.1 | 경영진의 참여 | 조직 | 수동확인 | - | 정보보호위원회 회의록, 경영진 승인 내역 제출 |
| 2.5.3 | 사용자 인증 | 기술 | 충족 | account-scan: root-account-mfa-enabled COMPLIANT | - |
| 2.7.1 | 암호정책 적용 | 기술 | 부분충족 | iac-scan: RDS 암호화 적용 | S3 버킷 2개 기본 암호화 미설정 |
| 3.1.6 | 영상정보처리기기 설치·운영 | 개인정보 | 해당없음 | 영상정보처리기기 운영 안 함 (screening) | - |
```

---

## 4. 구성 요소

### 파일 구성

| 경로 | 종류 | 역할 |
| :--- | :--- | :--- |
| `.aidlc-plugin/plugin.json` | 매니페스트 | 플러그인 이름·버전, 기여하는 디렉터리 선언 |
| `contributions/ideation/feasibility.md` | 기존 스테이지 보강 | ① 인증 대상 질문과 screening 산출물 |
| `contributions/construction/nfr-requirements.md` | 기존 스테이지 보강 | ② 통제 매핑과 control-map 산출물, 센서 연결 |
| `contributions/construction/infrastructure-design.md` | 기존 스테이지 보강 | ③ 인프라 질문과 기술 통제 설계 섹션 |
| `contributions/construction/build-and-test.md` | 기존 스테이지 보강 | ④ IaC 사전 점검과 iac-scan 산출물 |
| `contributions/agents/aidlc-compliance-agent.md` | 페르소나 보강 | 컴플라이언스 에이전트에 ISMS-P 역할과 협업 대상 추가 |
| `stages/operation/kr-compliance-ismsp-evidence.md` | **새 스테이지** | ⑤ 계정 증적 수집과 101개 증적 매트릭스 |
| `knowledge/aidlc-compliance-agent/kr-compliance-ismsp-method.md` | 지식 | 산출물 형식, 상태값, 읽기 전용 원칙, AWS 증적 출처와 매핑표 |
| `knowledge/aidlc-compliance-agent/kr-compliance-ismsp-controls.md` | 지식 | ISMS-P 통제 101개 카탈로그 (인증기준 문장, 구분, K-ISMS 팩 Config 규칙) |
| `sensors/aidlc-kr-compliance-ismsp-coverage.md` | 센서 매니페스트 | 게이트에서 실행되는 형식 점검(advisory) 선언 |
| `tools/aidlc-sensor-kr-compliance-ismsp-coverage.ts` | 센서 스크립트 | control-map과 evidence-matrix의 형식 검사 |
| `tests/` | 테스트 | 센서 동작, 카탈로그와 센서의 통제 목록 일치 검사 |

> 플러그인은 AI-DLC 코어 파일을 직접 고치지 않습니다. 설치하면 AI-DLC가 위
> 내용을 기존 스테이지에 **덧붙이고**, 플러그인을 끄면 깨끗하게 걷어냅니다.

### 통제 구분 (구분)

| 구분 | 해당 통제 | 증거가 있는 곳 |
| :--- | :--- | :--- |
| 조직 (41개) | 1.x 전체, 2.1~2.4, 2.6.5, 2.10.6, 2.10.7, 2.11.1, 2.11.4 | 정책서, 회의록, 교육·인사 기록, 계약서, 사무실 설비 |
| 기술 (39개) | 위를 뺀 2.5~2.12 | 제품 코드, 인프라, 배포 파이프라인, AWS 계정 |
| 개인정보 (21개) | 3.x 전체 | 제품 기능(동의, 보유·파기, 정보주체 권리), 처리방침, 위탁 계약 |

### 상태값

| 산출물 | 상태값 |
| :--- | :--- |
| control-map (설계 시점) | `반영` · `미결` · `조직 통제` · `해당없음` |
| evidence-matrix (증적 시점) | `충족` · `부분충족` · `미충족` · `수동확인` · `해당없음` |

---

## 5. 설치하기

### 5.0 준비물

| 항목 | 설명 |
| :--- | :--- |
| AI-DLC가 설치된 프로젝트 | `aidlc config`로 설정된 프로젝트. **AI-DLC 2.11.5**에서 검증했습니다. |
| `aidlc` CLI, `bun` | AI-DLC 설치 시 함께 준비되는 도구입니다. 확인: `aidlc version`, `bun --version` |
| 이 저장소 접근 권한 | 비공개 저장소이므로 GitHub 계정에 읽기 권한이 있어야 합니다. |
| (자동 점검용) `uv`/`uvx`, AWS CLI | [6장](#6-추가-설정) 참고 |

### 5.1 Claude Code에 설치 (권장 경로)

**1) 저장소 받기**: 폴더 이름은 반드시 `kr-compliance`여야 합니다. 플러그인
이름과 폴더 이름이 다르면 빌드가 거부됩니다.

```bash
mkdir -p ~/aidlc-plugins && cd ~/aidlc-plugins
git clone https://github.com/DrakeRHEE/kr-compliance.git kr-compliance
```

**2) Claude Code용으로 빌드**: AI-DLC 프로젝트 폴더에서 실행합니다.

```bash
cd <내 AI-DLC 프로젝트>
aidlc engine plugin validate ~/aidlc-plugins/kr-compliance     # "Plugin validation: VALID" 확인
aidlc engine plugin build claude --plugin-root ~/aidlc-plugins/kr-compliance
# → ~/aidlc-plugins/kr-compliance/dist/claude 가 만들어집니다
```

**3) Claude Code에서 마켓플레이스 추가 후 설치**: 프로젝트 폴더에서 Claude Code를
연 뒤 입력합니다.

```text
/plugin marketplace add ~/aidlc-plugins/kr-compliance/dist/claude
/plugin install kr-compliance@kr-compliance
```

설치 범위를 묻는 화면이 나오면, 이 프로젝트에서만 쓸 경우 project 또는 local
범위를 고르세요.

**4) Claude Code 다시 시작**: 새 세션이 시작될 때 플러그인 훅이
`aidlc engine plugin sync`를 실행해 스테이지에 내용을 합칩니다. 터미널에서 직접
실행해도 됩니다.

```bash
aidlc engine plugin sync
```

**5) 플러그인 선택 목록이 있는 프로젝트라면 켜기**: `.claude/tools/data/harness.json`에
`"plugins"` 항목이 있으면 그 목록에 들어 있는 플러그인만 켜집니다. 이 경우 함께
쓰는 플러그인을 모두 적어서 켭니다.

```bash
grep '"plugins"' .claude/tools/data/harness.json          # 결과가 없으면 이 단계는 건너뜁니다
aidlc engine plugin select aidlc,kr-compliance            # 다른 플러그인도 쓴다면 함께 적기 (예: aidlc,prd-doc,kr-compliance)
```

### 5.2 Kiro (Kiro IDE / Kiro CLI v3)에 설치

Kiro에는 플러그인 스토어가 없습니다. 빌드한 폴더를 프로젝트에 복사한 뒤
합치기(sync)를 실행합니다.

```bash
cd <내 AI-DLC 프로젝트>
aidlc engine plugin build kiro --plugin-root ~/aidlc-plugins/kr-compliance
cp -R ~/aidlc-plugins/kr-compliance/dist/kiro/.kiro ./          # .kiro/aidlc-plugins/kr-compliance/ 로 들어갑니다

AIDLC_PLUGIN_ROOT="$PWD/.kiro/aidlc-plugins/kr-compliance" \
AIDLC_PROJECT_DIR="$PWD" AIDLC_HARNESS_DIR=.kiro \
aidlc engine plugin sync
```

- Kiro IDE는 이후 세션이 시작될 때마다 자동으로 합칩니다. 함께 복사된
  `.kiro/hooks/aidlc-kr-compliance-compose.json` 훅이 그 일을 합니다.
- Kiro CLI는 플러그인을 업데이트할 때마다 위 `sync` 명령을 다시 실행하세요.
- 폴더를 복사하는 것은 곧 그 코드를 신뢰한다는 뜻입니다. 검토한 버전(태그)만
  복사하세요.

### 5.3 Codex CLI에 설치

```bash
cd <내 AI-DLC 프로젝트>
aidlc engine plugin build codex --plugin-root ~/aidlc-plugins/kr-compliance
codex plugin marketplace add ~/aidlc-plugins/kr-compliance/dist/codex
codex plugin add kr-compliance@kr-compliance        # 훅 신뢰 확인 창이 한 번 뜹니다
```

### 5.4 설치 확인

```bash
aidlc engine plugin list            # kr-compliance 가 current 로 보이면 정상
```

Claude Code 안에서는 `/aidlc --doctor`로 확인합니다. 아래 항목이 보이면 제대로
합쳐진 것입니다.

- `.claude/aidlc-common/stages/operation/kr-compliance-ismsp-evidence.md` 파일이 생김
- `feasibility.md`, `nfr-requirements.md` 같은 스테이지에 `(kr-compliance)` 스텝이 추가됨
- `aidlc engine sensor list` 결과에 `kr-compliance-ismsp-coverage`가 있음

### 5.5 이미 진행 중인 프로젝트에 설치할 때

플러그인은 **설치한 시점 이후의 스테이지부터** 적용됩니다.

| 현재 위치 | 동작 |
| :--- | :--- |
| 이미 끝난 스테이지(예: Feasibility) | 결과물은 그대로 유지되고, 다시 실행되지 않습니다. 필요하면 `/aidlc --stage feasibility`로 돌아가서 다시 할 수 있습니다(그 뒤 스테이지도 다시 열림). |
| 아직 안 한 Construction Unit | 해당 Unit의 NFR Requirements부터 통제 매핑이 들어갑니다. |
| Feasibility를 이미 지난 경우 | screening이 없으므로, 첫 Unit의 NFR Requirements에서 인증 대상 질문(1·2번)을 대신 묻습니다. |
| 새 스테이지가 이번 작업 계획에 없을 때 | 대화창에서 "ISMS-P 증적 점검 스테이지도 추가해줘"라고 요청하면 계획에 추가됩니다. 지금 위치와 상관없이 단독으로 돌려 보려면 `/aidlc --stage kr-compliance-ismsp-evidence --single`을 쓰세요. |

---

## 6. 추가 설정

플러그인은 설치만 해도 동작합니다. 하지만 **AWS 자동 점검(④, ⑤)** 을 제대로
쓰려면 아래 설정이 필요합니다. 설정이 없어도 멈추지 않습니다. 해당 점검을
건너뛰었다고 기록하고, 그 통제를 `수동확인`으로 둡니다.

### 설정 체크리스트

| 항목 | 필요도 | 없으면 어떻게 되나요? |
| :--- | :--- | :--- |
| `uv`(`uvx`) 설치 | ④⑤ 필수 | MCP 서버가 뜨지 않아 IaC 점검과 계정 조회를 생략합니다(AWS CLI가 있으면 계정 조회는 CLI로 대신) |
| MCP 서버 `aws-mcp`, `aws-iac` 켜기 | ④⑤ 필수 | 위와 같음 |
| 읽기 전용 AWS 프로필 | ⑤ 필수 | 계정 증적 없이 설계 자료만으로 매트릭스를 만듭니다 |
| AWS Config + K-ISMS 적합성 팩 | ⑤ 권장 | Config 규칙 기반 자동 증적이 줄어듭니다 |
| Security Hub CSPM + FSBP | ⑤ 권장 | 보조 증적이 줄어듭니다 |
| Prowler | 선택 | 없어도 됩니다 |

### 6.1 MCP 서버 켜기

AI-DLC는 `aws-mcp`(AWS MCP Server)와 `aws-iac`를 **이미 설정 파일에 넣어 둡니다.**
플러그인 쪽에서 따로 설치할 것은 없습니다.

- **공통**: `uv`를 설치합니다.
  ```bash
  curl -LsSf https://astral.sh/uv/install.sh | sh      # macOS / Linux
  uvx --version
  ```
- **Claude Code**: 프로젝트 루트의 `.mcp.json`에 두 서버가 들어 있습니다. 처음
  쓸 때 Claude Code가 프로젝트 MCP 서버를 허용할지 물으면 허용하세요. `/mcp`로
  연결 상태를 확인할 수 있습니다.
- **Kiro**: `.kiro/settings/mcp.json`에서 `aws-mcp`와 `aws-iac`가
  `"disabled": true`로 꺼진 채 들어 있습니다. 두 서버의 값을 `false`로 바꾸세요.

### 6.2 aws-mcp에 읽기 전용 프로필과 서울 리전 지정 (권장)

AWS MCP Server에는 서울 엔드포인트가 없습니다. 그래서 엔드포인트는 그대로 두고,
**조회할 기본 리전**을 `AWS_REGION` 메타데이터로 지정합니다. 사용할 프로필은
`--profile`로 지정합니다.

`.mcp.json`(Kiro는 `.kiro/settings/mcp.json`)의 `aws-mcp` 항목 예시:

```json
"aws-mcp": {
  "command": "uvx",
  "args": [
    "mcp-proxy-for-aws@latest",
    "https://aws-mcp.us-east-1.api.aws/mcp",
    "--profile", "ismsp-readonly",
    "--metadata", "AWS_REGION=ap-northeast-2"
  ]
}
```

- 바꾼 뒤에는 세션을 다시 시작하세요.
- `--read-only`를 추가하면 쓰기가 가능한 도구를 에이전트에게 아예 숨깁니다.
  이때 계정 조회 도구(`aws___run_script`)까지 숨겨지면 스테이지가 AWS CLI로
  대신 조회합니다.
- 리전을 바꾸지 않아도 스테이지는 조회할 때 리전을 직접 지정합니다. 다만 위처럼
  설정해 두면 더 확실합니다.

### 6.3 읽기 전용 AWS 프로필 만들기

증적 스테이지는 조회(`Describe*` / `Get*` / `List*`)만 합니다. 그래도 **실수를
막는 진짜 안전장치는 IAM 권한**입니다. 읽기 전용 정책만 붙은 역할을 쓰세요.

- 권장 정책: AWS 관리형 정책 **`SecurityAudit`** 와 **`ReadOnlyAccess`**
  (둘 중 하나만 써도 되고, 둘 다 써도 됩니다)
- 로그인 예 (IAM Identity Center를 쓰는 경우):
  ```bash
  aws configure sso --profile ismsp-readonly      # 처음 한 번
  aws sso login --profile ismsp-readonly
  aws sts get-caller-identity --profile ismsp-readonly
  ```
- 관리자 권한(`AdministratorAccess`, `*FullAccess`) 프로필이 잡혀 있으면,
  스테이지가 멈추고 읽기 전용 프로필로 바꿀지 묻습니다.

### 6.4 (권장) AWS Config와 K-ISMS 적합성 팩 배포

계정 증적을 가장 많이 자동으로 얻는 방법입니다. **플러그인은 이 배포를 하지
않습니다.** 계정 관리자가 직접 해야 합니다.

1. 대상 리전(예: 서울 `ap-northeast-2`)에서 AWS Config 기록(recorder)을 켭니다.
2. AWS Config 콘솔 → **적합성 팩(Conformance packs)** → **적합성 팩 배포** →
   샘플 템플릿에서 **Operational Best Practices for K-ISMS**를 고릅니다.
3. 이름에 `KISMS`가 들어가게 지으면 스테이지가 자동으로 찾습니다(예: `kisms`).

> 💰 AWS Config는 구성 항목 기록, 규칙 평가, 적합성 팩 평가마다 요금이
> 부과됩니다. 배포 전에 비용을 확인하세요. 이 팩은 AWS의 **샘플 매핑**이고,
> 준수를 보증하지 않습니다.

### 6.5 (권장) Security Hub CSPM

Security Hub CSPM을 켜고 **AWS Foundational Security Best Practices(FSBP)**
표준을 활성화해 두면, 실패 항목이 통제별 보조 증적으로 쓰입니다. 한국 표준은
없기 때문에, 플러그인의 매핑표로 ISMS-P 영역과 연결합니다.

### 6.6 (선택) Prowler

오픈소스 `prowler`에는 ISMS-P 2023 프레임워크(`kisa_isms_p_2023_korean_aws`)가
있습니다. 이미 설치돼 있으면, 증적 스테이지가 실행해도 되는지 묻고 같은 읽기
전용 자격 증명으로 실행합니다. 플러그인이 설치하지는 않습니다.

### 6.7 (선택) 센서를 "차단"으로 바꾸기

기본값에서는 형식 점검 센서가 문제를 **경고만** 합니다(advisory). 게이트에서
반드시 막으려면 `sensors/aidlc-kr-compliance-ismsp-coverage.md`의
`default_severity: advisory`를 `blocking`으로 바꾸고, 다시 빌드하고 설치하세요.

---

## 7. 업데이트 · 끄기 · 제거

**업데이트**

```bash
cd ~/aidlc-plugins/kr-compliance && git pull
cd <내 AI-DLC 프로젝트>
aidlc engine plugin build claude --plugin-root ~/aidlc-plugins/kr-compliance
```

그다음 Claude Code에서 `/plugin marketplace update kr-compliance`를 실행하고
세션을 다시 시작하세요. `aidlc engine plugin list`로 새 버전이 반영됐는지
확인합니다.

**잠시 끄기** (파일은 남기고 동작만 멈춤): 함께 쓰는 플러그인 목록에서
`kr-compliance`만 빼고 다시 선택합니다.

```bash
aidlc engine plugin select aidlc                # 다른 플러그인을 쓰고 있다면 그 이름은 남겨 두세요
```

**제거**

```text
/plugin uninstall kr-compliance@kr-compliance
```

```bash
aidlc engine plugin sync --prune-missing --yes   # 합쳐 넣었던 내용까지 정리
```

---

## 8. 자주 묻는 질문 · 문제 해결

**Q. 증적 매트릭스가 "충족"이면 ISMS-P 인증을 받을 수 있나요?**
아닙니다. 기술 증거가 있다는 뜻일 뿐입니다. 인증은 조직 전체를 심사해서
결정합니다. 매트릭스는 심사 준비와 갭 파악에 쓰는 자료입니다.

**Q. "aws-iac 서버를 쓸 수 없어 IaC 점검을 생략했다"고 나옵니다.**
`uvx`가 설치돼 있는지, MCP 서버가 켜져 있는지(Kiro는 `disabled: false`), 세션을
다시 시작했는지 확인하세요. 그다음 Build and Test를 다시 실행하거나 점검을
요청하면 됩니다.

**Q. 계정 조회에서 `No AWS credentials available` 오류가 납니다.**
`aws sso login --profile <프로필>`로 로그인했는지 확인하세요. 그리고
`.mcp.json`의 `aws-mcp`에 `--profile <프로필>`이 들어 있는지 확인한 뒤 세션을
다시 시작하세요.

**Q. 게이트에서 `kr-compliance-ismsp-coverage` 경고가 나옵니다.**
형식 문제입니다. 없는 통제 번호, 중복, 잘못된 상태값, 빈 칸 같은 것들입니다.
경고 문장에 어느 행이 왜 문제인지 나오니 산출물을 고치고 다시 확인하세요.
evidence-matrix는 101개 통제가 모두 있어야 합니다.

**Q. Terraform 프로젝트인데 IaC 점검이 안 됩니다.**
`aws-iac` 서버는 CloudFormation만 점검합니다. Terraform은 `## 생략·한계`에
기록되고, 계정 조회(⑤)에서 실제 배포 상태로 확인합니다.

**Q. 빌드할 때 `manifest name "kr-compliance" does not equal plugin root directory` 오류가 납니다.**
clone한 폴더 이름이 `kr-compliance`가 아닌 경우입니다. 폴더 이름을 바꾸세요.

---

## 9. 플러그인을 직접 고칠 때

```bash
cd <내 AI-DLC 프로젝트>
aidlc engine plugin validate ~/aidlc-plugins/kr-compliance          # 구조 검증
aidlc engine plugin build claude --plugin-root ~/aidlc-plugins/kr-compliance
bun .claude/tools/aidlc-plugin-test.ts ~/aidlc-plugins/kr-compliance \
  --install "$PWD" --harness claude                                  # 실제 설치본 복사본에 합쳐 보기 (원본은 안 바뀜)
cd ~/aidlc-plugins/kr-compliance && bun test tests/                  # 센서 단위 테스트
```

작성할 때 지킬 규칙:
- fragment 앵커에는 **공백을 넣지 마세요**(예: `in:Collaboration`은 되고
  `in:Core Responsibilities`는 안 됨). AI-DLC compose가 앵커를 공백 전까지만
  읽습니다.
- fragment 본문에는 `## `로 시작하는 줄을 넣지 마세요. 코어 스테이지의 구획
  경계와 헷갈릴 수 있습니다.
- 산출물 이름과 파일 이름은 같아야 합니다(`kr-compliance-ismsp-…` → `kr-compliance-ismsp-….md`).
- 빌드 결과물 `dist/`는 커밋하지 않습니다(`.gitignore`에 포함).

---

## 10. 출처와 유지보수

- **통제 번호·항목명·인증기준 문장**: 2023년 개정 ISMS-P 인증기준(정보보호 및
  개인정보보호 관리체계 인증 등에 관한 고시 별표 7). Prowler의
  `prowler/compliance/aws/kisa_isms_p_2023_korean_aws.json`(Apache-2.0)에서
  정리된 값을 가져왔습니다. 같은 파일에 있는 KISA 안내서 기반 내용(점검 항목,
  증적 예시, 결함 사례)은 넣지 않았습니다.
- **K-ISMS 적합성 팩 매핑**: AWS Config 개발자 안내서의
  *Operational Best Practices for K-ISMS* 페이지.
- **개인정보 기술 기준 요약**: 개인정보의 안전성 확보조치 기준(개인정보보호위원회
  고시). 수치는 최신 고시로 다시 확인하세요.
- 고시는 수시로 개정됩니다(확인한 최근 개정: 2024-07-24). 인증기준이 바뀌면
  `knowledge/aidlc-compliance-agent/kr-compliance-ismsp-controls.md`와
  `tools/aidlc-sensor-kr-compliance-ismsp-coverage.ts`의 `CONTROL_IDS`를 **함께**
  고치세요. 둘이 다르면 `bun test tests/`가 실패합니다.

### 다음 계획

같은 구조로 다른 한국 규제도 넣을 수 있습니다. 개인정보보호법과 안전성
확보조치 기준 심화, 전자금융감독규정(금융), CSAP(공공 클라우드)를 다음 후보로
보고 있습니다.
