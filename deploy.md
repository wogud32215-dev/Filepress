# Cloudflare Pages 배포

## 빌드 설정

| 항목 | 값 |
|------|-----|
| Framework preset | None (또는 Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node.js version | 20 이상 권장 |

## 환경 변수

| 이름 | 용도 | Production |
|------|------|------------|
| `VITE_ACCESS_PIN` | 4~6자리 입장 코드 (비우면 잠금 없음) | 예: `1234` |

- **Variables and Secrets**에서 `VITE_ACCESS_PIN`을 Text로 추가합니다.
- 빌드 시점에 번들에 포함됩니다. PIN을 바꾸면 **재배포**가 필요합니다.
- 완전한 보안용이 아니라 지인 공유용 간단 잠금입니다.

## 로컬에서 PIN 테스트

```bash
cp .env.example .env
# .env 에 VITE_ACCESS_PIN=1234 설정
npm run dev
```

## SPA 라우팅

`public/_redirects`가 `dist`에 복사되어 새로고침 시에도 `index.html`로 연결됩니다.

## 배포 전 체크

```bash
npm run fixtures:generate
npm run build
npm run fixtures:verify
```