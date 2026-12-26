"""Run from the root with Python Playwright and Chrome installed."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else Path('index.html').resolve().as_uri()
out = Path('.qa')
out.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    for mobile in [False, True]:
        page = browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1440,'height':900},
                                has_touch=mobile,is_mobile=mobile)
        page.set_default_timeout(4500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(str(r.status)) if r.status>=400 else None)
        page.goto(url,wait_until="networkidle")
        ev=page.evaluate
        def click(selector):
            if mobile: page.tap(selector)
            else: page.click(selector)
        def shot(name):
            page.wait_for_timeout(380)
            page.screenshot(path=out/(name+('-phone' if mobile else '')+'.png'))
        def cell(i): return f'.cell:nth-child({i+1})'
        def number(n): click(f'#pad button:nth-child({n})')
        def dismiss(): click('#close')
        assert page.locator('.cell').count()==81
        assert not errors,errors
        shot('start')
        click('#sound')
        assert not ev('state.sound')
        click('#settings')
        click('input[data-key="highlight"]')
        assert page.locator('.peer').count()==0
        click('input[data-key="highlight"]')
        dismiss()
        i=ev('g.cursor')
        right=ev('g.answer[g.cursor]')
        first=ev('g.given.findIndex(Boolean)')
        click(cell(first))
        number(1)
        assert ev('g.board[g.cursor]===g.given[g.cursor]')
        click(cell(i))
        click('#note')
        number(3)
        number(6)
        assert ev('g.notes[g.cursor]')==72
        click('#undo')
        assert ev('g.notes[g.cursor]')==8
        click('#note')
        number(right%9+1)
        assert page.locator('.wrong').count()==1
        click('#erase')
        assert page.locator('.wrong').count()==0
        number(right)
        assert page.locator('.mine').count()==1
        page.reload(wait_until='networkidle')
        assert page.locator('.mine').count()==1
        assert not ev('state.sound')
        click('#pause')
        before=ev('g.time')
        page.wait_for_timeout(520)
        assert ev('g.time')==before
        click('dialog .primary')
        click('#daily')
        click('dialog .primary')
        assert ev('!!g.day')
        shot('daily')
        day=ev('g.given')
        click('#new')
        assert page.locator('.mine').count()==1
        click('#daily')
        click('dialog .primary')
        assert ev('g.given')==day
        click('#new')
        click('#hint')
        click('dialog .primary')
        assert page.locator('.mine').count()==2 and ev('g.hints')==1
        click('#new')
        click('[data-level="2"]')
        click('dialog .secondary')
        assert ev('g.level')==0
        for level in [3,2,1,0]:
            click('#level')
            click(f'[data-level="{level}"]')
            if page.locator('dialog[open]').count(): click('dialog .primary')
            assert ev('g.level')==level
        if not mobile:
            page.keyboard.press("ArrowDown")
            page.keyboard.press("n")
            assert ev('pencil')
            page.keyboard.press("n")
        answer=ev('g.answer')
        for index,n in enumerate(ev('g.given')):
            if not n:
                click(cell(index))
                if mobile: number(answer[index])
                else: page.keyboard.press(str(answer[index]))
        page.wait_for_selector('.win[open]')
        assert ev('g.won.stars')==3 and ev('state.total')==1
        page.wait_for_timeout(1900)
        shot('win')
        with page.expect_download() as download:
            click('.win .secondary')
        download.value.save_as(out/'postcard.png')
        assert (out/'postcard.png').stat().st_size>15000
        dismiss()
        click('#album')
        shot('album')
        assert page.locator('.unlocked').count()>=3
        click('[data-record="0"]')
        assert ev('state.total')==1
        dismiss()
        page.reload(wait_until='networkidle')
        assert ev('state.total')==1 and ev('!!g.won')
        assert not errors,errors
        print("PASS",url,'mobile' if mobile else 'desktop')
        page.close()
    browser.close()
