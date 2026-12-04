"""Geçici sahte quiz verisi. BE 1'in gerçek quiz servisi hazır olunca değiştirilecek."""

_QUIZZES = {
    "quiz_01": {
        "id": "quiz_01",
        "title": "HSD SDU Web & Cloud Quiz",
        "description": "Test quizi",
        "questions": [
            {
                "id": "q_01",
                "text": "FastAPI hangi programlama dili ile yazılır?",
                "durationSec": 20,
                "points": 1000,
                "options": [
                    {"id": "A", "text": "Python"},
                    {"id": "B", "text": "Go"},
                    {"id": "C", "text": "Rust"},
                    {"id": "D", "text": "Java"},
                ],
                "correctOptionId": "A",
            },
            {
                "id": "q_02",
                "text": "HTTP'de başarılı yanıt kodu hangisidir?",
                "durationSec": 15,
                "points": 1000,
                "options": [
                    {"id": "A", "text": "404"},
                    {"id": "B", "text": "200"},
                    {"id": "C", "text": "500"},
                    {"id": "D", "text": "301"},
                ],
                "correctOptionId": "B",
            },
            {
                "id": "q_03",
                "text": "Git'te yeni dal açma komutu hangisidir?",
                "durationSec": 20,
                "points": 1000,
                "options": [
                    {"id": "A", "text": "git push"},
                    {"id": "B", "text": "git clone"},
                    {"id": "C", "text": "git checkout -b"},
                    {"id": "D", "text": "git add"},
                ],
                "correctOptionId": "C",
            },
        ],
    }
}


def get_quiz(quiz_id: str) -> dict | None:
    return _QUIZZES.get(quiz_id)