---
target: feasibility
plugin: kr-compliance
adds:
  produces:
    - kr-compliance-ismsp-screening
fragments:
  - anchor: after-step:2
    order: 120
  - anchor: after-step:4
    order: 120
---

## fragment: after-step:2

### Step 2a (kr-compliance): ISMS-P screening questions

Add the five screening questions from the `Screening questions` section of
`{{HARNESS_DIR}}/knowledge/aidlc-compliance-agent/kr-compliance-ismsp-method.md`
to the same questions file, as one group headed
`ISMS-P / 개인정보 (kr-compliance)`, each with an `[Answer]:` tag. Skip a
question the intent statement or the space's memory files already answer, and
say where that answer came from.

Whether the organization is legally required to hold ISMS is a legal
judgment: record the person's answer, never decide it for them.

## fragment: after-step:4

### Step 4a (kr-compliance): ISMS-P screening record

Read `kr-compliance-ismsp-method.md` (path above) for the format and the
`적용` rule, then:

1. Write `kr-compliance-ismsp-screening.md` in this stage's record dir with the
   sections `## 적용 판단`, `## 개인정보 처리 현황`, `## 적용 영역` and
   `## 미결 사항`, in Korean.
2. Add each ISMS-P obligation the answers create as a regulatory row in the
   constraint register, naming the control ID (for example
   `개인정보 접속기록 1년 이상 보관 (ISMS-P 2.9.4)`).
3. Add each unknown or risky point to the RAID log: an `E (모름)` answer on
   certification status, a 국외 이전 with no notice or consent path yet
   (3.3.4), any plan to collect 주민등록번호 (3.1.3).

The completion summary says in one line whether ISMS-P applies and why.
