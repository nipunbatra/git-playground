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
lessons = json.loads(
    subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            "import {lessons} from './src/path.js';console.log(JSON.stringify(lessons))",
        ],
        cwd=root,
    )
)


def assets(route):
    path = (
        docs / (urlsplit(route.request.url).path.strip("/") or "index.html")
    ).resolve()
    if docs in path.parents and path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()


def play(page, lesson, step):
    go = page.locator(".sheet .goButton")
    if step.get("editor"):
        editor = page.locator("#fileEdit")
        editor.fill("oops")
        page.locator(".saveFile").click()
        page.locator(".correction").wait_for()
        page.get_by_text("Reset edit", exact=True).click()
        editor.fill(step["expected"].replace("→", "->"))
        page.locator(".saveFile").click()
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
    elif step.get("button", "").startswith("Run"):
        page.locator(".runFile").click()
    else:
        go.click()
    page.locator(".doneLabel").wait_for()
    assert page.locator("#singleCommand").count() <= 1
    if lesson == "practice" and step.get("editor") and "70" in step["expected"]:
        assert page.locator(".repoCopies strong").all_text_contents() == [
            "3 × 70₹210 total",
            "3 × 60₹180 total",
            "3 × 50₹150 total",
        ]
        assert "210" in page.locator(".output").inner_text()
        field = page.locator("#singleCommand")
        field.fill("git add tickets.py")
        field.press("Enter")
        page.get_by_text("Undo last change", exact=True).wait_for()
        assert (
            page.locator(".repoCopies strong").nth(1).inner_text().startswith("3 × 70")
        )
        page.get_by_text("Undo last change", exact=True).click()
        assert (
            page.locator(".repoCopies strong").nth(1).inner_text().startswith("3 × 60")
        )
    if lesson == "practice" and step.get("cmd", "").startswith("git commit"):
        page.reload()
        page.locator(".doneLabel").wait_for()
        inspect = page.locator("#singleCommand")
        inspect.fill("git status")
        inspect.press("Enter")
        page.locator(".history").get_by_text("Unstaged", exact=False).last.wait_for()
        for i, expected in enumerate([150, 180]):
            page.locator(".simpleLine button").nth(i).click()
            assert "Output " + str(expected) in page.locator(".pastFile").inner_text()
            page.keyboard.press("Escape")
    if lesson == "share":
        assert "Update for the festival" in page.locator(".repoView").inner_text()
        if step.get("cmd", "").startswith("git remote"):
            assert page.locator(".repoCopies strong").last.inner_text() == "Empty"
        if step.get("cmd", "").startswith("git push"):
            assert (
                page.locator(".repoCopies strong")
                .last.inner_text()
                .startswith("3 × 60")
            )
    if lesson == "12" and step.get("cmd") == "git merge scout":
        assert page.locator(".node").count() == 6
        page.locator(".node.here").click()
        page.locator(".pastFile").wait_for()
        assert "Parents" in page.locator(".pastFile").inner_text()
        page.keyboard.press("Escape")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    go.click()


def sandbox(p):
    # Run only in the isolated browser created below. No real repositories.
    def click(s):
        p.get_by_role("button", name=s, exact=True).click()

    def typecmd(s):
        p.fill("#singleCommand", s)
        p.press("#singleCommand", "Enter")

    def values():
        return p.locator(".repoCopies strong").all_text_contents()

    p.set_viewport_size({"width": 1280, "height": 720})
    p.locator(".scenes summary").wait_for()
    p.locator(".scenes summary").click()
    click("Reset sandbox")

    click("Field guide")
    p.get_by_role("searchbox").fill("bisect")
    assert "bisect" in p.locator(".reference").first.inner_text()
    p.keyboard.press("Escape")
    click("New file")
    p.fill("dialog input", "notes.txt")
    click("Create file")
    p.fill("#fileEdit", "extra notes")
    click("Save file")
    assert "extra notes" in values()[0], values()
    typecmd("git stage notes.txt")
    assert "extra notes" in values()[1], values()
    typecmd('git commit -m "save notes"')
    assert "extra notes" in values()[2], values()
    click("Undo")
    assert "extra notes" not in values()[2]
    click("Redo")
    assert "extra notes" in values()[2]
    p.reload()
    typecmd("cat notes.txt")
    assert "extra notes" in p.locator(".history").inner_text()
    click("Explorer")
    p.locator(".tree button").filter(has_text="notes.txt").first.click()
    p.fill("#fileEdit", "draft")
    typecmd("git status")
    assert p.input_value("#fileEdit") == "draft"
    typecmd("git switch scout")
    p.locator(".correction").wait_for()
    click("Reset edit")
    p.locator(".scenes summary").click()
    click("Empty folder")
    typecmd("git init")
    typecmd("touch data.txt")
    p.fill("#fileEdit", "new file")
    click("Save file")
    assert "new file" in values()[0]
    click("Merge conflict")
    typecmd("git merge scout")
    assert "Conflict" in values(), values()
    p.fill("#fileEdit", "East + West")
    click("Save file")
    typecmd("git add map.txt")
    typecmd('git commit -m "Both routes"')
    assert "East + West" in values()[-1], values()

    # The same step should fit on a narrow viewport.
    p.set_viewport_size({"width": 375, "height": 812})
    assert p.locator("#singleCommand").bounding_box()["y"] < 795
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")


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
                page.locator(".courseTrack strong").filter(
                    has_text=lesson["title"]
                ).wait_for()
                page.locator(".sheet h1").wait_for()
                page.locator(".doneLabel").wait_for(state="detached")
                assert page.evaluate(
                    "document.documentElement.scrollWidth <= innerWidth"
                )
                if page.viewport_size["width"] >= 1000 and page.locator(".history").count():
                    assert page.locator(".history").evaluate("""el => {
                        const style=getComputedStyle(el)
                        const pixels=el.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)
                        return pixels >= 8*parseFloat(style.lineHeight)
                    }""")
                if lesson["id"] == "12" and step.get("choices"):
                    page.set_viewport_size({"width": 375, "height": 812})
                    assert page.locator(".graph").evaluate(
                        "el=>el.getBoundingClientRect().bottom<=innerHeight"
                    )
                play(page, lesson["id"], step)
            except Exception:
                print(
                    lesson["title"],
                    step["title"],
                    page.locator("body").inner_text()[:600],
                )
                raise
    page.locator(".scenes summary").wait_for()
    sandbox(page)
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
    # An old bookmark must preserve the same exercise, answers and history.
    page.evaluate("location.hash='lab-6'")
    page.wait_for_url("**#6")
    page.get_by_text("Exercise complete", exact=True).wait_for()
    assert "git switch -c ridge" in page.locator(".history").inner_text()
    assert not page.locator("button.suggest").count()
    assert not errors, errors
    print(
        "Completed",
        len(lessons),
        "lessons and",
        sum(len(x["steps"]) for x in lessons),
        "steps",
    )
    browser.close()
