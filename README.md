# HSD-SDU Quizz

HSD SDU Teknik Ekibi tarafından geliştirilen gerçek zamanlı (Kahoot tarzı) quiz platformu.

## Teknoloji Yığını

- **Frontend:** React + Vite + TypeScript + Tailwind CSS + Zustand + `socket.io-client`
- **Backend:** Python (FastAPI) + `python-socketio` (tek ASGI sunucusu)

## Ekip & Modüler İş Bölümü (Çakışmasız Yapı)

| Rol | Sorumluluk Alanı | Çalışma Klasörleri |
| :--- | :--- | :--- |
| **FE 1 (Host & Builder)** | Quiz oluşturma/düzenleme, Host lobi, projeksiyon soru ekranı, podyum, REST istemcisi | `frontend/src/features/quiz-builder/`, `frontend/src/features/host-game/`, `frontend/src/services/api/` |
| **FE 2 (Player & Socket)** | PIN/nickname girişi, mobil 4 şıklı ekran, anlık sonuç, Socket.IO & Mock istemci | `frontend/src/features/player-game/`, `frontend/src/services/socket/` |
| **BE 1 (REST & DB)** | FastAPI endpointleri, DB modelleri, Pydantic şemaları, quiz CRUD servisleri | `backend/app/api/`, `backend/app/models/`, `backend/app/schemas/`, `backend/app/services/` |
| **BE 2 (Real-Time Engine)** | Socket.IO eventleri, oda/oyun state makinesi, süre & skor motoru | `backend/app/sockets/`, `backend/app/engine/` |

> **Ortak Sözleşme:** Frontend ve Backend arasındaki tüm REST endpointleri ve Socket.IO eventleri [`docs/contract.md`](docs/contract.md) dosyasında tanımlıdır.

## Hızlı Başlangıç

### 1. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
- Backend sunucusu henüz hazır değilse `frontend/.env` dosyasında `VITE_USE_MOCK=true` bırakarak gerçek zamanlı akışı tarayıcıda tek başınıza test edebilirsiniz.
- Backend hazır olduğunda `VITE_USE_MOCK=false`, `VITE_API_URL` ve `VITE_SOCKET_URL` adreslerini güncelleyin.

### 2. Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:sio_app --reload --host 0.0.0.0 --port 8000
```

## Git Branch Kuralı

- `main`: Stabil demo sürümü
- `dev`: Ekip entegrasyon dalı
- Yeni işler için `dev`'den branch açın: `feat/fe-host-lobby`, `feat/fe-player-screen`, `feat/be-quiz-api`, `feat/be-socket-engine`
- Başkasının `features/` (veya backend modülü) klasörüne dokunmayın; `shared/` ve `docs/contract.md` değişikliklerini ekipte haberleşerek küçük PR'larla birleştirin.
