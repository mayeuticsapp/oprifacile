import os
import pytest
import requests
from dotenv import load_dotenv
from pathlib import Path

# Load frontend .env so that EXPO_PUBLIC_BACKEND_URL is available
load_dotenv(Path(__file__).resolve().parents[2] / "frontend" / ".env")


@pytest.fixture(scope="session")
def base_url() -> str:
    url = os.environ.get("EXPO_PUBLIC_BACKEND_URL")
    if not url:
        pytest.skip("EXPO_PUBLIC_BACKEND_URL not set")
    return url.rstrip("/")


@pytest.fixture(scope="session")
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s
