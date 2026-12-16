# ZYRON Physics AI Lab

O'zbek tilidagi interaktiv fizika o'quv platformasi — **Sardor Berdiyev ("Innova to'plam 2023")** asosida yaratilgan.

## Imkoniyatlar
- **Innova to'plam 2023 mundarijasi:** 15 bo'lim, 145 mavzu va kitob bet raqamlari bilan to'liq qidiruv.
- **Test Mashg'uloti (10 ta savol):** Gemini AI va deterministik fizik dvigatel yordamida 10 ta savoldan iborat adaptiv test, `A–E` variantlar, KaTeX bosqichma-bosqich yechim va yakuniy natija hisoboti.
- **Ochiq Laboratoriya Savollari:** Chap tomonda 60fps HTML5 Canvas fizik simulyatsiya, o'ng tomonda interaktiv parametr slayderlari, formula kartasi va sonli javob tekshirgich.
- **Haqiqiy Nyuton Fizika Dvigateli (`src/engine/physicsEngine.js`):** Qat'iy vaqt qadamli (`dt = 1/120 s`) integratsiya, impuls saqlanishi ($\sum m_i \vec{v}_i = \text{const}$), orbital mexanika ($\vec{a} = -\frac{GM}{r^3}\vec{r}$) va ballistika.
- **Supabase Auth va Global Reyting:** Google OAuth, Email + Parol orqali kirish va real vaqt reyting jadvali (`supabase/schema.sql`).

## Ishga tushirish

1. Frontend va backend paketlarini o'rnating:
   ```bash
   npm install
   cd backend && npm install
   ```
2. Muhit o'zgaruvchilarini sozlang (`.env.example` va `backend/.env.example` asosida `.env` va `backend/.env` yarating).
3. Supabase loyihangizda `supabase/schema.sql` faylini ishga tushiring.
4. Backend va frontendni ishga tushiring:
   ```bash
   # 1-terminal
   cd backend && npm run dev

   # 2-terminal
   npm run dev
   ```
