import asyncio, json, re
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8765/index.html'
STUB = """
window.claude = { use: async (n) => n === 'sample' ? (async (input, opts) => {
  window.__ask = { turns: input.length, bytes: JSON.stringify(input).length, last: input[input.length-1].content.slice(0, 400) };
  const full = 'Start with FIRE Club [#fire-club], it meets Tuesday. Browse the rest in [page:clubs].';
  for (let i = 20; i <= full.length; i += 20) { await new Promise(r => setTimeout(r, 30)); opts.onText({ text: full.slice(0, i), delta: '' }); }
  opts.onText({ text: full, delta: '' });
  return { text: full, truncated: false };
}) : null };
"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={'width':1320,'height':900}, color_scheme='dark', reduced_motion='reduce')
        await ctx.add_init_script(STUB)
        pg=await ctx.new_page(); errs=[]
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)))
        await pg.goto(URL); await pg.wait_for_selector('.move', timeout=15000)
        out={}
        out['week_titles']=[await pg.locator('.move h3').nth(i).inner_text() for i in range(await pg.locator('.move').count())]
        out['ongoing']=[await pg.locator('.og strong').nth(i).inner_text() for i in range(await pg.locator('.og').count())]
        out['stats']=await pg.inner_text('.cover-stats'); out['foot']=await pg.inner_text('.foot-in p')
        # themed dropdowns
        await pg.click('.madlib .dd >> nth=0 >> summary'); await pg.wait_for_timeout(250)
        await pg.screenshot(path='tests/shots/1-dropdown.png', clip={'x':0,'y':0,'width':900,'height':520})
        await pg.click('.madlib .dd-list button:has-text("Junior")'); out['year_now']=await pg.inner_text('.madlib .dd >> nth=0 >> summary')
        await pg.click('.madlib .dd >> nth=1 >> summary'); await pg.fill('.madlib .dd-find','computer sci'); await pg.keyboard.press('Enter')
        out['major_now']=await pg.inner_text('.madlib .dd >> nth=1 >> summary')
        await pg.click('.madlib .dd >> nth=1 >> summary'); await pg.fill('.madlib .dd-find','finance'); await pg.keyboard.press('Enter')
        await pg.click('.madlib .dd >> nth=0 >> summary'); await pg.click('.madlib .dd-list button:has-text("First-year")')
        # ongoing: track, then do this week
        n0=await pg.locator('.move.pinned').count()
        await pg.click('.og.suggested >> nth=0 >> [data-act="track"]'); out['tracked']=await pg.locator('.og:not(.suggested)').count()
        await pg.click('.og:not(.suggested) >> nth=0 >> [data-act="toweek"]'); out['pinned_after_toweek']=(await pg.locator('.move.pinned').count())-n0
        await pg.click('.og.suggested >> nth=0 >> [data-act="track"]')
        # whole card opens details
        await pg.click('.evgrid .ev >> nth=0', position={'x':300,'y':60}); await pg.wait_for_selector('#sheetwrap:not([hidden])')
        out['card_click_sheet']=await pg.inner_text('#sheet h2'); await pg.keyboard.press('Escape')
        await pg.click('.move >> nth=0', position={'x':150,'y':150}); out['move_click_sheet']=await pg.locator('#sheetwrap:not([hidden])').count(); await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(2700); await pg.screenshot(path='tests/shots/2-home.png', full_page=True)
        # calendar
        await pg.click('.block-head [data-k="hTab"][data-v="all"]'); await pg.click('#campus .daypill >> nth=2'); out['campus_short']=await pg.locator('#campus .ev').count(); await pg.click('#campus [data-k="hMore"]'); out['campus_all']=await pg.locator('#campus .ev').count()
        await pg.goto(URL+'#calendar'); await pg.wait_for_selector('.cal-grid')
        out['cal_days']=await pg.locator('.cal-day').count(); out['cal_mine_chips']=await pg.locator('.cchip.mine').count()
        await pg.click('.cal-day:has-text("9") >> nth=0'); out['cal_panel']=await pg.inner_text('.calwrap .panel h2')
        await pg.screenshot(path='tests/shots/3-calendar.png')
        # "See all that day" shows only on a day with more than four campus events, so open the first day that has that many.
        cd=pg.locator('.cal-day:has-text("on campus")'); busy=[i for i in range(await cd.count()) if int(re.search(r'(\d+) on campus', await cd.nth(i).inner_text()).group(1))>4]
        await cd.nth(busy[0]).click(); await pg.click('[data-act="hday"]'); await pg.wait_for_selector('#campus'); out['hday_jump']=[await pg.evaluate('location.hash'), await pg.locator('#campus .ev').count(), await pg.inner_text('#campus .daypill[aria-pressed="true"] b')]
        await pg.goto(URL+'#calendar'); await pg.wait_for_selector('.cal-grid')
        await pg.click('[data-act="calmonth"][data-v="1"]'); out['cal_next']=await pg.inner_text('.cal-head h2'); out['cal_date_chips_next']=await pg.locator('.cchip.date').count()
        # ask
        await pg.goto(URL+'#week'); await pg.wait_for_selector('.move')
        out['fab']=await pg.locator('#askfab:not([hidden])').count()
        await pg.click('#askfab'); await pg.click('.ask-sugg .pill >> nth=2'); await pg.wait_for_selector('.msg.ai .aichip')
        out['ask_chips']=await pg.locator('.msg.ai .aichip').count(); out['ask_input']=await pg.evaluate('window.__ask')
        await pg.screenshot(path='tests/shots/4-ask.png')
        await pg.fill('#askq','any pizza?'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(600); out['ask_msgs']=await pg.locator('.msg').count()
        await pg.click('.msg.ai .aichip >> nth=0'); out['ask_chip_opens']=await pg.locator('#sheetwrap:not([hidden])').count()
        # other pages still fine
        await pg.goto(URL+'#internships'); await pg.wait_for_selector('.cover.mini'); out['handshake_links']=await pg.locator('a[href*="joinhandshake.com"]').count()
        for h in ['list','clubs','internships','search','you']:
            await pg.goto(URL+'#'+h); await pg.wait_for_selector('.cover.mini')
        await pg.click('.dd.box >> nth=0 >> summary'); await pg.wait_for_timeout(200); await pg.screenshot(path='tests/shots/5-you.png')
        # mobile
        m=await b.new_context(viewport={'width':390,'height':844}, reduced_motion='reduce'); await m.add_init_script(STUB); mp=await m.new_page()
        mp.on('pageerror', lambda e: errs.append('M PAGEERROR '+str(e)))
        await mp.goto(URL); await mp.wait_for_selector('.move'); out['m_overflow_home']=await mp.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        await mp.click('.madlib .dd >> nth=1 >> summary'); await mp.wait_for_timeout(200); out['m_dd_right']=await mp.evaluate("document.querySelector('.dd[open] .dd-list').getBoundingClientRect().right")
        await mp.goto(URL+'#calendar'); await mp.wait_for_selector('.cal-grid'); out['m_overflow_cal']=await mp.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        await mp.screenshot(path='tests/shots/6-mobile-cal.png')
        out['errors']=errs
        print(json.dumps(out, indent=1))
        await b.close()
asyncio.run(main())
