"""Entrypoint deliberately reads only process environment, never any .env file."""
import os
import uvicorn
from app import create_app
from config import Settings

if __name__ == '__main__':
    settings = Settings.from_env(os.environ)
    uvicorn.run(create_app(settings), host=settings.host, port=settings.port,
                access_log=False, log_level='warning', proxy_headers=False)
