"""Puan hesabı. Saf fonksiyon: test etmesi kolay, state'e dokunmaz."""


def calculate_points(
    is_correct: bool,
    response_ms: int,
    duration_ms: int,
    max_points: int,
    streak: int,
) -> int:
    """
    Yanlış/boş cevap: 0.
    Doğru cevap: anında verirsen max_points, son saniyede verirsen yarısı.
    Üst üste doğru (streak) başına +50 bonus, en fazla 5 seri.
    `streak` = bu soruya gelmeden önceki seri.
    """
    if not is_correct:
        return 0
    ratio = min(max(response_ms / duration_ms, 0), 1)
    base = round(max_points * (1 - ratio / 2))
    bonus = min(streak, 5) * 50
    return base + bonus