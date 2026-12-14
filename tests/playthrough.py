"""Run after npm run build with 'uv run --with playwright python tests/playthrough.py'.

Uses a fresh Chrome profile. Serve the production build via request interception.
Pass a deployed game URL as the only argument to test a release instead.
"""

import json
from pathlib import Path
import subprocess
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[1]
docs = root / "docs"
lessons = json.loads(subprocess.check_output([
    "node", "--input-type=module", "-e",
    "import {lessons} from './src/path.js';console.log(JSON.stringify(lessons))",
], cwd=root))


def assets(route):
    path = (docs / (urlsplit(route.request.url).path.strip("/") or "index.html")).resolve()
    if docs in path.parents and path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()


def play(page, lesson, step):
    go = page.locator(".sheet .goButton")
    if step.get("editor"):
        editor = page.locator("#fileEdit")
        editor.fill("oops")
        go.click()
        page.locator(".correction").wait_for()
        page.get_by_text("Reset edit", exact=True).click()
        editor.fill(step["expected"].replace("→", "->"))
        go.click()
    elif step.get("choices"):
        choices = page.locator(".choices button")
        choices.nth((step["answer"] + 1) % len(step["choices"])).click()
        page.locator(".correction").wait_for()
        choices.nth(step["answer"]).click()
    elif step.get("cmd"):
        field = page.locator("#singleCommand")
        assert field.input_value() == ""
        if step.get("recall"):
            field.fill("git stats")
            field.press("Enter")
            page.locator(".correction").wait_for()
            page.get_by_text("Hint", exact=True).click()
            page.get_by_text("Show example", exact=True).click()
            assert field.input_value() == "git stats"
        if lesson == "practice" and step["cmd"] == "git add tickets.py":
            for check in ("git status", "git diff", "help"):
                field.fill(check)
                field.press("Enter")
                page.locator(".inspectNotice").wait_for()
        custom = lesson == "practice" and step["cmd"].startswith("git commit")
        field.fill('git commit -m "Update for the festival"' if custom else step["cmd"])
        field.press("Enter")
    else:
        go.click()
    page.locator(".doneLabel").wait_for()
    if page.locator(".compareRow").count():
        copies = page.locator(".repoCopies strong")
        now = copies.all_text_contents()
        page.get_by_text("Before", exact=True).click()
        if lesson == "practice" and step.get("editor") and "70" in step["expected"]:
            assert copies.first.inner_text() == "3 × 60"
        if lesson == "12" and step.get("cmd") == "git merge scout":
            assert page.locator(".node").count() == 5
        page.get_by_text("After", exact=True).click()
        assert now == copies.all_text_contents()
    if lesson == "practice" and step.get("cmd", "").startswith("git commit"):
        page.reload()
        page.locator(".doneLabel").wait_for()
        page.locator(".askGit summary").click()
        inspect = page.get_by_label("Inspect repository")
        inspect.fill("git status")
        inspect.press("Enter")
        assert "Unstaged" in page.locator(".askBody pre").inner_text()
        page.locator(".simpleLine button").first.click()
        assert "Output 150" in page.locator(".pastFile").inner_text()
        page.locator(".simpleLine button").last.click()
        assert "Output 180" in page.locator(".pastFile").inner_text()
    if lesson == "share":
        assert "Update for the festival" in page.locator(".repoView").inner_text()
    if lesson == "12" and step.get("cmd") == "git merge scout":
        assert page.locator(".node").count() == 6
        page.locator(".node.here").click()
        page.locator(".pastFile").wait_for()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    go.click()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    if len(sys.argv) == 2:
        page.goto(sys.argv[1])
    else:
        page.route("https://game.test/**", assets)
        page.goto("https://game.test/")
    page.set_default_timeout(5000)
    for index, lesson in enumerate(lessons):
        width = [1152, 390, 820, 360][index % 4]
        page.set_viewport_size({"width": width, "height": 790})
        for step in lesson["steps"]:
            try:
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                play(page, lesson["id"], step)
            except Exception:
                print(lesson["title"], step["title"], page.locator("body").inner_text()[:600])
                raise
    page.locator(".sceneBtn").first.wait_for()
    # Repeat a branch exercise with hints hidden, then use the combined shortcut.
    page.evaluate("location.hash='6'")
    page.get_by_text("Try from memory", exact=True).click()
    field = page.locator("#singleCommand")
    field.fill("$ git branch ridge")
    field.press("Enter")
    page.locator(".promptNote").wait_for()
    go = page.locator(".sheet .goButton")
    go.click()
    page.locator(".choices button").first.click()
    go.click()
    page.reload()
    field.wait_for()
    assert not page.locator(".example").count()
    field.fill("git switch ridge")
    field.press("Enter")
    page.get_by_text("Lessons", exact=True).click()
    page.get_by_text("Restart this lesson", exact=True).click()
    field.fill("git switch -c ridge")
    field.press("Enter")
    go.click()
    page.reload()
    page.locator(".choices button").last.click()
    page.get_by_text("Exercise complete", exact=True).wait_for()
    page.get_by_text("Open full workspace", exact=True).click()
    page.locator(".terminal input").wait_for()
    assert not page.locator("button.suggest").count()
    page.get_by_text("Practice", exact=True).click()
    page.get_by_text("Show hint", exact=False).first.click()
    page.locator(".advice .suggest").wait_for()
    assert not page.locator("button.suggest").count()
    page.locator(".toLessons").click()
    page.locator(".sheet").wait_for()
    assert page.url.endswith("#6")
    assert not errors, errors
    print("Completed", len(lessons), "lessons and", sum(len(x["steps"]) for x in lessons), "steps")
    browser.close()
