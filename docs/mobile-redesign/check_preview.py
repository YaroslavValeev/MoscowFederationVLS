"""Read-only baseline vs local CSS injection. Chromium loopback, no real submissions.
Usage: python docs/mobile-redesign/check_preview.py --output /absolute/path
"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import argparse, json, datetime
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OVERLAY = ROOT / 'docs/mobile-redesign/mobile-light-overlay.css'
VIEWPORTS = [(360,800),(390,844),(430,932),(1280,800)]

def run_page(p, after, origin, shot, size):
    p.route('**/*', lambda r: r.continue_() if r.request.url.startswith(origin) else r.abort())
    p.on('pageerror', lambda e: errors.append(str(e)))
    # Freeze browser Date for identical calendar month and public data in both versions.
    p.add_init_script("""(() => { const NativeDate = Date; const fixed = NativeDate.parse('2026-12-29T10:00:00Z'); class TestDate extends NativeDate { constructor(...args) { super(...(args.length ? args : [fixed])); } static now() { return fixed; } } globalThis.Date = TestDate; })();""")
    p.goto(origin+'/index.html', wait_until='domcontentloaded')
    if after:
        # Served stylesheet path relative to dist; rewrite only its two asset URLs for this in-browser injection.
        p.add_style_tag(content=OVERLAY.read_text().replace('url("assets/',f'url("{origin}/assets/'))
    p.evaluate("""async (href)=>{await document.fonts.ready; if(href){const img=new Image();img.src=href;try{await img.decode()}catch(e){}}}""",origin+"/assets/slalom-mobile.webp" if after else None)
    p.screenshot(path=str(shot/'home.png'),animations='disabled')
    def widths():
        return p.evaluate("""() => ({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})""")
    result={'home':widths()}
    # Menu actual visible behavior and home primary existing route.
    if p.locator('[data-menu-toggle]').is_visible():
        p.locator('[data-menu-toggle]').click()
        result['menu_open']=p.locator('[data-menu-toggle]').get_attribute('aria-expanded')
        p.keyboard.press('Escape')
        result['menu_closed']=p.locator('[data-menu-toggle]').get_attribute('aria-expanded')
    # Open calendar via the existing navigation target and choose season 2027.
    p.locator('#calendar').scroll_into_view_if_needed()
    p.locator('[data-season="2027"]').click()
    # Reach June with month nav, without changing calendar data.
    months=('январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь')
    for _ in range(14):
        month=p.locator('#calendar-month-title').inner_text().lower()
        name,year=month.split()
        ix=months.index(name)
        if ix == 5 and year == '2027': break
        step=1 if int(year)<2027 or (year=='2027' and ix<5) else -1
        p.locator(f'[data-month-step="{step}"]').click()
    p.locator('#calendar-title').evaluate("el => window.scrollTo(0,el.getBoundingClientRect().top+scrollY-100)")
    p.screenshot(path=str(shot/'calendar.png'),animations='disabled')
    result['calendar']=widths()
    result['month']=p.locator('#calendar-month-title').inner_text()
    day=p.locator('[data-calendar-date="2027-06-26"]')
    result['m02_day_visible']=day.is_visible()
    if day.is_visible():
        day.click()
        result['day_selected']=day.get_attribute('aria-pressed')
        result['event_titles']=p.locator('.event:not([hidden]) h3').all_text_contents()
        event=p.locator('[data-event-id="M02"]')
        if not event.is_visible() and p.locator('#calendar-events > summary').is_visible():
            p.locator('#calendar-events > summary').click()
        if event.is_visible():
            event.scroll_into_view_if_needed()
            p.screenshot(path=str(shot/'calendar-event.png'),animations='disabled')
            result['m02_text']=event.inner_text()
            if event.locator('.event-more').is_visible():
                result['m02_card_href']=event.locator('.event-more').get_attribute('href')
                # The selected M02 action is a link; the detail button case is tested separately below.
        day.click()
        button=p.locator('.event:not([hidden]) button.event-more').first
        if button.count() and button.is_visible():
            button.click()
            result['event_dialog']=p.locator('#event-detail').is_visible()
            p.keyboard.press('Escape')
    p.locator('#news-title').evaluate("el => window.scrollTo(0,el.getBoundingClientRect().top+scrollY-110)")
    p.screenshot(path=str(shot/'news.png'),animations='disabled')
    result['news']=widths()
    result['news_links']=p.locator('#news a').evaluate_all("(xs)=>xs.map(a=>[a.textContent.trim(),a.getAttribute('href')])")

    p.goto(origin+'/team.html',wait_until='domcontentloaded')
    if after: p.add_style_tag(content=OVERLAY.read_text())
    p.locator('.pcard').first.wait_for(timeout=10000)
    p.screenshot(path=str(shot/'team.png'),animations='disabled')
    result['team']=widths()
    result['team_total']=p.locator('.pcard').count()
    result['team_tabs']=p.locator('.team-filter').all_text_contents()
    tab=p.locator('.team-filter').last
    tab.click()
    result['team_selected']=tab.get_attribute('aria-selected')
    result['staff_total']=p.locator('.pcard').count()
    p.locator('.pcard').first.scroll_into_view_if_needed()
    p.screenshot(path=str(shot/'team-card.png'),animations='disabled')
    p.goto(origin+'/m02-kak-smotret-zaezd.html',wait_until='domcontentloaded')
    if after: p.add_style_tag(content=OVERLAY.read_text())
    p.screenshot(path=str(shot/'media-article.png'),animations='disabled')
    result['article']=widths()
    result['article_links']=p.locator('.spectator-actions a').evaluate_all("(xs)=>xs.map(a=>[a.textContent.trim(),a.getAttribute('href')])")
    p.locator('.spectator-actions .button-primary').click()
    p.wait_for_url('**/m02-2027.html')
    if after: p.add_style_tag(content=OVERLAY.read_text())
    p.screenshot(path=str(shot/'media-event.png'),animations='disabled')
    result['spectator']=widths()
    result['spectator_status']=p.locator('.spectator-status').inner_text()
    # No submission: inspect existing local form only and keyboard focus.
    p.locator('input[name=email]').focus()
    p.locator('input[name=email]').fill('viewer@example.test')
    result['synthetic_email_input']=p.locator('input[name=email]').input_value()
    # Zoom emulation via text increase, no changes to application code.
    p.add_style_tag(content='html { font-size: 200% !important; }')
    result['spectator_200pct']=widths()
    result['errors']=errors[:]
    return result

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--chromium',default=None,help='Existing Chromium/Chrome executable path (no install required).')
    out=parser.parse_args().output
    out.mkdir(parents=True,exist_ok=True)
    class QuietHandler(SimpleHTTPRequestHandler):
        def log_message(self,*args): pass
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT/'dist')))
    Thread(target=server.serve_forever,daemon=True).start()
    origin=f'http://127.0.0.1:{server.server_port}'
    report={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=parser.parse_args().chromium or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
        for w,h in VIEWPORTS:
            for after in [False,True]:
                global errors
                errors=[]
                mode=('after' if after else 'before')
                label=f'{w}x{h}'
                shot=out/label/mode
                shot.mkdir(parents=True,exist_ok=True)
                p=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,reduced_motion='reduce')
                try:
                    r=run_page(p,after,origin,shot,(w,h))
                except Exception as e:
                    r={'exception':str(e),'errors':errors}
                finally: p.close()
                report.setdefault(label,{})[mode]=r
        browser.close()
    server.shutdown()
    business_keys=('menu_open','menu_closed','month','m02_day_visible','day_selected','event_titles','m02_card_href','event_dialog','news_links','team_total','team_tabs','team_selected','staff_total','article_links','spectator_status','synthetic_email_input')
    for label,cases in report.items():
        before,after=cases['before'],cases['after']
        cases['behavior_equal']=all(before.get(k)==after.get(k) for k in business_keys) and not before.get('exception') and not after.get('exception')
        cases['after_no_horizontal_overflow']=all(state['scroll']<=state['client'] for name,state in after.items() if isinstance(state,dict) and 'client' in state) and not after.get('exception')
    (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(json.dumps(report,ensure_ascii=False,indent=2))
    if not all(c['behavior_equal'] and c['after_no_horizontal_overflow'] and not c['after'].get('errors') for c in report.values()):
        raise SystemExit(1)

if __name__=='__main__': main()
