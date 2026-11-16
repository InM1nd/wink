"""Optional browser smoke test (Python Playwright + Chrome), no Supabase needed.
Two phone-sized pages in separate browser contexts; the Realtime channel is replaced by a
relay through this script (window.__CG_TEST_BUS__), the app code is otherwise the production build.
Run: npm run build && (npx vite preview --port 4173 &) && python3 scripts/ui-smoke.py
Screenshots: /tmp/cg-*.png
"""
import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173"
PHONE = dict(viewport={"width": 412, "height": 915}, device_scale_factor=2, is_mobile=True, has_touch=True)

BUS_JS = """
window.__CG_TEST_BUS__ = (channel, me, h) => {
  window.__cgDeliver = (m) => h.onMessage(m);
  window.__cgPresence = (list) => h.onPresence(list);
  h.onStatus('connecting');
  setTimeout(() => { h.onStatus('online'); window.__relayJoin(channel, me); }, 0);
  return { send: (m) => window.__relaySend(channel, m), close: () => window.__relayLeave(channel, me) };
};
"""

members = {}  # channel -> {id: (page, me)}

async def presence(channel):
    lst = [me for (_, me) in members.get(channel, {}).values()]
    for page, _ in list(members.get(channel, {}).values()):
        asyncio.create_task(page.evaluate("l => window.__cgPresence && window.__cgPresence(l)", lst))

def wire(page):
    async def join(source, channel, me):
        members.setdefault(channel, {})[me["id"]] = (source["page"], me)
        await presence(channel)
    async def leave(source, channel, me):
        members.get(channel, {}).pop(me["id"], None)
        await presence(channel)
    async def send(source, channel, msg):
        for pg, _ in list(members.get(channel, {}).values()):
            if pg is not source["page"]:
                asyncio.create_task(pg.evaluate("m => window.__cgDeliver(m)", msg))
    return page.expose_binding("__relayJoin", join), page.expose_binding("__relayLeave", leave), page.expose_binding("__relaySend", send)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="chrome", headless=True)
        pages = []
        for _ in range(2):
            ctx = await browser.new_context(**PHONE)
            pg = await ctx.new_page()
            for coro in wire(pg):
                await coro
            await pg.add_init_script(BUS_JS)
            pg.on("pageerror", lambda e: print("PAGE ERROR", e))
            pages.append(pg)
        a, b = pages

        await a.goto(BASE)
        await a.get_by_placeholder("Имя").fill("Алиса")
        await a.get_by_role("button", name="Создать комнату").click()
        await a.wait_for_url("**/r/*")
        code = a.url.rsplit("/", 1)[-1]
        await a.locator("img.qr").wait_for()
        await a.screenshot(path="/tmp/cg-1-lobby.png")
        print("room", code)

        await b.goto(f"{BASE}/r/{code}")
        await b.get_by_placeholder("Имя").fill("Борис")
        await b.get_by_role("button", name="Войти").click()
        await a.get_by_text("Во что играем?").wait_for()
        await b.get_by_text("Во что играем?").wait_for()
        print("joined, menu on both")

        await b.get_by_text("Синхрон").first.click()  # guest starts the game
        for page, word in ((a, "Солнце"), (b, "солнце")):
            inp = page.get_by_placeholder("Одно слово")
            await inp.wait_for(timeout=8000)
            await inp.fill(word)
            await page.get_by_role("button", name="Готово").click()
        await a.get_by_text("Синхрон! +1").wait_for()
        await b.get_by_text("Синхрон! +1").wait_for()
        await b.screenshot(path="/tmp/cg-3-sync-reveal.png")
        print("sync round revealed as match on both")
        await b.get_by_role("button", name="Следующее слово").click()
        await a.get_by_text("2/8").wait_for()
        print("next round on both")

        # host reloads the page: guest waits, host resumes from localStorage
        await a.reload()
        await a.get_by_text("2/8").wait_for()
        await b.get_by_text("2/8").wait_for()
        print("host reload resumed state")

        await a.get_by_role("button", name="← Игры").click()
        await b.get_by_text("Во что играем?").wait_for()
        await a.locator(".public-toggle input").click()
        await b.get_by_text("игры 18+ скрыты").wait_for()
        assert await b.get_by_text("Желания вслепую").count() == 0
        await b.screenshot(path="/tmp/cg-5-public-mode.png")
        print("public mode hides 18+ on partner phone")
        await browser.close()
    print("UI smoke OK")

asyncio.run(main())
