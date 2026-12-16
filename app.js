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
    "단골·재방문"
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
    var dates = [];
    items.forEach(function (it) {
      if (dates.indexOf(it.date) === -1) dates.push(it.date);
    });
    var el = document.getElementById("statsRow");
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
    var filtered = items.filter(function (it) {
      if (state.cat !== "전체" && it.category !== state.cat) return false;
      if (state.date !== "all" && it.date !== state.date) return false;
      if (!q) return true;
      var hay = [
        it.title, it.summary, it.why, it.effect, it.category,
        (it.steps || []).join(" "),
        (it.targets || []).join(" ")
      ].join(" ").toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    document.getElementById("countLabel").textContent = "표시 중 " + filtered.length + "건 / 전체 " + items.length + "건";
    var listEl = document.getElementById("guideList");
    if (!filtered.length) {
      listEl.innerHTML = '<div class="empty">조건에 맞는 가이드가 아직 없어요.</div>';
      return;
    }

    listEl.innerHTML = filtered.map(function (it) {
      var num = String(it.id).padStart(2, "0");
      var stepsHtml = (it.steps || []).map(function (st) {
        return "<li>" + fmt(st) + "</li>";
      }).join("");
      var targetsHtml = (it.targets || []).map(function (tg) {
        return '<span class="target-tag">#' + esc(tg) + "</span>";
      }).join("");

      return (
        '<article class="card">' +
          '<div class="card-top">' +
            '<div class="badges">' +
              '<span class="num">#' + num + "</span>" +
              '<span class="cat">' + esc(it.category) + "</span>" +
            "</div>" +
            '<span class="date-tag">' + esc(it.date) + "</span>" +
          "</div>" +
          "<h2>" + esc(it.title) + "</h2>" +
          '<p class="summary">' + fmt(it.summary) + "</p>" +
          '<div class="box"><div class="box-title">💡 왜 술 소비량이 늘까요?</div>' + fmt(it.why) + "</div>" +
          '<div class="box"><div class="box-title">✅ 매장에서 바로 할 준비</div><ol class="steps">' + stepsHtml + "</ol></div>" +
          '<div class="effect"><b>기대 효과:</b> ' + fmt(it.effect) + "</div>" +
          '<div class="targets">' + targetsHtml + "</div>" +
        "</article>"
      );
    }).join("");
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

  // --- 상단 공유 / 주소 복사 버튼 ---
  var shareBtn = document.getElementById("shareBtn");
  var PUBLIC_URL = "https://sang11usang11u-del.github.io/-/";
  if (shareBtn) {
    shareBtn.addEventListener("click", function () {
      if (navigator.share) {
        navigator.share({
          title: "주류 소비 증대 매장 실전 가이드 · 주류해결사",
          text: "동림주류 주상돈 상무가 전하는 매장 주류 소비 증대 실전 가이드",
          url: PUBLIC_URL
        }).catch(function () {});
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(PUBLIC_URL).then(function () {
          shareBtn.textContent = "✓ 복사됨!";
          setTimeout(function () { shareBtn.textContent = "🔗 공유"; }, 2200);
        }).catch(function () {});
      }
    });
  }
})();
