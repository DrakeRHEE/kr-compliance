# kr-compliance 테스트

테스트와 테스트 데이터는 이 폴더에 둡니다. `tools/`에 두면 안 됩니다. compose가
`tools/`를 설치본에 그대로 복사하기 때문입니다.

- `bun test tests/`는 `kr-compliance-ismsp-coverage.test.ts`를 실행합니다.
  - control-map과 evidence-matrix에 대한 센서 판정을 확인합니다.
  - 센서의 `CONTROL_IDS`가 `knowledge/aidlc-compliance-agent/kr-compliance-ismsp-controls.md`의
    통제 101개와 같은지, 구분이 조직 41 / 기술 39 / 개인정보 21인지 확인합니다.
- `aidlc engine plugin validate <플러그인 경로>`: 매니페스트, 스테이지, contribution 구조를 검증합니다.
- `bun .claude/tools/aidlc-plugin-test.ts <플러그인 경로> --install <프로젝트> --harness claude`:
  실제 설치본의 일회용 복사본에 플러그인을 합쳐 봅니다. drop 0건, 그래프 컴파일 성공,
  두 번째 compose도 결과가 같아야 합니다.

합친 뒤 확인할 것:

- `feasibility`에 Step 2a/4a가 들어가고, `kr-compliance-ismsp-screening`을 만든다.
- `nfr-requirements`에 Step 2a/5a가 들어가고, `kr-compliance-ismsp-control-map`을 만들며,
  `kr-compliance-ismsp-coverage` 센서가 연결된다.
- `infrastructure-design`에 Step 2a/4a가 들어간다.
- `build-and-test`에 Step 9a가 들어가고, `kr-compliance-ismsp-iac-scan`을 만든다.
- `kr-compliance-ismsp-evidence`가 Operation 맨 끝에 컴파일된다.
- `.claude/agents/aidlc-compliance-agent.md`에 after-preflight 안내와 `in:Collaboration`
  줄이 들어간다. 앵커에는 공백이 없어야 한다(compose가 `\S+`로 읽음).
- `aidlc engine sensor fire kr-compliance-ismsp-coverage --stage nfr-requirements --output-path <control-map>`
  이 판정을 돌려준다.
