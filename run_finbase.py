import sys
import time
import webbrowser

from pathlib import Path
from threading import Thread
from urllib.request import urlopen

import uvicorn
from fastapi.staticfiles import StaticFiles


ROOT = Path(__file__).resolve().parent

DIST = ROOT / "frontend" / "dist"

URL = "http://127.0.0.1:8000/"


if not (DIST / "index.html").is_file():
    sys.exit(
        f"Missing frontend file: {DIST / 'index.html'}"
    )


sys.path.insert(
    0,
    str(ROOT / "backend" / "app" / "services")
)

from api import app


app.mount(
    "/",
    StaticFiles(directory=DIST, html=True),
    name="website"
)


def open_browser():

    for _ in range(60):

        try:

            with urlopen(URL, timeout=1) as response:

                if response.status == 200:
                    webbrowser.open_new_tab(URL)
                    return

        except OSError:
            pass

        time.sleep(0.25)


if __name__ == "__main__":

    print("Keep this terminal open.")
    print("FinBase will start at", URL)

    Thread(
        target=open_browser,
        daemon=True
    ).start()

    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8000
    )