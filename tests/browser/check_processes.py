"""Exercise the extracted Processes release in a touch-enabled browser."""

import argparse
from pathlib import Path
import re

from playwright.sync_api import expect, sync_playwright

from fixture import CODE, MACHINE, REPLACEMENT, WATCHER, WORKER, WRONG_CODE, ScopedHost, serve

WIDE = {"width": 1100, "height": 780}
COMPACT = {"width": 360, "height": 420}


def row(page, process):
    return page.get_by_test_id("process-row").and_(page.locator(f'[data-process-id="{process["id"]}"]'))


def submit_code(page, code):
    expect(page.get_by_test_id("unlock-form")).to_have_js_property("inert", False)
    page.get_by_test_id("access-code").fill(code)
    page.get_by_test_id("unlock-processes").tap()


def authorized_read(page, host):
    access = page.get_by_test_id("access-code")
    expect(access).to_be_visible()
    expect(page.get_by_test_id("process-row")).to_have_count(0)
    assert page.request.get("./api/processes").status == 401
    assert page.request.get("./api/machine").status == 401
    with page.expect_response(lambda response: response.url.endswith("/api/processes") and response.status == 401):
        submit_code(page, WRONG_CODE)
    expect(access).to_be_visible()
    expect(page.get_by_test_id("process-row")).to_have_count(0)
    submit_code(page, CODE)
    expect(row(page, WORKER)).to_be_visible()
    expect(row(page, WATCHER)).to_be_visible()

    page.get_by_test_id("nav-machine").tap()
    machine = page.get_by_test_id("machine-panel")
    expect(machine).to_be_visible()
    expect(machine).to_contain_text(MACHINE["kernel"])
    page.get_by_test_id("nav-processes").tap()
    expect(row(page, WORKER)).to_be_visible()

    # These web operations are human-session routes. No agent route is registered.
    for path in ("agents", "agent/processes"):
        response = page.request.get(f"./api/{path}", headers={"Authorization": f"Bearer {CODE}"})
        assert response.status == 404, response.url
    page.reload(wait_until="networkidle")
    expect(access).to_be_visible()
    expect(page.get_by_test_id("process-row")).to_have_count(0)
    assert not host.endings()


def failure_and_retry(page, host):
    host.set_available(False)
    status = page.get_by_test_id("reading-status")
    retry = page.get_by_test_id("retry")
    submit_code(page, CODE)
    expect(status).to_contain_text("The host provider is not answering.")
    expect(page.get_by_test_id("process-row")).to_have_count(0)
    expect(retry).to_be_visible()
    host.set_available(True)
    retry.tap()
    expect(row(page, WORKER)).to_be_visible()
    page.get_by_test_id("refresh-interval").select_option("0")
    row(page, WORKER).tap()
    inspector = page.get_by_test_id("inspector")
    expect(inspector).to_contain_text(WORKER["id"])
    expect(page.get_by_test_id("terminate")).to_be_enabled()

    host.set_available(False)
    page.get_by_test_id("refresh").tap()
    expect(status).to_contain_text(re.compile("showing the last reading", re.I))
    expect(row(page, WORKER)).to_be_visible()
    expect(inspector).to_contain_text(WORKER["id"])
    expect(page.get_by_test_id("terminate")).to_be_disabled()
    expect(page.get_by_test_id("force-terminate")).to_be_disabled()
    host.reuse_pid()
    host.set_available(True)
    page.get_by_test_id("refresh").tap()
    expect(row(page, REPLACEMENT)).to_be_visible()
    expect(row(page, WORKER)).to_have_count(0)
    expect(status).not_to_contain_text(re.compile("showing the last reading", re.I))
    assert not host.endings()


def tab_to(page, target):
    for _ in range(20):
        if target.evaluate("el => el === document.activeElement"):
            return
        page.keyboard.press("Tab")
    expect(target).to_be_focused()


def keyboard_search(page, host):
    submit_code(page, CODE)
    search = page.get_by_test_id("process-search")
    expect(row(page, WORKER)).to_be_visible()
    page.get_by_test_id("refresh-interval").select_option("0")
    tab_to(page, search)
    page.keyboard.type("WATCH")
    expect(row(page, WATCHER)).to_be_visible()
    expect(row(page, WORKER)).to_have_count(0)
    page.keyboard.press("ControlOrMeta+A")
    page.keyboard.type("31")
    expect(row(page, WATCHER)).to_be_visible()
    expect(row(page, WORKER)).to_have_count(0)
    tab_to(page, row(page, WATCHER))
    page.keyboard.press("Enter")
    inspector = page.get_by_test_id("inspector")
    expect(inspector).to_be_visible()
    expect(inspector).to_contain_text(WATCHER["name"])
    expect(inspector).to_contain_text(str(WATCHER["pid"]))
    expect(page.get_by_test_id("process-list")).to_be_visible()
    for action in ("terminate", "force-terminate"):
        ending = page.get_by_test_id(action)
        expect(ending).to_be_disabled()
    assert not host.endings()


def compact_navigation(page, host):
    submit_code(page, CODE)
    expect(row(page, WATCHER)).to_be_visible()
    expect(page.get_by_test_id("inspector")).to_be_hidden()
    row(page, WATCHER).tap()
    expect(page.get_by_test_id("inspector")).to_contain_text(WATCHER["name"])
    expect(page.get_by_test_id("process-list")).to_be_hidden()
    page.get_by_test_id("back-to-processes").tap()
    expect(row(page, WATCHER)).to_be_visible()
    page.get_by_test_id("sidebar-toggle").tap()
    page.get_by_test_id("nav-machine").tap()
    machine = page.get_by_test_id("machine-panel")
    expect(machine).to_be_visible()
    expect(machine).to_contain_text(MACHINE["kernel"])
    page.get_by_test_id("sidebar-toggle").tap()
    page.get_by_test_id("nav-processes").tap()
    expect(row(page, WATCHER)).to_be_visible()
    assert not host.endings()


def open_ending(page, action):
    page.get_by_test_id("refresh-interval").select_option("0")
    row(page, WORKER).tap()
    page.get_by_test_id(action).tap()
    dialog = page.get_by_test_id("confirmation")
    expect(dialog).to_be_visible()
    expect(dialog).to_contain_text(WORKER["name"])
    return dialog


def expected_ending(action):
    return ("POST", f'/api/processes/{WORKER["id"]}/{action}', {"confirm": True}, True)


def confirmed_and_cancelled_endings(page, host):
    submit_code(page, CODE)
    dialog = open_ending(page, "terminate")
    assert not host.endings()
    page.get_by_test_id("cancel-confirmation").tap()
    expect(dialog).to_be_hidden()
    expect(row(page, WORKER)).to_be_visible()
    assert not host.endings()

    page.get_by_test_id("terminate").tap()
    expect(dialog).to_be_visible()
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    assert not host.endings()

    page.get_by_test_id("terminate").tap()
    page.get_by_test_id("confirm-action").tap()
    result = page.get_by_test_id("ending-result")
    expect(result).to_contain_text(re.compile("asked.*quit", re.I))
    expect(row(page, WORKER)).to_be_visible()
    assert host.endings() == [expected_ending("terminate")]

    page.get_by_test_id("force-terminate").tap()
    expect(dialog).to_contain_text(re.compile("cannot save|can.t save|without saving", re.I))
    page.get_by_test_id("confirm-action").tap()
    expect(result).to_contain_text(re.compile("stopped", re.I))
    expect(row(page, WORKER)).to_have_count(0)
    assert host.endings() == [expected_ending("terminate"), expected_ending("force-terminate")]
    assert WATCHER["id"] in host.rows


def reused_pid(page, host):
    submit_code(page, CODE)
    open_ending(page, "force-terminate")
    assert not host.endings()
    host.reuse_pid()
    page.get_by_test_id("confirm-action").tap()
    expect(page.get_by_test_id("ending-result")).to_contain_text(
        re.compile("already ended|has quit|has ended|pid.*(reused|changed|belongs)|different process|another process|choose.*again|start time", re.I)
    )
    assert host.endings() == [expected_ending("force-terminate")]
    assert REPLACEMENT["id"] in host.rows
    expect(row(page, REPLACEMENT)).to_be_visible()
    expect(page.get_by_test_id("inspector")).to_contain_text(WORKER["id"])
    expect(page.get_by_test_id("force-terminate")).to_be_disabled()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), required=True)
    parser.add_argument("--public-dir", type=Path, required=True)
    args = parser.parse_args()
    for relative in ("index.html", "app.js", "app.css", "uikit.js"):
        if not (args.public_dir / relative).is_file():
            parser.error(f"the extracted public directory is missing {relative}")

    checks = (
        (authorized_read, WIDE),
        (failure_and_retry, WIDE),
        (keyboard_search, WIDE),
        (compact_navigation, COMPACT),
        (confirmed_and_cancelled_endings, WIDE),
        (reused_pid, WIDE),
    )
    for asset in args.public_dir.rglob("*"):
        if asset.is_file():
            data = asset.read_bytes()
            assert not any(marker.encode() in data for marker in (CODE, WRONG_CODE, WORKER["id"])), asset

    failures = []
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.browser).launch()
        try:
            for check, viewport in checks:
                host = ScopedHost()
                with serve(args.public_dir, host) as mount:
                    context = browser.new_context(base_url=f"{mount}/", viewport=viewport, has_touch=True)
                    try:
                        context.set_default_timeout(10000)
                        page = context.new_page()
                        errors = []
                        page.on("pageerror", lambda error: errors.append(str(error)))
                        page.on("response", lambda response: errors.append(response.url)
                                if response.status >= 400 and "/api/" not in response.url else None)
                        origin = mount.removesuffix("/apps/processes")

                        def route_local(route):
                            if route.request.url.startswith(origin + "/"):
                                route.continue_()
                            else:
                                errors.append(f"Unexpected external request: {route.request.url}")
                                route.abort()

                        context.route("**/*", route_local)
                        page.goto("./")
                        check(page, host)
                        assert not errors, errors
                        print(f"{args.browser}: {check.__name__} passed", flush=True)
                    except Exception as failure:
                        failures.append(f"{check.__name__}: {failure}")
                    finally:
                        context.close()
        finally:
            browser.close()
    if failures:
        raise AssertionError("\n\n".join(failures))


if __name__ == "__main__":
    main()
