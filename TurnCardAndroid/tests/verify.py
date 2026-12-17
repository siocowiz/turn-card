from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import mimetypes, base64, json, sys, fitz, re
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import hashes, serialization

z = ZipFile(sys.argv[1])
assert z.testzip() is None


def asset(name):
    return z.read("assets/" + name)


# The in-app mark uses both paths from the Android launcher in both themes.
from xml.etree import ElementTree
for path in ElementTree.parse(Path(__file__).resolve().parents[1] / "res/drawable/launcher_cards.xml").iter("path"):
    assert path.get("{http://schemas.android.com/apk/res/android}pathData").encode() in asset("index.html")

# Regenerate signed source data and compare every compiled rule and media asset.
import tempfile
from shutil import copytree

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from content.compile_guides import compile_guides

with tempfile.TemporaryDirectory() as folder:
    out = Path(folder) / "assets"
    copytree("assets", out)
    compile_guides(out)
    for path in out.rglob("*"):
        if path.is_file():
            assert asset(path.relative_to(out).as_posix()) == path.read_bytes(), path
catalog = json.loads(asset("guides.json"))
assert len(catalog["games"]) == 115 and len(catalog["collection"]) == 121
domain = "https://turncard.app.invalid"
errors = []


def handle(route):
    url = route.request.url
    if not url.startswith(domain + "/"):
        errors.append("External " + url[:60])
        route.abort()
        return
    path = url[len(domain) :] if url != domain + "/" else "/index.html"
    try:
        body = asset(path[1:])
        route.fulfill(
            body=body,
            content_type=mimetypes.guess_type(path)[0],
            headers={
                "Content-Security-Policy": "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; connect-src 'self'; form-action 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; frame-ancestors 'none'",
                "X-Content-Type-Options": "nosniff",
            },
        )
    except Exception as e:
        errors.append(str(e)[:120])
        route.abort()


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    p = b.new_page(
        viewport={"width": 412, "height": 892},
        device_scale_factor=2,
        is_mobile=True,
        has_touch=True,
    )
    p.on("pageerror", lambda e: (errors.append(str(e)), print(str(e)[:180], e.stack[:200])))
    p.on("console", lambda m: print("error", m.text[:240]) if m.type == "error" else None)
    p.add_init_script(
        """window.calls={};window.TurnCardNative=new Proxy({},{get:(obj,prop)=>(...args)=>{window.calls[prop]=args;return false}})"""
    )
    p.context.route("**/*", handle)
    p.set_default_timeout(7500)
    c = p.click
    ev = p.evaluate
    w = p.wait_for_timeout

    def shot(n):
        w(260)
        p.screenshot(path="build/" + n + ".png")

    p.goto(domain + "/")
    p.wait_for_selector("#loading", state="detached")
    ev("document.fonts.ready")
    shot("Home")
    c("nav button:nth-child(2)")
    print("library", p.inner_text("#count"))
    shot("Library")
    assert "121" in p.inner_text("#count")
    c("#find")
    p.fill("#q", "War Chest")
    c("#grid .tile:visible")
    c("#selectCount button:last-child")
    c("#tabs button:nth-child(2)")
    assert "two teams" in p.inner_text("#page")
    shot("Setup")
    c("#moreGuide")
    shot("Options")
    c("#choices button:first-child")
    shot("Share")
    c("#sendLink")
    print(ev("calls.share"))
    assert ev("calls.share[0].endsWith('#aid/war-chest/4/1') && !calls.share[1]")
    c("#copyLink")
    assert ev("calls.share[1]")
    c("#makePDF")
    for _ in range(80):
        if ev("!!calls.saveFile"):
            break
        w(100)
    pdf = fitz.open(stream=base64.b64decode(ev("calls.saveFile[0]")), filetype="pdf")
    assert "two teams" in pdf[0].get_text()
    print("PDF", len(pdf), ev("calls.saveFile[1]"))
    c("#makeAid")
    w(300)
    aid = base64.b64decode(ev("calls.saveFile[0]")).decode()
    assert json.loads(aid)["n"] == 4
    assert ev("TurnCardBack()")
    c("#moreGuide")
    p.get_by_text("Log play", exact=True).first.click()
    for i, name in enumerate(["Mia", "Sam", "Gio", "Kai"], 1):
        p.fill('[aria-label="Player ' + str(i) + '"]', name)
    c("#logForm [type=submit]")
    assert ev("TurnCardBack()")
    w(320)
    c("nav button:last-child")
    shot("History")
    c("#prefs")
    p.get_by_text("WizHub · Favorites and bookmarks", exact=True).click()
    cloud = json.loads(ev("calls.wizHub[0]"))
    assert set(cloud) == {"format", "pins", "bookmarks"}
    assert "Mia" not in json.dumps(cloud) and cloud["bookmarks"]
    c("#export")
    backup = json.loads(ev("calls.saveBackup[0]"))
    assert len(backup["plays"]) == 1
    backup.pop("night")
    ev("localStorage.clear()")
    p.reload()
    p.wait_for_selector("#loading", state="detached")
    for i in range(2):
        c("#prefs")
        c("#restore")
        ev("s=>TurnCardRestoreBackup(s)", json.dumps(backup))
        w(190)
        assert "updated" in p.inner_text("#panel")
        c("#closePanel")
    c("nav button:last-child")
    assert p.locator("#events .event").count() == 1
    c("nav button:nth-child(2)")
    c("#add")
    c("#importAid")
    c("#loadFile")
    ev("s=>TurnCardRestoreBackup(s)", aid)
    c("#addAid")
    p.wait_for_selector("#reader:visible")
    assert "two teams" in p.inner_text("#page")
    c("#moreGuide")
    p.get_by_text("Log play", exact=True).first.click()
    assert p.input_value('[aria-label="Player 1"]') == "Mia"
    c("#closePanel")
    c("#exitGuide")
    w(240)
    c("#add")
    c("#createNew")
    p.fill("#newTitle", "Test game")
    c("#gameForm details:first-of-type summary")
    p.fill("[name=turn]", "Pick: Take one card.")
    c("#gameForm [type=submit]")
    w(180)
    assert p.locator("#grid .tile:visible").count() == 1
    for width, height in [(320, 610), (800, 1120)]:
        p.set_viewport_size(dict(width=width, height=height))
        c("#brand")
        w(260)
        assert ev("document.body.scrollWidth<=innerWidth")
        shot("Home" + str(width))
        c("#prefs")
        c("#mode button:nth-child(2)")
        c("#closePanel")
        shot("Light" + str(width))
    # Simulate a first launch on top of local data written by 1.28.
    p.set_viewport_size(dict(width=412, height=892))
    ev(
        """backup=>{localStorage.clear();sessionStorage.clear()
 localStorage.setItem('turncard.plays.v1',JSON.stringify(backup.plays))
 localStorage.setItem('turncard.players.v1',JSON.stringify(['Mia','Gio','Tess']))
 localStorage.setItem('turncard.my-games.v1',JSON.stringify([{id:'my-cascade',name:'Cascade',min:2,max:4,turn:'Draw a card.'}]))
 localStorage.setItem('turncard.last-guide.v1','war-chest')
 localStorage.setItem('turncard.table-size.v1.war-chest','4')
 }""",
        backup,
    )
    p.reload()
    p.wait_for_selector("#loading", state="detached")
    assert p.inner_text("#title") == "War Chest"
    c("#open")
    p.wait_for_selector("#reader:visible")
    assert "4 players" in p.inner_text("#gameHeading")
    c("#exitGuide")
    w(250)
    c("nav button:last-child")
    assert p.locator("#events .event").count() == 1
    c("#newPlay")
    p.fill("#findPlay", "Cascade")
    c("#logTitles button")
    assert p.locator("#savedPlayers button").count() == 5
    c("#savedPlayers button")
    c("#savedPlayers button")
    shot("Saved-players")
    assert p.input_value('[aria-label="Player 1"]') == "Mia"
    assert p.input_value('[aria-label="Player 2"]') == "Sam"
    c("#logForm [type=submit]")
    c("#toast button")
    assert p.locator("#events .event").count() == 1
    print("v1.28 sample migration, saved player controls and Undo passed")
    # Upgrade v1.29 data, including a cover, and exercise a real touch drag.
    key = "turn-card-gamenight-2"
    state = ev("key=>JSON.parse(localStorage.getItem(key))", key)
    photo = "data:image/webp;base64," + base64.b64encode(asset("covers/jaipur.webp")).decode()
    state.update(
        pins=["jaipur"],
        notes={"jaipur": "Private reminder"},
        covers={"jaipur": photo},
        center="sky-team",
    )
    ev(
        "arg=>{localStorage.clear();sessionStorage.clear();localStorage.setItem(arg.key,JSON.stringify(arg.state))}",
        dict(key=key, state=state),
    )
    p.reload()
    p.wait_for_selector("#loading", state="detached")
    assert p.inner_text("#title") == "Sky Team"
    cdp = p.context.new_cdp_session(p)

    def gesture(kind, x=None):
        cdp.send(
            "Input.dispatchTouchEvent",
            dict(type="touch" + kind, touchPoints=[] if x is None else [dict(x=x, y=255)]),
        )

    gesture("Start", 300)
    for x in [268, 212, 175, 136, 105]:
        gesture("Move", x)
        w(52)
    gesture("End")
    w(450)
    assert p.inner_text("#title") != "Sky Team"
    c("#find")
    p.fill("#q", "Jaipur")
    c("#grid .tile:visible")
    p.wait_for_selector("#reader:visible")
    assert "Private reminder" in p.locator("#personal").text_content()
    c("#tabs button:nth-child(3)")
    c("#exitGuide")
    w(320)
    c("#grid .tile:visible")
    p.wait_for_selector("#reader:visible")
    assert p.inner_text("#page h1") == "Your turn"
    c("#moreGuide")
    c("#choices button:first-child")
    c("#makeAid")
    w(220)
    assert "Private reminder" not in base64.b64decode(ev("calls.saveFile[0]")).decode()
    c("#closePanel")
    c("#exitGuide")
    w(240)
    c("#prefs")
    c("#export")
    exported = json.loads(ev("calls.saveBackup[0]"))
    assert exported["covers"]["jaipur"] == photo and exported["night"]["pins"] == ["jaipur"]
    assert len(exported["plays"]) == 1 and len(exported["games"]) == 1
    print("v1.29 data retention, swipe, resume, custom photo, export privacy passed")
    # Quota failure must not leave a newly added game in memory.
    ev(
        """()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){
  if(k==='turn-card-gamenight-2')throw new DOMException('full','QuotaExceededError')
  return set.call(this,k,v)}}"""
    )
    c("#add")
    c("#createNew")
    p.fill("#newTitle", "Quota test")
    c("#gameForm [type=submit]")
    assert "Could not save" in p.inner_text("#gameForm .warning")
    c("#closePanel")
    p.fill("#q", "Quota test")
    assert not p.locator("#grid .tile:visible").count()
    print("Storage quota rollback passed")
    print("Errors", errors[:4])
    assert not errors
    print("PASS")
