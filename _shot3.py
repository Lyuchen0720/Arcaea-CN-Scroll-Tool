# -*- coding: utf-8 -*-
import sys, os, time
sys.stdout.reconfigure(encoding='utf-8')
os.environ['TMPDIR'] = r'E:/工作区/项目_Arcaea/_scratch/_tmp'
os.environ['TEMP'] = os.environ['TMPDIR']; os.environ['TMP'] = os.environ['TMPDIR']
from playwright.sync_api import sync_playwright
EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
OUT = r'E:/工作区/项目_Arcaea/_scratch/_shots'
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=EDGE, headless=True)
    pg = b.new_page(viewport={'width': 1500, 'height': 1100})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:8793/songs.html', wait_until='domcontentloaded')
    time.sleep(4)
    print('首屏 stage 文本:', pg.inner_text('#stage')[:60].replace('\n',' '))
    print('确定按钮 disabled:', pg.get_attribute('#goBtn', 'disabled') is not None)
    pg.screenshot(path=os.path.join(OUT, '09_曲目页_未选.png'))
    # 点第一首曲
    pg.click('#songs .song')
    time.sleep(1)
    print('点曲后 stage:', pg.inner_text('#stage')[:60].replace('\n',' '))
    print('点曲后 确定 disabled:', pg.get_attribute('#goBtn', 'disabled') is not None)
    pg.screenshot(path=os.path.join(OUT, '10_曲目页_已选.png'))
    print('pageerror:', errs)
    b.close()
