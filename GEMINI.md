# LOYIHA QOIDALARI VA CHEKLOVLAR (STRICT RULES)

Sen faqat Frontend (`React / Vite`) qismi ustida ishlovchi AI agentsan. Har bir vazifani bajarishda quyidagi qat'iy qoidalarga 100% amal qilishing shart:

## 1. Backendga tegish qat'iyan man etiladi!
- Backend (`Django / DRF`) fayllarini (`*.py`, `models.py`, `views.py`, `serializers.py`, `settings.py`, `urls.py`) umuman o'zgartirma va ularga tegma!
- Barcha o'zgarishlarni faqat Frontend kodlari ichida bajar. Agar Backendda biror narsa yetishmayotgan bo'lsa, o'zboshimchalik bilan Backendni o'zgartirmasdan, menga xabar ber.

## 2. `.env` va maxfiy fayllarni o'qima!
- `.env`, `.env.local`, `.env.production` yoki boshqa konfiguratsiya/parol fayllarini hech qachon o'qima (`read_file` qilma), tahrirlama va terminal orqali (`cat`, `grep`) tekshirma!

## 3. `localStorage` dan foydalanish taqiqlanadi!
- `localStorage` da FAQAT avtorizatsiya tokenlari (`access_token`, `refresh_token`) saqlanishi mumkin.
- Boshqa BARCHA biznes ma'lumotlarni (foydalanuvchilar, oqimlar, ko'rishlar soni, buyurtmalar, balanslar, mahsulotlar, kategoriyalar, to'lov so'rovlari) `localStorage` yoki `sessionStorage` da SAQLAMA!
- Hech qachon `catch` blokida `localStorage` ga fallback qilma va soxta (mock/hardcoded) ma'lumot qaytarma. Barcha ma'lumotlar 100% Backend API dan (`PostgreSQL`) o'qilsin va yozilsin.

## 4. Xatoliklarni (Errors) aniq ko'rsatish
- Backend API dan `400`, `401`, `403`, `404` yoki `500` xatolik qaytganda, xatoni yashirma.
- Backend qaytargan aniq xatolik xabarini (`err.response?.data?.detail` yoki `err.response?.data` ichidagi field xatolarini, masalan `card_number[0]`) foydalanuvchiga ekranda aniq ko'rsat.
