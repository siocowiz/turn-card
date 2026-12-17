"""Create a fresh APK asset tree. Source directories are never generated into."""

import sys
from pathlib import Path
from shutil import copytree, copyfile

from content.compile_guides import compile_guides

WEB = Path("web")
MODULES = [
    "base",
    "wording",
    "load",
    "reader",
    "init",
    "storage",
    "wizhub",
    "shelf",
    "carousel",
    "preferences",
    "views",
    "history",
    "data",
    "share",
    "native",
    "migrate",
    "start",
    "import",
]


def assemble(out):
    copytree("assets", out)
    compile_guides(out)
    for name in ("plays.js", "my-games.js", "pdf.js", "export-worker.js"):
        copyfile(WEB / name, out / name)
    pieces = ["(async function(){\n'use strict';"]
    for name in MODULES:
        pieces.append(
            "const games = await fetchGames()"
            if name == "init"
            else (WEB / (name + ".js")).read_text()
        )
    pieces.append(
        """
    document.getElementById('loading').remove()
    })().catch(error=>{
      console.error(error)
      const overlay=document.getElementById('loading')
      overlay.innerHTML='<div><h2>Couldn’t open the library</h2><p>Update Android System WebView, then try again.</p><button class="primary">Retry</button></div>'
      overlay.querySelector('button').onclick=()=>location.reload()
    })
    """
    )
    (out / "app.js").write_text("\n;\n".join(pieces))


if __name__ == "__main__":
    assemble(Path(sys.argv[1]))
