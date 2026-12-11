# DesignLab — Kreativ Dizayn Studiyasi

DesignLab — bannerlar, posterlar, ijtimoiy tarmoq postlari va reklama maketlarini yaratish uchun mo‘ljallangan futuristik grafik dizayn studiyasi va interaktiv veb-muharrir.

## Asosiy imkoniyatlar

- **9 ta studiya bo‘limi**: Bosh sahifa, Yangi dizayn yaratish, Tayyor shablonlar, Mening loyihalarim, Ranglar palitrasi, Matn va shriftlar kutubxonasi, Rasm va shakllar, Eksport va yuklab olish, Sozlamalar.
- **Interaktiv dizayn muharriri**:
  - Matn, shakl (to‘rtburchak, doira, kapsula, uchburchak, oltiburchak, yulduz), chiziq (yaxlit, uzuk, ko‘rsatkich) va rasm qatlamlari.
  - Sudrab joylashtirish, 8 nuqtadan o‘lchamni o‘zgartirish, aylantirish, ikki marta bosib matnni joyida tahrirlash.
  - Qatlam tartibi, guruhlash/ajratish, nusxalash, qulflash va yashirish.
  - 50 qadamli **Undo / Redo** (`Ctrl+Z` / `Ctrl+Shift+Z`).
  - Katak (Grid), aqlli tekislash yo‘riqchilari va masshtab (Zoom).
  - Format o‘zgarganda elementlarni mutanosib qayta joylashtirish (`Instagram post`, `Instagram story`, `YouTube thumbnail`, `Veb-banner`, `Reklama posteri`, `Telefon fon rasmi`, `Maxsus o‘lcham`).
- **Eksport va saqlash**:
  - Boshqaruv panellarisiz toza artboardni **PNG (1x, 2x, 3x HD)**, **vektor SVG** va **JSON** formatlarida yuklab olish.
  - IndexedDB orqali avtomatik saqlash va qoralamani tiklash.
- **Server-side AI xizmat qatlami**:
  - `server/aiService.ts` va `/api/ai/*` orqali dizayn g‘oyalari, rang palitralari, reklama matnlari va shablon generatsiyasi (`GEMINI_API_KEY` server muhitida saqlanadi).
- **Xavfsizlik**:
  - Yuklanayotgan rasmlar MIME turi va hajmi (10 MB) tekshiriladi, katta rasmlar xotirani tejash uchun avtomatik kichiklashtiriladi.
  - JSON import qat’iy schema va URL tekshiruvidan o‘tadi (`javascript:` va xavfli `data:image/svg+xml` bloklanadi).

## Ishga tushirish va testlar

```bash
# 1. Paketlarni o‘rnatish
npm install

# 2. Muhit o‘zgaruvchilari (.env)
# GEMINI_API_KEY="sizning_kalitingiz"  (ixtiyoriy, faqat AI xizmati uchun)

# 3. Ishlab chiqish rejimida ishga tushirish (port 3000)
npm run dev

# 4. Avtomatik testlarni ishga tushirish
npm test

# 5. Tur tekshiruvi va production build
npm run lint
npm run build

# 6. Production rejimida ishga tushirish
NODE_ENV=production npm start
```
