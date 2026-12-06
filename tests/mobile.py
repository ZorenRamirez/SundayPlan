import asyncio, json
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8765/index.html'
STUB="window.claude = { use: async (n) => n === 'sample' ? (async () => ({text:'ok',truncated:false})) : null };"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        m=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, color_scheme='dark', reduced_motion='reduce', is_mobile=True, has_touch=True)
        await m.add_init_script(STUB); mp=await m.new_page(); errs=[]
        mp.on('pageerror', lambda e: errs.append(str(e)))
        await mp.goto(URL); await mp.wait_for_selector('.move'); await mp.wait_for_timeout(600)
        out={'overflow': await mp.evaluate('document.documentElement.scrollWidth - window.innerWidth')}
        await mp.screenshot(path='tests/shots/m1.png')
        await mp.evaluate("document.querySelector('.block:nth-of-type(2)').scrollIntoView()"); await mp.wait_for_timeout(300); await mp.screenshot(path='tests/shots/m2.png')
        await mp.evaluate("document.querySelector('.ogs').scrollIntoView({block:'start'})"); await mp.wait_for_timeout(300); await mp.screenshot(path='tests/shots/m3.png')
        await mp.tap('.tabbar a[href="#list"]'); await mp.wait_for_selector('.cover.mini'); out['list_tab']=await mp.inner_text('.cover.mini h1'); await mp.tap('.tabbar a[href="#clubs"]'); await mp.wait_for_selector('.oc'); out['tab_nav']=await mp.evaluate('location.hash'); await mp.wait_for_timeout(300); await mp.screenshot(path='tests/shots/m4.png')
        await mp.tap('.tabbar a[href="#calendar"]'); await mp.wait_for_selector('.cal-grid'); out['cal_overflow']=await mp.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        out['errors']=errs; print(json.dumps(out)); await b.close()
asyncio.run(main())
