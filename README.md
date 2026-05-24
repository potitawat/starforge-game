# STARFORGE — Consequence Protocol

เกมวางแผนภารกิจอวกาศสำหรับมือถือ/แท็บเล็ต: เลือก Loadout ด้วยการลากวาง บริหารทรัพยากร รับผลสืบเนื่องจากการตัดสินใจ และค้นพบตอนจบหลายรูปแบบ พร้อมภาพแสง/เสียง/เสียงพูดไทยหรืออังกฤษ

## Run locally

```sh
python3 -m http.server 4173
```

เปิด `http://localhost:4173` เพื่อทดสอบ Web Audio, speech และ offline cache

## Deploy with GitHub Pages

เว็บไซต์เป็น static app จึงใช้ GitHub Pages เป็น hosting server ได้โดยไม่ต้องมี backend หรือค่า server รายเดือน

```sh
brew install gh
gh auth login
git add .
git commit -m "Build STARFORGE game"
gh repo create starforge-game --public --source=. --remote=origin --push
```

จาก GitHub repository ให้เปิด `Settings` → `Pages` → `Source: GitHub Actions`; workflow ใน `.github/workflows/deploy-pages.yml` จะ deploy ทุกครั้งที่ push ไป `main` และให้ลิงก์ `https://<account>.github.io/starforge-game/`

## Design constraints

- ไม่มี external dependency หรือ asset เสียงขนาดใหญ่: เส้นทางและ animation วาดด้วย Canvas ส่วนเหตุการณ์ถูกขับด้วยข้อมูลเงื่อนไขใน JavaScript
- เสียงพูดใช้ `SpeechSynthesis` ของ browser; คุณภาพ/เสียงภาษาไทยขึ้นกับอุปกรณ์
- บันทึกเฉพาะสถานะ session ปัจจุบัน ไม่มีบัญชี ไม่มีการส่งข้อมูลส่วนบุคคล
