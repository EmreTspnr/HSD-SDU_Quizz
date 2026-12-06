import pytest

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


@pytest.mark.parametrize("unconfigured_key", ["", "   "])
def test_unconfigured_admin_key_fails_closed_with_503(client, monkeypatch, unconfigured_key):
    monkeypatch.setattr(settings, "admin_key", unconfigured_key)

    for headers in (None, {}, {"X-Admin-Key": ""}, {"X-Admin-Key": "herhangi"}):
        verify_res = client.post("/api/v1/admin/verify", headers=headers)
        assert verify_res.status_code == 503

        assert client.get("/api/v1/quizzes", headers=headers).status_code == 503
        assert client.get("/api/v1/quizzes/herhangi", headers=headers).status_code == 503
        assert client.post("/api/v1/quizzes", json=VALID_QUIZ, headers=headers).status_code == 503
        assert (
            client.put("/api/v1/quizzes/herhangi", json=VALID_QUIZ, headers=headers).status_code
            == 503
        )
        assert client.delete("/api/v1/quizzes/herhangi", headers=headers).status_code == 503


def test_all_quiz_endpoints_and_verify_require_admin_key_when_enabled(client, monkeypatch):
    monkeypatch.setattr(settings, "admin_key", "gizli-sifre")
    headers = {"X-Admin-Key": "gizli-sifre"}

    # Başlık yokken hepsi 401 döner
    assert client.post("/api/v1/admin/verify").status_code == 401
    assert client.get("/api/v1/quizzes").status_code == 401
    assert client.get("/api/v1/quizzes/herhangi").status_code == 401
    assert client.post("/api/v1/quizzes", json=VALID_QUIZ).status_code == 401
    assert client.put("/api/v1/quizzes/herhangi", json=VALID_QUIZ).status_code == 401
    assert client.delete("/api/v1/quizzes/herhangi").status_code == 401

    # Geçerli başlıkla verify ve CRUD çalışır
    verify_res = client.post("/api/v1/admin/verify", headers=headers)
    assert verify_res.status_code == 200
    assert verify_res.json() == {"authenticated": True}

    created = client.post("/api/v1/quizzes", json=VALID_QUIZ, headers=headers)
    assert created.status_code == 201
    quiz_id = created.json()["id"]

    assert client.get("/api/v1/quizzes", headers=headers).status_code == 200
    assert client.get(f"/api/v1/quizzes/{quiz_id}", headers=headers).status_code == 200
    assert client.delete(f"/api/v1/quizzes/{quiz_id}", headers=headers).status_code == 204


@pytest.mark.parametrize("bad_header", ["", "   ", "yanlis"])
def test_empty_whitespace_or_wrong_admin_key_is_rejected_with_401(client, monkeypatch, bad_header):
    monkeypatch.setattr(settings, "admin_key", "gizli-sifre")
    headers = {"X-Admin-Key": bad_header}

    assert client.post("/api/v1/admin/verify", headers=headers).status_code == 401
    assert client.get("/api/v1/quizzes", headers=headers).status_code == 401
    assert client.get("/api/v1/quizzes/herhangi", headers=headers).status_code == 401
    assert client.post("/api/v1/quizzes", json=VALID_QUIZ, headers=headers).status_code == 401
    assert (
        client.put("/api/v1/quizzes/herhangi", json=VALID_QUIZ, headers=headers).status_code == 401
    )
    assert client.delete("/api/v1/quizzes/herhangi", headers=headers).status_code == 401


@pytest.mark.parametrize("configured_key", ["", "   ", "gizli-sifre"])
def test_health_endpoint_is_public_regardless_of_admin_key(client, monkeypatch, configured_key):
    monkeypatch.setattr(settings, "admin_key", configured_key)
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}