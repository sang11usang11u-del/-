(function () {
  var data = window.GUIDE_DATA || { updatedAt: "", items: [] };
  var items = (data.items || []).slice().sort(function (a, b) {
    return b.id - a.id;
  });

  var CATEGORIES = [
    "전체",
    "메뉴·페어링",
    "온도·서빙품질",
    "접객·추가주문",
    "진열·시각유도",
    "프로모션·세트",
    "단골·재방문",
    "매출·원가관리"
  ];

  var state = {
    cat: "전체",
    date: "all",
    q: ""
  };

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ==핵심 문구== 를 아쿠아 포인트 밑줄로 변환
  function fmt(s) {
    return esc(s).replace(/==([^=]+)==/g, '<span class="pt">$1</span>');
  }

  function dateShort(v) {
    var m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? m[2] + "." + m[3] : String(v || "");
  }

  function dates() {
    var out = [];
    items.forEach(function (it) {
      if (out.indexOf(it.date) === -1) out.push(it.date);
    });
    return out;
  }

  /* --- 히어로 지표 --- */
  function renderStats() {
    var el = document.getElementById("statsRow");
    if (!el) return;
    var dayCount = dates().length;
    el.innerHTML =
      '<div class="stat"><b>' + items.length + '</b><span>실전 가이드</span></div>' +
      '<div class="stat"><b id="statFr">3</b><span>추천 프랜차이즈</span></div>' +
      '<div class="stat"><b>매일</b><span>09:30 업데이트</span></div>';
    var meta = document.getElementById("updatedAt");
    if (meta) {
      meta.textContent = "누적 " + items.length + "건 · " + dayCount + "일째 기록 중 · 최근 " + (data.updatedAt || "-");
    }
  }

  /* --- 날짜 선택 --- */
  function renderDates() {
    var sel = document.getElementById("dateSelect");
    if (!sel) return;
    dates().forEach(function (d) {
      var opt = document.createElement("option");
      opt.value = d;
      opt.textContent = d.replace(/-/g, ".") + " 등록";
      sel.appendChild(opt);
    });
  }

  /* --- 카테고리 칩 --- */
  function renderChips() {
    var el = document.getElementById("catChips");
    if (!el) return;
    el.innerHTML = CATEGORIES.map(function (c) {
      var cnt = c === "전체"
        ? items.length
        : items.filter(function (it) { return it.category === c; }).length;
      if (c !== "전체" && cnt === 0) return "";
      return '<button type="button" class="chip' + (state.cat === c ? " active" : "") +
        '" data-cat="' + esc(c) + '">' + esc(c) +
        (c === "전체" ? " " + cnt : "") + "</button>";
    }).join("");
  }

  /* --- 목록 필터 --- */
  function renderList() {
    var q = state.q.trim().toLowerCase();
    var cards = Array.prototype.slice.call(document.querySelectorAll("#guideList > article.card"));
    var shown = 0;
    cards.forEach(function (card) {
      var cCat = card.getAttribute("data-cat") || "";
      var cDate = card.getAttribute("data-date") || "";
      var cHay = (card.getAttribute("data-search") || "").toLowerCase();
      var ok = true;
      if (state.cat !== "전체" && cCat !== state.cat) ok = false;
      if (ok && state.date !== "all" && cDate !== state.date) ok = false;
      if (ok && q && cHay.indexOf(q) === -1) ok = false;
      card.style.display = ok ? "" : "none";
      if (ok) shown++;
    });

    var cnt = document.getElementById("countLabel");
    if (cnt) cnt.textContent = shown === items.length
      ? "가이드 " + items.length + "건"
      : "가이드 " + shown + "건 (전체 " + items.length + "건)";
    var emptyEl = document.getElementById("guideEmpty");
    if (emptyEl) emptyEl.style.display = shown === 0 ? "" : "none";
  }

  var chipsEl = document.getElementById("catChips");
  if (chipsEl) {
    chipsEl.addEventListener("click", function (e) {
      var btn = e.target.closest(".chip");
      if (!btn) return;
      state.cat = btn.getAttribute("data-cat");
      renderChips();
      renderList();
    });
  }

  var dateEl = document.getElementById("dateSelect");
  if (dateEl) {
    dateEl.addEventListener("change", function (e) {
      state.date = e.target.value;
      renderList();
    });
  }

  var searchEl = document.getElementById("searchInput");
  if (searchEl) {
    searchEl.addEventListener("input", function (e) {
      state.q = e.target.value;
      renderList();
    });
  }

  /* --- 상세 펼치기 · 이미지 크게 보기 --- */
  var imgModal = document.getElementById("imgModal");
  var imgModalSrc = document.getElementById("imgModalSrc");
  var imgModalClose = document.getElementById("imgModalClose");

  function openImage(src) {
    if (!imgModal || !imgModalSrc || !src) return;
    imgModalSrc.src = src;
    imgModal.classList.add("open");
  }

  document.addEventListener("click", function (e) {
    var toggle = e.target.closest(".card-toggle");
    if (toggle) {
      var box = document.getElementById(toggle.getAttribute("data-detail"));
      if (!box) return;
      var isOpen = box.classList.toggle("open");
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      var label = toggle.querySelector(".ct-label");
      if (label) {
        var openText = label.getAttribute("data-open") || "접기";
        var closeText = label.getAttribute("data-closed") || "자세히 · 그림 카드";
        label.textContent = isOpen ? openText : closeText;
      }
      return;
    }
    var zoomable = e.target.closest(".dt-fig img, .rec-media img, #namecardPreview img");
    if (zoomable) openImage(zoomable.src);
  });

  if (imgModal && imgModalClose) {
    imgModalClose.addEventListener("click", function () { imgModal.classList.remove("open"); });
    imgModal.addEventListener("click", function (e) {
      if (e.target === imgModal) imgModal.classList.remove("open");
    });
  }

  /* --- 신상·최신 주류 --- */
  var liquors = Array.isArray(data.newLiquors) ? data.newLiquors : [];
  var trackEl = document.getElementById("liquorTrack");
  var prevBtn = document.getElementById("liquorPrev");
  var nextBtn = document.getElementById("liquorNext");

  // note 안의 "추천 업종: ..." 줄은 태그로, 나머지는 소개 문장으로 나눈다.
  function splitNote(note) {
    var desc = "", targets = [];
    String(note || "").split(/\n{2,}/).forEach(function (part) {
      var p = part.trim();
      if (!p) return;
      var plain = p.replace(/==/g, "");
      var m = plain.match(/^추천\s*업종\s*[:：]\s*(.+)$/);
      if (m) {
        targets = m[1].split(/[·,、]/).map(function (s) { return s.trim(); }).filter(Boolean);
      } else {
        desc = desc ? desc + " " + p : p;
      }
    });
    return { desc: desc, targets: targets };
  }

  function renderLiquors() {
    if (!trackEl) return;
    if (!liquors.length) {
      trackEl.innerHTML = '<div class="empty" style="width:100%;">등록된 신상 주류가 아직 없어요.</div>';
      return;
    }
    trackEl.innerHTML = liquors.map(function (item) {
      var specsHtml = (item.specs || []).map(function (sp) {
        return '<div class="spec-item">' + esc(sp.label) + '<b>' + esc(sp.value) + "</b></div>";
      }).join("");
      var split = splitNote(item.note);
      var tagsHtml = split.targets.map(function (t) {
        return '<span class="tag">#' + esc(t) + "</span>";
      }).join("");
      return (
        '<article class="liquor-card">' +
          (item.image
            ? '<div class="liquor-img-wrap"><img class="liquor-img" src="' + esc(item.image) +
              '" alt="' + esc(item.title) + '" loading="lazy" /></div>'
            : "") +
          '<div class="liquor-body">' +
            '<div class="liquor-meta">' +
              '<span class="liquor-new">NEW</span>' +
              '<span>' + esc(item.brand || "") + "</span>" +
              '<span class="liquor-date">' + esc(dateShort(item.date)) + "</span>" +
            "</div>" +
            '<h3 class="liquor-title">' + esc(item.title) + "</h3>" +
            (item.tagline ? '<p class="liquor-tagline">' + fmt(item.tagline) + "</p>" : "") +
            (specsHtml ? '<div class="spec-grid">' + specsHtml + "</div>" : "") +
            (split.desc ? '<p class="liquor-desc">' + fmt(split.desc) + "</p>" : "") +
            (tagsHtml ? '<div class="dt-tags">' + tagsHtml + "</div>" : "") +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  if (prevBtn && trackEl) {
    prevBtn.addEventListener("click", function () {
      trackEl.scrollBy({ left: -300, behavior: "smooth" });
    });
  }
  if (nextBtn && trackEl) {
    nextBtn.addEventListener("click", function () {
      trackEl.scrollBy({ left: 300, behavior: "smooth" });
    });
  }

  renderLiquors();

  /* --- 추천 주류 --- */
  var recGrid = document.getElementById("recGrid");
  var recs = Array.isArray(data.recommendedLiquors) ? data.recommendedLiquors : [];

  function shortSub(s) {
    // "용량 2.7L · 알코올 40% · 클린 보드카(61.2%) 정통 일본식 사와 베이스" → 앞 2~3개만
    var parts = String(s || "").split("·").map(function (x) { return x.trim(); }).filter(Boolean);
    return parts.slice(0, 3).join(" · ");
  }

  if (recGrid) {
    if (recs.length === 0) {
      recGrid.innerHTML = '<div class="empty">주상돈 상무님이 직접 선별해 올리시는 추천 주류가 이곳에 표시됩니다.</div>';
    } else {
      recGrid.innerHTML = recs.map(function (r, idx) {
        var specsHtml = (r.specs || []).map(function (sp) {
          return '<div class="spec-item">' + esc(sp.label) + '<b>' + esc(sp.value) + "</b></div>";
        }).join("");
        var benefits = r.benefits || [];
        var benefitsHtml = benefits.length
          ? '<button type="button" class="card-toggle" data-detail="recBenefits-' + idx +
            '" aria-expanded="false" aria-controls="recBenefits-' + idx + '">' +
            '<span class="ct-label" data-open="접기" data-closed="매장 혜택 ' + benefits.length + '가지 보기">매장 혜택 ' + benefits.length + '가지 보기</span>' +
            '<span class="ct-chev" aria-hidden="true">⌄</span></button>' +
            '<div class="card-detail" id="recBenefits-' + idx + '"><div class="rec-benefits">' +
            benefits.map(function (b) { return '<div class="rec-benefit">' + esc(b) + "</div>"; }).join("") +
            "</div></div>"
          : "";
        var tgs = (r.targets || []).map(function (t) {
          return '<span class="tag">#' + esc(t) + "</span>";
        }).join("");
        var imgHtml = r.image
          ? '<div class="rec-media"><img src="' + esc(r.image) + '" alt="' + esc(r.title || "") + '" loading="lazy" /></div>'
          : "";
        var srcHtml = r.sourceUrl
          ? '<div class="dt-src">참고 · <a href="' + esc(r.sourceUrl) + '">리치사와 공식 제품 안내</a></div>'
          : "";
        return '<article class="rec-card">' +
          imgHtml +
          '<div class="rec-body">' +
          (r.badge ? '<span class="rec-badge">' + esc(r.badge) + "</span>" : "") +
          '<h3 class="rec-title">' + esc(r.title || "") + "</h3>" +
          (r.subtitle ? '<p class="rec-sub">' + esc(shortSub(r.subtitle)) + "</p>" : "") +
          (specsHtml ? '<div class="spec-grid">' + specsHtml + "</div>" : "") +
          (r.desc ? '<p class="rec-desc">' + esc(r.desc) + "</p>" : "") +
          benefitsHtml +
          (tgs ? '<div class="dt-tags">' + tgs + "</div>" : "") +
          srcHtml +
          "</div></article>";
      }).join("");
    }
  }

  /* --- 상단 공유 버튼 (브라우저: OS 공유 시트 / 카톡 인앱: 주소 복사+외부 브라우저 / 미니앱: 웹 주소 이동) --- */
  var shareBtn = document.getElementById("shareBtn");
  var PUBLIC_URL = "https://sang11usang11u-del.github.io/-liquor-guide/";
  var isKakao = /KAKAOTALK/i.test(navigator.userAgent || "");
  var kakaoShareModal = document.getElementById("kakaoShareModal");
  var kakaoOpenExternalBtn = document.getElementById("kakaoOpenExternalBtn");
  var kakaoShareCloseBtn = document.getElementById("kakaoShareCloseBtn");
  var kakaoCopyMsg = document.getElementById("kakaoCopyMsg");

  function copyPublicUrl() {
    var copied = false;
    try {
      var ta = document.createElement("textarea");
      ta.value = PUBLIC_URL;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, PUBLIC_URL.length);
      copied = document.execCommand("copy");
      document.body.removeChild(ta);
    } catch (err) {}
    return copied;
  }

  if (shareBtn) {
    shareBtn.addEventListener("click", function (e) {
      if (navigator.share) {
        e.preventDefault();
        navigator.share({
          title: "주류 가이드 · 동림주류 주류해결사",
          url: PUBLIC_URL
        }).catch(function () {});
        return;
      }
      if (isKakao && kakaoShareModal) {
        e.preventDefault();
        if (kakaoOpenExternalBtn) {
          kakaoOpenExternalBtn.setAttribute("href", "kakaotalk://web/openExternal?url=" + encodeURIComponent(PUBLIC_URL));
        }
        var ok = copyPublicUrl();
        if (kakaoCopyMsg) {
          kakaoCopyMsg.innerHTML = ok
            ? "페이지 주소가 복사되었어요.<br />카톡 대화창에 붙여넣어 공유하세요."
            : "아래 버튼을 눌러 외부 브라우저로 열면<br />카톡 공유 창이 바로 뜹니다.";
        }
        kakaoShareModal.classList.add("open");
      }
    });
  }

  if (kakaoShareCloseBtn && kakaoShareModal) {
    kakaoShareCloseBtn.addEventListener("click", function () {
      kakaoShareModal.classList.remove("open");
    });
    kakaoShareModal.addEventListener("click", function (e) {
      if (e.target === kakaoShareModal) kakaoShareModal.classList.remove("open");
    });
  }

  /* --- 명함 공유 --- */
  var dlLink = document.getElementById("downloadNamecardBtn");
  var namecardImg = document.getElementById("namecardImg");
  var namecardBlob = null;

  function dataUrlToBlob(dataUrl) {
    try {
      var parts = dataUrl.split(",");
      var mime = (parts[0].match(/:(.*?);/) || [])[1] || "image/jpeg";
      var bin = atob(parts[1]);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: mime });
    } catch (e) {
      return null;
    }
  }

  function setupNamecardDownload() {
    if (!dlLink) return;
    if (window.NAMECARD_DATA_URL && window.NAMECARD_DATA_URL.indexOf("data:") === 0) {
      namecardBlob = dataUrlToBlob(window.NAMECARD_DATA_URL);
      dlLink.setAttribute("href", namecardBlob ? URL.createObjectURL(namecardBlob) : window.NAMECARD_DATA_URL);
      return;
    }
    if (!namecardImg || !namecardImg.naturalWidth) return;
    try {
      var cv = document.createElement("canvas");
      cv.width = namecardImg.naturalWidth;
      cv.height = namecardImg.naturalHeight;
      cv.getContext("2d").drawImage(namecardImg, 0, 0);
      var dUrl = cv.toDataURL("image/jpeg", 0.92);
      namecardBlob = dataUrlToBlob(dUrl);
      dlLink.setAttribute("href", namecardBlob ? URL.createObjectURL(namecardBlob) : dUrl);
    } catch (e) {}
  }

  setupNamecardDownload();
  if (namecardImg && !window.NAMECARD_DATA_URL) {
    if (namecardImg.complete) setupNamecardDownload();
    else namecardImg.addEventListener("load", setupNamecardDownload);
  }

  if (dlLink) {
    dlLink.addEventListener("click", function (e) {
      if (navigator.share) {
        if (namecardBlob && typeof File !== "undefined") {
          try {
            var file = new File([namecardBlob], "동림주류_주상돈상무_명함.jpg", { type: "image/jpeg" });
            if (!navigator.canShare || navigator.canShare({ files: [file] })) {
              e.preventDefault();
              navigator.share({
                title: "동림주류 주상돈 상무 명함",
                files: [file]
              }).catch(function () {});
              return;
            }
          } catch (err) {}
        }
        e.preventDefault();
        navigator.share({
          title: "동림주류 주상돈 상무 명함",
          url: PUBLIC_URL + "#namecard-share"
        }).catch(function () {});
        return;
      }
      if (isKakao && kakaoShareModal) {
        e.preventDefault();
        if (kakaoOpenExternalBtn) {
          kakaoOpenExternalBtn.setAttribute("href", "kakaotalk://web/openExternal?url=" + encodeURIComponent(PUBLIC_URL + "#namecard-share"));
        }
        copyPublicUrl();
        kakaoShareModal.classList.add("open");
      }
    });
  }

  renderStats();
  renderDates();
  renderChips();
  renderList();
})();
