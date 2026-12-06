# HSD-SDU Quizz — REST API & Socket.IO Ortak Sözleşmesi

Bu doküman **Frontend** ve **Backend** ekiplerinin birbirini beklemeden paralel geliştirebilmesi için tek doğruluk kaynağıdır (Single Source of Truth).  
Alan adı veya event ismi değişikliği gerektiğinde önce bu dosya güncellenir ve ekibe haber verilir.

---

## 1. Bağlantı Bilgileri

- **Base URL (Lokal):** `http://localhost:8000`
- **REST Prefix:** `/api/v1`
- **Socket.IO Path:** `/socket.io` (varsayılan)
- **Naming Kuralı:** JSON alan adları her yerde **`camelCase`** kullanılır *(FastAPI tarafında Pydantic `alias_generator` veya doğrudan camelCase alanlar ile)*.

---

## 2. Veri Modelleri

### Quiz
```json
{
  "id": "quiz_01",
  "title": "HSD SDU Web & Cloud Quiz",
  "description": "Temel web ve bulut soruları",
  "createdAt": "2026-12-04T18:00:00Z",
  "questions": [
    {
      "id": "q_01",
      "text": "FastAPI hangi programlama dili ile yazılır?",
      "durationSec": 20,
      "points": 1000,
      "options": [
        { "id": "A", "text": "Python" },
        { "id": "B", "text": "Go" },
        { "id": "C", "text": "Rust" },
        { "id": "D", "text": "Java" }
      ],
      "correctOptionId": "A"
    }
  ]
}
```
> **Önemli:** `correctOptionId` alanı yalnızca **Quiz Builder (REST)** ve **soru bitimindeki sonuç eventinde** döner. Aktif soru yayınlanırken (`game:question_started`) oyuncuya **asla** gönderilmez.

### Player & LeaderboardEntry
```json
{
  "id": "player_a1b2c3d4",
  "nickname": "Selim",
  "score": 1850,
  "streak": 2
}
```

---

## 3. REST API Endpointleri (FastAPI — BE 1 & FE 1)

| Metot | Endpoint | Açıklama |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Sunucu sağlık kontrolü → `{ "status": "ok" }` |
| `POST` | `/api/v1/admin/verify` | Yönetici şifresini (`X-Admin-Key`) doğrular → `{ "authenticated": true }` |
| `GET` | `/api/v1/quizzes` | Tüm quizlerin özet listesi (`id`, `title`, `description`, `questionCount`) |
| `GET` | `/api/v1/quizzes/{quizId}` | Tek bir quizin tüm soruları ile detayı |
| `POST` | `/api/v1/quizzes` | Yeni quiz oluşturur |
| `PUT` | `/api/v1/quizzes/{quizId}` | Mevcut quizi günceller |
| `DELETE` | `/api/v1/quizzes/{quizId}` | Quizi siler |

---
> **Yönetici şifresi (Fail-Closed):** `POST /api/v1/admin/verify` ve tüm `/api/v1/quizzes...` uçları (GET, POST, PUT, DELETE) `X-Admin-Key` başlığı ister.
> Sunucuda `ADMIN_KEY` tanımlı değilse veya boşsa (`""` / yalnızca boşluk) koruma kapalı kalmaz — tüm yönetici uçları `503 Service Unavailable` ve `{ "detail": "Admin key is not configured on the server" }` döner (lokal/demo ortamlarda `backend/.env` içinde boş olmayan bir `ADMIN_KEY` tanımlanmalıdır).
> `X-Admin-Key` başlığı yoksa, boşsa ya da yanlışsa `401 Unauthorized` ve `{ "detail": "Invalid or missing admin key" }` döner.
> `GET /api/v1/health` herkese açıktır. Socket event'leri etkilenmez. Kullanıcı adı yoktur, sadece şifre vardır.

## 4. Oyun Fazları (State Machine)

```text
LOBBY ──► QUESTION_ACTIVE ──► QUESTION_RESULT ──► LEADERBOARD ──► (sonraki soru)
                                                              └──► GAME_OVER
```

- `LOBBY`: Host odayı açtı, oyuncular PIN ile katılıyor.
- `QUESTION_ACTIVE`: Soru ekranda, geri sayım işliyor, oyuncular cevap gönderiyor.
- `QUESTION_RESULT`: Süre doldu (veya herkes cevapladı); doğru cevap ve şık dağılımı gösteriliyor.
- `LEADERBOARD`: Backend'de ayrı bir faz olarak yayınlanmaz. Güncel sıralama, `QUESTION_RESULT` ile birlikte `game:question_ended` içindeki `leaderboard` alanıyla gelir; ayrı bir sıralama ekranı gösterilecekse frontend sonuç ekranından sonra kendisi geçirir.
- `GAME_OVER`: Tüm sorular bitti, final podyumu gösteriliyor.

---

## 5. Socket.IO Event Sözleşmesi (BE 2 & FE 2)

### 5.1 Client → Server (Frontend'in Gönderdiği Eventler)

| Event Adı | Kim Gönderir | Payload | Açıklama |
| :--- | :--- | :--- | :--- |
| `host:create_room` | Host | `{ "quizId": "quiz_01" }` | Yeni oyun odası açar; sunucu `room:created` döner |
| `host:start_game` | Host | `{ "pin": "482910" }` | Lobiden ilk soruya geçişi başlatır |
| `host:next_question` | Host | `{ "pin": "482910" }` | Sonraki soruya geçer veya soru kalmadıysa oyunu bitirir |
| `host:end_question` | Host | `{ "pin": "482910" }` | (Opsiyonel) Süre bitmeden soruyu erken sonlandırır |
| `player:join_room` | Player | `{ "pin": "482910", "nickname": "Selim" }` | Oyuncu odaya katılır; sunucu `player:joined` ve odaya `room:players_updated` döner |
| `player:submit_answer` | Player | `{ "pin": "482910", "questionIndex": 0, "optionId": "A" }` | Oyuncu seçtiği şıkkı gönderir; cevap süresi backend'de hesaplanır |
| `player:rejoin_room` | Player | `{ "pin": "482910", "reconnectToken": "..." }` | Bağlantısı kopan / sayfayı yenileyen oyuncu aynı oyuncu olarak geri döner; sunucu `player:rejoined` döner |
| `host:rejoin_room` | Host | `{ "pin": "482910", "hostToken": "..." }` | Bağlantısı kopan / sayfayı yenileyen host aynı odaya geri döner; sunucu `host:rejoined` döner |

### 5.2 Server → Client (Backend'in Yayınladığı Eventler)

| Event Adı | Hedef | Payload |
| :--- | :--- | :--- |
| `room:created` | Host | `{ "pin": "482910", "quizId": "quiz_01", "quizTitle": "...", "totalQuestions": 10, "hostToken": "..." }` |
| `player:joined` | Player | `{ "pin": "482910", "playerId": "player_a1b2c3d4", "nickname": "Selim", "quizTitle": "...", "reconnectToken": "..." }` |
| `room:players_updated` | Tüm Oda | `{ "pin": "482910", "players": [{ "id": "player_a1b2c3d4", "nickname": "Selim", "score": 0, "streak": 0 }] }` |
| `game:question_started` | Tüm Oda | `{ "questionIndex": 0, "totalQuestions": 10, "text": "...", "options": [{ "id": "A", "text": "..." }], "durationSec": 20, "startedAt": 1764860000000 }` |
| `game:answer_received` | Host | `{ "answeredCount": 14, "totalPlayers": 25 }` |
| `player:answer_ack` | Player | `{ "questionIndex": 0, "optionId": "A" }` *(Cevabın alındığını doğrular, doğru/yanlış bilgisini soru bitince verir)* |
| `game:question_ended` | Tüm Oda | `{ "questionIndex": 0, "correctOptionId": "A", "optionCounts": { "A": 12, "B": 4, "C": 2, "D": 1 }, "leaderboard": [...] }` |
| `player:question_result` | Player | `{ "isCorrect": true, "earnedPoints": 890, "totalScore": 1850, "rank": 2, "streak": 2 }` |
| `game:finished` | Tüm Oda | `{ "podium": [...], "leaderboard": [...] }` |
| `room:error` | İstemci | `{ "code": "ROOM_NOT_FOUND", "message": "Bu PIN ile aktif oda bulunamadı." }` |
| `player:rejoined` | Player | Aşağıdaki "Durum özeti" |
| `host:rejoined` | Host | Aşağıdaki "Host durum özeti" |
| `room:closed` | Tüm Oda | `{ "pin": "482910", "reason": "HOST_LEFT" }` (`reason`: `HOST_LEFT` host 120 sn dönmedi, `INACTIVE` oda 2 saat hareketsiz kaldı) |
| `room:host_status` | Tüm Oda | `{ "pin": "482910", "connected": false }` (host koptuğunda `false`, geri döndüğünde `true`) |

### Durum özeti (`player:rejoined`)
Her fazda gelen alanlar:

| Alan | Açıklama |
| :--- | :--- |
| `pin`, `playerId`, `nickname`, `quizTitle` | Oyuncu ve oda bilgisi |
| `phase` | `LOBBY` \| `QUESTION_ACTIVE` \| `QUESTION_RESULT` \| `GAME_OVER` |
| `score`, `streak` | Oyuncunun güncel puanı ve serisi |
| `rank` | Sıralaması (`LOBBY` fazında `null`) |
| `hostConnected` | Host bağlı mı (`false` ise "host bağlantısı koptu" uyarısı gösterilebilir) |
| `serverTime` | Sunucu saati (ms) |

Faza göre ek alanlar:

| Faz | Ek alanlar |
| :--- | :--- |
| `LOBBY` | `players`: lobideki oyuncu listesi |
| `QUESTION_ACTIVE` | `question` (`game:question_started` payload'ı + `remainingMs`), `hasAnswered`, `answeredOptionId` |
| `QUESTION_RESULT` | `question` (soru metni ve şıklar, `remainingMs` **yok**), `hasAnswered`, `answeredOptionId`, `questionEnded` (`game:question_ended` payload'ı), `myResult` (`player:question_result` payload'ı: `isCorrect`, `earnedPoints`, `totalScore`, `rank`, `streak`) |
| `GAME_OVER` | `finished` (`game:finished` payload'ı) |

Örnek (`QUESTION_RESULT`):
```json
{
  "pin": "482910", "playerId": "player_a1b2c3d4", "nickname": "Selim", "quizTitle": "...",
  "phase": "QUESTION_RESULT",
  "score": 1850, "streak": 0, "rank": 2, "hostConnected": true, "serverTime": 1764860000000,
  "question": { "questionIndex": 0, "totalQuestions": 10, "text": "...", "options": [{ "id": "A", "text": "..." }], "durationSec": 20, "startedAt": 1764860000000 },
  "hasAnswered": true, "answeredOptionId": "B",
  "questionEnded": { "questionIndex": 0, "correctOptionId": "A", "optionCounts": { "A": 12, "B": 4 }, "leaderboard": [] },
  "myResult": { "isCorrect": false, "earnedPoints": 0, "totalScore": 1850, "rank": 2, "streak": 0 }
}
```

- Geri sayım için `question.remainingMs` kullanılır (sadece `QUESTION_ACTIVE`).
- `hasAnswered: false` ise `answeredOptionId` `null` olur. `QUESTION_RESULT`'ta oyuncu hiç cevap vermediyse `hasAnswered: false`, `myResult.isCorrect: false` ve `myResult.earnedPoints: 0` gelir.
- `playerId` socket id değil, oyuncuya özel kalıcı kimliktir.

### Host durum özeti (`host:rejoined`)
Her fazda gelen alanlar: `pin`, `quizId`, `quizTitle`, `totalQuestions`, `phase`, `players` (oyuncu listesi), `serverTime`.

Faza göre ek alanlar:

| Faz | Ek alanlar |
| :--- | :--- |
| `LOBBY` | (yok, `players` yeterli) |
| `QUESTION_ACTIVE` | `question` (`game:question_started` payload'ı + `remainingMs`), `answeredCount`, `totalPlayers` |
| `QUESTION_RESULT` | `question` (soru metni ve şıklar, `remainingMs` **yok**), `questionEnded` (`game:question_ended` payload'ı) |
| `GAME_OVER` | `finished` (`game:finished` payload'ı) |

- Host kopunca oyun durmaz, süre sunucuda işlemeye devam eder. Host 120 sn dönmezse oda kapanır (`room:closed`, `reason: "HOST_LEFT"`).
- Host geri dönünce oyunculara `room:host_status` `{ "pin": "...", "connected": true }` gider.

### Hata Kodları (`room:error`)
- `INVALID_NICKNAME`: Takma ad 2-20 karakter olmalı.
- `QUIZ_NOT_FOUND`: Verilen quizId ile quiz bulunamadı.
- `ROOM_NOT_FOUND`: Girilen PIN geçersiz veya oyun kapanmış.
- `GAME_ALREADY_STARTED`: Oyun başladıktan sonra katılım kapalı.
- `NICKNAME_TAKEN`: Bu odada aynı takma ad kullanılıyor.
- `INVALID_ANSWER`: Süre doldu veya oyuncu bu soruyu zaten yanıtladı.
- `UNAUTHORIZED_HOST`: Sadece odayı açan Host bu aksiyonu çalıştırabilir.
- `SERVER_ERROR`: Sunucuda beklenmeyen bir hata oluştu (örn. veritabanına ulaşılamadı).
- `INVALID_TOKEN`: `reconnectToken` geçersiz ya da oyuncu odadan düşmüş (lobide 20 sn içinde dönmedi); oyuncu yeniden katılmalı.
