import os

# Testler gerçek veritabanına dokunmasın: app içe aktarılmadan ÖNCE ayarla
os.environ["MONGODB_DB"] = "hsd_quizz_test"
os.environ["ADMIN_KEY"] = "test-admin-key"
import pytest
from fastapi.testclient import TestClient

from app.main import fastapi_app


@pytest.fixture(scope="session")
def client():
    with TestClient(fastapi_app) as test_client:
        yield test_client


@pytest.fixture(scope="session")
def admin_headers():
    return {"X-Admin-Key": os.environ["ADMIN_KEY"]}