# -*- coding: utf-8 -*-
"""Build static <a href> cards into work/alcohol-sales-guide/index.html and work/gh_pages_deploy/index.html."""
import base64
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent / "alcohol-sales-guide"
DEPLOY = pathlib.Path(__file__).resolve().parent
RAW_BASE = "https://raw.githubusercontent.com/sang11usang11u-del/-liquor-guide/main/"


def esc(s: str) -> str:
    return html.escape(str(s or ""), quote=True)


def fmt(s: str) -> str:
    return re.sub(r"==([^=]+)==", r'<span class="pt">\1</span>', esc(s))


def short_line(it: dict) -> str:
    """한 줄 요약: short 필드가 있으면 사용, 없으면 summary 첫 문장으로 줄인다."""
    if it.get("short"):
        return str(it["short"])
    s = re.sub(r"==([^=]+)==", r"\1", str(it.get("summary") or "")).strip()
    if len(s) <= 64:
        return s
    for i, ch in enumerate(s[:80]):
        if ch in ".。!?" and i >= 22:
            return s[: i + 1]
    cut = s[:65]
    if " " in cut:
        cut = cut[: cut.rfind(" ")]
    return cut + "…"


def date_short(value: str) -> str:
    m = re.match(r"\d{4}-(\d{2})-(\d{2})", str(value or ""))
    return f"{m.group(1)}.{m.group(2)}" if m else str(value or "")


def render_source(it: dict) -> str:
    src_text = esc(it.get("source", ""))
    src_url = it.get("sourceUrl", "")
    src_links = it.get("sourceLinks") or []
    if src_links:
        inner = "".join(
            f'<a href="{esc(lk.get("url", ""))}">{esc(lk.get("text", ""))}</a>'
            for lk in src_links
        )
        return f'<div class="dt-src">출처 · {inner}</div>'
    if src_url:
        label = src_text or esc(src_url)
        return f'<div class="dt-src">출처 · <a href="{esc(src_url)}">{label}</a></div>'
    if src_text:
        return f'<div class="dt-src">출처 · {src_text}</div>'
    return ""


def render_cards(items: list[dict]) -> str:
    """심플 카드: 번호·카테고리 + 굵은 제목 + 한 줄 요약 + 실행 3줄.
    긴 설명(근거·왜·기대효과·그림 카드)은 눌러서 펼치는 상세 영역으로 접는다.
    구역 구분선은 CSS가 맡는다: .card-head/.card-line 아래 1px solid,
    .card-steps li 마다 1px dashed, .dt-block·.dt-tags·.dt-fig 위 1px dashed."""
    sorted_items = sorted(items, key=lambda x: x.get("id", 0), reverse=True)
    parts = []
    for it in sorted_items:
        num = str(it["id"]).zfill(2)
        detail_id = f"d-{it['id']}"
        steps = it.get("shortSteps") or it.get("steps") or []
        steps_html = "".join(
            f"<li><i>{n}</i><span>{fmt(st)}</span></li>" for n, st in enumerate(steps[:3], 1)
        )
        targets_html = "".join(
            f'<span class="tag">#{esc(tg)}</span>' for tg in it.get("targets", [])
        )

        detail_parts = []
        if it.get("why"):
            detail_parts.append(
                f'<div class="dt-block"><h4>왜 늘까요?</h4><p>{fmt(it.get("why"))}</p></div>'
            )
        if it.get("summary"):
            detail_parts.append(
                f'<div class="dt-block"><h4>근거 데이터</h4><p>{fmt(it.get("summary"))}</p></div>'
            )
        if it.get("effect"):
            detail_parts.append(
                f'<div class="dt-block"><h4>기대 효과</h4><p>{fmt(it.get("effect"))}</p></div>'
            )
        if targets_html:
            detail_parts.append(f'<div class="dt-tags">{targets_html}</div>')
        detail_parts.append(render_source(it))
        card_img = it.get("cardImage")
        if card_img:
            detail_parts.append(
                f'<figure class="dt-fig"><img src="{esc(card_img)}" '
                f'alt="{esc(it.get("title", ""))} 그림 카드" loading="lazy" />'
                f'<figcaption>#{num} 그림 카드 · 눌러서 크게 보기</figcaption></figure>'
            )
        detail_html = "".join(p for p in detail_parts if p)

        search_blob = " ".join(
            [
                it.get("title", ""),
                it.get("short", ""),
                it.get("summary", ""),
                it.get("why", ""),
                it.get("effect", ""),
                it.get("category", ""),
                " ".join(it.get("steps", [])),
                " ".join(it.get("shortSteps", [])),
                " ".join(it.get("targets", [])),
                it.get("source", ""),
            ]
        )
        parts.append(
            f'<article class="card" data-cat="{esc(it.get("category", ""))}" '
            f'data-date="{esc(it.get("date", ""))}" data-search="{esc(search_blob)}">'
            f'<div class="card-head">'
            f'<span class="num">#{num}</span>'
            f'<span class="cat">{esc(it.get("category", ""))}</span>'
            f'<span class="date">{esc(date_short(it.get("date", "")))}</span>'
            f"</div>"
            f'<h3 class="card-title">{esc(it.get("title", ""))}</h3>'
            f'<p class="card-line">{fmt(short_line(it))}</p>'
            f'<ol class="card-steps">{steps_html}</ol>'
            f'<button type="button" class="card-toggle" data-detail="{detail_id}" '
            f'aria-expanded="false" aria-controls="{detail_id}">'
            f'<span class="ct-label">자세히 · 그림 카드</span>'
            f'<span class="ct-chev" aria-hidden="true">⌄</span>'
            f"</button>"
            f'<div class="card-detail" id="{detail_id}">{detail_html}</div>'
            f"</article>"
        )
    return "\n".join(parts)


def main():
    data_raw = (ROOT / "data.js").read_text(encoding="utf-8")
    m = re.search(r"window\.GUIDE_DATA\s*=\s*(\{.*\})\s*;?\s*$", data_raw, re.S)
    assert m, "Could not parse GUIDE_DATA"
    data = json.loads(m.group(1))

    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    cards_html = render_cards(data.get("items", []))
    new_index, n = re.subn(
        r"<!-- GUIDE_CARDS_START -->.*?<!-- GUIDE_CARDS_END -->",
        lambda _m: "<!-- GUIDE_CARDS_START -->\n" + cards_html + "\n        <!-- GUIDE_CARDS_END -->",
        index_html,
        count=1,
        flags=re.S,
    )
    if n != 1:
        # 예전 구조(#guideList ~ section.new-sec) 백업 호환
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

    imgs = {
        "donglim_logo.jpg",
        "hero_truck.jpg",
        "liquor_wok_oneshot.jpg",
        "franchise_tudari.jpg",
        "franchise_gukje.jpg",
        "franchise_gaeum.jpg",
    }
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
