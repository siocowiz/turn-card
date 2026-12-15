"""Exercise every game and chapter via the packaged UI, including failed and late reads."""

from pathlib import Path
from zipfile import ZipFile
import json, mimetypes, sys
from playwright.sync_api import sync_playwright

z = ZipFile(sys.argv[1])
origin = "https://turncard.app.invalid/"
seen = []
errors = []
catalog = json.loads(z.read("assets/guides.json"))
mapping = {row.get("guide"): row["id"] for row in catalog["collection"]}
expected = [(mapping.get(g["id"], g["id"]), g["name"]) for g in catalog["games"]]


def handle(route):
    path = route.request.url.removeprefix(origin) or "index.html"
    seen.append(path)
    if "assets/" + path not in z.namelist():
        errors.append(path)
        route.abort()
        return
    route.fulfill(body=z.read("assets/" + path), content_type=mimetypes.guess_type(path)[0])


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    p = b.new_page(viewport={"width": 320, "height": 640}, is_mobile=True, has_touch=True)
    p.set_default_timeout(7000)
    p.context.route("**/*", handle)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.add_init_script(
        """window.TurnCardNative=new Proxy({},{get:()=>()=>false})
    const fetchAsset=window.fetch
    window.fetch=async(url,opts)=>{
      if(url.endsWith('jaipur.json')&&window.fail)throw Error('synthetic read failure')
      if(url.endsWith('jaipur.json')&&window.paused)await new Promise(r=>window.resumeRead=r)
      return fetchAsset(url,opts)
    }"""
    )
    ev = p.evaluate
    c = p.click
    p.goto(origin)
    p.wait_for_selector("#loading", state="detached")
    assert not any(
        s.startswith("rules/")
        or s in ["fontkit.umd.min.js", "pdf-lib.min.js", "body.ttf", "bold.ttf", "qrcode.js"]
        for s in seen
    )
    c("#find")
    p.fill("#q", "Jaipur")
    ev("window.fail=true")
    c("#grid .tile:visible")
    p.wait_for_selector("#toast:visible")
    assert not p.is_visible("#reader")
    ev("window.fail=false;window.paused=true")
    c("#grid .tile:visible")
    c("#brand")
    ev("window.resumeRead();window.paused=false")
    p.wait_for_timeout(180)
    assert not p.is_visible("#reader")
    c("nav button:nth-child(2)")
    c("#clear")
    c("#clear")
    print("No eager rules or export tools. Failed read and delayed response safely handled.")
    result = ev(
        """async expected=>{
        const $=q=>document.querySelector(q)
        const delay=ms=>new Promise(r=>setTimeout(r,ms))
        const wait=async(fn)=>{for(let i=0;i<300;i++){if(fn())return;await delay(6)}throw Error('Timed out on '+game)}
        const overflow=[],blank=[]
        let chapters=0,game
        for(let [id] of expected){
          game=id
          const tile=$('#grid [data-game="'+id+'"]')
          if(!tile)throw Error('Missing '+id)
          tile.click()
          if($('#panel').open)$('#selectCount button').click()
          await wait(()=>!$('#reader').hidden)
          for(let k=0;k<5;k++){
            $('#tabs').children[k].click()
            const page=$('#page')
            if(!page.querySelector('article,.ruling'))blank.push([id,k])
            if(page.scrollWidth>page.clientWidth+1)overflow.push([id,k])
            chapters++
          }
          $('#exitGuide').click()
          await wait(()=>!history.state?.turnCardGuide)
        }
        return {chapters,overflow,blank}
    }""",
        expected,
    )
    print("Audit", json.dumps(result)[:400])
    assert result["chapters"] == 575 and not result["overflow"] and not result["blank"]
    assert not errors, errors[:10]
    print("PASS")
