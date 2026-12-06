from app.core.config import settings

VALID_QUIZ = {
    "title": "Admin Test",
    "description": "",
    "questions": [
        {
            "text": "2 + 2 kaçtır?",
            "durationSec": 10,
            "points": 500,
            "options": [{"text": "3"}, {"text": "4"}],
            "correctOptionId": "B",
        }
    ],
}


def test_all_quiz_endpoints_require_admin_key_when_enabled(client, monkeypatch):
    monkeypatch.setattr(settings, "admin_key", "gizli-sifre")
    headers = {"X-Admin-Key": "gizli-sifre"}

    # Başlık yokken hepsi 401 döner
    assert client.get("/api/v1/quizzes").status_code == 401
    assert client.get("/api/v1/quizzes/herhangi").status_code == 401
    assert client.post("/api/v1/quizzes", json=VALID_QUIZ).status_code == 401
    assert client.put("/api/v1/quizzes/herhangi", json=VALID_QUIZ).status_code == 401
    assert client.delete("/api/v1/quizzes/herhangi").status_code == 401

    # Başlıkla hepsi çalışır
    created = client.post("/api/v1/quizzes", json=VALID_QUIZ, headers=headers)
    assert created.status_code == 201
    quiz_id = created.json()["id"]

    assert client.get("/api/v1/quizzes", headers=headers).status_code == 200
    assert client.get(f"/api/v1/quizzes/{quiz_id}", headers=headers).status_code == 200
    assert client.delete(f"/api/v1/quizzes/{quiz_id}", headers=headers).status_code == 204


def test_wrong_admin_key_is_rejected(client, monkeypatch):
    monkeypatch.setattr(settings, "admin_key", "gizli-sifre")
    response = client.get("/api/v1/quizzes", headers={"X-Admin-Key": "yanlis"})
    assert response.status_code == 401