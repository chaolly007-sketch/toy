# RegDoc 구현 계획

## 아키텍처 결정

| 결정 | 선택 | 이유 |
|---|---|---|
| PDF 추출 위치 | **클라이언트** (`pdfjs-dist`) | 인프라 없음·toy. 서버에 큰 PDF 업로드 불필요. 텍스트+좌표 추출과 페이지 영역 렌더(표·도표 이미지 캡처)를 같은 라이브러리로 처리 |
| 표·도표 보존 | 페이지 영역을 canvas로 렌더 → 이미지(dataURL) | spec #4 결정(원문 영역 이미지 캡처). 표 영역 검출은 휴리스틱(이미지 XObject + 텍스트 밀도)이라 **고위험** → 캡처 실패 의심 플래그로 보완 |
| 번역 엔진 | **Next.js Route Handler**가 비공식 Google 엔드포인트를 프록시 | 클라이언트 직접 호출은 CORS 차단 + 엔드포인트 노출. 서버 프록시로 청크·backoff·은닉. `Translator` 인터페이스 뒤에 두어 교체 가능 (프로덕션 승격 시 정식 엔진 필수) |
| 경어체 통일 | 번역 후 **규칙 기반 종결어미 정규화**(services), best-effort | 비공식 엔드포인트는 어투를 제어할 수 없음. 종결어미(한다체→합니다체) 변환은 규칙으로 근사 — 완전하지 않아 human review로 검증 |
| 로컬 저장 | **IndexedDB** (`idb`) | 문서에 이미지(dataURL) 포함 → localStorage 5MB 한계 초과. 저장 매체는 `DocumentStore` 인터페이스 뒤 (공유 아카이브 승격 시 교체) |
| 상태 | 단일 작업 슬롯 Context + 아카이브 조회 hook | spec의 "작업 문서 1건" 모델. 슬롯 충돌 규칙(Scenario 6)을 한 곳에서 강제 |
| 레이어 | types → config → lib → services → hooks → components → app | CLAUDE.md 아키텍처 규약(역방향 의존 금지) |

## 인프라 리소스

| 리소스 | 유형 | 선언 위치 | 생성 Task |
|---|---|---|---|
| 번역 프록시 | Edge/Serverless function (Route Handler) | `app/api/translate/route.ts` | Task 4 |
| 로컬 문서 저장소 | Browser IndexedDB | `services/document-store.ts` | Task 7 |
| 번역 엔드포인트 베이스 URL | Config 상수(교체 지점) | `config/translation.ts` | Task 4 |

*(env var 불요 — 비공식 엔드포인트는 키 없음. 정식 엔진 교체 시 env 도입 지점만 남겨둠)*

## 데이터 모델

### RegDocument
- `id` (required)
- `fileName` (required)
- `status`: `'draft' | 'approved'` (required)
- `sections` → Section[]
- `tags`: `{ region, type }` (승인 시 required; draft에선 null 허용)
- `approver` (승인 시)
- `extractionSummary`: `{ titleCount, tableCount, imageCount, suspectRegions[] }`
- `createdAt`, `approvedAt`

### Section
- `id`, `order` (required)
- `kind`: `'text' | 'block'` (block = 표·도표)
- `enHeading` (nullable — 제목 없는 섹션/블록)
- `enBody` (text 섹션) / `blockImage` dataURL (block 섹션)
- `koBody` (text 섹션)
- `koStatus`: `'pending' | 'ok' | 'failed' | 'manual'`

### Tag enum
- `region`: `us | eu | kr | iso_iec | etc` (표시: 미국·유럽(EU)·한국·국제(ISO/IEC)·기타)
- `type`: `law | cert | standard` (표시: 글로벌 법·글로벌 인증·글로벌 표준)

## 필요 스킬

| 스킬 | 적용 Task | 용도 |
|---|---|---|
| shadcn | 1,2,3,5,7,8,9,10,11 | UI 컴포넌트·styling/composition/forms 규칙 준수 (`components/ui/*` 직접 수정 금지) |
| next-best-practices | 4, 전체 | Route Handler, RSC/client 경계, App Router 파일 규약 |
| vercel-composition-patterns | 6,7,10 | 두 단 뷰·사이드바·Context 컴포넌트 설계 |
| vercel-react-best-practices | 전체 | 렌더 성능·상태 패턴 |
| web-design-guidelines | 최종 리뷰 | 접근성·UX 점검 (데스크톱 전용) |

## 영향 받는 파일

| 파일 경로 | 변경 유형 | 관련 Task |
|---|---|---|
| `package.json` (deps: pdfjs-dist, idb) | Modify | 1,7 |
| `types/regdoc.ts` | New | 1 |
| `config/translation.ts`, `config/taxonomy.ts` | New | 4,8 |
| `lib/toc.ts` (제목 판별·목차 파생) | New | 1 |
| `services/pdf-extractor.ts` (+ block capture) | New | 1,3 |
| `services/translator.ts` (인터페이스+엔드포인트 구현) | New | 4 |
| `services/honorific.ts` (경어체 정규화) | New | 5 |
| `services/document-store.ts` (IndexedDB) | New | 7 |
| `app/api/translate/route.ts` | New | 4 |
| `hooks/use-working-document.ts`, `hooks/use-archive.ts` | New | 1,7,9 |
| `components/regdoc/*` (upload, working-slot-card, dual-view, toc, approve-dialog, archive-list, sidebar-nav) | New | 1,3,6,8,9,10 |
| `app/page.tsx` | Modify | 1 (RegDoc 진입점으로 교체) |
| `e2e/regdoc.spec.ts` | New | Checkpoint |

## Tasks

### Task 1: PDF 업로드 → 본문 추출 → 좌측 영문 표시 + 목차
- **담당 시나리오**: Scenario 1 (full)
- **크기**: M
- **의존성**: None (고위험 — Must 가정 "텍스트 추출 가능"을 가장 먼저 증명)
- **참조**:
  - (shadcn — Empty, Card, Button, Field 업로드 UI)
  - (next-best-practices — client component 경계, "use client")
  - `pdfjs-dist` (npm)
  - `artifacts/regdoc/spec.md` (Scenario 1), `wireframe.html` (검수 뷰 좌측·업로드 존)
- **구현 대상**:
  - `types/regdoc.ts`, `lib/toc.ts`, `services/pdf-extractor.ts`
  - `hooks/use-working-document.ts`
  - `components/regdoc/upload-dropzone.tsx`, `components/regdoc/source-column.tsx`, `components/regdoc/working-slot-card.tsx` (초기 화면의 "진행 중 문서" 슬롯 카드 — wireframe Screen 0)
  - `app/page.tsx` (교체), colocated `*.test.tsx` + `services/pdf-extractor.test.ts`
  - 대표 픽스처: `artifacts/regdoc/evidence/fixtures/sample-standard.pdf` (절 번호 제목 포함)
  - 기대 목차 리스트는 `services/pdf-extractor.test.ts` 안에 픽스처별 상수(`EXPECTED_TOC`)로 하드코딩해 고정 — 별도 fixture-expected 파일은 두지 않음
- **수용 기준**:
  - [ ] 절 번호 제목(예 "4", "4.1")+문단이 있는 픽스처 PDF 업로드 → 좌측에 본문 텍스트가 표시되고, 목차 항목이 정확히 `EXPECTED_TOC` 리스트(예 `[1, 1.1, 2, ...]`)로 나타나며 번호 없는 문단은 목차에 없다
- **검증**: `bun run test -- pdf-extractor toc source-column` (픽스처 파싱 + 목차 파생 단언) · `bun run build`

---

### Task 2: 추출 불가·비-PDF 거부 + 제목 미검출 처리
- **담당 시나리오**: Scenario 8 (full), Scenario 13 (full)
- **크기**: S
- **의존성**: Task 1 (추출 경로)
- **참조**:
  - (shadcn — Alert 안내, Empty)
  - `artifacts/regdoc/spec.md` (Scenario 8, 13)
- **구현 대상**:
  - `services/pdf-extractor.ts` (거부·빈목차 분기), `components/regdoc/upload-dropzone.tsx`, `source-column.tsx` 확장 + 테스트
- **수용 기준**:
  - [ ] PDF가 아닌 파일 업로드 → "PDF 파일만 업로드할 수 있습니다" 안내, 뷰로 진행 안 함
  - [ ] 텍스트 없는 PDF → "이 PDF에서 텍스트를 추출할 수 없습니다 (스캔본일 수 있음)" 안내, 뷰로 진행 안 함
  - [ ] 제목 없는(본문만) PDF → 뷰로 진행, 목차 영역에 "제목 없음" 표시, 단일 섹션으로 취급
  - [ ] 제목 없는(본문만) PDF의 단일 섹션 → 자동 번역·인라인 교정·태그 지정 후 승인까지 정상 완료된다 (Task 4/7/8 완료 후 통합 확인)
- **검증**: `bun run test -- upload-dropzone pdf-extractor` (비-PDF/빈텍스트/무제목 픽스처 3종) · 무제목 픽스처의 번역·교정·승인 통과는 Checkpoint(Tasks 1-5) e2e 스모크에 포함

---

### Task 3: 표·도표 영역 이미지 캡처 + 추출 요약·누락 플래그
- **담당 시나리오**: Scenario 1 (표·도표 부분), Scenario 11 (full)
- **크기**: M
- **의존성**: Task 1 (고위험 — 영역 검출은 휴리스틱)
- **참조**:
  - `pdfjs-dist` (page.render → canvas, getOperatorList로 이미지 XObject 탐지)
  - (shadcn — Badge 요약 배지, Alert 플래그)
  - `wireframe.html` (추출 요약 스트립, 원문 이미지 블록)
- **구현 대상**:
  - `services/pdf-extractor.ts` (block 섹션 캡처 + summary), `components/regdoc/extraction-summary.tsx`, `source-column.tsx` block 렌더 + 테스트
- **수용 기준**:
  - [ ] 표·도표 포함 픽스처 → 해당 위치에 원문 이미지 블록이 표시되고 그 자리에 선택 가능한 번역 텍스트가 없다
  - [ ] 표 3·이미지 2·제목 12 픽스처 → "제목 12 · 표 3 · 이미지 2" 요약이 표시된다
  - [ ] 캡처 실패 의심 영역이 있는 픽스처 → 해당 위치에 확인 요망 플래그가 표시된다
- **검증**: `bun run test -- extraction-summary source-column` · Browser MCP — 검수 뷰에서 블록 렌더 스크린샷 `artifacts/regdoc/evidence/task-3.png`

---

### Task 4: 번역 프록시 Route + 자동 국문 초벌
- **담당 시나리오**: Scenario 2 (happy path)
- **크기**: M
- **의존성**: Task 1 (섹션 존재), Task 3 (block 섹션의 "번역 텍스트 없음" 수용 기준이 Task 3의 캡처 결과에 의존) (고위험 — 무료 엔드포인트 차단 Must-리스크)
- **참조**:
  - (next-best-practices — Route Handler, `app/api/*/route.ts`)
  - `config/translation.ts` (엔드포인트 베이스 URL·청크 크기)
  - 비공식 엔드포인트: `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t`
- **구현 대상**:
  - `types/regdoc.ts` (Translator 인터페이스), `services/translator.ts`, `app/api/translate/route.ts`
  - `components/regdoc/target-column.tsx`, `use-working-document.ts` (추출 완료 → 자동 번역 트리거) + 테스트
- **수용 기준**:
  - [ ] 추출 완료 → 사용자 조작 없이 각 영문 섹션에 대응하는 국문이 우측 같은 위치에 나타난다
  - [ ] 번역 완료 문서 → "초벌(미승인)" 상태 표식이 보인다
  - [ ] 표·도표 블록 → 우측에 원문 블록 그대로, 번역 텍스트 없음
- **검증**: `bun run test -- translator target-column` (Route/엔드포인트를 네트워크 경계에서 스텁 — 컴포넌트 mock 아님) · `bun run build`

---

### Task 5: 번역 섹션 실패·재시도·수동 입력 + 경어체 정규화
- **담당 시나리오**: Scenario 7 (full), Scenario 2 (경어체 기준)
- **크기**: M
- **의존성**: Task 4
- **참조**:
  - `services/honorific.ts` (종결어미 규칙)
  - (shadcn — Alert 실패, Button 재시도/직접입력, Textarea 수동입력)
- **구현 대상**:
  - `services/honorific.ts`, `services/translator.ts` (실패 표면화·재시도), `components/regdoc/target-column.tsx` (실패 UI·수동 입력) + 테스트
- **수용 기준**:
  - [ ] 일부 섹션 실패 → 우측에 "번역 실패 — 재시도" 표시, 성공 섹션은 국문 채워짐, 좌측 영문 정상
  - [ ] 재시도 성공 → "번역 실패" 사라지고 국문 채워짐
  - [ ] 실패 섹션에 국문 직접 입력 → 반영되고 "번역 실패" 사라짐
  - [ ] 번역된 국문 문장 종결 어미가 경어체("~합니다"/"~해야 합니다")로 일관됨
  - [ ] `koStatus`가 pending/ok/failed/manual 각 상태일 때 모두 좌측 영문 원문은 항상 표시된다 (불변 규칙 1 — 상태 전체를 한 테스트에서 단언)
- **검증**: `bun run test -- honorific target-column` (실패 스텁, 경어체 변환 단위, koStatus 전체 케이스에서 EN 렌더 단언) · 경어체 품질 Human review (리뷰어: 사용자, 산출물: 샘플 문단 대조표 `artifacts/regdoc/evidence/task-5-honorific.md`)

---

### Checkpoint: Tasks 1-5 이후 (walking skeleton)
- [ ] 모든 테스트 통과: `bun run test`
- [ ] 빌드 성공: `bun run build`
- [ ] 업로드 → 추출(표 캡처·요약) → 자동 번역(경어체·실패 재시도) → 좌/우 두 단 뷰가 end-to-end 동작 (Browser MCP로 픽스처 1건 전 흐름 스크린샷)
- [ ] 제목 없는(본문만) 픽스처도 같은 흐름(업로드→자동 번역→교정 가능)이 정상 동작 (Scenario 13 두 번째 성공 기준)

---

### Task 6: 좌·우 목차 1:1 대응 + 독립 스크롤 이동 — **Not Doing (사용자 결정)**
- **담당 시나리오**: Scenario 3 (full) — 이번 구현 라운드에서 스킵
- **사유**: 사용자가 Task 6을 제외하고 Task 7~11로 진행하도록 명시적으로 지시. `spec.md` Scenario 3(좌·우 목차 1:1 대응·독립 스크롤)은 미구현 상태로 남는다. Task 1/4에서 이미 좌·우 각자 목차(`<a href="#en-…">`/`<a href="#ko-…">`)는 존재하므로 브라우저 기본 anchor 이동은 동작하지만, "그 단만 스크롤·다른 단 불변"이라는 독립 스크롤 보장과 항목 1:1 대응 검증은 없다.
- **후속**: 재개 시 원래 계획대로 `components/regdoc/toc-panel.tsx` + `dual-pane-view.tsx`(스크롤 타겟)로 복원.
- **영향**: Task 6이 맡았던 "문서 헤더 바(상태 표식·자동 저장 표시·지우기·승인 버튼 슬롯)"는 최초로 필요해지는 Task 9(지우기)·Task 8(승인 트리거)에서 각각 만든다 — 별도 `dual-pane-view.tsx` 없이 `app/page.tsx`에 인라인.

---

### Task 7: 국문 인라인 교정 + IndexedDB 지속
- **담당 시나리오**: Scenario 4 (full), Scenario 10 (초벌 지속 부분)
- **크기**: M
- **의존성**: Task 4 (국문 존재)
- **참조**:
  - `idb` (npm), (shadcn — Textarea/inline edit)
- **구현 대상**:
  - `services/document-store.ts` (인터페이스+IndexedDB), `hooks/use-working-document.ts` (자동 저장·복원), `target-column.tsx` (인라인 편집) + 테스트
- **수용 기준**:
  - [ ] 국문을 "AAA"로 수정 → 화면에 "AAA" 반영
  - [ ] 교정 후 재방문 → 같은 문서가 교정 상태로 다시 열림
- **검증**: `bun run test -- document-store use-working-document` (fake-indexeddb로 저장/복원) · `bun run build`

---

### Task 8: 태그 지정 + 승인 (미번역 경고) + 승인 후 초기화
- **담당 시나리오**: Scenario 5 (full)
- **크기**: M
- **의존성**: Task 7 (지속 문서)
- **참조**:
  - (shadcn — Dialog + DialogTitle, Select/ToggleGroup, Field, AlertDialog 경고)
  - `config/taxonomy.ts` (region/type 목록)
- **구현 대상**:
  - `config/taxonomy.ts`, `components/regdoc/approve-dialog.tsx`, `use-working-document.ts` (승인 전이·초기화) + 테스트
  - `app/page.tsx`: "승인…" 버튼 트리거 추가 (Task 6 스킵으로 별도 헤더 바 컴포넌트 없이 인라인)
- **수용 기준**:
  - [ ] 태그 미지정 승인 시도 → 승인 안 됨, 태그 요구 안내
  - [ ] 미번역·실패 섹션 잔존 승인 시도 → "번역되지 않은 섹션이 N개 있습니다" 경고, 확인 시에만 승인
  - [ ] region="유럽(EU)"·type="표준" 지정 후 승인 → "승인됨" 표시, 작업 뷰가 초기 화면으로 복귀
  - [ ] 승인 직후 → 문서가 "유럽(EU) · 표준" 태그와 함께 아카이브에 나타남
- **검증**: `bun run test -- approve-dialog` · `bun run build`

---

### Task 9: 아카이브 목록 + 재방문 지속 + 지우기(리셋)
- **담당 시나리오**: Scenario 10 (full), Scenario 9 (full)
- **크기**: M
- **의존성**: Task 7, 8
- **참조**:
  - (shadcn — Card 목록, Badge 태그, Button 지우기)
- **구현 대상**:
  - `hooks/use-archive.ts`, `components/regdoc/archive-list.tsx`, `use-working-document.ts` (지우기: 화면+로컬 제거) + 테스트
  - `app/page.tsx`: "지우기" 버튼 + 문서 상태 표식 인라인 배치 (Task 6 스킵으로 별도 헤더 바 컴포넌트 없이)
- **수용 기준**:
  - [ ] 재방문 → 승인본이 태그와 함께 아카이브 목록에 유지
  - [ ] 재방문 → 초벌 문서 열면 교정 상태 유지
  - [ ] 지우기 실행 → 두 단 사라지고 업로드 화면
  - [ ] 지우기 후 재방문 → 지운 초벌이 다시 안 열림, 아카이브 승인본은 유지
- **검증**: `bun run test -- archive-list use-archive` (fake-indexeddb 지속·삭제 경계)

---

### Checkpoint: Tasks 7-9 이후
- [ ] 모든 테스트 통과 + 빌드 성공
- [ ] 교정·승인·아카이브·지우기가 end-to-end 동작: `e2e/regdoc.spec.ts` (Playwright: 업로드→번역→교정→승인→아카이브 확인→지우기)

---

### Task 10: 좌측 사이드바 아카이브 탐색 트리
- **담당 시나리오**: Scenario 12 (full)
- **크기**: M
- **의존성**: Task 9 (아카이브 데이터)
- **참조**:
  - (shadcn — Sidebar 또는 Collapsible/Accordion; 없으면 레지스트리 확인 후 설치)
  - `wireframe.html` (사이드바 트리), `config/taxonomy.ts`
- **구현 대상**:
  - `components/regdoc/archive-sidebar.tsx`, `use-archive.ts` (유형→국가 그룹핑) + 테스트
- **수용 기준**:
  - [ ] 사이드바에 "글로벌 법 · 글로벌 인증 · 글로벌 표준" 3 유형이 최상위로 나타남
  - [ ] "글로벌 표준" 펼침 → "유럽(EU)·미국·기타" 국가 그룹 나타남
  - [ ] "글로벌 표준 > 유럽(EU)" 펼침 → 해당 분류 승인본 목록 나타남
  - [ ] 목록 문서 선택 → 그 승인본 보기로 이동
- **검증**: `bun run test -- archive-sidebar` · Browser MCP — 사이드바 트리 스크린샷 `artifacts/regdoc/evidence/task-10.png`

---

### Task 11: 승인 취소 → 재편집 → 재승인 + 슬롯 충돌 차단
- **담당 시나리오**: Scenario 6 (full)
- **크기**: M
- **의존성**: Task 8, 9 (승인·아카이브·작업 슬롯)
- **참조**:
  - (shadcn — Button, AlertDialog 차단 안내)
  - `artifacts/regdoc/spec.md` (Scenario 6, 불변 규칙 3)
- **구현 대상**:
  - `hooks/use-working-document.ts` (승인 취소 전이·슬롯 충돌·태그 유지), `components/regdoc/approved-view.tsx` + 테스트
- **수용 기준**:
  - [ ] 작업 뷰 빈 상태에서 승인 취소 → 아카이브에서 사라지고 검수 뷰에 "초벌(미승인)"로 편집 가능
  - [ ] 작업 뷰에 다른 초벌 있는 상태에서 승인 취소 시도 → 차단 + "진행 중 문서를 먼저 지우거나 승인하세요" 안내
  - [ ] 재편집 후 재승인 → 태그 재지정 없이 "승인됨" 복귀, 아카이브 반영
- **검증**: `bun run test -- approved-view use-working-document` · `bun run build`

---

### Checkpoint: Tasks 10-11 이후 (최종)
- [ ] 모든 테스트 통과 + 빌드 성공
- [ ] `e2e/regdoc.spec.ts` 확장: 사이드바 탐색 + 승인 취소→재승인 전 흐름
- [ ] web-design-guidelines 기준 접근성·UX Human review (데스크톱 전용), 증거 `artifacts/regdoc/evidence/final-review.md`

---

## 미결정 항목
- 없음. (표 영역 검출 휴리스틱의 정확도·경어체 규칙 커버리지는 각 고위험 Task에서 실측·human review로 판정하며, 미흡 시 해당 Task 범위에서 조정)
