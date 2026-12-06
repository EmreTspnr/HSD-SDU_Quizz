VALID_QUIZ = {
    "title": "Test Quiz",
    "description": "Otomatik test",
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


def test_quiz_endpoints_reject_unauthenticated_requests(client):
    assert client.get("/api/v1/quizzes").status_code == 401
    assert client.get("/api/v1/quizzes/herhangi").status_code == 401
    assert client.post("/api/v1/quizzes", json=VALID_QUIZ).status_code == 401
    assert client.put("/api/v1/quizzes/herhangi", json=VALID_QUIZ).status_code == 401
    assert client.delete("/api/v1/quizzes/herhangi").status_code == 401


def test_create_get_and_delete_quiz(client, admin_headers):
    created = client.post("/api/v1/quizzes", json=VALID_QUIZ, headers=admin_headers)
    assert created.status_code == 201
    quiz = created.json()
    assert quiz["questions"][0]["id"] == "q_01"
    assert [option["id"] for option in quiz["questions"][0]["options"]] == ["A", "B"]

    fetched = client.get(f"/api/v1/quizzes/{quiz['id']}", headers=admin_headers)
    assert fetched.status_code == 200
    assert fetched.json()["title"] == "Test Quiz"

    listed = client.get("/api/v1/quizzes", headers=admin_headers)
    assert listed.status_code == 200
    assert any(item["id"] == quiz["id"] for item in listed.json())

    assert client.delete(f"/api/v1/quizzes/{quiz['id']}", headers=admin_headers).status_code == 204
    assert client.get(f"/api/v1/quizzes/{quiz['id']}", headers=admin_headers).status_code == 404


def test_update_quiz(client, admin_headers):
    quiz = client.post("/api/v1/quizzes", json=VALID_QUIZ, headers=admin_headers).json()
    changed = {**VALID_QUIZ, "title": "Yeni Baslik"}

    updated = client.put(f"/api/v1/quizzes/{quiz['id']}", json=changed, headers=admin_headers)
    assert updated.status_code == 200
    assert updated.json()["title"] == "Yeni Baslik"
    assert updated.json()["createdAt"] == quiz["createdAt"]

    assert client.delete(f"/api/v1/quizzes/{quiz['id']}", headers=admin_headers).status_code == 204


def test_unknown_quiz_returns_404(client, admin_headers):
    assert client.get("/api/v1/quizzes/yok", headers=admin_headers).status_code == 404
    assert client.put("/api/v1/quizzes/yok", json=VALID_QUIZ, headers=admin_headers).status_code == 404
    assert client.delete("/api/v1/quizzes/yok", headers=admin_headers).status_code == 404


def test_wrong_correct_option_returns_422(client, admin_headers):
    bad = {**VALID_QUIZ, "questions": [{**VALID_QUIZ["questions"][0], "correctOptionId": "Z"}]}
    assert client.post("/api/v1/quizzes", json=bad, headers=admin_headers).status_code == 422


def test_single_option_returns_422(client, admin_headers):
    bad = {**VALID_QUIZ, "questions": [{**VALID_QUIZ["questions"][0], "options": [{"text": "Tek"}]}]}
    assert client.post("/api/v1/quizzes", json=bad, headers=admin_headers).status_code == 422


def test_empty_title_returns_422(client, admin_headers):
    assert (
        client.post("/api/v1/quizzes", json={**VALID_QUIZ, "title": ""}, headers=admin_headers).status_code
        == 422
    )