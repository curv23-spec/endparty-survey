# 종강파티 설문 (imimms 15기)

imimms 15기 종강파티 사전 설문. 이후 `medongmin/imimms`에 PR로 옮겨 붙이는 것을 전제로 만든 독립 Next.js 프로젝트입니다.

## 실행

```bash
pnpm install
cp .env.example .env.local   # SESSION_SECRET 값을 바꿔 주세요
pnpm dev                     # http://localhost:3000
pnpm test                    # 설문 규칙 테스트
```

## 설문 구성

**기명 질문** (로그인한 이름으로 저장, 다시 제출하면 덮어씀)

1. Fun Fact: 특별한 경험·능력, 특별한 점·가족, TMI
2. 경품 기증: 기증 여부, 종류, 물건 설명, 전달 방법
3. 카풀: 차량 지원 여부, 태울 수 있는 인원(1~6명)

**익명·무기명 질문** (응답자와 분리해 저장)

4. 우리 기수 통계: 몇째, 혈액형, 결혼·자녀. 기본은 익명이며, 익명으로 낸 뒤에는 수정할 수 없음
5. 무엇이든 물어보세요: 참석자(가나다순)를 골라 80자 이내 무기명 질문, 1인당 최대 5개

## 관리자

`/admin`은 관리자(김동민, medongmin 계정)만 열 수 있습니다. 권한은 서버에서 확인합니다.
응답자별, 통계, 받은 질문, 경품 기증, 카풀 보기와 CSV 복사를 지원합니다.

## 익명성

- 익명 통계와 무기명 질문은 응답자 ID 없이 별도 목록에 저장합니다. 저장소를 직접 열어도 누가 썼는지 알 수 없습니다.
- 질문의 저장 시각은 날짜까지만 남기고, 관리자 화면에서는 순서를 섞어 보여 줍니다.
- 그래서 익명 통계와 보낸 질문은 수정할 수 없습니다.

## 파일 구조

| 경로 | 내용 |
| --- | --- |
| `src/data/members.ts` | 참석자 57명, 관리자 ID |
| `src/data/questions.ts` | 문항과 선택지, 글자 수 제한 |
| `src/lib/survey.ts` | 입력 검증, 저장, 관리자 집계 |
| `src/lib/store.ts` | 저장소 (기본: JSON 파일) |
| `src/lib/auth.ts` | 로그인 세션 |
| `src/app/globals.css` | 디자인 토큰과 스타일 |

## imimms로 옮길 때 할 일

- [ ] **로그인**: `src/lib/auth.ts`의 `getCurrentUser()`를 imimms 로그인 세션으로 바꾸고, 샘플 로그인(`/api/login`, `DEMO_LOGIN`)을 지웁니다.
- [ ] **참석자**: `src/data/members.ts`를 imimms 가입자 DB 조회로 바꿉니다.
- [ ] **저장소**: Vercel은 파일이 유지되지 않으므로 `SurveyStore`를 DB로 구현합니다.
- [ ] **디자인**: `globals.css`의 `:root` 색과 폰트를 imimms 사이트 톤에 맞춥니다.
