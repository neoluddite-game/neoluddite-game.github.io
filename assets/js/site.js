// 네오 러다이트 소개 사이트: 상단 막대, 배경 음악, 나타나기, 지구 비교, 결단 고르기, 작전 지도, 엔딩 영상, 페이지 넘기기, 화면 크게 보기
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 상단 막대: 스크롤하면 아래 선을 보인다
  var top = document.getElementById('top');
  var onScroll = function () { top.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 배경 음악: 상단 막대의 음표 단추로 켜고 끈다. 게임과 같은 메인 BGM, 같은 되풀이 구간(audio/music/main.loop).
  // 브라우저는 방문자가 누르기 전에 소리를 낼 수 없으므로 처음 한 번은 직접 눌러야 한다.
  // 파일(약 2MB)은 처음 켤 때 받고, 엔딩 영상이 나오는 동안에는 잠시 줄였다가 영상이 멈추면 다시 키운다.
  var bgmBtn = document.getElementById('bgm-toggle');
  var AC = window.AudioContext || window.webkitAudioContext;
  if (bgmBtn && !AC) bgmBtn.hidden = true;
  if (bgmBtn && AC) {
    // main.loop: start=415744, end=4255533, xfade=16800 (48kHz 샘플). 끝 0.35초를 시작 앞 0.35초와 겹쳐 이음매를 없앤다.
    var L_START = 415744 / 48000, L_END = 4255533 / 48000, L_XF = 16800 / 48000, BGM_VOL = 0.4;
    var actx = null, gain = null, bsrc = null, bbuf = null, loading = false, want = false, videoOn = false, offTimer = 0;
    var mark = function () {
      bgmBtn.setAttribute('aria-pressed', String(want));
      bgmBtn.title = want ? '배경 음악 끄기' : '배경 음악 켜기';
      bgmBtn.querySelector('use').setAttribute('href', want ? '#i-note' : '#i-note-off');
    };
    var bake = function (b) {
      var sr = b.sampleRate, s = Math.round(L_START * sr), e = Math.min(b.length, Math.round(L_END * sr)), x = Math.round(L_XF * sr);
      for (var c = 0; c < b.numberOfChannels; c++) {
        var d = b.getChannelData(c);
        for (var i = 0; i < x; i++) { var t = i / x; d[e - x + i] = d[e - x + i] * (1 - t) + d[s - x + i] * t; }
      }
      return e / sr;
    };
    var fade = function (to, sec) {
      var now = actx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(to, now + sec);
    };
    var apply = function () {
      var on = want && !videoOn;
      clearTimeout(offTimer);
      if (!actx) return;
      if (on) {
        if (!bbuf) return;
        if (!bsrc) {
          var end = bake(bbuf);
          bsrc = actx.createBufferSource();
          bsrc.buffer = bbuf; bsrc.loop = true; bsrc.loopStart = L_START; bsrc.loopEnd = end;
          bsrc.connect(gain); bsrc.start();
        }
        if (actx.state !== 'running') actx.resume();
        fade(BGM_VOL, 0.6);
      } else if (actx.state === 'running') {
        fade(0, 0.3);
        offTimer = setTimeout(function () { if (!(want && !videoOn)) actx.suspend(); }, 360);
      }
    };
    var fail = function () { loading = false; want = false; bgmBtn.removeAttribute('aria-busy'); mark(); };
    bgmBtn.addEventListener('click', function () {
      want = !want; mark();
      if (!actx) {
        // 첫 클릭 안에서 만들어야 브라우저가 소리를 허락한다
        try { actx = new AC(); } catch (err) { fail(); return; }
        gain = actx.createGain(); gain.gain.value = 0; gain.connect(actx.destination);
      }
      if (want && actx.state !== 'running') actx.resume();
      if (want && !bbuf && !loading) {
        loading = true; bgmBtn.setAttribute('aria-busy', 'true');
        fetch('assets/audio/main.mp3').then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.arrayBuffer();
        }).then(function (ab) {
          actx.decodeAudioData(ab, function (b) {
            bbuf = b; loading = false; bgmBtn.removeAttribute('aria-busy'); apply();
          }, fail);
        }).catch(fail);
        return;
      }
      apply();
    });
    var endVid = document.getElementById('ending-video');
    if (endVid) {
      endVid.addEventListener('play', function () { videoOn = true; apply(); });
      endVid.addEventListener('pause', function () { videoOn = false; apply(); });
      endVid.addEventListener('ended', function () { videoOn = false; apply(); });
    }
  }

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

  // 페이지 넘기기: ← → 키와 오른쪽 아래 화살표 단추로 한 페이지(.page)씩 넘긴다.
  // 넓은 화면에서는 페이지마다 머리글 아래 한 화면을 꼭 채우므로, 한 번 누르면 바로 다음 장이 나온다.
  // 화면이 낮아 한 장이 한 화면을 넘칠 때만 잘린 내용을 먼저 보여 주고 다음 장으로 간다.
  var pages = Array.prototype.slice.call(document.querySelectorAll('main .page'));
  var pager = document.querySelector('.pager');
  var foot = document.querySelector('.foot');
  var root = document.documentElement;
  // 마지막 장은 바닥글과 합쳐 한 화면이 되게 바닥글 높이를 CSS에 알려 준다
  var setFoot = function () { if (foot) root.style.setProperty('--foot-h', foot.offsetHeight + 'px'); };
  setFoot();
  window.addEventListener('resize', setFoot);
  if (pages.length > 1) {
    var LEAF = 'h1,h2,h3,p,li,dt,dd,summary,img,video,figcaption,button,a.btn';
    var LEAF_IN_MAIN = LEAF.split(',').map(function (s) { return 'main ' + s; }).join(',');
    var GAP = 24, TOL = 6, OVERLAP = 64;
    var anim = null, pTick = 0;
    var headH = function () { return top.offsetHeight || 64; };
    var maxY = function () { return Math.max(0, root.scrollHeight - window.innerHeight); };
    // 나타나기 효과의 transform에 흔들리지 않게 offsetTop으로 문서 위치를 잰다
    var docTop = function (el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
    var tops = function () {
      var h = headH();
      return pages.map(function (p) { return Math.max(0, docTop(p) - h); });
    };
    // 넘겨 설 자리: 페이지 머리마다 서고, 한 화면을 넘치는 페이지에서만 잘린 카드·묶음의 머리에 한 번 더 선다
    var stops = function () {
      var H = headH(), vh = window.innerHeight, view = vh - H, m = maxY();
      var minAdv = Math.max(48, view * 0.15);
      var heads = tops().map(function (t) { return Math.min(m, t); });
      var leaves = [];
      // 화면을 따라 내려오는(sticky) 작전 명령서는 위치가 스크롤에 따라 바뀌므로 셈에서 뺀다
      var order = document.querySelector('.order');
      var stuck = order && window.getComputedStyle(order).position === 'sticky' ? order : null;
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
          while (A && !A.classList.contains('page') && !A.classList.contains('wrap') && A.tagName !== 'MAIN') {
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
    // 넘기는 움직임: 브라우저의 느린 부드러운 스크롤 대신 0.3~0.5초짜리 짧은 움직임
    var stopAnim = function () {
      if (!anim) return;
      cancelAnimationFrame(anim.raf);
      anim = null;
      root.style.scrollBehavior = '';
    };
    var animateTo = function (to) {
      stopAnim();
      var from = window.scrollY, dist = to - from;
      if (Math.abs(dist) < 1) return;
      root.style.scrollBehavior = 'auto';
      if (reduce) { window.scrollTo(0, to); root.style.scrollBehavior = ''; return; }
      var dur = Math.min(520, 260 + Math.abs(dist) * 0.12), t0 = performance.now();
      anim = { to: to, raf: 0 };
      var step = function (now) {
        var k = Math.min(1, Math.max(0, now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        window.scrollTo(0, Math.round(from + dist * e));
        if (k < 1 && anim) anim.raf = requestAnimationFrame(step);
        else stopAnim();
      };
      anim.raf = requestAnimationFrame(step);
    };
    var go = function (dir) {
      // 넘어가는 중에 또 누르면 가던 장을 기준으로 한 장 더 간다
      var y = anim ? anim.to : window.scrollY;
      var t = stops(), m = maxY(), target = null, i;
      if (dir > 0) {
        for (i = 0; i < t.length && target === null; i++) if (Math.min(t[i], m) > y + 2) target = t[i];
        if (target === null) target = m;
      } else {
        for (i = t.length - 1; i >= 0 && target === null; i--) if (t[i] < y - 2) target = t[i];
        if (target === null) target = 0;
      }
      animateTo(Math.max(0, Math.min(m, target)));
    };
    // 휠·터치·스크롤 막대나 다른 키로 직접 움직이면 넘기던 움직임을 멈춘다
    window.addEventListener('wheel', stopAnim, { passive: true });
    window.addEventListener('touchstart', stopAnim, { passive: true });
    window.addEventListener('mousedown', function (e) {
      if (!(e.target && e.target.closest && e.target.closest('.pager'))) stopAnim();
    });
    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var dir = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0);
      if (!dir) { if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(e.key)) stopAnim(); return; }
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
        var probe = y + (window.innerHeight - headH()) * 0.4;
        for (var i = 0; i < t.length; i++) if (t[i] <= probe) idx = i;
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
