# File Press 배포 전 검증용 샘플

## 1. 샘플 생성

```bash
npm install
npm run fixtures:generate
```

`test-fixtures/samples/` 아래에 아래 파일이 생성됩니다.

| 파일 | 용도 |
|------|------|
| `01-image-photo.jpg` | 단독 JPEG 압축 |
| `02-image-chart.png` | 단독 PNG 압축 |
| `03-image-icon.webp` | 단독 WebP 압축 |
| `04-document-sample.pdf` | PDF 내부 이미지 1장 |
| `05-office-sample.xlsx` | Excel `xl/media` 이미지 |
| `06-office-sample.docx` | Word `word/media` 이미지 |
| `07-office-sample.pptx` | PowerPoint `ppt/media` 이미지 |
| `08-document-sample.hwpx` | HWPX `BinData` PNG |
| `09-legacy-not-supported.hwp` | **구형 HWP** → 오류 안내 확인 |
| `10-unsupported-sample.txt` | 미지원 형식 → 오류 안내 확인 |

## 2. 수동 검증 (브라우저)

```bash
npm run dev
```

1. [http://localhost:5173](http://localhost:5173) 열기  
2. `samples` 폴더에서 **01~08**을 한 번에 드래그  
3. 프리셋 **최대압축** 선택 → **전체 압축 시작**  
4. 각 카드에서 용량 감소 또는 「이미 최적화됨」 확인  
5. **09.hwp**, **10.txt**는 따로 올려 **오류** 배지·메시지 확인  
6. **ZIP 다운로드**로 받은 파일이 열리는지 확인  

실제 업무 파일(큰 PDF·한글·엑셀)도 마지막에 1~2개씩 넣어 보는 것을 권장합니다.

## 3. 자동 검증 (E2E)

```bash
npm run fixtures:generate
npm run fixtures:verify
```

- `npm run build` 후 프리뷰 서버를 띄우고 Playwright로 압축·오류 케이스를 검사합니다.  
- PDF·대용량은 환경에 따라 **최대 3분** 걸릴 수 있습니다.

## 체크리스트

- [ ] 이미지 3종 용량 감소 또는 이미 최적화
- [ ] PDF 처리 완료 (진행률 100%)
- [ ] XLSX / DOCX / PPTX / HWPX 처리 완료
- [ ] 구형 `.hwp` 안내 문구
- [ ] `.txt` 미지원 안내
- [ ] ZIP 다운로드 정상
- [ ] 개별 다운로드 정상