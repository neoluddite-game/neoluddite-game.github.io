// 네오 러다이트 소개 사이트: 상단 막대 그림자, 나타나기, 지구 비교, 화면 크게 보기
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
