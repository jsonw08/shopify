/* ============================================================
   PatchRoll theme behaviour
   - AJAX cart (add / change / remove) + slide-in drawer
   - FAQ accordion, before/after slider, scroll reveal
   - Sticky mobile cart, exit-intent modal, showcase thumbs
   ============================================================ */
(function () {
  'use strict';

  var PR = window.PatchRoll || {};
  var routes = PR.routes || {
    cart_add_url: '/cart/add',
    cart_change_url: '/cart/change',
    cart_url: '/cart',
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function icons() { if (window.lucide) window.lucide.createIcons(); }

  /* ---------- Money formatting (Shopify standard) ---------- */
  function formatMoney(cents) {
    var format = PR.moneyFormat || '${{amount}}';
    var value = (cents / 100).toFixed(2);
    return format.replace(/\{\{\s*amount\s*\}\}/, value)
                 .replace(/\{\{\s*amount_no_decimals\s*\}\}/, Math.round(cents / 100));
  }

  /* ============================================================
     CART DRAWER
     ============================================================ */
  var drawer = $('[data-cart-drawer]');
  var overlay = $('[data-cart-overlay]');

  function openCart() {
    if (!drawer) return;
    drawer.classList.add('open');
    if (overlay) overlay.classList.add('open');
  }
  function closeCart() {
    if (!drawer) return;
    drawer.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-cart-open]')) { e.preventDefault(); openCart(); }
    if (e.target.closest('[data-cart-close]') || e.target.closest('[data-cart-overlay]')) { e.preventDefault(); closeCart(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });

  /* ---------- Render cart body from /cart.js JSON ---------- */
  function renderCart(cart) {
    // Count badge
    $all('[data-cart-count]').forEach(function (el) {
      el.textContent = cart.item_count;
      el.hidden = cart.item_count === 0;
    });

    var body = $('[data-cart-body]');
    var foot = $('[data-cart-foot]');
    if (!body) return;

    if (cart.item_count === 0) {
      body.innerHTML =
        '<div class="cart-empty"><p style="margin-bottom:18px">Your bag is empty.</p>' +
        '<button class="btn btn-outline" data-cart-close>Keep shopping</button></div>';
      if (foot) foot.hidden = true;
      return;
    }

    var html = cart.items.map(function (item) {
      var opt = item.variant_title && item.variant_title.indexOf('Default') === -1
        ? '<div class="opt">' + item.variant_title + '</div>' : '';
      var img = item.image
        ? '<img src="' + item.image + '&width=152" alt="" width="76" height="76" loading="lazy" onerror="this.removeAttribute(\'onerror\');this.src=this.src.split(\'&width=\')[0];">'
        : '';
      return (
        '<div class="cart-line" data-line-key="' + item.key + '">' +
          '<div class="media">' + img + '</div>' +
          '<div class="meta">' +
            '<a href="' + item.url + '" class="title">' + item.product_title + '</a>' + opt +
            '<div style="margin-top:6px;font-weight:700;color:var(--ink-900)">' + formatMoney(item.final_line_price) + '</div>' +
            '<div class="qty">' +
              '<button data-qty-down aria-label="Decrease quantity"' + (item.quantity <= 1 ? ' disabled' : '') + '>\u2212</button>' +
              '<span data-qty>' + item.quantity + '</span>' +
              '<button data-qty-up aria-label="Increase quantity">+</button>' +
            '</div>' +
            '<button class="remove" data-line-remove>Remove</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    body.innerHTML = html;
    if (foot) {
      foot.hidden = false;
      var sub = $('[data-cart-subtotal]');
      if (sub) sub.textContent = formatMoney(cart.total_price);
    }
  }

  function fetchCart() {
    return fetch(routes.cart_url + '.js', {headers: {'Accept': 'application/json'}})
      .then(function (r) { return r.json(); })
      .then(function (cart) { renderCart(cart); return cart; });
  }

  /* ---------- Add to cart (intercept product forms) ---------- */
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('form.pr-product-form');
    if (!form) return;
    e.preventDefault();

    var btn = form.querySelector('[name="add"]');
    var original = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = PR.strings ? PR.strings.addingToCart : 'Adding\u2026'; }

    fetch(routes.cart_add_url + '.js', {
      method: 'POST',
      headers: {'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest'},
      body: new FormData(form),
    })
      .then(function (r) { return r.json(); })
      .then(function () { return fetchCart(); })
      .then(function () { openCart(); })
      .catch(function () { /* swallow — keep UX smooth */ })
      .finally(function () { if (btn) { btn.disabled = false; btn.innerHTML = original; icons(); } });
  });

  /* ---------- Quantity + remove (event delegation) ---------- */
  function changeLine(key, quantity) {
    return fetch(routes.cart_change_url + '.js', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
      body: JSON.stringify({id: key, quantity: quantity}),
    })
      .then(function (r) { return r.json(); })
      .then(function (cart) { renderCart(cart); });
  }

  document.addEventListener('click', function (e) {
    var line = e.target.closest('[data-line-key]');
    if (!line) return;
    var key = line.getAttribute('data-line-key');
    var qtyEl = line.querySelector('[data-qty]');
    var qty = qtyEl ? parseInt(qtyEl.textContent, 10) : 1;

    if (e.target.closest('[data-qty-up]')) { e.preventDefault(); changeLine(key, qty + 1); }
    else if (e.target.closest('[data-qty-down]')) { e.preventDefault(); changeLine(key, Math.max(0, qty - 1)); }
    else if (e.target.closest('[data-line-remove]')) { e.preventDefault(); changeLine(key, 0); }
  });

  /* ============================================================
     FAQ ACCORDION
     ============================================================ */
  $all('[data-faq]').forEach(function (list) {
    list.addEventListener('click', function (e) {
      var btn = e.target.closest('.faq-q');
      if (!btn) return;
      var row = btn.closest('.faq-row');
      var open = btn.getAttribute('aria-expanded') === 'true';

      $all('.faq-row', list).forEach(function (r) {
        var b = r.querySelector('.faq-q');
        var a = r.querySelector('.faq-a');
        var p = r.querySelector('.faq-plus');
        b.setAttribute('aria-expanded', 'false');
        a.style.gridTemplateRows = '0fr';
        p.style.transform = 'rotate(0deg)';
        p.style.background = 'var(--pink-100)';
        p.style.color = 'var(--pink-600)';
        r.style.boxShadow = 'var(--shadow-sm)';
      });

      if (!open) {
        btn.setAttribute('aria-expanded', 'true');
        row.querySelector('.faq-a').style.gridTemplateRows = '1fr';
        var plus = row.querySelector('.faq-plus');
        plus.style.transform = 'rotate(45deg)';
        plus.style.background = 'var(--accent-strong)';
        plus.style.color = '#fff';
        row.style.boxShadow = 'var(--shadow-md)';
      }
    });
  });

  /* ============================================================
     BEFORE / AFTER SLIDER
     ============================================================ */
  $all('[data-ba-slider]').forEach(function (slider) {
    var after = slider.querySelector('[data-ba-after]');
    var handle = slider.querySelector('[data-ba-handle]');
    var dragging = false;
    function setPos(clientX) {
      var rect = slider.getBoundingClientRect();
      var pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      if (after) after.style.clipPath = 'inset(0 0 0 ' + (pct * 100) + '%)';
      if (handle) handle.style.left = (pct * 100) + '%';
    }
    function start(e) { dragging = true; setPos((e.touches ? e.touches[0] : e).clientX); }
    function move(e) { if (dragging) setPos((e.touches ? e.touches[0] : e).clientX); }
    function end() { dragging = false; }
    slider.addEventListener('mousedown', start);
    slider.addEventListener('touchstart', start, {passive: true});
    window.addEventListener('mousemove', move);
    window.addEventListener('touchmove', move, {passive: true});
    window.addEventListener('mouseup', end);
    window.addEventListener('touchend', end);
  });

  /* ============================================================
     SCROLL REVEAL
     ============================================================ */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
    });
  }, {threshold: 0.12, rootMargin: '0px 0px -40px 0px'});
  $all('[data-reveal]').forEach(function (el, i) {
    el.style.transitionDelay = (Math.min(i % 4, 3) * 60) + 'ms';
    io.observe(el);
  });

  /* ============================================================
     STICKY MOBILE CART
     ============================================================ */
  var sticky = $('[data-sticky-cart]');
  var hero = $('#buy');
  if (sticky && hero) {
    var heroIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) sticky.classList.remove('show');
        else sticky.classList.add('show');
      });
    }, {threshold: 0});
    heroIO.observe(hero);
  }

  /* ============================================================
     EXIT-INTENT MODAL
     ============================================================ */
  var modal = $('[data-exit-modal]');
  if (modal && !sessionStorage.getItem('pr_exit_seen')) {
    var shown = false;
    function showModal() {
      if (shown) return;
      shown = true;
      sessionStorage.setItem('pr_exit_seen', '1');
      modal.classList.add('show');
    }
    function hideModal() { modal.classList.remove('show'); }
    document.addEventListener('mouseout', function (e) {
      if (!e.relatedTarget && e.clientY <= 0) showModal();
    });
    window.setTimeout(showModal, 25000);
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.closest('[data-exit-close]')) hideModal();
    });
  }

  /* ============================================================
     PRODUCT SHOWCASE THUMBNAILS
     ============================================================ */
  $all('[data-showcase-thumb]').forEach(function (thumb) {
    thumb.addEventListener('click', function () {
      $all('[data-showcase-thumb]').forEach(function (t) { t.classList.remove('active'); });
      thumb.classList.add('active');
      var main = $('[data-showcase-main]');
      var url = thumb.getAttribute('data-image');
      if (main && url) main.src = url;
    });
  });

  /* ============================================================
     VARIANT SWITCHER
     Handles swatch clicks on both product page and landing page buy buttons.
     ============================================================ */
  document.addEventListener('click', function (e) {
    var swatch = e.target.closest('[data-option-value]');
    if (!swatch) return;
    var form = swatch.closest('.pr-product-form');
    if (!form) return;

    var idx = parseInt(swatch.getAttribute('data-option-index'), 10);
    var val = swatch.getAttribute('data-option-value');

    // Highlight selected swatch in this group
    $all('[data-option-index="' + idx + '"]', form).forEach(function (s) { s.classList.remove('active'); });
    swatch.classList.add('active');

    // Update the inline "selected value" label if present
    var lbl = form.querySelector('[data-option-selected="' + idx + '"]');
    if (lbl) lbl.textContent = val;

    // Collect one active selection per option index
    var selections = {};
    $all('.pr-swatch.active', form).forEach(function (s) {
      selections[s.getAttribute('data-option-index')] = s.getAttribute('data-option-value');
    });

    var variantsEl = form.querySelector('[data-product-variants]');
    if (!variantsEl) return;
    var variants = JSON.parse(variantsEl.textContent);

    var match = variants.find(function (v) {
      return (!selections['0'] || v.option1 === selections['0']) &&
             (!selections['1'] || v.option2 === selections['1']) &&
             (!selections['2'] || v.option3 === selections['2']);
    });
    if (!match) return;

    // Update hidden id input
    var idInput = form.querySelector('[data-variant-id]');
    if (idInput) idInput.value = match.id;

    // Update price display(s)
    $all('[data-pr-price]', form).forEach(function (el) { el.textContent = formatMoney(match.price); });

    // Update add-to-cart button state
    var addBtn = form.querySelector('[data-add-btn]');
    if (addBtn) {
      addBtn.disabled = !match.available;
      addBtn.textContent = match.available ? 'Add to Cart' : 'Sold Out';
    }
  });

  /* ============================================================
     PRODUCT FORM QUANTITY +/-
     ============================================================ */
  document.addEventListener('click', function (e) {
    var upBtn = e.target.closest('[data-pr-qty-up]');
    var downBtn = e.target.closest('[data-pr-qty-down]');
    if (!upBtn && !downBtn) return;
    var form = e.target.closest('.pr-product-form');
    if (!form) return;
    var input = form.querySelector('.pr-qty-input');
    if (!input) return;
    var current = Math.max(1, parseInt(input.value, 10) || 1);
    input.value = upBtn ? current + 1 : Math.max(1, current - 1);
  });

  /* ============================================================
     ANNOUNCE HEIGHT → CSS VAR (fixes sticky stacking)
     ============================================================ */
  function syncAnnounceH() {
    var bar = document.querySelector('.announce');
    document.documentElement.style.setProperty('--announce-h', bar ? bar.offsetHeight + 'px' : '0px');
  }
  syncAnnounceH();
  window.addEventListener('resize', syncAnnounceH);

  /* ============================================================
     MOBILE NAV TOGGLE
     ============================================================ */
  var navToggle = $('[data-nav-toggle]');
  var navLinks = $('.nav-links');
  if (navToggle && navLinks) {
    function openNav() { navLinks.classList.add('open'); navToggle.setAttribute('aria-expanded', 'true'); icons(); }
    function closeNav() { navLinks.classList.remove('open'); navToggle.setAttribute('aria-expanded', 'false'); }
    navToggle.addEventListener('click', function () {
      navLinks.classList.contains('open') ? closeNav() : openNav();
    });
    document.addEventListener('click', function (e) {
      if (navLinks.classList.contains('open') && !e.target.closest('.nav')) closeNav();
    });
    navLinks.addEventListener('click', function (e) { if (e.target.closest('a')) closeNav(); });
  }

  /* ---------- Icons (lucide loads deferred; init when ready) ---------- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', icons);
  } else {
    icons();
  }
  window.addEventListener('load', icons);
})();
