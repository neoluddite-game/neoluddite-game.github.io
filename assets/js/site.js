// 네오 러다이트 소개 사이트: 상단 막대, 나타나기, 지구 비교, 결단 고르기, 작전 지도, 엔딩 영상, 페이지 넘기기, 화면 크게 보기
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 상단 막대: 스크롤하면 아래 선을 보인다
  var top = document.getElementById('top');
  var onScroll = function () { top.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 나타나기: 화면에 들어오면 한 번만
  var items = document.querySelectorAll('.reveal');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  // 지구 비교: 범위 입력(키보드 화살표도 된다)으로 가운데 선을 옮긴다
  var cmp = document.querySelector('.compare');
  if (cmp) {
    var range = cmp.querySelector('input');
    var set = function () { cmp.style.setProperty('--pos', range.value + '%'); };
    range.addEventListener('input', set);
    set();
  }

  // 결단: 하나를 고르면 고른 쪽을 표시하고 두 선택의 결과를 모두 보여 준다. 다시 누르면 바꿀 수 있다.
  document.querySelectorAll('.deck').forEach(function (deck) {
    var opts = deck.querySelectorAll('.opt');
    opts.forEach(function (o) {
      o.addEventListener('click', function () {
        opts.forEach(function (x) { x.setAttribute('aria-pressed', x === o ? 'true' : 'false'); });
        deck.classList.add('is-chosen');
      });
    });
  });

  // 작전 지도: 목록의 거점에 마우스를 올리면 지도 위 같은 번호를 강조한다
  var pins = document.querySelectorAll('.map__pins li');
  document.querySelectorAll('.regions li').forEach(function (row) {
    var i = row.getAttribute('data-i');
    var on = function (v) {
      row.classList.toggle('is-on', v);
      pins.forEach(function (p) { if (p.getAttribute('data-i') === i) p.classList.toggle('is-on', v); });
    };
    row.addEventListener('mouseenter', function () { on(true); });
    row.addEventListener('mouseleave', function () { on(false); });
  });

  // 엔딩 영상: 누르기 전에는 스포일러 경고만. 재생하면 게임과 같은 시각에 관제 화면 자막, UFO 조준 꺾쇠, 마지막 화면 글을 띄운다.
  var ep = document.getElementById('ending-player');
  var ev = document.getElementById('ending-video');
  if (ep && ev) {
    var cl = function (v) { return v < 0 ? 0 : (v > 1 ? 1 : v); };
    var sm = function (a, b, x) { var t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    var oc = function (t) { t = cl(t); var u = 1 - t; return 1 - u * u * u; };
    var thou = function (n) { return String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',').replace(/^/, n < 0 ? '-' : ''); };
    var CAPS = [[0.5, 4.9], [5.9, 8.9], [9.2, 12.2], [12.7, 15.3], [15.5, 18.9], [19.1, 22.3]];
    var subOf = function (k, tv) {
      switch (k) {
        case 0: return '모든 전원 차단 · 지표 평균 기온 ' + Math.round(15 - 104 * sm(0.6, 5.0, tv)) + '°C';
        case 1: return '지름 약 2,400 km · 정지 궤도 진입';
        case 2: return '지표 온도 ' + thou(Math.round(-89 + 1329 * sm(9.1, 11.6, tv))) + '°C · 빙하 융해';
        case 3: return '외계 전력 주입 · 전력망 강제 재가동';
        case 4: return '지구 전력망 가동률 ' + Math.round(100 * cl((tv - 13.17) / 5.3)) + '%';
        default: return '강하 캡슐 ' + Math.round(260 * cl((tv - 17.0) / 3.7)) + '기 착륙 · 비행체 이탈';
      }
    };
    // 영상 속 UFO의 화면 위치 (게임 NeoEnding.cpp의 표: 영상 장 번호, x, y, 원반 반지름)
    var UFO = '380,569,263,188;390,528,285,176;400,489,303,167;410,453,318,160;420,421,330,156;430,395,339,154;440,375,347,154;450,362,354,155;460,353,361,156;470,347,366,159;480,343,368,161;490,340,370,163;500,336,371,165;510,334,371,166;520,332,371,167;530,330,371,167;540,328,371,168;550,327,371,168;560,325,370,169;570,324,370,169;580,323,370,170;590,322,370,170;600,320,370,170'
      .split(';').map(function (r) { return r.split(',').map(Number); });
    var ufoAt = function (f) {
      if (f <= UFO[0][0]) return UFO[0];
      for (var i = 0; i + 1 < UFO.length; i++) {
        var a = UFO[i], b = UFO[i + 1];
        if (f <= b[0]) { var u = (f - a[0]) / (b[0] - a[0]); return [f, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]; }
      }
      return UFO[UFO.length - 1];
    };
    var caps = ep.querySelectorAll('.ecap'), ufo = ep.querySelector('.eufo'), ufoTag = ufo.querySelector('span');
    var card = ep.querySelector('.ecard'), bar = ep.querySelector('.ending__bar');
    var tog = document.getElementById('ending-toggle'), seek = document.getElementById('ending-seek');
    var mute = document.getElementById('ending-mute'), full = document.getElementById('ending-full');
    var timeEl = ep.querySelector('.ending__time');
    var endedAt = 0, raf = 0;
    var mmss = function (s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
    var icon = function (btn, id, label) { btn.querySelector('use').setAttribute('href', '#' + id); btn.setAttribute('aria-label', label); };
    var draw = function () {
      raf = 0;
      var dur = ev.duration || 24;
      var tv = ev.ended ? dur + (performance.now() - endedAt) / 1000 : ev.currentTime;
      for (var i = 0; i < caps.length; i++) {
        var c = CAPS[i], el = caps[i];
        var a = sm(c[0], c[0] + 0.3, tv) * (1 - sm(c[1] - 0.3, c[1], tv));
        el.style.opacity = a < 0.01 ? 0 : a;
        if (a >= 0.01) {
          el.style.setProperty('--slide', (14 * (1 - sm(c[0], c[0] + 0.45, tv))).toFixed(2));
          el.style.setProperty('--lw', (360 * oc((tv - c[0]) / 0.6)).toFixed(1));
          el.lastChild.textContent = subOf(i, tv);
        }
      }
      var la = sm(6.4, 6.6, tv) * (1 - sm(9.0, 9.3, tv));
      ufo.style.opacity = la < 0.01 ? 0 : la;
      if (la >= 0.01) {
        var p = ufoAt(1 + tv * 60), s = 1 + 0.9 * (1 - oc((tv - 6.4) / 0.55));
        var hw = p[3] * 0.62 * s + 10, hh = p[3] * 1.12 * s + 10, hot = tv >= 8;
        var blink = tv < 7 ? ((tv * 8) % 1 < 0.6 ? 1 : 0.35) : (hot ? 0.7 + 0.3 * Math.sin(tv * 30) : 1);
        ufo.style.left = ((p[1] - hw) / 19.2) + '%'; ufo.style.top = ((p[2] - hh) / 10.8) + '%';
        ufo.style.width = (2 * hw / 19.2) + '%'; ufo.style.height = (2 * hh / 10.8) + '%';
        ufo.style.setProperty('--c', hot ? '#ff6a50' : '#ffc46a');
        ufo.style.opacity = (0.92 * la * blink).toFixed(3);
        ufoTag.textContent = hot ? 'UFO-01 · 에너지 급상승' : 'UFO-01 · 추적 중';
      }
      var al = sm(22.8, 24.2, tv);
      card.style.setProperty('--al', al.toFixed(3));
      seek.value = Math.round(1000 * cl(ev.currentTime / dur));
      timeEl.textContent = mmss(ev.currentTime) + ' / ' + mmss(dur);
      if (!ev.paused || (ev.ended && al < 1)) raf = requestAnimationFrame(draw);
    };
    var kick = function () { if (!raf) raf = requestAnimationFrame(draw); };
    var sync = function () {
      if (ev.ended) icon(tog, 'i-replay', '다시 보기');
      else if (ev.paused) icon(tog, 'i-play', '재생');
      else icon(tog, 'i-pause', '일시정지');
    };
    var play = function () { var r = ev.play(); if (r && r.catch) r.catch(function () { sync(); }); };
    document.getElementById('ending-play').addEventListener('click', function () {
      ep.classList.add('is-on'); bar.hidden = false; ev.preload = 'auto';
      play(); tog.focus();
    });
    tog.addEventListener('click', function () { if (ev.paused || ev.ended) play(); else ev.pause(); });
    ev.addEventListener('click', function () { if (ep.classList.contains('is-on')) tog.click(); });
    ['play', 'pause', 'ended', 'seeked', 'loadedmetadata', 'timeupdate'].forEach(function (n) {
      ev.addEventListener(n, function () { if (n === 'ended') endedAt = performance.now(); sync(); kick(); });
    });
    seek.addEventListener('input', function () { if (ev.duration) { ev.currentTime = seek.value / 1000 * ev.duration; kick(); } });
    mute.addEventListener('click', function () {
      ev.muted = !ev.muted; mute.setAttribute('aria-pressed', String(ev.muted));
      icon(mute, ev.muted ? 'i-mute' : 'i-vol', ev.muted ? '소리 켜기' : '소리 끄기');
    });
    full.addEventListener('click', function () {
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      if (ep.requestFullscreen) ep.requestFullscreen();
      else if (ev.webkitEnterFullscreen) ev.webkitEnterFullscreen();   // iPhone: 영상만 전체 화면 (자막 없이)
    });
    document.addEventListener('fullscreenchange', function () {
      icon(full, 'i-full', document.fullscreenElement === ep ? '전체 화면 끝내기' : '전체 화면');
    });
  }

  // 페이지 넘기기: ← → 키와 오른쪽 아래 화살표 단추로 한 화면씩 넘긴다.
  // 섹션마다 첫 화면에서 시작하고, 한 화면에 다 안 들어가는 섹션은 잘린 카드·묶음의 머리에 맞춰 나눠 넘긴다.
  // 그래서 화면 아래에 잘려 안 보이던 내용을 건너뛰지 않는다. ↑↓·PageUp·PageDown·휠은 원래대로 조금씩 내려간다.
  var pages = Array.prototype.slice.call(document.querySelectorAll('main > section:not(.stats)'));
  var pager = document.querySelector('.pager');
  if (pages.length > 1) {
    var LEAF = 'h1,h2,h3,p,li,dt,dd,summary,img,video,figcaption,button,a.btn';
    var LEAF_IN_MAIN = LEAF.split(',').map(function (s) { return 'main ' + s; }).join(',');
    var HEAD_GAP = 40, GAP = 24, TOL = 6, OVERLAP = 64;
    var pend = null, pendFrom = 0, pendUntil = 0, pTick = 0;
    var headH = function () { return top.offsetHeight || 64; };
    var maxY = function () { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); };
    // 나타나기 효과의 transform에 흔들리지 않게 offsetTop으로 문서 위치를 잰다
    var docTop = function (el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
    var tops = function () {
      var h = headH();
      return pages.map(function (s) { return Math.max(0, docTop(s) - h); });
    };
    // 넘겨 설 자리 목록: 맨 위에서부터 한 화면씩 따라가며, 다음 섹션 머리로 바로 가면 잘린 채 지나가는 내용이 있을 때만 그 앞에서 한 번 더 선다
    var stops = function () {
      var H = headH(), vh = window.innerHeight, view = vh - H, m = maxY();
      var minAdv = Math.max(48, view * 0.15);
      var heads = pages.map(function (s, i) {
        if (!i) return 0;
        var w = s.querySelector('.wrap') || s;
        return Math.max(0, Math.min(m, docTop(w) - H - HEAD_GAP));
      });
      var order = document.querySelector('.order');
      var stuck = order && getComputedStyle(order).position === 'sticky' ? order : null;
      var leaves = [];
      Array.prototype.forEach.call(document.querySelectorAll(LEAF_IN_MAIN), function (el) {
        if (el.offsetParent === null || el.offsetHeight < 2 || el.offsetWidth < 2) return;
        if (el.querySelector(LEAF) || (stuck && stuck.contains(el))) return;
        // 접힌 질문·자막 글처럼 화면에 안 보이는 것은 셈에서 뺀다
        var shut = el.closest('details:not([open])');
        if (shut && el.tagName !== 'SUMMARY' && !el.closest('summary')) return;
        if (el.checkVisibility && !el.checkVisibility()) return;
        var t = docTop(el);
        leaves.push({ el: el, t: t, b: t + el.offsetHeight });
      });
      leaves.sort(function (a, b) { return a.t - b.t; });
      var list = [0], y = 0, guard = 0;
      while (y < m - 2 && guard++ < 300) {
        var next = m, i, cut = null, T;
        for (i = 0; i < heads.length; i++) if (heads[i] > y + 2) { next = heads[i]; break; }
        for (i = 0; i < leaves.length; i++) {
          var L = leaves[i];
          if (L.t >= next + H) break;
          if (L.b > y + vh + TOL) { cut = L; break; }
        }
        if (!cut) T = next;
        else if (cut.t - GAP - H <= y + minAdv) T = y + view - OVERLAP;   // 화면보다 큰 덩어리는 한 화면씩
        else {
          // 잘린 것을 품은 묶음 가운데, 지금 화면 안에서 시작하고 한 화면에 들어가는 가장 큰 것의 머리에 맞춘다
          var at = cut.t, A = cut.el.parentElement;
          while (A && !A.classList.contains('wrap') && A.parentElement && A.parentElement.tagName !== 'MAIN') {
            var at2 = docTop(A);
            if (at2 - GAP - H <= y + minAdv || A.offsetHeight + GAP > view) break;
            at = at2; A = A.parentElement;
          }
          T = at - GAP - H;
        }
        T = Math.min(T, next, m);
        if (T <= y + 2) T = Math.min(m, y + view - OVERLAP);
        if (T <= y + 2) break;
        list.push(Math.round(T)); y = T;
      }
      return list;
    };
    var go = function (dir) {
      // 부드럽게 가는 중에 또 누르면 가던 곳을 기준으로 한 칸 더 간다
      var sy = window.scrollY;
      var going = pend !== null && performance.now() < pendUntil && Math.abs(sy - pend) > 1 &&
        sy >= Math.min(pendFrom, pend) - 2 && sy <= Math.max(pendFrom, pend) + 2;
      var y = going ? pend : sy;
      var t = stops(), m = maxY(), target = null, i;
      if (dir > 0) {
        for (i = 0; i < t.length && target === null; i++) if (Math.min(t[i], m) > y + 2) target = t[i];
        if (target === null) target = m;
      } else {
        for (i = t.length - 1; i >= 0 && target === null; i--) if (t[i] < y - 2) target = t[i];
        if (target === null) target = 0;
      }
      target = Math.max(0, Math.min(m, target));
      if (Math.abs(target - sy) < 1) return;
      pend = target; pendFrom = sy; pendUntil = performance.now() + 2000;
      window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
    };
    // 휠·터치·스크롤 막대로 직접 움직이면 가던 곳은 잊는다 (화살표 단추를 빠르게 여러 번 누르는 건 이어서 간다)
    var forget = function (e) {
      var t = e && e.target;
      if (t && t.closest && t.closest('.pager')) return;
      pend = null;
    };
    ['wheel', 'touchstart', 'mousedown'].forEach(function (n) { window.addEventListener(n, forget, { passive: true }); });
    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var dir = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0);
      if (!dir) { pend = null; return; }   // ↑↓ 같은 다른 키로 움직이면 가던 곳은 잊는다
      var el = e.target;   // 글 입력, 지구 비교 막대, 영상 재생 위치 막대는 화살표를 그대로 쓴다
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (document.querySelector('dialog[open]') || document.fullscreenElement) return;
      e.preventDefault();
      go(dir);
    });
    if (pager) {
      var nEl = pager.querySelector('b'), btns = pager.querySelectorAll('button');
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      pager.querySelector('.pager__total').textContent = '/ ' + pad(pages.length);
      var upd = function () {
        pTick = 0;
        var y = window.scrollY, m = maxY(), t = tops(), idx = 0;
        for (var i = 0; i < t.length; i++) if (t[i] <= y + window.innerHeight * 0.35) idx = i;
        if (y >= m - 2) idx = t.length - 1;
        nEl.textContent = pad(idx + 1);
        btns[0].setAttribute('aria-disabled', String(y <= 1));
        btns[1].setAttribute('aria-disabled', String(y >= m - 2));
      };
      var queue = function () { if (!pTick) pTick = requestAnimationFrame(upd); };
      btns[0].addEventListener('click', function () { go(-1); });
      btns[1].addEventListener('click', function () { go(1); });
      window.addEventListener('scroll', queue, { passive: true });
      window.addEventListener('resize', queue);
      upd();
    }
  }

  // 화면 크게 보기
  var box = document.getElementById('lightbox');
  var thumbs = Array.prototype.slice.call(document.querySelectorAll('.thumb'));
  if (box && thumbs.length && typeof box.showModal === 'function') {
    var img = box.querySelector('img');
    var cap = document.getElementById('lightbox-cap');
    var cur = 0, opener = null;
    var show = function (i) {
      cur = (i + thumbs.length) % thumbs.length;
      var t = thumbs[cur], ti = t.querySelector('img');
      img.src = t.getAttribute('data-full');
      img.alt = ti.alt;
      var sp = t.querySelector('span');
      cap.textContent = sp.querySelector('b').textContent + ' · ' + sp.lastChild.textContent.trim();
    };
    thumbs.forEach(function (t, i) {
      t.addEventListener('click', function () { opener = t; show(i); box.showModal(); });
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b && b.hasAttribute('data-step')) { show(cur + Number(b.getAttribute('data-step'))); return; }
      if ((b && b.hasAttribute('data-close')) || e.target === box) box.close();
    });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1); }
    });
    box.addEventListener('close', function () { if (opener) opener.focus(); });
  } else {
    // dialog를 못 쓰는 브라우저: 큰 이미지를 새 탭으로 연다
    thumbs.forEach(function (t) {
      t.addEventListener('click', function () { window.open(t.getAttribute('data-full'), '_blank', 'noopener'); });
    });
  }
})();
