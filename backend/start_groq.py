import os
from getpass import getpass
from pathlib import Path

import uvicorn
from dotenv import dotenv_values, set_key

if __name__ == "__main__":
    env = Path(__file__).with_name(".env")
    key = os.getenv("GROQ_API_KEY") or dotenv_values(env).get("GROQ_API_KEY")
    if not key:
        key = getpass("Paste your Groq API key (hidden, saved in backend/.env): ").strip()
        if not key.startswith("gsk_"):
            raise SystemExit("Invalid key format")
        set_key(str(env), "GROQ_API_KEY", key)
    os.environ.update(AI_PROVIDER="groq", GROQ_API_KEY=key,
                      CORS_ALLOW_ORIGIN_REGEX=r"^chrome-extension://[a-p]{32}$")
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000)
