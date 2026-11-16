"""Optional UI smoke test (Python Playwright + Chrome).
Requires a running production server: npm run build && PORT=8799 npm start
Run: python3 scripts/ui-smoke.py [base_url]
Two phones (Pixel-sized contexts): create room -> join via /r/CODE -> play one Синхрон round
-> open 18+ setup -> toggle public mode. Screenshots go to /tmp/cg-*.png.
"""
import sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8799"
PHONE = dict(viewport={"width": 412, "height": 915}, device_scale_factor=2, is_mobile=True, has_touch=True)

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    a = browser.new_context(**PHONE).new_page()
    b = browser.new_context(**PHONE).new_page()

    a.goto(BASE)
    a.get_by_placeholder("Имя").fill("Алиса")
    a.get_by_role("button", name="Создать комнату").click()
    a.wait_for_url("**/r/*")
    code = a.url.rsplit("/", 1)[-1]
    a.locator("img.qr").wait_for()
    a.screenshot(path="/tmp/cg-1-lobby.png")
    print("room", code)

    b.goto(f"{BASE}/r/{code}")
    b.get_by_placeholder("Имя").fill("Борис")
    b.get_by_role("button", name="Войти").click()
    a.get_by_text("Во что играем?").wait_for()
    b.get_by_text("Во что играем?").wait_for()
    a.screenshot(path="/tmp/cg-2-menu.png")
    print("joined, menu on both")

    a.get_by_text("Синхрон").first.click()
    for page, word in ((a, "Солнце"), (b, "солнце")):
        inp = page.get_by_placeholder("Одно слово")
        inp.wait_for(timeout=8000)
        inp.fill(word)
        page.get_by_role("button", name="Готово").click()
    a.get_by_text("Синхрон! +1").wait_for()
    b.get_by_text("Синхрон! +1").wait_for()
    a.screenshot(path="/tmp/cg-3-sync-reveal.png")
    print("sync round revealed as match on both")
    b.get_by_role("button", name="Следующее слово").click()
    a.get_by_text("2/8").wait_for()
    print("next round on both")

    a.get_by_role("button", name="← Игры").click()
    a.get_by_text("Желания вслепую").click()
    a.get_by_text("Мне есть 18 лет").wait_for()
    a.screenshot(path="/tmp/cg-4-adult-setup.png")
    a.get_by_text("Мне есть 18 лет").click()
    a.get_by_role("button", name="Сохранить").click()
    a.get_by_role("button", name="Назад").click()
    a.locator(".public-toggle input").click()
    b.get_by_text("игры 18+ скрыты").wait_for()
    assert b.get_by_text("Желания вслепую").count() == 0
    b.screenshot(path="/tmp/cg-5-public-mode.png")
    print("public mode hides 18+ on partner phone")
    browser.close()
print("UI smoke OK")
