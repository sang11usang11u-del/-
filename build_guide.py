# -*- coding: utf-8 -*-
"""Build static <a href> cards into work/alcohol-sales-guide/index.html and work/gh_pages_deploy/index.html."""
import base64
import html
import json
import pathlib
import re

ROOT = pathlib.Path("work/alcohol-sales-guide")
DEPLOY = pathlib.Path("work/gh_pages_deploy")
RAW_BASE = "https://raw.githubusercontent.com/sang11usang11u-del/-liquor-guide/main/"


def esc(s: str) -> str:
    return html.escape(str(s or ""), quote=True)


def fmt(s: str) -> str:
    return re.sub(r"==([^=]+)==", r'<span class="pt">\1</span>', esc(s))


# 페이지(카드)별 테두리·배지 색 팔레트: 인접한 두 페이지의 색이 겹치지 않게 순환한다.
PAGE_COLORS = [
    ("#F5A623", "rgba(245, 166, 35, 0.20)"),   # 앰버 골드
    ("#FF6B4A", "rgba(255, 107, 74, 0.20)"),   # 코랄
    ("#2EC4B6", "rgba(46, 196, 182, 0.20)"),   # 에메랄드 민트
    ("#4EA8DE", "rgba(78, 168, 222, 0.20)"),   # 스카이 블루
    ("#84CC16", "rgba(132, 204, 22, 0.20)"),   # 라임
    ("#A78BFA", "rgba(167, 139, 250, 0.20)"),  # 바이올렛
]


def render_cards(items: list[dict]) -> str:
    sorted_items = sorted(items, key=lambda x: x["id"], reverse=True)
    parts = []
    for idx, it in enumerate(sorted_items):
        page_no = idx + 1
        page_label = f"{page_no}페이지"
        color, color_soft = PAGE_COLORS[idx % len(PAGE_COLORS)]
        steps_html = "".join(f"<li>{fmt(st)}</li>" for st in it.get("steps", []))
        targets_html = "".join(
            f'<span class="target-tag">#{esc(tg)}</span>' for tg in it.get("targets", [])
        )
        card_img = it.get("cardImage")
        visual_html = ""
        if card_img:
            visual_html = (
                f'<div class="card-visual-bar">'
                f'<button type="button" class="visual-toggle" data-visual="vis-{it["id"]}">🖼️ 쉬운 그림 카드로 보기</button>'
                f'<span class="visual-hint">클릭하면 1장 요약 그림이 열려요</span>'
                f"</div>"
                f'<div class="card-visual-box" id="vis-{it["id"]}">'
                f'<img src="{esc(card_img)}" alt="{esc(it["title"])} 그림 카드" loading="lazy" />'
                f"</div>"
            )
        src_text = esc(it.get("source", ""))
        src_url = it.get("sourceUrl", "")
        src_links = it.get("sourceLinks") or []
        source_html = ""
        if src_links:
            inner = " · ".join(
                f'<a href="{esc(lk.get("url", ""))}">{esc(lk.get("text", ""))}</a>'
                for lk in src_links
            )
            source_html = f'<div class="source-row"><b>출처:</b> {inner}</div>'
        elif src_text or src_url:
            if src_url:
                source_html = (
                    f'<div class="source-row"><b>출처:</b> '
                    f'<a href="{esc(src_url)}">{src_text or esc(src_url)}</a>'
                    f"</div>"
                )
            else:
                source_html = f'<div class="source-row"><b>출처:</b> <span>{src_text}</span></div>'

        search_blob = " ".join([
            it.get("title", ""),
            it.get("summary", ""),
            it.get("why", ""),
            it.get("effect", ""),
            it.get("category", ""),
            " ".join(it.get("steps", [])),
            " ".join(it.get("targets", [])),
            it.get("source", ""),
        ])
        parts.append(
            f'<article class="card" data-page="{page_no}" data-cat="{esc(it.get("category", ""))}" '
            f'data-date="{esc(it.get("date", ""))}" data-search="{esc(search_blob)}" '
            f'style="--pc:{color};--pc-soft:{color_soft};">'
            f'<div class="card-top"><div class="badges">'
            f'<span class="num">{page_label}</span>'
            f'<span class="cat">{esc(it.get("category", ""))}</span>'
            f'</div><span class="date-tag">{esc(it.get("date", ""))}</span></div>'
            f'<h2>{esc(it.get("title", ""))}</h2>'
            f"{visual_html}"
            f'<p class="summary">{fmt(it.get("summary", ""))}</p>'
            f'<div class="box"><div class="box-title">💡 왜 술 소비량이 늘까요?</div>{fmt(it.get("why", ""))}</div>'
            f'<div class="box"><div class="box-title">✅ 매장에서 바로 할 준비</div><ol class="steps">{steps_html}</ol></div>'
            f'<div class="effect"><b>기대 효과:</b> {fmt(it.get("effect", ""))}</div>'
            f'<div class="targets">{targets_html}</div>'
            f"{source_html}"
            f"</article>"
        )
    parts.append('<div class="empty" id="guideEmpty" style="display:none;">조건에 맞는 가이드가 아직 없어요.</div>')
    return "\n".join(parts)


def main():
    data_raw = (ROOT / "data.js").read_text(encoding="utf-8")
    m = re.search(r"window\.GUIDE_DATA\s*=\s*(\{.*\})\s*;?\s*$", data_raw, re.S)
    assert m, "Could not parse GUIDE_DATA"
    data = json.loads(m.group(1))

    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    cards_html = render_cards(data.get("items", []))
    new_index, n = re.subn(
        r'<div class="list" id="guideList">.*?</div>\s*\n\s*<section class="new-sec"',
        f'<div class="list" id="guideList">\n{cards_html}\n    </div>\n\n    <section class="new-sec"',
        index_html,
        count=1,
        flags=re.S,
    )
    assert n == 1, "Could not find #guideList block"

    nc_path = ROOT / "namecard_joosangdon.jpg"
    if nc_path.exists():
        b64 = base64.b64encode(nc_path.read_bytes()).decode("ascii")
        nc_script = f'<script id="namecardDataScript">window.NAMECARD_DATA_URL = "data:image/jpeg;base64,{b64}";</script>'
        new_index = re.sub(
            r'<script id="namecardDataScript">.*?</script>',
            lambda _m: nc_script,
            new_index,
            count=1,
            flags=re.S,
        )

    (ROOT / "index.html").write_text(new_index, encoding="utf-8")

    # Build standalone deploy HTML
    app_js = (ROOT / "app.js").read_text(encoding="utf-8")
    deploy_html = new_index
    deploy_data = data_raw
    deploy_app = app_js

    imgs = {"donglim_logo.jpg", "hero_truck.jpg", "liquor_wok_oneshot.jpg"}
    for it in data.get("items", []):
        if it.get("cardImage"):
            imgs.add(it["cardImage"])
    for lq in data.get("newLiquors", []):
        if lq.get("image"):
            imgs.add(lq["image"])
    for rc in data.get("recommendedLiquors", []):
        if rc.get("image"):
            imgs.add(rc["image"])

    for img in sorted(imgs):
        deploy_html = deploy_html.replace(f'"{img}"', f'"{RAW_BASE}{img}"')
        deploy_data = deploy_data.replace(f'"{img}"', f'"{RAW_BASE}{img}"')
        deploy_app = deploy_app.replace(f'"{img}"', f'"{RAW_BASE}{img}"')

    deploy_html = deploy_html.replace('<script src="data.js"></script>', f"<script>\n{deploy_data}\n</script>")
    deploy_html = deploy_html.replace('<script src="app.js"></script>', f"<script>\n{deploy_app}\n</script>")
    (DEPLOY / "index.html").write_text(deploy_html, encoding="utf-8")
    print(f"Built static index.html ({len(new_index)} bytes) and deploy index.html ({len(deploy_html)} bytes)")


if __name__ == "__main__":
    main()
