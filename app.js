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

  // ==핵심 문구== 를 눈에 띄는 포인트 밑줄로 변환
  function fmt(s) {
    return esc(s).replace(/==([^=]+)==/g, '<span class="pt">$1</span>');
  }

  function renderStats() {
    var el = document.getElementById("statsRow");
    if (!el) return;
    var dates = [];
    items.forEach(function (it) {
      if (dates.indexOf(it.date) === -1) dates.push(it.date);
    });
    el.innerHTML =
      '<div class="stat-pill"><span>누적 가이드</span><b class="gold">' + items.length + '건</b></div>' +
      '<div class="stat-pill"><span>축적 일수</span><b>' + dates.length + '일 차</b></div>' +
      '<div class="stat-pill"><span>최근 업데이트</span><b>' + esc(data.updatedAt || "-") + '</b></div>';
  }

  function renderDates() {
    var dates = [];
    items.forEach(function (it) {
      if (dates.indexOf(it.date) === -1) dates.push(it.date);
    });
    var sel = document.getElementById("dateSelect");
    dates.forEach(function (d) {
      var opt = document.createElement("option");
      opt.value = d;
      opt.textContent = d + " 등록";
      sel.appendChild(opt);
    });
  }

  function renderChips() {
    var el = document.getElementById("catChips");
    el.innerHTML = CATEGORIES.map(function (c) {
      var cnt = c === "전체"
        ? items.length
        : items.filter(function (it) { return it.category === c; }).length;
      return '<button class="chip' + (state.cat === c ? " active" : "") + '" data-cat="' + esc(c) + '">' +
        esc(c) + " (" + cnt + ")</button>";
    }).join("");
  }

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

    document.getElementById("countLabel").textContent = "표시 중 " + shown + "건 / 전체 " + items.length + "건";
    var emptyEl = document.getElementById("guideEmpty");
    if (emptyEl) emptyEl.style.display = shown === 0 ? "" : "none";
  }

  document.getElementById("catChips").addEventListener("click", function (e) {
    var btn = e.target.closest(".chip");
    if (!btn) return;
    state.cat = btn.getAttribute("data-cat");
    renderChips();
    renderList();
  });

  document.getElementById("dateSelect").addEventListener("change", function (e) {
    state.date = e.target.value;
    renderList();
  });

  document.getElementById("searchInput").addEventListener("input", function (e) {
    state.q = e.target.value;
    renderList();
  });

  var imgModal = document.getElementById("imgModal");
  var imgModalSrc = document.getElementById("imgModalSrc");
  var imgModalClose = document.getElementById("imgModalClose");

  document.getElementById("guideList").addEventListener("click", function (e) {
    var btn = e.target.closest(".visual-toggle");
    if (btn) {
      var id = btn.getAttribute("data-visual");
      var box = document.getElementById(id);
      if (box) {
        var isOpen = box.classList.toggle("open");
        btn.classList.toggle("open", isOpen);
        btn.textContent = isOpen ? "🖼️ 그림 카드 접기" : "🖼️ 쉬운 그림 카드로 보기";
      }
      return;
    }
    var img = e.target.closest(".card-visual-box img");
    if (img && imgModal && imgModalSrc) {
      imgModalSrc.src = img.src;
      imgModal.classList.add("open");
    }
  });

  if (imgModal && imgModalClose) {
    imgModalClose.addEventListener("click", function () { imgModal.classList.remove("open"); });
    imgModal.addEventListener("click", function (e) {
      if (e.target === imgModal) imgModal.classList.remove("open");
    });
  }

  renderStats();
  renderDates();
  renderChips();
  renderList();

  // --- 신상·최신 주류 가로 스크롤 ---
  var liquors = Array.isArray(data.newLiquors) ? data.newLiquors : [];
  var trackEl = document.getElementById("liquorTrack");
  var prevBtn = document.getElementById("liquorPrev");
  var nextBtn = document.getElementById("liquorNext");

  function renderLiquors() {
    if (!trackEl) return;
    if (!liquors.length) {
      trackEl.innerHTML = '<div class="empty" style="width:100%;">등록된 신상 주류가 아직 없어요.</div>';
      return;
    }
    trackEl.innerHTML = liquors.map(function (item) {
      var specsHtml = (item.specs || []).map(function (sp) {
        return '<div class="spec-item"><span>' + esc(sp.label) + '</span><b>' + esc(sp.value) + '</b></div>';
      }).join("");
      return (
        '<article class="liquor-card">' +
          (item.image
            ? '<div class="liquor-img-wrap"><img class="liquor-img" src="' + esc(item.image) + '" alt="' + esc(item.title) + '" /></div>'
            : "") +
          '<div class="liquor-body">' +
            '<div class="liquor-meta">' +
              '<div><span class="liquor-tag">NEW</span>' + (item.brand ? ' · ' + esc(item.brand) : '') + '</div>' +
              '<span>' + esc(item.date || "") + '</span>' +
            '</div>' +
            '<h3 class="liquor-title">' + esc(item.title) + '</h3>' +
            (item.tagline ? '<p class="liquor-tagline">' + fmt(item.tagline) + '</p>' : '') +
            (specsHtml ? '<div class="spec-grid">' + specsHtml + '</div>' : '') +
            (item.note ? '<p class="liquor-note">' + fmt(item.note) + '</p>' : '') +
          '</div>' +
        '</article>'
      );
    }).join("");
  }

  if (prevBtn && trackEl) {
    prevBtn.addEventListener("click", function () {
      trackEl.scrollBy({ left: -340, behavior: "smooth" });
    });
  }
  if (nextBtn && trackEl) {
    nextBtn.addEventListener("click", function () {
      trackEl.scrollBy({ left: 340, behavior: "smooth" });
    });
  }

  renderLiquors();

  // --- 추천 주류 라인업 ---
  var recGrid = document.getElementById("recGrid");
  var recs = Array.isArray(data.recommendedLiquors) ? data.recommendedLiquors : [];
  if (recGrid) {
    if (recs.length === 0) {
      recGrid.innerHTML = '<div class="empty" style="grid-column:1/-1;margin:0;">주상돈 상무님이 직접 선별해 올리시는 추천 주류가 이곳에 표시됩니다.</div>';
    } else {
      recGrid.innerHTML = recs.map(function (r) {
        var specsHtml = (r.specs || []).map(function (sp) {
          return '<div class="spec-item"><div class="spec-k">' + esc(sp.label) + '</div><div class="spec-v">' + esc(sp.value) + '</div></div>';
        }).join("");
        var benefitsHtml = (r.benefits || []).length
          ? '<div class="rec-benefits"><div class="rec-benefits-title">✨ 지원 서비스 & 매장 혜택</div>' +
            r.benefits.map(function (b) { return '<div class="rec-benefit-item">' + esc(b) + "</div>"; }).join("") +
            "</div>"
          : "";
        var tgs = (r.targets || []).map(function (t) {
          return '<span class="rec-target">#' + esc(t) + "</span>";
        }).join("");
        var imgHtml = r.image
          ? '<div class="rec-img-wrap" data-zoom-src="' + esc(r.image) + '"><img class="rec-img" src="' + esc(r.image) + '" alt="' + esc(r.title || "") + '" /></div>'
          : "";
        var srcHtml = r.sourceUrl
          ? '<div class="source-row" style="margin-top:4px;padding-top:6px;"><b>참고:</b> <a href="' + esc(r.sourceUrl) + '">리치사와 공식 제품 안내</a></div>'
          : "";
        return '<article class="rec-card">' +
          '<span class="rec-badge">' + esc(r.badge || "") + "</span>" +
          '<div class="rec-title">' + esc(r.title || "") + "</div>" +
          '<div class="rec-sub">' + esc(r.subtitle || "") + "</div>" +
          imgHtml +
          (specsHtml ? '<div class="spec-grid">' + specsHtml + "</div>" : "") +
          '<div class="rec-desc">' + esc(r.desc || "") + "</div>" +
          benefitsHtml +
          '<div class="rec-targets">' + tgs + "</div>" +
          srcHtml +
        "</article>";
      }).join("");
      recGrid.querySelectorAll(".rec-img-wrap").forEach(function (wrap) {
        wrap.addEventListener("click", function () {
          var modal = document.getElementById("imgModal");
          var modalImg = document.getElementById("imgModalSrc");
          var imgEl = wrap.querySelector("img");
          if (modal && modalImg && imgEl) {
            modalImg.src = imgEl.src;
            modal.classList.add("open");
          }
        });
      });
    }
  }

  // --- 상단 공유 버튼 (브라우저: OS 공유 시트 / 카톡 인앱: 주소 자동 복사+외부 브라우저 열기 / 미니앱: 웹 주소 이동) ---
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
          title: "주류 소비 증대 매장 실전 가이드 · 주류해결사",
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
            ? "페이지 주소가 복사되었어요!<br />카톡 대화창에 바로 붙여넣어 공유할 수 있습니다."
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

  var namecardPreview = document.getElementById("namecardPreview");
  var namecardImg = document.getElementById("namecardImg");
  if (namecardPreview && namecardImg) {
    namecardPreview.addEventListener("click", function () {
      var modal = document.getElementById("imgModal");
      var modalImg = document.getElementById("imgModalSrc");
      if (modal && modalImg) {
        modalImg.src = namecardImg.src;
        modal.classList.add("open");
      }
    });
  }

  // 명함 공유하기: 웹(navigator.share 파일 공유) + 미니앱(<a download> 공유 시트) 모두 지원
  var dlLink = document.getElementById("downloadNamecardBtn");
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
})();
