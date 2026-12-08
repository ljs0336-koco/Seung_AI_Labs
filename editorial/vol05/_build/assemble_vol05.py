"""Vol.02 게시본을 틀로 Vol.05를 조립한다. 틀 파일은 고치지 않는다."""
import re
from pathlib import Path

here = Path(__file__).resolve().parent
root = here.parents[2]
base = (root / "public/deck/vol02/index.html").read_text(encoding="utf-8")
slides = (here / "vol05_slides.html").read_text(encoding="utf-8")
extra = (here / "vol05_extra.css").read_text(encoding="utf-8")
out = root / "public/deck/vol05/index.html"

html = base
html = html.replace("<title>The Curated Mind</title>", "<title>The Companion Line</title>")
html = html.replace("/deck/vol02/", "/deck/vol05/")
html = html.replace("The Curated Mind · Vol.02", "The Companion Line · Vol.05")
html = html.replace("AI의 답에는 누구의 기준이 담기는가 · Seung AI Labs", "AI와의 관계는 어디까지? · Seung AI Labs")
html = re.sub(r'<meta name="description" content="[^"]*">',
              '<meta name="description" content="AI &amp; Learning Vol.05 — 컴패니언 챗봇과 아이들, 소송과 나라별 연령선, 경계를 가르치는 일. 10쪽 에디토리얼.">',
              html)
html = html.replace("design tokens · Vol.02 세피아 B", "design tokens · Vol.02 세피아 B 계승")

# Vol.02 전용 문단 보정은 가져오지 않는다.
html, n = re.subn(r"\n/\* User-reviewed prose, with the original eight-page grid retained\. \*/.*?(?=</style>)", "\n", html, flags=re.S)
assert n == 1

assert html.count("</style>") == 1
html = html.replace("</style>", extra.rstrip() + "\n</style>")

start = html.index("<!-- ======================================================================\n     01 · 표지")
nav = html.index('<nav class="nav-controls"')
end = html.index("</nav>", nav) + len("</nav>")
html = html[:start] + slides.rstrip() + html[end:]
html = html.replace("딥링크: #1 … #8", "딥링크: #1 … #10")

n_slides = len(re.findall(r'<section class="slide[ "]', html))
assert n_slides == 10, n_slides
assert 'href="../../#/"' in html
assert "Vol.02" not in html.split("<body", 1)[1].split("<script", 1)[0], "Vol.02 표기가 본문에 남았다"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding="utf-8")
print(out)
