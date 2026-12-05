# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Oyuncular:** HSD SDU kulüp etkinliklerine katılan öğrenciler. Salonda oturuyor, kendi telefonlarından `/play` ekranına giriyorlar. Host ekranı projeksiyonda. Ortam kalabalık, hızlı ve gürültülü, ışık genelde loş.
- **Host:** Etkinliği yöneten kulüp üyesi. Odayı açıyor, PIN'i projeksiyonda gösteriyor, soruları ilerletiyor (`/host`).
- **Quiz hazırlayan:** Soruları `/builder` üzerinden yazan kulüp üyesi.

## Product Purpose
Kulüp etkinliklerinde canlı, çok oyunculu bilgi yarışması. Host bir oda açıp PIN gösteriyor, oyuncular PIN ve takma adla katılıyor, sorular herkese aynı anda gidiyor, hızlı ve doğru cevap puan kazandırıyor. Başarı şu demek: salondaki herkes birkaç saniyede katılabiliyor ve oyun sırasında takılmadan cevap verebiliyor.

## Operating Context
- Oyuncu telefonu ve host projeksiyonu aynı anda kullanılıyor. Oyuncu ekranı, salondaki büyük ekranı tamamlıyor.
- Gerçek zamanlı iletişim Socket.IO üzerinden, olay sözleşmesi `docs/contract.md` dosyasında.
- Oyun fazları: LOBBY → QUESTION_ACTIVE → QUESTION_RESULT → LEADERBOARD → GAME_OVER.

## Capabilities and Constraints
- Stack: React + Vite + TypeScript + Tailwind v4 + Zustand. Backend FastAPI + python-socketio.
- PIN 6 haneli ve sadece rakam. Takma ad 2-20 karakter, backend de bu kuralı uyguluyor.
- Lobideki oyuncunun socket bağlantısı koparsa backend onu odadan çıkarıyor. Bu yüzden oyuncu bağlantısı sayfa geçişlerinde korunmalı.

## Brand Commitments
- Mevcut koyu tema (slate zemin) korunuyor. Vurgu rengi HSD logosundaki kırmızı (indigo yerine).
- Logo dosyası daha sonra eklenecek. O zamana kadar logo yerine "HSD" yazısı kullanılıyor.
- Cevap butonlarındaki 4 renk (kırmızı, mavi, sarı, yeşil) aynı kalıyor.

## Evidence on Hand
- HSD logosu henüz repoda yok. Uydurulmamalı.

## Product Principles
- Katılım saniyeler sürmeli: telefonda sayı klavyesi, büyük dokunma alanları, tek sütun.
- Oyuncu her an ne olduğunu ve sırada ne olduğunu bilmeli: bekleme, gönderme ve hata durumları açıkça görünmeli.
- Hata mesajları sorunu ve nasıl düzeltileceğini söylemeli. Backend'in mesajı olduğu gibi gösteriliyor.
