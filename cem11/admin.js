/**
 * admin.js — CEM Tunisie CMS Admin Panel
 */

(function () {
  'use strict';

  // ── Auth ───────────────────────────────────────────────────────────────────

  let authToken = sessionStorage.getItem('cemAdmin') || '';

  const loginOverlay = document.getElementById('login-overlay');
  const app           = document.getElementById('app');
  const loginPassword = document.getElementById('login-password');
  const loginBtn      = document.getElementById('login-btn');
  const loginError    = document.getElementById('login-error');
  const logoutBtn     = document.getElementById('logout-btn');

  function showApp() {
    loginOverlay.style.display = 'none';
    app.style.display = 'flex';
    loadContent();
  }

  function showLogin(msg) {
    loginOverlay.style.display = 'flex';
    app.style.display = 'none';
    if (msg) {
      loginError.textContent = msg;
      setTimeout(() => { loginError.textContent = ''; }, 3000);
    }
  }

  async function tryLogin() {
    const pw = loginPassword.value.trim();
    if (!pw) return;

    // Verify against the server by attempting a save with no changes
    try {
      const res = await fetch('/api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + pw },
        body: JSON.stringify(await fetchContent())
      });
      if (res.ok) {
        authToken = pw;
        sessionStorage.setItem('cemAdmin', pw);
        showApp();
      } else {
        showLogin('Mot de passe incorrect.');
      }
    } catch (e) {
      showLogin('Impossible de contacter le serveur.');
    }
  }

  loginBtn.addEventListener('click', tryLogin);
  loginPassword.addEventListener('keydown', e => { if (e.key === 'Enter') tryLogin(); });

  // ── Sidebar toggle (mobile) ────────────────────────────────────────────────
  const sidebar         = document.getElementById('sidebar');
  const menuToggle      = document.getElementById('menu-toggle');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');

  function openSidebar() {
    sidebar.classList.add('open');
    sidebarBackdrop.classList.add('visible');
    document.body.style.overflow = 'hidden';
  }
  function closeSidebar() {
    sidebar.classList.remove('open');
    sidebarBackdrop.classList.remove('visible');
    document.body.style.overflow = '';
  }

  menuToggle.addEventListener('click', () => {
    sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
  });
  sidebarBackdrop.addEventListener('click', closeSidebar);

  // Close sidebar when a nav item is tapped on mobile
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (window.innerWidth <= 600) closeSidebar();
    });
  });

  logoutBtn.addEventListener('click', () => {
    authToken = '';
    sessionStorage.removeItem('cemAdmin');
    loginPassword.value = '';
    showLogin();
  });

  // Try auto-login if token is stored
  if (authToken) {
    showApp();
  }

  // ── API ────────────────────────────────────────────────────────────────────

  async function fetchContent() {
    const res = await fetch('/api/content');
    if (!res.ok) throw new Error('Fetch failed: ' + res.status);
    return res.json();
  }

  async function saveContent(data) {
    const res = await fetch('/api/content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
      body: JSON.stringify(data)
    });
    if (res.status === 401) {
      showLogin('Session expirée. Reconnectez-vous.');
      throw new Error('Unauthorized');
    }
    if (!res.ok) throw new Error('Save failed: ' + res.status);
    return res.json();
  }

  // ── State ──────────────────────────────────────────────────────────────────

  let content = null; // The loaded JSON

  // ── Tab navigation ─────────────────────────────────────────────────────────

  const sectionTitles = {
    company:       'Informations Entreprise',
    hero:          'Section Hero',
    partners:      'Partenaires',
    products:      'Grille Produits',
    productsAnim:  'Animation Produits',
    whyCEM:        'Atouts CEM',
    industries:    'Industries',
    certifications:'Certifications',
    testimonials:  'Témoignages',
    statistics:    'Statistiques',
    cta:           "Appel à l'Action",
    videos:        'Vidéos',
    gallery:       'Galerie',
    chat:          'Chatbot'
  };

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      document.getElementById('panel-' + tab).classList.add('active');
      document.getElementById('section-title').textContent = sectionTitles[tab] || tab;
    });
  });

  // ── Save button ────────────────────────────────────────────────────────────

  const saveBtn    = document.getElementById('save-btn');
  const saveStatus = document.getElementById('save-status');

  saveBtn.addEventListener('click', async () => {
    saveBtn.disabled = true;
    saveStatus.className = '';
    saveStatus.textContent = 'Enregistrement…';
    try {
      const data = collectContent();
      await saveContent(data);
      content = data;
      saveStatus.className = 'ok';
      saveStatus.textContent = '✓ Enregistré avec succès';
    } catch (e) {
      saveStatus.className = 'err';
      saveStatus.textContent = '✗ Erreur: ' + e.message;
    } finally {
      saveBtn.disabled = false;
      setTimeout(() => { saveStatus.textContent = ''; saveStatus.className = ''; }, 4000);
    }
  });

  // ── Load & render ──────────────────────────────────────────────────────────

  async function loadContent() {
    try {
      content = await fetchContent();
      renderAll(content);
    } catch (e) {
      saveStatus.className = 'err';
      saveStatus.textContent = 'Impossible de charger le contenu.';
    }
  }

  function renderAll(c) {
    fillSimpleFields(c);
    renderHero(c.hero || {});
    renderPartners(c.partners || {});
    renderProducts(c.products || []);
    renderProductsAnim(c.productsAnim || []);
    renderWhyCEM(c.whyCEM || {});
    renderIndustries(c.industries || []);
    renderCertifications(c.certifications || []);
    renderTestimonials(c.testimonials || []);
    renderStatistics(c.statistics || []);
    renderVideos(c.videos || {});
    renderGallery(c.gallery || {});
    renderChat(c.chatResponses || []);
  }

  // ── Simple field binding ───────────────────────────────────────────────────
  // Fields with data-path="a.b.c" auto-fill from content and auto-read on collect

  function fillSimpleFields(c) {
    document.querySelectorAll('[data-path]').forEach(el => {
      const val = getPath(c, el.dataset.path);
      if (val !== undefined) el.value = val;
    });
  }

  function getPath(obj, path) {
    return path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);
  }

  function setPath(obj, path, value) {
    const keys = path.split('.');
    let cur = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      if (!cur[keys[i]]) cur[keys[i]] = {};
      cur = cur[keys[i]];
    }
    cur[keys[keys.length - 1]] = value;
  }

  // ── Collect all content from the form ─────────────────────────────────────

  function collectContent() {
    // Start from current content as base (preserves unedited fields)
    const data = JSON.parse(JSON.stringify(content));

    // Simple data-path fields
    document.querySelectorAll('[data-path]').forEach(el => {
      setPath(data, el.dataset.path, el.value.trim());
    });

    // Hero stats
    data.hero.stats = collectStatGroup('hero-stats-container', ['value', 'label']);
    data.hero.mobileStats = collectStatGroup('hero-mobile-stats-container', ['value', 'label']);
    data.hero.cards = collectStatGroup('hero-cards-container', ['title', 'subtitle']);

    // Partners list
    data.partners.list = collectStringList('partners-list-container');

    // Products grid
    data.products = collectProducts();

    // Products animation
    data.productsAnim = collectProductsAnim();

    // Why CEM
    data.whyCEM.features = collectWhyCEM();

    // Industries
    data.industries = collectStringList('industries-container');

    // Certifications
    data.certifications = collectStringList('certifications-container');

    // Testimonials
    data.testimonials = collectTestimonials();

    // Statistics
    data.statistics = collectStatistics();

    // Videos
    data.videos = collectVideos();

    // Gallery images
    data.gallery.images = collectGalleryImages();

    // Chat responses
    data.chatResponses = collectChat();

    return data;
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function input(val, placeholder, cls) {
    const i = document.createElement('input');
    i.type = 'text';
    i.value = val || '';
    i.placeholder = placeholder || '';
    if (cls) i.className = cls;
    return i;
  }

  function textarea(val, rows, placeholder) {
    const t = document.createElement('textarea');
    t.value = val || '';
    t.rows = rows || 2;
    t.placeholder = placeholder || '';
    return t;
  }

  function removeBtn(label) {
    const b = document.createElement('button');
    b.className = 'remove-btn';
    b.type = 'button';
    b.textContent = label || '✕ Supprimer';
    return b;
  }

  function addBtn(container, label, onClick) {
    const b = document.createElement('button');
    b.className = 'add-btn';
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', onClick);
    container.appendChild(b);
    return b;
  }

  // ── Hero ──────────────────────────────────────────────────────────────────

  function renderHero(hero) {
    renderStatGroup('hero-stats-container', hero.stats || [], ['value', 'label'], ['Valeur', 'Label'], ['38', "Ans d'expertise"]);
    renderStatGroup('hero-mobile-stats-container', hero.mobileStats || [], ['value', 'label'], ['Valeur', 'Label'], ['38', 'Ans']);
    renderStatGroup('hero-cards-container', hero.cards || [], ['title', 'subtitle'], ['Titre', 'Sous-titre'], ['Certifié IEC & EN', 'Normes garanties']);
  }

  function renderStatGroup(containerId, items, fields, labels, defaults) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    items.forEach((item, idx) => {
      container.appendChild(makeStatRow(item, fields, labels, idx));
    });
  }

  function makeStatRow(item, fields, labels, idx) {
    const row = el('div', 'item-card');
    const hdr = el('div', 'item-card-header');
    const lbl = el('div', 'item-card-label', '#' + (idx + 1));
    const rb  = removeBtn();
    rb.addEventListener('click', () => row.remove());
    hdr.appendChild(lbl);
    hdr.appendChild(rb);
    row.appendChild(hdr);

    const grid = el('div', 'field-grid');
    fields.forEach((f, i) => {
      const fg = el('div', 'field-group');
      const lb = el('label', '', labels[i] || f);
      const inp = input(item[f], labels[i]);
      inp.dataset.field = f;
      fg.appendChild(lb);
      fg.appendChild(inp);
      grid.appendChild(fg);
    });
    row.appendChild(grid);
    return row;
  }

  function collectStatGroup(containerId, fields) {
    const container = document.getElementById(containerId);
    if (!container) return [];
    return Array.from(container.querySelectorAll('.item-card')).map(card => {
      const obj = {};
      fields.forEach(f => {
        const inp = card.querySelector('[data-field="' + f + '"]');
        obj[f] = inp ? inp.value.trim() : '';
      });
      return obj;
    });
  }

  // ── Partners ──────────────────────────────────────────────────────────────

  function renderPartners(partners) {
    const container = document.getElementById('partners-list-container');
    if (!container) return;
    container.innerHTML = '';
    (partners.list || []).forEach(name => appendStringRow(container, name));

    document.getElementById('add-partner').addEventListener('click', () => {
      appendStringRow(container, '');
    });
  }

  function appendStringRow(container, value) {
    const row = el('div', 'inline-row');
    const inp = input(value, 'Nom du partenaire…');
    const rb  = removeBtn('✕');
    rb.addEventListener('click', () => row.remove());
    row.appendChild(inp);
    row.appendChild(rb);
    container.appendChild(row);
    return row;
  }

  function collectStringList(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return [];
    return Array.from(container.querySelectorAll('.inline-row input'))
      .map(i => i.value.trim())
      .filter(Boolean);
  }

  // ── Products grid ─────────────────────────────────────────────────────────

  function renderProducts(products) {
    const container = document.getElementById('products-container');
    if (!container) return;
    container.innerHTML = '';
    products.forEach((p, i) => container.appendChild(makeProductCard(p, i)));
  }

  function makeProductCard(p, idx) {
    const section = el('div', 'panel-section');
    const hdr = el('div', 'item-card-header');
    hdr.appendChild(el('div', 'item-card-label', 'Produit #' + (idx + 1)));
    section.appendChild(hdr);

    const grid = el('div', 'field-grid');
    const textFields = [
      { label: 'Nom', key: 'name', val: p.name },
      { label: 'Alt image', key: 'imageAlt', val: p.imageAlt }
    ];
    textFields.forEach(f => {
      const fg = el('div', 'field-group');
      fg.appendChild(el('label', '', f.label));
      const inp = input(f.val);
      inp.dataset.productIdx = idx;
      inp.dataset.productKey = f.key;
      fg.appendChild(inp);
      grid.appendChild(fg);
    });
    section.appendChild(grid);

    // Image uploader
    const imgField = makeImageField('Image du produit', p.image, 'product-image-' + idx);
    imgField.querySelector('input[type=hidden]').dataset.productIdx = idx;
    imgField.querySelector('input[type=hidden]').dataset.productKey = 'image';
    section.appendChild(imgField);

    const fg2 = el('div', 'field-group');
    fg2.style.marginTop = '.8rem';
    fg2.appendChild(el('label', '', 'Description courte'));
    const ta = textarea(p.shortDesc, 2);
    ta.dataset.productIdx = idx;
    ta.dataset.productKey = 'shortDesc';
    fg2.appendChild(ta);
    section.appendChild(fg2);

    // Features list
    const featLabel = el('div', 'panel-section-title');
    featLabel.style.marginTop = '1rem';
    featLabel.textContent = 'Caractéristiques';
    section.appendChild(featLabel);

    const featContainer = el('div');
    featContainer.id = 'product-features-' + idx;
    (p.features || []).forEach(f => appendStringRow(featContainer, f));
    section.appendChild(featContainer);

    const addFeat = el('button', 'add-btn');
    addFeat.textContent = '+ Ajouter une caractéristique';
    addFeat.addEventListener('click', () => appendStringRow(featContainer, ''));
    section.appendChild(addFeat);

    return section;
  }

  function collectProducts() {
    const sections = document.querySelectorAll('#products-container .panel-section');
    return Array.from(sections).map((sec, idx) => {
      const obj = { features: [] };
      sec.querySelectorAll('[data-product-key]').forEach(inp => {
        obj[inp.dataset.productKey] = inp.value.trim();
      });
      const featContainer = document.getElementById('product-features-' + idx);
      if (featContainer) {
        obj.features = Array.from(featContainer.querySelectorAll('.inline-row input'))
          .map(i => i.value.trim()).filter(Boolean);
      }
      return obj;
    });
  }

  // ── Products animation ────────────────────────────────────────────────────

  function renderProductsAnim(productsAnim) {
    const container = document.getElementById('products-anim-container');
    if (!container) return;
    container.innerHTML = '';
    productsAnim.forEach((p, i) => container.appendChild(makeAnimCard(p, i)));
  }

  function makeAnimCard(p, idx) {
    const section = el('div', 'panel-section');
    section.appendChild(el('div', 'item-card-label', ['Transformateur', 'Moteur', 'Pompe'][idx] || ('Produit #' + (idx + 1))));

    const mainGrid = el('div', 'field-grid');
    mainGrid.style.marginTop = '.6rem';

    [
      { label: 'Titre section', key: 'title', val: p.title },
      { label: 'Texte bouton', key: 'btnText', val: p.btnText }
    ].forEach(f => {
      const fg = el('div', 'field-group');
      fg.appendChild(el('label', '', f.label));
      const inp = input(f.val);
      inp.dataset.animIdx = idx;
      inp.dataset.animKey = f.key;
      fg.appendChild(inp);
      mainGrid.appendChild(fg);
    });
    section.appendChild(mainGrid);

    [
      { label: 'Paragraphe 1', key: 'desc1', val: p.desc1 },
      { label: 'Paragraphe 2', key: 'desc2', val: p.desc2 }
    ].forEach(f => {
      const fg = el('div', 'field-group');
      fg.style.marginTop = '.6rem';
      fg.appendChild(el('label', '', f.label));
      const ta = textarea(f.val, 3);
      ta.dataset.animIdx = idx;
      ta.dataset.animKey = f.key;
      fg.appendChild(ta);
      section.appendChild(fg);
    });

    // Specs
    const specsLabel = el('div', 'panel-section-title');
    specsLabel.style.marginTop = '1rem';
    specsLabel.textContent = 'Fiches techniques';
    section.appendChild(specsLabel);

    const specsContainer = el('div');
    specsContainer.id = 'anim-specs-' + idx;
    (p.specs || []).forEach(s => appendSpecRow(specsContainer, s));
    section.appendChild(specsContainer);

    const addSpec = el('button', 'add-btn');
    addSpec.textContent = '+ Ajouter une fiche';
    addSpec.addEventListener('click', () => appendSpecRow(specsContainer, { title: '', value: '' }));
    section.appendChild(addSpec);

    return section;
  }

  function appendSpecRow(container, spec) {
    const row = el('div', 'spec-row');

    const titleInp = input(spec.title, 'Titre fiche');
    const valueTA  = textarea(spec.value, 2, 'Valeur (une ligne par entrée)');
    const rb       = removeBtn('✕');
    rb.addEventListener('click', () => row.remove());

    row.appendChild(titleInp);
    row.appendChild(valueTA);
    row.appendChild(rb);
    container.appendChild(row);
  }

  function collectProductsAnim() {
    const sections = document.querySelectorAll('#products-anim-container .panel-section');
    return Array.from(sections).map((sec, idx) => {
      const obj = { specs: [] };
      sec.querySelectorAll('[data-anim-key]').forEach(el => {
        obj[el.dataset.animKey] = el.value.trim();
      });
      const specsContainer = document.getElementById('anim-specs-' + idx);
      if (specsContainer) {
        obj.specs = Array.from(specsContainer.querySelectorAll('.spec-row')).map(row => {
          const [titleInp, valueTA] = row.querySelectorAll('input, textarea');
          return { title: titleInp ? titleInp.value.trim() : '', value: valueTA ? valueTA.value.trim() : '' };
        });
      }
      return obj;
    });
  }

  // ── Why CEM ───────────────────────────────────────────────────────────────

  function renderWhyCEM(whyCEM) {
    const container = document.getElementById('why-cem-container');
    if (!container) return;
    container.innerHTML = '';
    (whyCEM.features || []).forEach(f => appendFeatureCard(container, f));

    document.getElementById('add-feature').addEventListener('click', () => {
      appendFeatureCard(container, { title: '', description: '' });
    });
  }

  function appendFeatureCard(container, feature) {
    const card = el('div', 'panel-section feature-card-admin');
    const hdr = el('div', 'item-card-header');
    hdr.appendChild(el('div', 'item-card-label', 'Atout'));
    const rb = removeBtn();
    rb.addEventListener('click', () => card.remove());
    hdr.appendChild(rb);
    card.appendChild(hdr);

    const fg1 = el('div', 'field-group');
    fg1.appendChild(el('label', '', 'Titre'));
    fg1.appendChild(input(feature.title, 'Titre de l\'atout'));
    card.appendChild(fg1);

    const fg2 = el('div', 'field-group');
    fg2.style.marginTop = '.5rem';
    fg2.appendChild(el('label', '', 'Description'));
    fg2.appendChild(textarea(feature.description, 3, 'Description…'));
    card.appendChild(fg2);

    container.appendChild(card);
  }

  function collectWhyCEM() {
    return Array.from(document.querySelectorAll('#why-cem-container .feature-card-admin')).map(card => {
      const inputs = card.querySelectorAll('input, textarea');
      return { title: inputs[0] ? inputs[0].value.trim() : '', description: inputs[1] ? inputs[1].value.trim() : '' };
    });
  }

  // ── Industries ────────────────────────────────────────────────────────────

  function renderIndustries(industries) {
    const container = document.getElementById('industries-container');
    if (!container) return;
    container.innerHTML = '';
    (industries || []).forEach(name => appendStringRow(container, name));

    document.getElementById('add-industry').addEventListener('click', () => {
      appendStringRow(container, '');
    });
  }

  // ── Certifications ────────────────────────────────────────────────────────

  function renderCertifications(certs) {
    const container = document.getElementById('certifications-container');
    if (!container) return;
    container.innerHTML = '';
    (certs || []).forEach(name => appendStringRow(container, name));

    document.getElementById('add-cert').addEventListener('click', () => {
      appendStringRow(container, '');
    });
  }

  // ── Testimonials ──────────────────────────────────────────────────────────

  function renderTestimonials(testimonials) {
    const container = document.getElementById('testimonials-container');
    if (!container) return;
    container.innerHTML = '';
    testimonials.forEach(t => appendTestimonialCard(container, t));

    document.getElementById('add-testimonial').addEventListener('click', () => {
      appendTestimonialCard(container, { name: '', role: '', text: '', initials: '' });
    });
  }

  function appendTestimonialCard(container, t) {
    const section = el('div', 'panel-section testimonial-admin');
    const hdr = el('div', 'item-card-header');
    hdr.appendChild(el('div', 'item-card-label', 'Témoignage'));
    const rb = removeBtn();
    rb.addEventListener('click', () => section.remove());
    hdr.appendChild(rb);
    section.appendChild(hdr);

    const grid = el('div', 'field-grid');
    [
      { label: 'Nom', val: t.name, ph: 'Mohamed Salah' },
      { label: 'Rôle / Poste', val: t.role, ph: 'Directeur Technique, STEG' },
      { label: 'Initiales (avatar)', val: t.initials, ph: 'MS' }
    ].forEach(f => {
      const fg = el('div', 'field-group');
      fg.appendChild(el('label', '', f.label));
      fg.appendChild(input(f.val, f.ph));
      grid.appendChild(fg);
    });
    section.appendChild(grid);

    const fg = el('div', 'field-group');
    fg.style.marginTop = '.6rem';
    fg.appendChild(el('label', '', 'Témoignage'));
    fg.appendChild(textarea(t.text, 4, 'Texte du témoignage…'));
    section.appendChild(fg);

    container.appendChild(section);
  }

  function collectTestimonials() {
    return Array.from(document.querySelectorAll('#testimonials-container .panel-section')).map(card => {
      const inputs  = card.querySelectorAll('input');
      const taTags  = card.querySelectorAll('textarea');
      return {
        name:     inputs[0] ? inputs[0].value.trim() : '',
        role:     inputs[1] ? inputs[1].value.trim() : '',
        initials: inputs[2] ? inputs[2].value.trim() : '',
        text:     taTags[0] ? taTags[0].value.trim() : ''
      };
    });
  }

  // ── Statistics ────────────────────────────────────────────────────────────

  function renderStatistics(statistics) {
    const container = document.getElementById('statistics-container');
    if (!container) return;
    container.innerHTML = '';
    statistics.forEach(s => appendStatCard(container, s));

    document.getElementById('add-stat').addEventListener('click', () => {
      appendStatCard(container, { target: 0, label: '', suffix: '' });
    });
  }

  function appendStatCard(container, s) {
    const section = el('div', 'panel-section');
    const hdr = el('div', 'item-card-header');
    hdr.appendChild(el('div', 'item-card-label', 'Statistique'));
    const rb = removeBtn();
    rb.addEventListener('click', () => section.remove());
    hdr.appendChild(rb);
    section.appendChild(hdr);

    const grid = el('div', 'field-grid');
    [
      { label: 'Cible (nombre)', val: s.target, ph: '10000', type: 'number' },
      { label: 'Label', val: s.label, ph: "Transformateurs Fabriqués" },
      { label: 'Suffixe (optionnel)', val: s.suffix, ph: 'k, %, +' }
    ].forEach(f => {
      const fg = el('div', 'field-group');
      fg.appendChild(el('label', '', f.label));
      const inp = input(f.val, f.ph);
      if (f.type) inp.type = f.type;
      fg.appendChild(inp);
      grid.appendChild(fg);
    });
    section.appendChild(grid);
    container.appendChild(section);
  }

  function collectStatistics() {
    return Array.from(document.querySelectorAll('#statistics-container .panel-section')).map(card => {
      const inputs = card.querySelectorAll('input');
      return {
        target: inputs[0] ? Number(inputs[0].value) : 0,
        label:  inputs[1] ? inputs[1].value.trim() : '',
        suffix: inputs[2] ? inputs[2].value.trim() : ''
      };
    });
  }

  // ── Image uploader helper ─────────────────────────────────────────────────

  async function uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + authToken },
      body: formData
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Erreur upload');
    }
    return (await res.json()).filename;
  }

  function makeImageField(labelText, currentFilename, previewId) {
    const wrapper = el('div', 'field-group image-field-group');
    wrapper.style.marginTop = '.8rem';
    wrapper.appendChild(el('label', '', labelText));

    // Hidden input holds the filename that gets collected
    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.value = currentFilename || '';

    // Preview thumbnail
    const preview = el('div', 'image-preview');
    preview.id = previewId || '';
    if (currentFilename) {
      const img = document.createElement('img');
      img.src = '/' + currentFilename;
      img.alt = labelText;
      preview.appendChild(img);
    }

    // Current filename label + upload button row
    const row = el('div', 'image-upload-row');
    const filenameSpan = el('span', 'image-filename', currentFilename || 'Aucune image');
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    const uploadBtn = el('button', 'upload-btn');
    uploadBtn.type = 'button';
    uploadBtn.textContent = 'Choisir une image';
    uploadBtn.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;
      uploadBtn.disabled = true;
      uploadBtn.textContent = 'Envoi…';
      try {
        const filename = await uploadImage(file);
        hidden.value = filename;
        filenameSpan.textContent = filename;
        preview.innerHTML = '';
        const img = document.createElement('img');
        img.src = '/' + filename + '?t=' + Date.now();
        img.alt = labelText;
        preview.appendChild(img);
      } catch (e) {
        filenameSpan.textContent = 'Erreur: ' + e.message;
      } finally {
        uploadBtn.disabled = false;
        uploadBtn.textContent = 'Choisir une image';
      }
    });

    row.appendChild(filenameSpan);
    row.appendChild(uploadBtn);
    row.appendChild(fileInput);
    wrapper.appendChild(preview);
    wrapper.appendChild(row);
    wrapper.appendChild(hidden);
    return wrapper;
  }

  // ── Video uploader helper ─────────────────────────────────────────────────

  function makeVideoField(labelText, currentFilename) {
    const wrapper = el('div', 'field-group video-field-group');
    wrapper.appendChild(el('label', '', labelText));

    // Hidden input holds the filename
    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.value = currentFilename || '';

    // Preview player
    const preview = el('div', 'video-preview');
    if (currentFilename) {
      const vid = document.createElement('video');
      vid.src = '/' + currentFilename;
      vid.controls = true;
      vid.muted = true;
      vid.style.cssText = 'width:100%;max-height:180px;border-radius:6px;';
      preview.appendChild(vid);
    }

    // Row: filename + upload button
    const row = el('div', 'image-upload-row');
    const filenameSpan = el('span', 'image-filename', currentFilename || 'Aucune vidéo');
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'video/mp4,video/webm,video/ogg';
    fileInput.style.display = 'none';
    const uploadBtn = el('button', 'upload-btn');
    uploadBtn.type = 'button';
    uploadBtn.textContent = 'Choisir une vidéo';
    uploadBtn.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;
      uploadBtn.disabled = true;
      uploadBtn.textContent = 'Envoi…';
      filenameSpan.textContent = 'Envoi en cours…';
      try {
        const filename = await uploadImage(file); // reuses the same upload endpoint
        hidden.value = filename;
        filenameSpan.textContent = filename;
        preview.innerHTML = '';
        const vid = document.createElement('video');
        vid.src = '/' + filename + '?t=' + Date.now();
        vid.controls = true;
        vid.muted = true;
        vid.style.cssText = 'width:100%;max-height:180px;border-radius:6px;';
        preview.appendChild(vid);
      } catch (e) {
        filenameSpan.textContent = 'Erreur: ' + e.message;
      } finally {
        uploadBtn.disabled = false;
        uploadBtn.textContent = 'Choisir une vidéo';
      }
    });

    row.appendChild(filenameSpan);
    row.appendChild(uploadBtn);
    row.appendChild(fileInput);
    wrapper.appendChild(preview);
    wrapper.appendChild(row);
    wrapper.appendChild(hidden);
    return wrapper;
  }

  // ── Videos ────────────────────────────────────────────────────────────────

  function renderVideos(videos) {
    const heroContainer   = document.getElementById('video-hero-container');
    const galleryContainer = document.getElementById('video-gallery-container');
    if (heroContainer)   heroContainer.appendChild(makeVideoField('Fichier vidéo hero',   (videos || {}).hero));
    if (galleryContainer) galleryContainer.appendChild(makeVideoField('Fichier vidéo galerie', (videos || {}).gallery));
  }

  function collectVideos() {
    const heroHidden    = document.querySelector('#video-hero-container input[type=hidden]');
    const galleryHidden = document.querySelector('#video-gallery-container input[type=hidden]');
    return {
      hero:    heroHidden    ? heroHidden.value.trim()    : '',
      gallery: galleryHidden ? galleryHidden.value.trim() : ''
    };
  }

  // ── Gallery ───────────────────────────────────────────────────────────────

  function renderGallery(gallery) {
    const container = document.getElementById('gallery-images-container');
    if (!container) return;
    container.innerHTML = '';
    (gallery.images || []).forEach((img, i) => appendGalleryImageCard(container, img, i));

    document.getElementById('add-gallery-image').addEventListener('click', () => {
      appendGalleryImageCard(container, { src: '', alt: '', caption: '' }, container.querySelectorAll('.panel-section').length);
    });
  }

  function appendGalleryImageCard(container, img, idx) {
    const section = el('div', 'panel-section');
    const hdr = el('div', 'item-card-header');
    hdr.appendChild(el('div', 'item-card-label', 'Image #' + (idx + 1)));
    const rb = removeBtn();
    rb.addEventListener('click', () => section.remove());
    hdr.appendChild(rb);
    section.appendChild(hdr);

    // Image uploader
    section.appendChild(makeImageField('Fichier image', img.src, ''));

    const grid = el('div', 'field-grid');
    grid.style.marginTop = '.6rem';

    [
      { label: 'Texte alt', val: img.alt, ph: 'Description de l\'image' },
      { label: 'Légende', val: img.caption, ph: 'Titre affiché sous l\'image' }
    ].forEach(f => {
      const fg = el('div', 'field-group');
      fg.appendChild(el('label', '', f.label));
      fg.appendChild(input(f.val, f.ph));
      grid.appendChild(fg);
    });
    section.appendChild(grid);
    container.appendChild(section);
  }

  function collectGalleryImages() {
    return Array.from(document.querySelectorAll('#gallery-images-container .panel-section')).map(card => {
      const hidden  = card.querySelector('input[type=hidden]');
      const inputs  = card.querySelectorAll('.field-grid input');
      return {
        src:     hidden ? hidden.value.trim() : '',
        alt:     inputs[0] ? inputs[0].value.trim() : '',
        caption: inputs[1] ? inputs[1].value.trim() : ''
      };
    });
  }

  // ── Chat responses ─────────────────────────────────────────────────────────

  function renderChat(responses) {
    const container = document.getElementById('chat-container');
    if (!container) return;
    container.innerHTML = '';
    responses.forEach(r => appendChatCard(container, r));

    document.getElementById('add-chat-response').addEventListener('click', () => {
      appendChatCard(container, { keys: [], reply: '' });
    });
  }

  function appendChatCard(container, r) {
    const section = el('div', 'panel-section');
    const hdr = el('div', 'item-card-header');
    hdr.appendChild(el('div', 'item-card-label', 'Réponse'));
    const rb = removeBtn();
    rb.addEventListener('click', () => section.remove());
    hdr.appendChild(rb);
    section.appendChild(hdr);

    const fg1 = el('div', 'field-group');
    fg1.appendChild(el('label', '', 'Mots-clés (séparés par des virgules)'));
    const keysInp = input((r.keys || []).join(', '), 'transformateur, transform…', 'keys-input');
    fg1.appendChild(keysInp);
    section.appendChild(fg1);

    const fg2 = el('div', 'field-group');
    fg2.style.marginTop = '.5rem';
    fg2.appendChild(el('label', '', 'Réponse du bot'));
    fg2.appendChild(textarea(r.reply, 3, 'Texte de la réponse…'));
    section.appendChild(fg2);

    container.appendChild(section);
  }

  function collectChat() {
    return Array.from(document.querySelectorAll('#chat-container .panel-section')).map(card => {
      const keysInp = card.querySelector('.keys-input');
      const ta      = card.querySelector('textarea');
      const keys = keysInp
        ? keysInp.value.split(',').map(s => s.trim()).filter(Boolean)
        : [];
      return { keys, reply: ta ? ta.value.trim() : '' };
    });
  }

})();
