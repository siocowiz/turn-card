"""Compare v1.29 and newer APK WebView assets using the same isolated Chromium harness."""

from zipfile import ZipFile
from pathlib import Path
import base64, json, mimetypes, statistics, sys
from playwright.sync_api import sync_playwright


def run(browser, file):
    z = ZipFile(file)
    paths = {n[len("assets/") :]: z.read(n) for n in z.namelist() if n.startswith("assets/")}
    if "bundled.turncard" in paths:
        data = json.loads(base64.b64decode(json.loads(paths["bundled.turncard"])["payload"]))

        def replace(item, k):
            if k in item:
                f = "guide-photo/%s/%s.webp" % (data["version"], len(paths))
                paths[f] = base64.b64decode(item[k].split(",")[1])
                item[k] = "/" + f

        for g in data["games"]:
            replace(g, "art")
            for v in g.get("visuals", {}).values():
                for img in v["images"]:
                    replace(img, "src")
        for g in data["collection"]:
            replace(g, "art")
        paths["guides.json"] = json.dumps(data, separators=(",", ":"), ensure_ascii=False).encode()
    origin = "https://turncard.app.invalid/"
    results = []
    for turn in range(6):
        p = browser.new_page(
            viewport={"width": 390, "height": 844},
            is_mobile=True,
            has_touch=True,
            reduced_motion="reduce",
        )
        p.set_default_timeout(10000)
        seen = set()

        def intercept(r):
            f = r.request.url[len(origin) :] or "index.html"
            if f not in paths:
                r.abort()
                return
            seen.add(f)
            r.fulfill(body=paths[f], content_type=mimetypes.guess_type(f)[0])

        p.route("**/*", intercept)
        p.add_init_script(
            """window.TurnCardNative=new Proxy({},{get:()=>()=>false})
        const seed={logs:Array.from({length:1500},(_,i)=>({id:'jaipur',uid:'p'+i,date:'2026-01-10',saved:i+1,people:[{name:'Mia',win:true,score:'2'},{name:'Sam',win:false,score:'1'}]})),covers:{}}
        localStorage.setItem('turn-card-gamenight-2',JSON.stringify(seed))
        window.bytes=0
        const set=Storage.prototype.setItem
        Storage.prototype.setItem=function(k,v){if(this===localStorage)window.bytes+=v.length;return set.call(this,k,v)}
        new MutationObserver((ms,o)=>{if(document.querySelector('#open')&&!document.querySelector('#loading')&&document.querySelector('#title').textContent){window.readyMs=performance.now();o.disconnect()}}).observe(document,{subtree:true,childList:true})
        """
        )
        p.goto(origin, wait_until="domcontentloaded")
        p.wait_for_selector("#loading", state="detached")
        p.wait_for_timeout(170)
        cost = p.evaluate("readyMs")
        code = sum(len(paths[n]) for n in seen if not n.endswith((".webp", ".png")))
        p.click("#find")
        result = p.evaluate(
            """async()=>{let q=document.querySelector('#q'),times=[],created=0
        const watch=new MutationObserver(ms=>{for(let m of ms)created+=m.addedNodes.length})
        watch.observe(document.querySelector('#grid'),{childList:true})
        for(let term of ['w','wa','war','war c','war ch','war chest','war','w','','a','ae','a','']){
            const start=performance.now();q.value=term;q.dispatchEvent(new Event('input'))
            times.push(performance.now()-start)
            await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        }
        return [times.reduce((a,b)=>a+b,0),created]}"""
        )
        p.fill("#q", "jaipur")
        p.click('[data-game="jaipur"]:visible')
        p.wait_for_selector("#tabs button")
        p.wait_for_timeout(250)
        writes = p.evaluate(
            """async()=>{window.bytes=0
        const tabs=document.querySelectorAll('#tabs button')
        for(let i=0;i<10;i++)tabs[i%5].click()
        await new Promise(r=>setTimeout(r,260));return bytes}"""
        )
        results.append([round(cost, 2), code, round(result[0], 2), result[1], writes])
        p.context.close()
    report = dict(
        apk=Path(file).name,
        size_bytes=Path(file).stat().st_size,
        columns=[
            "ready_ms",
            "initial_non_image_bytes",
            "input_handler_ms_13_queries",
            "tiles_attached",
            "storage_chars_10_chapters",
        ],
        median=[statistics.median(seq) for seq in zip(*results[1:])],
        runs=results,
    )
    print(json.dumps(report), flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
        for path in sys.argv[1:]:
            run(b, path)
