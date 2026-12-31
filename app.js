import {
  AGENCY,
  CHAT_QUICK_REPLIES,
  LOGO_PRESETS,
  PORTFOLIO_ITEMS,
  PRICING_PACKAGES,
  REEL_VIBES,
  TYPEWRITER_ROLES,
  localSatyexBotFallback
} from './catalog.js';
import {
  checkIsAdmin,
  createOrder,
  deleteOrderAdmin,
  deleteSavedLogo,
  fetchAllOrdersAdmin,
  fetchMyOrders,
  fetchSavedLogos,
  isSupabaseConfigured,
  saveChatbotLead,
  saveLogoToVault,
  signInWithFacebook,
  subscribeToOrders,
  supabase,
  updateOrderStatusAdmin
} from './supabase-client.js';
import {
  askSatyexBot,
  composeLogoCanvas,
  generateLogoArtwork,
  generateReelIdeas,
  runSiteOrThumbAudit
} from './gemini-client.js';

const PAGES = [
  { id: 'home', label: 'Home', icon: 'fa-house' },
  { id: 'pricing', label: 'Packages', icon: 'fa-layer-group' },
  { id: 'portfolio', label: 'Work', icon: 'fa-film' },
  { id: 'tools', label: 'AI Tools', icon: 'fa-wand-magic-sparkles' },
  { id: 'orders', label: 'My Orders', icon: 'fa-receipt' },
  { id: 'contact', label: 'Book', icon: 'fa-paper-plane' }
];
const ADMIN_PAGE = { id: 'admin', label: 'Admin', icon: 'fa-shield-halved' };

const SERVICE_OPTIONS = [
  ...PRICING_PACKAGES.map((p) => `${p.id} • ${p.name} (${p.priceInr})`),
  'Custom / Bulk Requirement'
];

const state = {
  page: parseHash(),
  session: null,
  isAdmin: false,
  adminChecked: false,
  // Data
  orders: [],
  ordersLoading: false,
  ordersFilter: 'All',
  adminOrders: [],
  adminLoading: false,
  adminError: '',
  adminFilter: 'Pending',
  adminSearch: '',
  adminBusyId: null,
  savedLogos: [],
  // Pricing & Portfolio filters
  pricingFilter: 'All',
  workFilter: 'All',
  // AI Tools
  activeTool: 'logo',
  logoBrand: 'SatyexStudio',
  logoTagline: 'Creative Digital Studio',
  logoPrompt: LOGO_PRESETS[0],
  logoOverlayMode: 'brand_and_watermark',
  logoLoading: false,
  logoError: '',
  logoRawUrl: '',
  logoFinalUrl: '',
  logoNote: '',
  reelNiche: 'YouTube Video Editing',
  reelVibe: REEL_VIBES[0],
  reelLoading: false,
  reelError: '',
  reelResult: null,
  auditInput: 'https://satyexstudio.com',
  auditType: 'Website Check',
  auditLoading: false,
  auditError: '',
  auditResult: null,
  // Contact & Bot
  chatHistory: [],
  chatMessages: [
    { isBot: true, text: 'Hi! I am SatyexBot. Ask about our 12 packages (from ₹49), turnaround times, or tap a quick topic.', time: 'Now' }
  ],
  chatInput: '',
  chatLoading: false,
  orderName: '',
  orderPhone: '',
  orderService: SERVICE_OPTIONS[0],
  orderDetails: '',
  orderLoading: false,
  orderMsg: '',
  orderErr: false,
  // Auth & Modals
  modal: null, // auth | vault | preview
  authSignUp: false,
  authPrompt: '',
  authError: '',
  authLoading: false,
  authFbLoading: false,
  authName: '',
  authEmail: '',
  authPass: '',
  vaultTab: 'orders'
};

let toastTimer = null;
let roleTimer = null;
let ordersUnsub = null;

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') node.value = v;
    else if (k === 'disabled') node.disabled = Boolean(v);
    else node.setAttribute(k, String(v));
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === 'string' || typeof child === 'number' ? document.createTextNode(String(child)) : child);
  }
  return node;
}

const icon = (cls, style = {}) => el('i', { className: cls, style, 'aria-hidden': 'true' });

function toast(msg) {
  const t = document.getElementById('toastBanner');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 3400);
}

function parseHash() {
  const raw = (window.location.hash || '#home').replace('#', '').toLowerCase();
  if (raw === 'admin') return 'admin';
  return PAGES.some((p) => p.id === raw) ? raw : 'home';
}

function go(pageId) {
  state.page = pageId;
  if (window.location.hash !== `#${pageId}`) window.location.hash = `#${pageId}`;
  closeDrawer();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (pageId === 'orders' && state.session) loadMemberData();
  if (pageId === 'admin' && state.session && state.isAdmin) loadAdminOrders();
}

function openWA(message) {
  window.open(`https://wa.me/${AGENCY.whatsappNumber}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
}

function openAuth(signUp = false, prompt = '') {
  state.authSignUp = signUp;
  state.authPrompt = prompt;
  state.authError = '';
  state.authLoading = false;
  state.authFbLoading = false;
  state.modal = { type: 'auth' };
  renderModal();
}

function openVault() {
  if (!state.session) return openAuth(false, 'Sign in to access your orders, saved logos & account.');
  state.modal = { type: 'vault' };
  renderModal();
  loadMemberData();
}

function closeModal() {
  state.modal = null;
  renderModal();
}

function closeDrawer() {
  document.getElementById('mobileDrawer').classList.add('hidden');
}

function fmtDate(raw) {
  if (!raw) return 'Just now';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 16);
  return d.toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function orderStage(status) {
  const s = String(status || '').toLowerCase();
  if (s.includes('cancel')) return { step: -1, label: 'Cancelled', color: 'var(--danger)', note: 'This order was cancelled.' };
  if (s.includes('complet') || s.includes('done')) return { step: 3, label: 'Completed', color: 'var(--ok)', note: 'Completed and ready for delivery!' };
  if (s.includes('progress') || s.includes('work')) return { step: 2, label: 'In Progress', color: 'var(--work)', note: 'Your project is actively being crafted.' };
  if (s.includes('accept') || s.includes('confirm')) return { step: 1, label: 'Accepted', color: 'var(--info)', note: 'Order confirmed! Work starts soon.' };
  return { step: 0, label: 'Pending', color: 'var(--warn)', note: 'Order received — waiting for admin confirmation.' };
}

async function loadMemberData() {
  if (!state.session) return;
  state.ordersLoading = true;
  if (state.page === 'orders') render();
  const [ordRes, logoRes] = await Promise.all([fetchMyOrders(state.session), fetchSavedLogos(state.session)]);
  state.ordersLoading = false;
  if (ordRes.ok) state.orders = ordRes.data;
  if (logoRes.ok) state.savedLogos = logoRes.data;
  render();
  if (state.modal?.type === 'vault') renderModal();
}

async function loadAdminOrders(silent = false) {
  if (!state.session || !state.isAdmin) return;
  if (!silent) {
    state.adminLoading = true;
    state.adminError = '';
    if (state.page === 'admin') render();
  }
  const res = await fetchAllOrdersAdmin(state.session);
  state.adminLoading = false;
  if (res.ok) {
    state.adminOrders = res.data;
    state.adminError = '';
  } else {
    state.adminError = res.error;
  }
  if (state.page === 'admin') render();
}

async function syncAdmin(session) {
  if (!session?.user) {
    state.isAdmin = false;
    state.adminChecked = true;
    state.adminOrders = [];
    if (ordersUnsub) {
      ordersUnsub();
      ordersUnsub = null;
    }
    return;
  }
  state.adminChecked = false;
  const ok = await checkIsAdmin(session);
  state.isAdmin = ok;
  state.adminChecked = true;
  if (ok) await loadAdminOrders();
  if (!ordersUnsub) {
    ordersUnsub = subscribeToOrders(() => {
      if (state.session) loadMemberData();
      if (state.isAdmin && state.session) loadAdminOrders(true);
    });
  }
  render();
}

async function quickWhatsAppBook(service, details, waText) {
  if (!state.session?.user) {
    openAuth(false, 'Sign in first so your order is saved and tracked in My Orders.');
    toast('Please log in first to book.');
    return;
  }
  const name = state.session.user.user_metadata?.full_name || state.session.user.email?.split('@')[0] || 'Client';
  const res = await createOrder({ session: state.session, name, phone: 'Via WhatsApp', service, details });
  if (res.ok) {
    state.orders = [res.data, ...state.orders];
    toast(`Order #${res.data.id} saved!`);
  } else {
    toast(res.error);
  }
  openWA(waText);
}

// ---------- NAVBAR ----------
function renderNavbar() {
  const nav = document.getElementById('desktopNav');
  const drawer = document.getElementById('drawerNavList');
  nav.replaceChildren();
  drawer.replaceChildren();

  const list = state.isAdmin ? [...PAGES, ADMIN_PAGE] : PAGES;
  for (const p of list) {
    const active = state.page === p.id;
    nav.appendChild(el('button', { className: `nav-pill ${active ? 'active' : ''}`, onClick: () => go(p.id), text: p.label }));
    drawer.appendChild(
      el('button', {
        className: `btn ${active ? 'btn-cloud' : 'btn-outline'}`,
        style: { width: '100%', justifyContent: 'flex-start' },
        onClick: () => go(p.id)
      }, [icon(`fa-solid ${p.icon}`), p.label])
    );
  }

  drawer.appendChild(el('button', {
    className: 'btn btn-outline',
    style: { width: '100%', justifyContent: 'flex-start', marginTop: '10px' },
    onClick: () => { closeDrawer(); openVault(); }
  }, [icon('fa-solid fa-user'), state.session ? 'Account & Vault' : 'Login / Sign Up']));

  const authBtn = document.getElementById('navAuthBtn');
  authBtn.replaceChildren();
  if (state.session?.user) {
    const name = state.session.user.user_metadata?.full_name || state.session.user.email || 'U';
    authBtn.appendChild(el('span', { className: 'avatar-circle', text: name.trim().charAt(0).toUpperCase() }));
    authBtn.appendChild(el('span', { text: state.isAdmin ? 'Admin' : 'Vault' }));
  } else {
    authBtn.appendChild(icon('fa-solid fa-arrow-right-to-bracket'));
    authBtn.appendChild(el('span', { text: 'Sign In' }));
  }
}

// ---------- HOME (Cloud + Charcoal Bento) ----------
function renderHome() {
  const roleSpan = el('span', { text: TYPEWRITER_ROLES[0] });
  startRoleCycle(roleSpan);

  const setupBanner = !isSupabaseConfigured
    ? el('div', { className: 'alert alert-info' }, [
        icon('fa-solid fa-circle-info'),
        el('span', { text: 'Setup note: Paste your new Supabase URL & Anon Key in config.js and run schema.sql once to activate login, orders & admin panel.' })
      ])
    : null;

  const heroLeft = el('div', { className: 'card card-cloud stack-md' }, [
    el('span', { className: 'eyebrow' }, [el('span', { className: 'live-dot' }), 'Nateran, Vidisha • Digital Studio']),
    el('h1', { className: 'hero-title' }, [
      'Clean Craft. ',
      el('span', { className: 'cloud-text', text: 'Zero Noise.' })
    ]),
    el('div', { className: 'role-pill' }, [icon('fa-solid fa-sparkles'), roleSpan]),
    el('p', {
      className: 'muted',
      text: 'Websites from ₹149, high-retention video edits from ₹99, and YouTube thumbnails from ₹49 — all tracked live from order to delivery.'
    }),
    el('div', { className: 'row-wrap' }, [
      el('button', { className: 'btn btn-cloud', onClick: () => go('pricing') }, [icon('fa-solid fa-layer-group'), 'View 12 Packages']),
      el('button', { className: 'btn btn-outline', onClick: () => go('tools') }, [icon('fa-solid fa-wand-magic-sparkles'), 'Free AI Tools'])
    ])
  ]);

  const heroRight = el('div', { className: 'card-mist stack-md', style: { justifyContent: 'space-between' } }, [
    el('div', { className: 'row-between' }, [
      el('img', { src: '/assets/satyex-logo.jpg', alt: 'SatyexStudio', className: 'brand-logo', style: { width: '50px', height: '50px', borderColor: '#101318' } }),
      el('span', { className: 'badge', style: { background: '#101318', color: '#f3f5f8', border: 'none' }, text: 'FROM ₹49' })
    ]),
    el('div', { className: 'stack-xs' }, [
      el('div', { className: 'font-display', style: { fontSize: '1.5rem', fontWeight: '800' }, text: 'Fast. Transparent. Direct.' }),
      el('p', { className: 'muted text-sm', text: '12 fixed INR packages, live 4-step order tracker, and direct founder support on WhatsApp.' })
    ]),
    el('div', { className: 'grid-2', style: { gap: '10px' } }, [
      el('div', { style: { background: 'rgba(16,19,24,0.07)', borderRadius: '14px', padding: '12px' } }, [
        el('div', { className: 'stat-value', style: { fontSize: '1.55rem' }, text: '12' }),
        el('div', { className: 'muted text-xs', text: 'Packages' })
      ]),
      el('div', { style: { background: 'rgba(16,19,24,0.07)', borderRadius: '14px', padding: '12px' } }, [
        el('div', { className: 'stat-value', style: { fontSize: '1.55rem' }, text: '12–48h' }),
        el('div', { className: 'muted text-xs', text: 'Avg Delivery' })
      ])
    ]),
    el('button', { className: 'btn btn-dark', onClick: () => go('contact') }, [icon('fa-solid fa-paper-plane'), 'Start a Project'])
  ]);

  const quickGrid = el('section', { className: 'grid-2' }, [
    bentoLink('Web Development', 'Portfolios ₹149 • 5-Page ₹199 • VIP ₹499 • Fullstack ₹2,999', 'fa-code', () => { state.pricingFilter = 'Web Development'; go('pricing'); }),
    bentoLink('Video Editing', 'Trial Short ₹99 • 3-Pack ₹200 • VFX ₹350 • Film ₹1,000', 'fa-film', () => { state.pricingFilter = 'Video Editing'; go('pricing'); }),
    bentoLink('Thumbnails & Identity', 'Single HD ₹49 • 5-Combo ₹199 • Logo + Social Kit ₹299', 'fa-palette', () => { state.pricingFilter = 'Graphic & Thumbnail'; go('pricing'); }),
    bentoLink('Live Order Tracker', 'Follow Pending → Accepted → In Progress → Completed live.', 'fa-receipt', () => go('orders'))
  ]);

  return el('div', { className: 'stack-lg' }, [
    setupBanner,
    el('section', { className: 'hero-bento' }, [heroLeft, heroRight]),
    quickGrid
  ]);
}

function bentoLink(title, sub, iconCls, onClick) {
  return el('div', { className: 'card', style: { cursor: 'pointer' }, onClick }, [
    el('div', { className: 'row-between', style: { flexWrap: 'nowrap' } }, [
      el('div', { className: 'row', style: { alignItems: 'flex-start' } }, [
        el('div', {
          style: { width: '42px', height: '42px', borderRadius: '12px', background: 'rgba(233,237,242,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: '0' }
        }, icon(`fa-solid ${iconCls}`)),
        el('div', { className: 'stack-xs' }, [
          el('h3', { style: { fontSize: '1.05rem' }, text: title }),
          el('p', { className: 'muted text-sm', text: sub })
        ])
      ]),
      icon('fa-solid fa-arrow-right', { color: 'var(--cloud-silver)' })
    ])
  ]);
}

// ---------- PACKAGES / PRICING ----------
function renderPricing() {
  const filters = ['All', 'Web Development', 'Video Editing', 'Graphic & Thumbnail'];
  const items = state.pricingFilter === 'All'
    ? PRICING_PACKAGES
    : PRICING_PACKAGES.filter((p) => p.category === state.pricingFilter);

  return el('div', { className: 'stack-lg' }, [
    el('div', { className: 'stack-xs' }, [
      el('span', { className: 'eyebrow', text: '12 Fixed Packages • INR Pricing' }),
      el('h2', { className: 'section-title cloud-text', text: 'Transparent Studio Pricing' }),
      el('p', { className: 'muted', text: 'No hidden fees. Pick a package to book online or directly via WhatsApp.' })
    ]),
    el('div', { className: 'row-wrap' }, filters.map((f) =>
      el('button', {
        className: `chip ${state.pricingFilter === f ? 'active' : ''}`,
        onClick: () => { state.pricingFilter = f; render(); },
        text: f
      })
    )),
    el('div', { className: 'grid-2' }, items.map((pkg) =>
      el('div', { className: `${pkg.popular ? 'card-mist' : 'card'} stack-sm` }, [
        el('div', { className: 'row-between' }, [
          el('div', { className: 'row' }, [
            el('span', { className: 'badge', style: pkg.popular ? { background: '#101318', color: '#f3f5f8', border: 'none' } : {}, text: pkg.id }),
            el('h3', { style: { fontSize: '1.05rem' }, text: pkg.name })
          ]),
          el('div', { className: 'font-display', style: { fontSize: '1.4rem', fontWeight: '800' }, text: pkg.priceInr })
        ]),
        el('div', { className: 'row-wrap' }, [
          el('span', { className: 'chip', text: `${pkg.quantity} • ${pkg.scope}` }),
          el('span', { className: 'chip', text: `Delivery: ${pkg.delivery}` })
        ]),
        el('p', { className: 'muted text-sm', text: pkg.details }),
        el('div', { className: 'grid-2', style: { gap: '10px', marginTop: '4px' } }, [
          el('button', {
            className: `btn ${pkg.popular ? 'btn-dark' : 'btn-cloud'}`,
            onClick: () => { state.orderService = `${pkg.id} • ${pkg.name} (${pkg.priceInr})`; go('contact'); },
            text: `Book (${pkg.priceInr})`
          }),
          el('button', {
            className: `btn ${pkg.popular ? 'btn-outline' : 'btn-outline'}`,
            style: pkg.popular ? { color: '#101318', borderColor: 'rgba(16,19,24,0.28)' } : {},
            onClick: () => quickWhatsAppBook(
              `${pkg.id} • ${pkg.name} (${pkg.priceInr})`,
              `WhatsApp booking: ${pkg.name} (${pkg.quantity}, ${pkg.delivery})`,
              `Hi SatyexStudio! I want to book ${pkg.id} (${pkg.name} - ${pkg.priceInr}).`
            )
          }, [icon('fa-brands fa-whatsapp', { color: 'var(--wa)' }), 'WhatsApp'])
        ])
      ])
    ))
  ]);
}

// ---------- PORTFOLIO ----------
function renderPortfolio() {
  const filters = ['All', 'web development', 'Video Editing', 'Thumbnail Design', 'Graphic Design'];
  const items = state.workFilter === 'All'
    ? PORTFOLIO_ITEMS
    : PORTFOLIO_ITEMS.filter((i) => i.category === state.workFilter);

  return el('div', { className: 'stack-lg' }, [
    el('div', { className: 'stack-xs' }, [
      el('span', { className: 'eyebrow', text: 'Selected Work & Demos' }),
      el('h2', { className: 'section-title cloud-text', text: 'Editing, Thumbnails & Branding' })
    ]),
    el('div', { className: 'row-wrap' }, filters.map((f) =>
      el('button', {
        className: `chip ${state.workFilter === f ? 'active' : ''}`,
        onClick: () => { state.workFilter = f; render(); },
        text: f
      })
    )),
    el('div', { className: 'grid-2' }, items.map((item) =>
      el('div', { className: 'card stack-sm' }, [
        el('div', { className: 'row-between' }, [
          el('span', { className: 'badge', text: item.subFilter }),
          el('span', { className: 'text-xs muted', text: item.metric })
        ]),
        el('h3', { text: item.title }),
        el('p', { className: 'muted text-sm', text: item.description }),
        el('div', { className: 'row-wrap' }, item.deliverables.map((d) => el('span', { className: 'chip', text: d }))),
        el('div', { className: 'grid-2', style: { gap: '10px', marginTop: '4px' } }, [
          el('button', {
            className: 'btn btn-outline',
            onClick: () => { state.modal = { type: 'preview', item }; renderModal(); }
          }, [icon(item.youtubeId ? 'fa-solid fa-play' : 'fa-solid fa-eye'), item.youtubeId ? 'Watch Demo' : 'Details']),
          el('button', {
            className: 'btn btn-cloud',
            onClick: () => quickWhatsAppBook(
              `${item.category} • ${item.title}`,
              `Style booking: ${item.title}`,
              `Hi SatyexStudio! I want to book '${item.title}' (${item.metric}).`
            )
          }, 'Book Style')
        ])
      ])
    ))
  ]);
}

// ---------- AI TOOLS ----------
function renderTools() {
  return el('div', { className: 'stack-lg' }, [
    el('div', { className: 'stack-xs' }, [
      el('span', { className: 'eyebrow', text: 'Free Creator Tools' }),
      el('h2', { className: 'section-title cloud-text', text: 'AI Logo Studio, Hooks & Audits' })
    ]),
    el('div', { className: 'row-wrap' }, [
      el('button', { className: `chip ${state.activeTool === 'logo' ? 'active' : ''}`, onClick: () => { state.activeTool = 'logo'; render(); }, text: 'AI Logo Studio' }),
      el('button', { className: `chip ${state.activeTool === 'reels' ? 'active' : ''}`, onClick: () => { state.activeTool = 'reels'; render(); }, text: 'Reel Hooks' }),
      el('button', { className: `chip ${state.activeTool === 'audit' ? 'active' : ''}`, onClick: () => { state.activeTool = 'audit'; render(); }, text: 'Site / Thumb Audit' })
    ]),
    state.activeTool === 'logo' ? renderLogoTool() : state.activeTool === 'reels' ? renderReelTool() : renderAuditTool()
  ]);
}

function renderLogoTool() {
  const canvas = el('canvas', { id: 'logoCanvas', className: 'logo-canvas' });
  queueMicrotask(() => {
    const c = document.getElementById('logoCanvas');
    if (!c) return;
    if (state.logoRawUrl) {
      composeLogoCanvas(c, state.logoRawUrl, { brandName: state.logoBrand, tagline: state.logoTagline, overlayMode: state.logoOverlayMode })
        .then((url) => { state.logoFinalUrl = url; })
        .catch(() => {});
    } else {
      const ctx = c.getContext('2d');
      c.width = 512;
      c.height = 512;
      ctx.fillStyle = '#101216';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = '#98a2b3';
      ctx.font = '600 17px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Tap "Generate Logo" to preview', 256, 250);
    }
  });

  return el('div', { className: 'card card-cloud stack-md' }, [
    el('div', { className: 'grid-2' }, [
      el('div', { className: 'field' }, [
        el('label', { className: 'label', text: 'Brand Name' }),
        el('input', { className: 'input', value: state.logoBrand, onInput: (e) => { state.logoBrand = e.target.value; } })
      ]),
      el('div', { className: 'field' }, [
        el('label', { className: 'label', text: 'Tagline' }),
        el('input', { className: 'input', value: state.logoTagline, onInput: (e) => { state.logoTagline = e.target.value; } })
      ])
    ]),
    el('div', { className: 'field' }, [
      el('label', { className: 'label', text: 'Logo Prompt' }),
      el('textarea', { className: 'textarea', value: state.logoPrompt, onInput: (e) => { state.logoPrompt = e.target.value; } })
    ]),
    el('div', { className: 'row-wrap' }, LOGO_PRESETS.map((p, i) =>
      el('button', { className: 'chip', onClick: () => { state.logoPrompt = p; render(); }, text: `Preset ${i + 1}` })
    )),
    state.logoError ? el('div', { className: 'alert alert-err', text: state.logoError }) : null,
    el('button', {
      className: 'btn btn-cloud',
      disabled: state.logoLoading,
      onClick: async () => {
        state.logoLoading = true;
        state.logoError = '';
        render();
        try {
          const data = await generateLogoArtwork({ brandName: state.logoBrand, tagline: state.logoTagline, prompt: state.logoPrompt, cleanIconOnly: true });
          state.logoRawUrl = data.imageDataUrl;
          state.logoNote = data.note || 'Generated successfully';
        } catch (err) {
          state.logoError = err.message;
        } finally {
          state.logoLoading = false;
          render();
        }
      },
      text: state.logoLoading ? 'Generating Logo...' : 'Generate AI Logo (512×512)'
    }),
    el('div', { className: 'logo-box' }, canvas),
    state.logoNote ? el('div', { className: 'text-xs muted', text: state.logoNote }) : null,
    el('div', { className: 'grid-2' }, [
      el('button', {
        className: 'btn btn-cloud',
        disabled: !state.logoFinalUrl,
        onClick: () => {
          const a = document.createElement('a');
          a.href = state.logoFinalUrl;
          a.download = `${(state.logoBrand || 'satyex-logo').replace(/[^a-z0-9]/gi, '_').toLowerCase()}.png`;
          a.click();
        },
        text: 'Download PNG'
      }),
      el('button', {
        className: 'btn btn-outline',
        onClick: async () => {
          if (!state.session) return openAuth(false, 'Sign in to save logos to your Vault.');
          const res = await saveLogoToVault({ session: state.session, brandName: state.logoBrand, tagline: state.logoTagline, prompt: state.logoPrompt });
          if (res.ok) { state.savedLogos = [res.data, ...state.savedLogos]; toast(res.message); }
          else toast(res.error);
        },
        text: 'Save to Vault'
      })
    ])
  ]);
}

function renderReelTool() {
  return el('div', { className: 'card stack-md' }, [
    el('div', { className: 'field' }, [
      el('label', { className: 'label', text: 'Niche / Topic' }),
      el('input', { className: 'input', value: state.reelNiche, onInput: (e) => { state.reelNiche = e.target.value; } })
    ]),
    el('div', { className: 'row-wrap' }, REEL_VIBES.map((v) =>
      el('button', { className: `chip ${state.reelVibe === v ? 'active' : ''}`, onClick: () => { state.reelVibe = v; render(); }, text: v })
    )),
    state.reelError ? el('div', { className: 'alert alert-err', text: state.reelError }) : null,
    el('button', {
      className: 'btn btn-cloud',
      disabled: state.reelLoading,
      onClick: async () => {
        state.reelLoading = true;
        state.reelError = '';
        render();
        try { state.reelResult = await generateReelIdeas(state.reelNiche, state.reelVibe); }
        catch (err) { state.reelError = err.message; }
        finally { state.reelLoading = false; render(); }
      },
      text: state.reelLoading ? 'Generating...' : 'Generate Hooks & Caption'
    }),
    state.reelResult ? el('div', { className: 'card stack-sm', style: { background: 'rgba(10,12,16,0.7)' } }, [
      ...(state.reelResult.hooks || []).map((h, i) => el('p', { text: `${i + 1}. ${h}` })),
      el('p', { className: 'muted text-sm', text: state.reelResult.caption || '' }),
      el('div', { className: 'row-wrap' }, (state.reelResult.hashtags || []).map((t) => el('span', { className: 'chip', text: t })))
    ]) : null
  ]);
}

function renderAuditTool() {
  return el('div', { className: 'card stack-md' }, [
    el('div', { className: 'row-wrap' }, ['Website Check', 'Thumbnail Check'].map((m) =>
      el('button', { className: `chip ${state.auditType === m ? 'active' : ''}`, onClick: () => { state.auditType = m; render(); }, text: m })
    )),
    el('div', { className: 'field' }, [
      el('label', { className: 'label', text: 'Website URL or Video Title' }),
      el('input', { className: 'input', value: state.auditInput, onInput: (e) => { state.auditInput = e.target.value; } })
    ]),
    state.auditError ? el('div', { className: 'alert alert-err', text: state.auditError }) : null,
    el('button', {
      className: 'btn btn-cloud',
      disabled: state.auditLoading,
      onClick: async () => {
        state.auditLoading = true;
        state.auditError = '';
        render();
        try { state.auditResult = await runSiteOrThumbAudit(state.auditInput, state.auditType); }
        catch (err) { state.auditError = err.message; }
        finally { state.auditLoading = false; render(); }
      },
      text: state.auditLoading ? 'Checking...' : 'Run Audit'
    }),
    state.auditResult ? el('div', { className: 'card stack-sm', style: { background: 'rgba(10,12,16,0.7)' } }, [
      el('div', { className: 'row-between' }, [
        el('strong', { text: 'Score' }),
        el('span', { className: 'badge', text: `${state.auditResult.score || 82}/100` })
      ]),
      el('p', { className: 'muted text-sm', text: state.auditResult.summary || '' }),
      ...(state.auditResult.fixes || []).map((f) => el('p', { className: 'text-sm', text: `→ ${f}` }))
    ]) : null
  ]);
}

// ---------- MY ORDERS ----------
function renderOrders() {
  if (!state.session) {
    return el('div', { className: 'stack-lg' }, [
      el('h2', { className: 'section-title cloud-text', text: 'My Orders' }),
      el('div', { className: 'card card-cloud stack-md' }, [
        el('h3', { text: 'Sign In to Track Your Orders' }),
        el('p', { className: 'muted', text: 'Every order you place is linked privately to your account with live confirmation updates.' }),
        el('button', { className: 'btn btn-cloud', style: { width: 'fit-content' }, onClick: () => openAuth(false, 'Log in to view your order status.') }, 'Sign In')
      ])
    ]);
  }

  const completed = state.orders.filter((o) => orderStage(o.status).step === 3).length;
  const active = state.orders.filter((o) => { const s = orderStage(o.status).step; return s >= 0 && s < 3; }).length;
  const list = state.orders.filter((o) => {
    const s = orderStage(o.status).step;
    if (state.ordersFilter === 'Active') return s >= 0 && s < 3;
    if (state.ordersFilter === 'Completed') return s === 3;
    return true;
  });

  return el('div', { className: 'stack-lg' }, [
    el('div', { className: 'row-between' }, [
      el('div', { className: 'stack-xs' }, [
        el('span', { className: 'eyebrow' }, [el('span', { className: 'live-dot' }), 'Live Order Tracker']),
        el('h2', { className: 'section-title cloud-text', text: 'My Orders' })
      ]),
      el('button', { className: 'btn btn-outline btn-sm', onClick: loadMemberData, disabled: state.ordersLoading }, [icon('fa-solid fa-rotate'), state.ordersLoading ? 'Syncing...' : 'Refresh'])
    ]),
    el('div', { className: 'grid-3' }, [
      statBox(String(state.orders.length), 'Total'),
      statBox(String(active), 'Active'),
      statBox(String(completed), 'Completed')
    ]),
    el('div', { className: 'row-wrap' }, ['All', 'Active', 'Completed'].map((f) =>
      el('button', { className: `chip ${state.ordersFilter === f ? 'active' : ''}`, onClick: () => { state.ordersFilter = f; render(); }, text: f })
    )),
    list.length === 0
      ? el('div', { className: 'card stack-sm', style: { textAlign: 'center', padding: '32px' } }, [
          el('h3', { text: 'No orders yet' }),
          el('p', { className: 'muted text-sm', text: 'Book any package to start tracking status live here.' }),
          el('button', { className: 'btn btn-cloud', style: { margin: '8px auto 0' }, onClick: () => go('pricing') }, 'Browse Packages')
        ])
      : el('div', { className: 'stack-md' }, list.map((o) => {
          const st = orderStage(o.status);
          const steps = ['Pending', 'Accepted', 'Working', 'Done'];
          const pipeline = st.step === -1 ? null : el('div', { className: 'pipeline' }, steps.flatMap((lbl, i) => {
            const done = i <= st.step;
            const node = el('div', { className: 'p-step' }, [
              el('div', { className: 'p-dot', style: done ? { background: st.color, borderColor: st.color } : {} }, done ? icon('fa-solid fa-check') : null),
              el('span', { className: 'text-xs', style: { color: done ? 'var(--cloud-mist)' : 'var(--text-muted)' }, text: lbl })
            ]);
            return i < steps.length - 1 ? [node, el('div', { className: 'p-line', style: i < st.step ? { background: st.color } : {} })] : [node];
          }));

          return el('div', { className: 'card stack-sm' }, [
            el('div', { className: 'row-between' }, [
              el('div', { className: 'stack-xs' }, [
                el('span', { className: 'text-xs muted', text: `Order #${o.id} • ${fmtDate(o.created_at)}` }),
                el('h3', { text: o.service })
              ]),
              el('span', { className: 'badge', style: { color: st.color, borderColor: st.color }, text: o.status || st.label })
            ]),
            pipeline,
            el('div', { className: 'text-xs', style: { color: st.color, fontWeight: '600' }, text: st.note }),
            el('p', { className: 'muted text-sm', text: o.details })
          ]);
        }))
  ]);
}

function statBox(val, label) {
  return el('div', { className: 'card', style: { textAlign: 'center', padding: '16px' } }, [
    el('div', { className: 'stat-value cloud-text', text: val }),
    el('div', { className: 'muted text-xs', text: label })
  ]);
}

// ---------- ADMIN PANEL ----------
function renderAdmin() {
  if (!state.session) {
    return el('div', { className: 'card card-cloud stack-md' }, [
      el('h2', { text: 'Admin Sign In Required' }),
      el('button', { className: 'btn btn-cloud', style: { width: 'fit-content' }, onClick: () => openAuth(false, 'Sign in with your admin email.') }, 'Admin Login')
    ]);
  }
  if (!state.adminChecked) {
    return el('div', { className: 'card', style: { textAlign: 'center', padding: '32px' } }, 'Checking admin access...');
  }
  if (!state.isAdmin) {
    return el('div', { className: 'card stack-md' }, [
      el('div', { className: 'alert alert-err', text: `Access denied for ${state.session.user.email}. Make sure this email is inserted in public.admin_users via schema.sql.` }),
      el('button', { className: 'btn btn-outline', style: { width: 'fit-content' }, onClick: () => syncAdmin(state.session) }, 'Re-check Access')
    ]);
  }

  const counts = { Pending: 0, Accepted: 0, 'In Progress': 0, Completed: 0, Cancelled: 0 };
  for (const o of state.adminOrders) {
    const s = orderStage(o.status).step;
    if (s === 0) counts.Pending++;
    else if (s === 1) counts.Accepted++;
    else if (s === 2) counts['In Progress']++;
    else if (s === 3) counts.Completed++;
    else if (s === -1) counts.Cancelled++;
  }

  const q = state.adminSearch.trim().toLowerCase();
  const filtered = state.adminOrders.filter((o) => {
    const s = orderStage(o.status).step;
    if (state.adminFilter === 'Pending' && s !== 0) return false;
    if (state.adminFilter === 'Accepted' && s !== 1) return false;
    if (state.adminFilter === 'In Progress' && s !== 2) return false;
    if (state.adminFilter === 'Completed' && s !== 3) return false;
    if (state.adminFilter === 'Cancelled' && s !== -1) return false;
    if (q) {
      const hay = `${o.id} ${o.name} ${o.phone} ${o.service} ${o.details}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const waClient = (o) => {
    const digits = String(o.phone || '').replace(/\D/g, '');
    const msg = `Hi ${o.name}! Update from SatyexStudio on Order #${o.id} (${o.service}): status is now "${o.status}".`;
    const num = digits.length === 10 ? `91${digits}` : (digits.length > 10 ? digits : AGENCY.whatsappNumber);
    return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
  };

  return el('div', { className: 'stack-lg' }, [
    el('div', { className: 'row-between' }, [
      el('div', { className: 'stack-xs' }, [
        el('span', { className: 'eyebrow' }, [el('span', { className: 'live-dot' }), 'Active Admin Panel']),
        el('h2', { className: 'section-title cloud-text', text: 'Confirm & Manage Orders' })
      ]),
      el('button', { className: 'btn btn-outline btn-sm', onClick: () => loadAdminOrders(false), disabled: state.adminLoading }, [icon('fa-solid fa-rotate'), 'Refresh'])
    ]),
    el('div', { className: 'grid-4' }, [
      statBox(String(counts.Pending), 'Pending'),
      statBox(String(counts.Accepted), 'Accepted'),
      statBox(String(counts['In Progress']), 'In Progress'),
      statBox(String(counts.Completed), 'Completed')
    ]),
    el('div', { className: 'row-between' }, [
      el('div', { className: 'row-wrap' }, ['Pending', 'All', 'Accepted', 'In Progress', 'Completed', 'Cancelled'].map((f) =>
        el('button', {
          className: `chip ${state.adminFilter === f ? 'active' : ''}`,
          onClick: () => { state.adminFilter = f; render(); },
          text: f === 'All' ? `All (${state.adminOrders.length})` : `${f} (${counts[f] ?? 0})`
        })
      )),
      el('input', {
        id: 'adminSearchBox',
        className: 'input',
        style: { maxWidth: '300px' },
        placeholder: 'Search name, phone or #ID...',
        value: state.adminSearch,
        onInput: (e) => {
          const pos = e.target.selectionStart ?? e.target.value.length;
          state.adminSearch = e.target.value;
          render();
          queueMicrotask(() => {
            const inp = document.getElementById('adminSearchBox');
            if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch {} }
          });
        }
      })
    ]),
    state.adminError ? el('div', { className: 'alert alert-err', text: state.adminError }) : null,
    filtered.length === 0
      ? el('div', { className: 'card', style: { textAlign: 'center', padding: '28px' } }, 'No orders in this filter.')
      : el('div', { className: 'stack-md' }, filtered.map((o) => {
          const st = orderStage(o.status);
          const busy = state.adminBusyId === o.id;
          const setStatus = async (next) => {
            state.adminBusyId = o.id;
            render();
            const res = await updateOrderStatusAdmin(o.id, next);
            state.adminBusyId = null;
            if (res.ok) {
              state.adminOrders = state.adminOrders.map((x) => (x.id === o.id ? res.data : x));
              toast(res.message);
            } else toast(res.error);
            render();
          };
          return el('div', { className: `card ${st.step === 0 ? 'is-pending' : ''} stack-sm` }, [
            el('div', { className: 'row-between' }, [
              el('div', { className: 'stack-xs' }, [
                el('span', { className: 'text-xs muted', text: `Order #${o.id} • ${fmtDate(o.created_at)}` }),
                el('h3', { text: o.service })
              ]),
              el('span', { className: 'badge', style: { color: st.color, borderColor: st.color }, text: o.status })
            ]),
            el('div', { className: 'card stack-xs', style: { background: 'rgba(10,12,16,0.65)', padding: '12px' } }, [
              el('div', { className: 'row-between' }, [
                el('strong', { text: o.name }),
                el('span', { className: 'text-sm muted', text: o.phone })
              ]),
              el('p', { className: 'muted text-sm', text: o.details })
            ]),
            el('div', { className: 'row-wrap' }, [
              el('button', { className: 'btn btn-accept btn-sm', disabled: busy || st.step === 1, onClick: () => setStatus('Accepted') }, [icon('fa-solid fa-check'), 'Confirm']),
              el('button', { className: 'btn btn-work btn-sm', disabled: busy || st.step === 2, onClick: () => setStatus('In Progress') }, 'In Progress'),
              el('button', { className: 'btn btn-done btn-sm', disabled: busy || st.step === 3, onClick: () => setStatus('Completed') }, 'Complete'),
              el('button', { className: 'btn btn-danger btn-sm', disabled: busy || st.step === -1, onClick: () => setStatus('Cancelled') }, 'Cancel'),
              el('a', { href: waClient(o), target: '_blank', rel: 'noopener noreferrer', className: 'btn btn-outline btn-sm' }, [icon('fa-brands fa-whatsapp', { color: 'var(--wa)' }), 'WhatsApp']),
              el('button', {
                className: 'btn btn-outline btn-sm',
                disabled: busy,
                onClick: async () => {
                  const res = await deleteOrderAdmin(o.id);
                  if (res.ok) { state.adminOrders = state.adminOrders.filter((x) => x.id !== o.id); toast(res.message); render(); }
                  else toast(res.error);
                }
              }, icon('fa-solid fa-trash'))
            ])
          ]);
        }))
  ]);
}

// ---------- CONTACT & BOT ----------
function renderContact() {
  const select = el('select', { className: 'select', onChange: (e) => { state.orderService = e.target.value; } },
    SERVICE_OPTIONS.map((opt) => el('option', { value: opt, selected: state.orderService === opt ? 'selected' : null, text: opt }))
  );

  const formCard = el('div', { className: 'card card-cloud stack-md' }, [
    el('h3', { text: 'Book a Project' }),
    !state.session
      ? el('div', { className: 'alert alert-info', style: { cursor: 'pointer', justifyContent: 'space-between', alignItems: 'center' }, onClick: () => openAuth(false, 'Log in first to place and track your order.') }, [
          el('span', { text: 'Sign in required before submitting an order.' }),
          el('span', { style: { fontWeight: '700' }, text: 'Sign In →' })
        ])
      : el('div', { className: 'alert alert-ok', text: `Signed in as ${state.session.user.email}` }),
    el('div', { className: 'field' }, [
      el('label', { className: 'label', text: 'Your Name' }),
      el('input', { className: 'input', placeholder: 'e.g., Aarav Sharma', value: state.orderName, onInput: (e) => { state.orderName = e.target.value; } })
    ]),
    el('div', { className: 'field' }, [
      el('label', { className: 'label', text: 'Phone / WhatsApp' }),
      el('input', { className: 'input', placeholder: '+91 9876543210', value: state.orderPhone, onInput: (e) => { state.orderPhone = e.target.value; } })
    ]),
    el('div', { className: 'field' }, [
      el('label', { className: 'label', text: 'Package / Service' }),
      select
    ]),
    el('div', { className: 'field' }, [
      el('label', { className: 'label', text: 'Project Details' }),
      el('textarea', { className: 'textarea', placeholder: 'Tell us about your website, video style or design...', value: state.orderDetails, onInput: (e) => { state.orderDetails = e.target.value; } })
    ]),
    state.orderMsg ? el('div', { className: `alert ${state.orderErr ? 'alert-err' : 'alert-ok'}`, text: state.orderMsg }) : null,
    el('div', { className: 'grid-2' }, [
      el('button', {
        className: 'btn btn-cloud',
        disabled: state.orderLoading,
        onClick: async () => {
          if (!state.session) return openAuth(false, 'Sign in to place your order.');
          if (!state.orderName.trim() || state.orderPhone.trim().length < 7 || !state.orderDetails.trim()) {
            state.orderMsg = 'Please fill name, valid phone number, and project details.';
            state.orderErr = true;
            return render();
          }
          state.orderLoading = true;
          state.orderMsg = '';
          render();
          const res = await createOrder({
            session: state.session,
            name: state.orderName,
            phone: state.orderPhone,
            service: state.orderService,
            details: state.orderDetails
          });
          state.orderLoading = false;
          if (res.ok) {
            state.orders = [res.data, ...state.orders];
            state.orderName = ''; state.orderPhone = ''; state.orderDetails = '';
            state.orderMsg = res.message; state.orderErr = false;
            toast(res.message);
          } else {
            state.orderMsg = res.error; state.orderErr = true;
          }
          render();
        },
        text: state.orderLoading ? 'Submitting...' : 'Place Order'
      }),
      el('button', {
        className: 'btn btn-outline',
        onClick: () => openWA(`Hi SatyexStudio! Inquiry for ${state.orderService}\nName: ${state.orderName || '-'}\nPhone: ${state.orderPhone || '-'}\nDetails: ${state.orderDetails || '-'}`)
      }, [icon('fa-brands fa-whatsapp', { color: 'var(--wa)' }), 'WhatsApp'])
    ])
  ]);

  const botCard = el('div', { className: 'card stack-md' }, [
    el('div', { className: 'row' }, [
      icon('fa-solid fa-robot', { fontSize: '1.2rem' }),
      el('div', {}, [
        el('h3', { text: 'SatyexBot' }),
        el('div', { className: 'text-xs muted', text: 'Instant answers on packages & delivery' })
      ])
    ]),
    el('div', { id: 'chatBox', className: 'chat-thread' }, state.chatMessages.map((m) =>
      el('div', { className: `bubble ${m.isBot ? 'bot' : 'user'}` }, [
        el('div', { text: m.text }),
        el('div', { className: 'text-xs', style: { opacity: '0.6', marginTop: '3px' }, text: m.time })
      ])
    )),
    el('div', { className: 'row-wrap' }, CHAT_QUICK_REPLIES.map((q) =>
      el('button', { className: 'chip', onClick: () => sendBot(q), text: q })
    )),
    el('div', { className: 'row', style: { flexWrap: 'nowrap' } }, [
      el('input', {
        className: 'input',
        placeholder: 'Ask anything about pricing...',
        value: state.chatInput,
        onInput: (e) => { state.chatInput = e.target.value; },
        onKeydown: (e) => { if (e.key === 'Enter') sendBot(); }
      }),
      el('button', { className: 'btn btn-cloud', disabled: state.chatLoading, onClick: () => sendBot() }, icon('fa-solid fa-paper-plane'))
    ])
  ]);

  return el('div', { className: 'grid-2' }, [formCard, botCard]);
}

async function sendBot(preset) {
  const msg = String(preset ?? state.chatInput).trim();
  if (!msg || state.chatLoading) return;
  if (!preset) state.chatInput = '';
  state.chatMessages.push({ isBot: false, text: msg, time: 'Now' });
  state.chatLoading = true;
  render();

  let reply;
  try {
    const r = await askSatyexBot(state.chatHistory, msg);
    reply = r.reply;
  } catch {
    reply = localSatyexBotFallback(msg).reply;
  }
  state.chatHistory.push({ role: 'user', text: msg }, { role: 'model', text: reply });
  state.chatMessages.push({ isBot: true, text: reply, time: 'Bot' });
  state.chatLoading = false;
  render();
  const box = document.getElementById('chatBox');
  if (box) box.scrollTop = box.scrollHeight;
  saveChatbotLead({ session: state.session, userMessage: msg, botReply: reply, topic: state.orderService });
}

// ---------- FOOTER ----------
function renderFooter() {
  return el('footer', { className: 'card footer stack-md' }, [
    el('div', { className: 'row-between' }, [
      el('div', { className: 'row' }, [
        el('img', { src: '/assets/satyex-logo.jpg', alt: 'SatyexStudio', className: 'brand-logo' }),
        el('div', {}, [
          el('strong', { text: AGENCY.name }),
          el('div', { className: 'text-xs muted', text: `${AGENCY.location} • ${AGENCY.phoneDisplay}` })
        ])
      ]),
      el('div', { className: 'row-wrap' }, [
        el('a', { href: AGENCY.instagramUrl, target: '_blank', rel: 'noopener noreferrer', className: 'chip', text: 'Instagram' }),
        el('a', { href: AGENCY.facebookUrl, target: '_blank', rel: 'noopener noreferrer', className: 'chip', text: 'Facebook' }),
        el('a', { href: AGENCY.privacyUrl, target: '_blank', rel: 'noopener noreferrer', className: 'chip', text: 'Privacy' })
      ])
    ])
  ]);
}

// ---------- MODALS ----------
function renderModal() {
  const backdrop = document.getElementById('modalBackdrop');
  const box = document.getElementById('modalContent');
  if (!state.modal) {
    backdrop.classList.add('hidden');
    box.replaceChildren();
    return;
  }
  backdrop.classList.remove('hidden');
  box.replaceChildren();

  if (state.modal.type === 'auth') {
    box.appendChild(el('div', { className: 'stack-md' }, [
      el('div', { className: 'row-between' }, [
        el('h3', { text: state.authSignUp ? 'Create Account' : 'Sign In to SatyexStudio' }),
        el('button', { className: 'icon-btn', onClick: closeModal }, icon('fa-solid fa-xmark'))
      ]),
      state.authPrompt ? el('div', { className: 'alert alert-info', text: state.authPrompt }) : null,
      el('button', {
        className: 'btn btn-facebook',
        disabled: state.authFbLoading || state.authLoading,
        onClick: async () => {
          state.authFbLoading = true;
          state.authError = '';
          renderModal();
          const res = await signInWithFacebook();
          if (!res.ok) {
            state.authFbLoading = false;
            state.authError = res.error;
            renderModal();
          }
        }
      }, [icon('fa-brands fa-facebook', { fontSize: '1.1rem' }), state.authFbLoading ? 'Connecting...' : 'Continue with Facebook']),
      el('div', { className: 'auth-divider', text: 'or email' }),
      state.authSignUp ? el('div', { className: 'field' }, [
        el('label', { className: 'label', text: 'Full Name' }),
        el('input', { className: 'input', value: state.authName, onInput: (e) => { state.authName = e.target.value; } })
      ]) : null,
      el('div', { className: 'field' }, [
        el('label', { className: 'label', text: 'Email' }),
        el('input', { className: 'input', type: 'email', value: state.authEmail, onInput: (e) => { state.authEmail = e.target.value; } })
      ]),
      el('div', { className: 'field' }, [
        el('label', { className: 'label', text: 'Password' }),
        el('input', { className: 'input', type: 'password', value: state.authPass, placeholder: 'Min 6 characters', onInput: (e) => { state.authPass = e.target.value; } })
      ]),
      state.authError ? el('div', { className: 'alert alert-err', text: state.authError }) : null,
      el('button', {
        className: 'btn btn-cloud',
        disabled: state.authLoading || state.authFbLoading,
        onClick: async () => {
          if (!supabase) { state.authError = 'Add your Supabase URL & Key in config.js first.'; return renderModal(); }
          const email = state.authEmail.trim();
          const password = state.authPass;
          if (!email.includes('@') || password.length < 6) {
            state.authError = 'Enter a valid email and password (6+ chars).';
            return renderModal();
          }
          state.authLoading = true;
          state.authError = '';
          renderModal();
          const res = state.authSignUp
            ? await supabase.auth.signUp({ email, password, options: { data: { full_name: state.authName.trim() || email.split('@')[0] } } })
            : await supabase.auth.signInWithPassword({ email, password });
          state.authLoading = false;
          if (res.error) { state.authError = res.error.message; return renderModal(); }
          if (state.authSignUp && !res.data.session) {
            state.authPrompt = `Account created! Verify ${email} (or turn off Confirm Email in Supabase) and sign in.`;
            state.authSignUp = false;
            return renderModal();
          }
          state.authPass = '';
          closeModal();
          toast('Welcome to SatyexStudio!');
        },
        text: state.authLoading ? 'Please wait...' : (state.authSignUp ? 'Create Account' : 'Sign In')
      }),
      el('button', {
        className: 'btn btn-outline',
        onClick: () => { state.authSignUp = !state.authSignUp; state.authError = ''; renderModal(); },
        text: state.authSignUp ? 'Already have an account? Sign In' : 'New here? Create Account'
      })
    ]));
  } else if (state.modal.type === 'vault' && state.session) {
    box.appendChild(el('div', { className: 'stack-md' }, [
      el('div', { className: 'row-between' }, [
        el('div', {}, [
          el('h3', { text: state.session.user.user_metadata?.full_name || 'My Vault' }),
          el('div', { className: 'text-xs muted', text: state.session.user.email })
        ]),
        el('button', { className: 'icon-btn', onClick: closeModal }, icon('fa-solid fa-xmark'))
      ]),
      el('div', { className: 'row-wrap' }, [
        el('button', { className: 'chip active', onClick: () => { closeModal(); go('orders'); }, text: `My Orders (${state.orders.length})` }),
        el('button', { className: 'chip', onClick: () => { state.vaultTab = 'logos'; renderModal(); }, text: `Saved Logos (${state.savedLogos.length})` }),
        state.isAdmin ? el('button', { className: 'chip active', onClick: () => { closeModal(); go('admin'); }, text: 'Admin Panel' }) : null
      ]),
      state.vaultTab === 'logos'
        ? el('div', { className: 'stack-sm' }, state.savedLogos.length === 0
            ? [el('p', { className: 'muted text-sm', text: 'No saved logos yet.' })]
            : state.savedLogos.map((l) => el('div', { className: 'card stack-xs', style: { padding: '12px' } }, [
                el('div', { className: 'row-between' }, [
                  el('strong', { text: l.brand_name }),
                  el('button', { className: 'btn btn-danger btn-sm', onClick: async () => {
                    const r = await deleteSavedLogo(l.id);
                    if (r.ok) { state.savedLogos = state.savedLogos.filter((x) => x.id !== l.id); renderModal(); }
                  } }, icon('fa-solid fa-trash'))
                ]),
                el('p', { className: 'text-xs muted', text: l.prompt })
              ])))
        : null,
      el('button', {
        className: 'btn btn-danger',
        onClick: async () => { await supabase?.auth.signOut(); closeModal(); toast('Signed out.'); },
        text: 'Sign Out'
      })
    ]));
    } else if (state.modal.type === 'preview') {
    const item = state.modal.item;
    const igUrl = item.instagramUrl ? String(item.instagramUrl).trim() : '';
    const liveUrl = item.liveUrl ? String(item.liveUrl).trim() : '';
    const imgUrl = item.imageUrl ? String(item.imageUrl).trim() : '';

    box.appendChild(el('div', { className: 'stack-md' }, [
      el('div', { className: 'row-between' }, [
        el('h3', { text: item.title }),
        el('button', { className: 'icon-btn', onClick: closeModal, 'aria-label': 'Close modal' }, icon('fa-solid fa-xmark'))
      ]),
      item.youtubeId
        ? el('iframe', {
            src: `https://www.youtube.com/embed/${item.youtubeId}?rel=0`,
            allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
            allowfullscreen: '',
            style: { width: '100%', aspectRatio: '16 / 9', borderRadius: '14px', border: '1px solid var(--border-subtle)' }
          })
        : imgUrl
          ? el('img', {
              src: imgUrl,
              alt: item.title,
              style: { width: '100%', borderRadius: '14px', border: '1px solid var(--border-subtle)', objectFit: 'cover', maxHeight: '300px' }
            })
          : el('div', { className: 'card', style: { textAlign: 'center', padding: '26px' } }, item.metric),
      el('p', { className: 'muted text-sm', text: item.description }),
      igUrl
        ? el('a', {
            href: igUrl,
            target: '_blank',
            rel: 'noopener noreferrer',
            className: 'btn btn-outline'
          }, [icon('fa-brands fa-instagram'), 'Watch Reel on Instagram'])
        : null,
      liveUrl
        ? el('a', {
            href: liveUrl,
            target: '_blank',
            rel: 'noopener noreferrer',
            className: 'btn btn-outline'
          }, [icon('fa-solid fa-arrow-up-right-from-square'), 'Visit Live Website'])
        : null,
      el('button', { className: 'btn btn-cloud', onClick: () => { closeModal(); quickWhatsAppBook(`${item.category} • ${item.title}`, item.description, `Hi SatyexStudio! Interested in '${item.title}'`); } }, 'Book This Style')
    ]));
  }
}

function startRoleCycle(node) {
  clearInterval(roleTimer);
  let i = 0;
  roleTimer = setInterval(() => {
    if (!document.body.contains(node)) return clearInterval(roleTimer);
    i = (i + 1) % TYPEWRITER_ROLES.length;
    node.textContent = TYPEWRITER_ROLES[i];
  }, 2600);
}

function render() {
  renderNavbar();
  const main = document.getElementById('appMain');
  main.replaceChildren();
  const view =
    state.page === 'home' ? renderHome() :
    state.page === 'pricing' ? renderPricing() :
    state.page === 'portfolio' ? renderPortfolio() :
    state.page === 'tools' ? renderTools() :
    state.page === 'orders' ? renderOrders() :
    state.page === 'admin' ? renderAdmin() :
    renderContact();
  main.appendChild(view);
  main.appendChild(renderFooter());
}

// ---------- BOOTSTRAP ----------
document.getElementById('brandHomeBtn').addEventListener('click', () => go('home'));
document.getElementById('navAuthBtn').addEventListener('click', openVault);
document.getElementById('drawerToggleBtn').addEventListener('click', () => document.getElementById('mobileDrawer').classList.remove('hidden'));
document.getElementById('closeDrawerBtn').addEventListener('click', closeDrawer);
document.getElementById('mobileDrawer').addEventListener('click', (e) => { if (e.target.id === 'mobileDrawer') closeDrawer(); });
document.getElementById('modalBackdrop').addEventListener('click', (e) => { if (e.target.id === 'modalBackdrop') closeModal(); });
document.getElementById('whatsappFab').addEventListener('click', () => openWA('Hi SatyexStudio! I want to discuss a project.'));
window.addEventListener('hashchange', () => { state.page = parseHash(); render(); });

// Catch OAuth redirect errors cleanly
(function checkOAuthErr() {
  const qs = new URLSearchParams(window.location.search);
  const hs = new URLSearchParams((window.location.hash || '').replace(/^#/, ''));
  const msg = qs.get('error_description') || hs.get('error_description');
  if (msg) {
    state.authError = decodeURIComponent(msg.replace(/\+/g, ' '));
    window.history.replaceState({}, document.title, window.location.pathname + '#home');
    openAuth(false, state.authError);
  }
})();

if (supabase) {
  supabase.auth.onAuthStateChange((_event, session) => {
    state.session = session || null;
    if (state.session) {
      loadMemberData();
      syncAdmin(state.session);
    } else {
      state.orders = [];
      state.savedLogos = [];
      syncAdmin(null);
    }
    render();
  });
}

render();
