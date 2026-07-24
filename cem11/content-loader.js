/**
 * content-loader.js
 * Fetches /api/content and populates dynamic sections of the landing page.
 * Falls back gracefully if the server is not running.
 */

(function () {
  'use strict';

  // ── Helpers ────────────────────────────────────────────────────────────────

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el && value !== undefined) el.textContent = value;
  }

  function setHTML(id, value) {
    var el = document.getElementById(id);
    if (el && value !== undefined) el.innerHTML = value;
  }

  // ── Section builders ───────────────────────────────────────────────────────

  function buildPartners(partners) {
    var track = document.getElementById('partners-track');
    if (!track || !partners.list || !partners.list.length) return;

    // Double the list for the seamless loop animation
    var items = partners.list.concat(partners.list);
    track.innerHTML = items.map(function (name) {
      return '<div class="trusted-logo"><div class="trusted-logo-inner">' + escHtml(name) + '</div></div>';
    }).join('');
  }

  function buildProductsGrid(products) {
    var grid = document.getElementById('products-grid');
    if (!grid || !products || !products.length) return;

    grid.innerHTML = products.map(function (p) {
      return '<div class="product-card fade-in visible">' +
        '<div class="product-image"><img src="' + escHtml(p.image) + '" alt="' + escHtml(p.imageAlt) + '" style="width:100%;height:100%;object-fit:cover;"/></div>' +
        '<div class="product-content">' +
        '<h3>' + escHtml(p.name) + '</h3>' +
        '<p>' + escHtml(p.shortDesc) + '</p>' +
        '<ul class="product-features">' +
        (p.features || []).map(function (f) { return '<li>' + escHtml(f) + '</li>'; }).join('') +
        '</ul>' +
        '<a href="#contact" class="btn btn-primary">Demander Info</a>' +
        '</div></div>';
    }).join('');
  }

  function buildProductAnimInfo(productsAnim) {
    if (!productsAnim || !productsAnim.length) return;

    var containers = [
      document.getElementById('product-anim-0'),
      document.getElementById('product-anim-1'),
      document.getElementById('product-anim-2')
    ];

    productsAnim.forEach(function (p, i) {
      var el = containers[i];
      if (!el) return;

      var specsHtml = (p.specs || []).map(function (s) {
        return '<div class="spec-card"><h4>' + escHtml(s.title) + '</h4><p>' +
          escHtml(s.value).replace(/\n/g, '<br>') + '</p></div>';
      }).join('');

      el.innerHTML =
        '<h3>' + escHtml(p.title) + '</h3>' +
        '<p>' + escHtml(p.desc1) + '</p>' +
        '<p>' + escHtml(p.desc2) + '</p>' +
        '<div class="tech-specs">' + specsHtml + '</div>' +
        '<a href="#contact" class="btn btn-primary">' + escHtml(p.btnText) + '</a>';
    });
  }

  function buildWhyCEM(whyCEM) {
    var grid = document.getElementById('features-grid');
    if (!grid || !whyCEM || !whyCEM.features || !whyCEM.features.length) return;

    // SVG icons for each feature (fixed, matches original order)
    var icons = [
      '<svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>',
      '<svg viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
      '<svg viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
      '<svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
      '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M8.46 8.46a5 5 0 0 0 0 7.07"/></svg>',
      '<svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
    ];

    grid.innerHTML = whyCEM.features.map(function (f, i) {
      return '<div class="feature-card fade-in visible">' +
        '<div class="feature-icon">' + (icons[i] || icons[0]) + '</div>' +
        '<h3>' + escHtml(f.title) + '</h3>' +
        '<p>' + escHtml(f.description) + '</p>' +
        '</div>';
    }).join('');
  }

  function buildIndustries(industries) {
    var grid = document.getElementById('industries-grid');
    if (!grid || !industries || !industries.length) return;

    // Fixed SVG icons (one per industry slot, cycles if more than 6)
    var icons = [
      '<svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><line x1="12" y1="12" x2="12" y2="16"/><line x1="10" y1="14" x2="14" y2="14"/></svg>',
      '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z"/><path d="M12 6v6l4 2"/></svg>',
      '<svg viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
      '<svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
      '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>',
      '<svg viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>'
    ];

    grid.innerHTML = industries.map(function (name, i) {
      return '<div class="industry-card fade-in visible">' +
        '<div class="industry-icon">' + (icons[i % icons.length]) + '</div>' +
        '<h4>' + escHtml(name) + '</h4>' +
        '</div>';
    }).join('');
  }

  function buildCertifications(certifications) {
    var grid = document.getElementById('cert-grid');
    if (!grid || !certifications || !certifications.length) return;

    grid.innerHTML = certifications.map(function (name) {
      return '<div class="cert-badge fade-in visible">' +
        '<div class="cert-icon">✓</div>' +
        '<h4>' + escHtml(name) + '</h4>' +
        '</div>';
    }).join('');
  }

  function buildTestimonials(testimonials) {
    var grid = document.getElementById('testimonials-grid');
    if (!grid || !testimonials || !testimonials.length) return;

    grid.innerHTML = testimonials.map(function (t) {
      return '<div class="testimonial-card fade-in visible">' +
        '<div class="testimonial-content">' + escHtml(t.text) + '</div>' +
        '<div class="rating">★★★★★</div>' +
        '<div class="testimonial-author">' +
        '<div class="author-avatar">' + escHtml(t.initials) + '</div>' +
        '<div class="author-info"><h5>' + escHtml(t.name) + '</h5>' +
        '<p>' + escHtml(t.role) + '</p></div>' +
        '</div></div>';
    }).join('');
  }

  function buildStatistics(statistics) {
    var grid = document.getElementById('stats-grid');
    if (!grid || !statistics || !statistics.length) return;

    grid.innerHTML = statistics.map(function (s) {
      return '<div class="stat-item fade-in visible">' +
        '<div class="stat-number" data-target="' + s.target + '">0</div>' +
        '<div class="stat-label">' + escHtml(s.label) + '</div>' +
        '</div>';
    }).join('');

    // Re-initialise the counter animation for the new elements
    var counters = grid.querySelectorAll('.stat-number');
    var speed = 200;
    var counterObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var counter = entry.target;
        var target = +counter.getAttribute('data-target');
        var increment = target / speed;
        var updateCount = function () {
          var count = +counter.innerText.replace(/,/g, '');
          if (count < target) {
            counter.innerText = Math.ceil(count + increment);
            setTimeout(updateCount, 1);
          } else {
            counter.innerText = target.toLocaleString();
          }
        };
        updateCount();
        counterObs.unobserve(counter);
      });
    }, { threshold: 0.5 });

    counters.forEach(function (c) { counterObs.observe(c); });
  }

  function buildVideos(videos) {
    if (!videos) return;

    if (videos.hero) {
      var heroSrc = document.getElementById('hero-video-src');
      var heroVideo = document.getElementById('heroVideo');
      if (heroSrc && heroSrc.getAttribute('src') !== videos.hero) {
        heroSrc.setAttribute('src', videos.hero);
        if (heroVideo) heroVideo.load();
      }
    }

    if (videos.gallery) {
      var gallerySrc = document.getElementById('gallery-video-src');
      var galleryVideo = document.getElementById('gallery-video');
      if (gallerySrc && gallerySrc.getAttribute('src') !== videos.gallery) {
        gallerySrc.setAttribute('src', videos.gallery);
        if (galleryVideo) galleryVideo.load();
      }
    }
  }

  function buildGallery(gallery) {
    if (!gallery) return;
    setText('gallery-subtitle', gallery.subtitle);
    setText('gallery-title', gallery.title);
    setText('gallery-description', gallery.description);

    var grid = document.getElementById('gallery-grid');
    if (!grid || !gallery.images || !gallery.images.length) return;

    grid.innerHTML = gallery.images.map(function (img) {
      return '<div class="gallery-item">' +
        '<img src="' + escHtml(img.src) + '" alt="' + escHtml(img.alt) + '">' +
        '<div class="gallery-item-overlay"><span>' + escHtml(img.caption) + '</span></div>' +
        '</div>';
    }).join('');
  }

  function buildHeroStats(hero) {
    if (!hero || !hero.stats) return;

    // Desktop hero stats in phase-0
    hero.stats.forEach(function (s, i) {
      setText('hs' + i + '-val', s.value);
      setText('hs' + i + '-label', s.label);
    });

    // Mobile hero stats
    if (hero.mobileStats) {
      hero.mobileStats.forEach(function (s, i) {
        setText('mhs' + i + '-val', s.value);
        setText('mhs' + i + '-label', s.label);
      });
    }

    // Hero bottom cards
    if (hero.cards) {
      hero.cards.forEach(function (c, i) {
        setText('hc' + i + '-title', c.title);
        setText('hc' + i + '-sub', c.subtitle);
      });
    }
  }

  // ── Simple text field population ──────────────────────────────────────────

  function applyContent(c) {
    // ── Company info ─────────────────────────────────────────
    setText('nav-phone', c.company.phone);
    setText('nav-email', c.company.email);
    setText('contact-address', c.company.address);
    setText('contact-phone', c.company.phone);
    setText('contact-email', c.company.emailFooter || c.company.email);
    setText('contact-hours', c.company.hours);
    setText('contact-map-text', c.company.address);
    setText('footer-about', c.company.footerAbout);
    setText('footer-address', c.company.footerAddress);
    setText('footer-phone', c.company.phone);
    setText('footer-email', c.company.emailFooter || c.company.email);
    setText('footer-copyright', c.company.copyright);

    // ── Partners ─────────────────────────────────────────────
    setText('partners-title', c.partners && c.partners.title);
    setText('partners-subtitle', c.partners && c.partners.subtitle);
    buildPartners(c.partners || {});

    // ── Hero ─────────────────────────────────────────────────
    buildHeroStats(c.hero);

    // ── CTA ──────────────────────────────────────────────────
    setText('cta-title', c.cta && c.cta.title);
    setText('cta-description', c.cta && c.cta.description);
    setText('cta-primary-btn', c.cta && c.cta.primaryBtn);
    setText('cta-secondary-btn', c.cta && c.cta.secondaryBtn);

    // ── Complex sections ─────────────────────────────────────
    buildVideos(c.videos);
    buildGallery(c.gallery);
    buildProductAnimInfo(c.productsAnim);
    buildProductsGrid(c.products);
    buildWhyCEM(c.whyCEM);
    buildIndustries(c.industries);
    buildCertifications(c.certifications);
    buildTestimonials(c.testimonials);
    buildStatistics(c.statistics);

    // ── Chat responses ────────────────────────────────────────
    if (c.chatResponses && Array.isArray(c.chatResponses)) {
      window.chatResponses = c.chatResponses;
    }
  }

  // ── XSS-safe escape ───────────────────────────────────────────────────────
  function escHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ── Boot ──────────────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function () {
    fetch('/api/content')
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(applyContent)
      .catch(function (err) {
        // Server not running or content unreadable — static HTML remains as-is
        console.info('[CEM CMS] Content server unavailable, using static HTML. (' + err.message + ')');
      });
  });
})();
