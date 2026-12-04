const app = document.querySelector('#app');
const toastRegion = document.querySelector('#toast-region');
const params = new URLSearchParams(location.search);
const state = {
  view: params.get('certificate') ? 'certificate' : params.get('verify') ? 'public-verify' : (params.get('view') || 'home'),
  certId: params.get('certificate'),
  verifyId: params.get('verify'),
  authMode: 'login',
  current: null,
  user: null,
  certificates: [],
  health: { aiConfigured: false, mode: 'demo' },
  theme: 'radiant',
  themeSpec: null,
  generatedTheme: null,
  pendingLogo: '',
  pendingSignature: '',
  clearLogo: false,
  clearSignature: false,
  translation: null,
  busy: false,
  verify: null,
  styleGuide: localStorage.getItem('spark-style-guide') || 'Warm, thoughtful, and quietly celebratory. Keep copy concise and sincere.'
};

const esc = (value = '') => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const prettyDate = value => {
  if (!value) return 'Date to be added';
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? esc(value) : date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
};
const initials = () => 'CS';
const themeName = value => value === 'custom' ? (state.themeSpec?.name || 'Custom theme') : (THEMES.find(([id]) => id === value)?.[2] || 'Radiant');

async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

async function refreshBase() {
  const [health, session] = await Promise.all([
    api('/api/health').catch(() => ({ aiConfigured: false, mode: 'demo' })),
    api('/api/auth/me').catch(() => ({ user: null }))
  ]);
  state.health = health;
  state.user = session.user;
  state.styleGuide = state.user?.styleGuide || '';
  state.certificates = state.user ? await api('/api/certificates').catch(() => []) : [];
}

function shell(active, content) {
  return `<div class="app-shell">
    <aside class="sidebar">
      <a class="brand" href="/?view=home" data-action="navigate" data-view="home"><span class="brand-mark">✳</span><span class="brand-name">bright<span>side</span></span></a>
      <div class="nav-label">Your little studio</div>
      <nav class="nav-list" aria-label="Main navigation">
        ${navItem('home', '⌂', 'Home', active)}
        ${navItem('studio', '✎', 'Create', active)}
        ${navItem('verify', '◉', 'Verify', active)}
        ${navItem('gallery', '▧', 'My awards', active)}
      </nav>
      <div class="sidebar-spacer"></div>
      <div class="agent-card"><div class="agent-orbit"></div><div class="agent-bubble">✦</div><h3>Your creative co-pilot</h3><p>Share the little details. I’ll help turn them into a moment worth keeping.</p></div>
      <nav class="nav-list"><button class="nav-item ${active === 'profile' ? 'active' : ''}" data-action="navigate" data-view="profile"><span class="nav-icon">⚙</span><span>Studio settings</span></button></nav>
      <div class="sidebar-foot">Made with a little sparkle · 2026</div>
    </aside>
    <div class="main-column">
      <header class="topbar"><div class="crumb">Brightside <span> / </span> <strong>${esc(labelFor(active))}</strong></div><div class="top-actions"><span class="mode-pill ${state.health.aiConfigured ? '' : 'demo'}"><i class="mode-dot"></i>${state.health.aiConfigured ? 'AI co-pilot connected' : 'Demo mode'}</span><button class="avatar avatar-button" aria-label="Open profile menu" aria-expanded="false" data-action="user-menu">${esc(state.user?.name?.trim()?.[0]?.toUpperCase() || 'S')}</button><div class="user-menu" id="user-menu" hidden><div class="menu-user"><strong>${esc(state.user?.name || '')}</strong><small>${esc(state.user?.email || '')}</small><span>${esc(state.user?.companyName || 'Issuer')}</span></div><button data-action="navigate" data-view="profile">View profile & settings</button><button data-action="logout">Log out</button></div></div></header>
      <main class="content">${content}</main>
    </div>
  </div>`;
}

function navItem(view, icon, label, active) {
  return `<button class="nav-item ${active === view ? 'active' : ''}" data-action="navigate" data-view="${view}"><span class="nav-icon">${icon}</span><span>${label}</span></button>`;
}
function labelFor(view) { return ({ home: 'Home', studio: 'Create an award', verify: 'Verify a certificate', gallery: 'My awards', profile: 'Studio settings', certificate: 'Your keepsake' }[view] || 'Home'); }
function go(view) {
  state.view = view; state.certId = null; state.current = null; state.translation = null;
  history.pushState({}, '', `/?view=${encodeURIComponent(view)}`);
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function goCertificate(id) {
  state.view = 'certificate'; state.certId = id; state.current = null; state.translation = null;
  history.pushState({}, '', `/?certificate=${encodeURIComponent(id)}`);
  renderCertificateLoading();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  loadCertificate(id);
}
function goPublicVerify(id) {
  state.view = 'public-verify'; state.verifyId = id; state.certId = null; state.current = null;
  history.pushState({}, '', `/?verify=${encodeURIComponent(id)}`);
  renderPublicVerifyLoading();
  loadPublicVerification(id);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function toast(message, type = '') {
  const node = document.createElement('div'); node.className = `toast ${type}`; node.textContent = message; toastRegion.append(node);
  setTimeout(() => node.remove(), 3600);
}
function setLoading(button, text) {
  if (!button) return;
  button.disabled = true;
  button.dataset.original = button.innerHTML;
  button.innerHTML = `${esc(text)} <span class="loading-dots"><i></i><i></i><i></i></span>`;
}
function restoreButton(button) { if (button?.dataset.original) { button.innerHTML = button.dataset.original; button.disabled = false; delete button.dataset.original; } }

function render() {
  if (state.view === 'public-verify' || (!state.user && state.view === 'verify')) {
    app.innerHTML = publicShell(renderPublicVerifier());
    if (state.verifyId) setTimeout(() => verifyId(state.verifyId), 0);
    return;
  }
  if (state.view === 'certificate') return renderCertificateLoading();
  if (!state.user) { app.innerHTML = renderAuth(); return; }
  const views = { home: renderHome, studio: renderStudio, verify: renderVerify, gallery: renderGallery, profile: renderProfile };
  app.innerHTML = shell(state.view, (views[state.view] || renderHome)());
  if (state.view === 'studio') bindPreviewInputs();
}

function publicShell(content) {
  return `<div class="public-site"><header class="public-header"><a class="brand" href="/" data-action="public-home"><span class="brand-mark">✳</span><span class="brand-name">bright<span>side</span></span></a><div class="public-links"><button class="button secondary small" data-action="navigate" data-view="verify">Verify a certificate</button><button class="button small" data-action="navigate" data-view="home">Issuer sign in</button></div></header><main class="public-main">${content}</main><footer class="public-footer">A little recognition goes a long way · Brightside Certificate Studio</footer></div>`;
}
function renderAuth() {
  const signup = state.authMode === 'signup';
  return `<div class="auth-page"><div class="auth-visual"><div class="auth-visual-copy"><a class="brand" href="/" data-action="public-home"><span class="brand-mark">✳</span><span class="brand-name">bright<span>side</span></span></a><div class="eyebrow">The little moments matter</div><h1>Make recognition feel like a keepsake.</h1><p>Thoughtful awards, beautiful certificates, and a little help finding exactly the right words.</p><div class="auth-mini-cert"><span>✦</span><small>A LITTLE NOTE OF RECOGNITION</small><strong>Jamie Rivera</strong><em>For making good things happen</em></div></div></div><div class="auth-main"><div class="auth-card"><span class="auth-spark">✧</span><div class="eyebrow">${signup ? 'Your studio starts here' : 'Welcome back'}</div><h2>${signup ? 'Create your issuer account' : 'Sign in to your studio'}</h2><p class="auth-explainer">${signup ? 'Set up your organization’s certificate studio in just a moment.' : 'Your awards and issuer tools are waiting for you.'}</p><form id="auth-form" data-mode="${signup ? 'signup' : 'login'}">${signup ? `<div class="field"><label for="auth-name">Your name</label><input id="auth-name" name="name" autocomplete="name" placeholder="Shraddha Sharma" required minlength="2" /></div><div class="field"><label for="auth-company">Company or organization</label><input id="auth-company" name="companyName" autocomplete="organization" placeholder="Your organization" required minlength="2" /></div>` : ''}<div class="field"><label for="auth-email">Email</label><input id="auth-email" name="email" type="email" autocomplete="email" placeholder="you@company.com" required /></div><div class="field"><label for="auth-password">Password</label><input id="auth-password" name="password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="8" placeholder="At least 8 characters" required /></div><button class="button auth-submit" type="submit">${signup ? 'Create my issuer account' : 'Sign in'} <span class="arrow">→</span></button></form><div class="auth-switch">${signup ? 'Already have a studio?' : 'New to Brightside?'} <button data-action="auth-mode" data-mode="${signup ? 'login' : 'signup'}">${signup ? 'Sign in' : 'Create an account'}</button></div><div class="auth-guest"><span>Just viewing or checking a certificate?</span><button data-action="navigate" data-view="verify">Open public verification — no account needed →</button></div><div class="auth-role-note"><span>✦</span> Issuer accounts create and manage awards. Recipients and verifiers use public certificate links—no sign-up needed.</div></div></div></div>`;
}
function renderPublicVerifier() {
  return `<section class="public-verify-head"><div class="eyebrow">Open verification</div><h1>Check a certificate.</h1><p>Recipients and verifiers can check any Brightside certificate here without creating an account.</p></section><section class="public-verify-card"><h2>Enter the certificate ID</h2><form id="verify-form"><div class="verify-row"><input id="verify-id" name="id" placeholder="e.g. SPK-A19C42F0" autocomplete="off" value="${esc(state.verifyId || '')}" /><button class="button" type="submit">Check it <span class="arrow">→</span></button></div></form><div id="verify-result" class="verify-result"></div><div class="public-sample"><span>Try a sample</span><button data-action="verify-seed" data-id="SPK-STAR-0042">Valid award · SPK-STAR-0042</button><button data-action="verify-seed" data-id="SPK-BLOOM-0201">Revoked award · SPK-BLOOM-0201</button></div></section>`;
}

function renderHome() {
  const certificates = state.certificates.slice(0, 3);
  const validCount = state.certificates.filter(c => c.status === 'valid').length;
  return `<section class="page-intro intro-row"><div><div class="eyebrow">A little recognition goes a long way</div><h1>Let's make someone's day.</h1><p class="subhead">Turn a meaningful moment into a keepsake they’ll want to share.</p></div><button class="button" data-action="navigate" data-view="studio">Create a certificate <span class="arrow">↗</span></button></section>
    <section class="hero"><div class="hero-copy"><div class="eyebrow">Welcome to your achievement studio</div><h1>Good things deserve a little sparkle.</h1><p>Celebrate the people who make a difference with a beautiful certificate and a story that feels like them.</p><button class="button" data-action="navigate" data-view="studio">Make an award <span class="arrow">→</span></button></div>
      <div class="hero-art" aria-hidden="true"><span class="spark s1">✦</span><span class="spark s2">✳</span><span class="spark s3">✧</span><span class="orb"></span><div class="hero-certificate"><div class="mini-seal">✦</div><div class="cert-label">A little note of recognition</div><div class="cert-script">Dear Jamie</div><div class="cert-achieve">for making good things happen</div><div class="cert-rule"></div><div class="cert-footer">A moment worth remembering · BRIGHTSIDE</div></div></div></section>
    <section class="stats-grid"><div class="stat-card"><div class="stat-icon">✧</div><div><div class="stat-value">${state.certificates.length}</div><div class="stat-label">Keepsakes created</div></div></div><div class="stat-card"><div class="stat-icon mint">✓</div><div><div class="stat-value">${validCount}</div><div class="stat-label">Ready to celebrate</div></div></div><div class="stat-card"><div class="stat-icon peach">♡</div><div><div class="stat-value">${state.health.aiConfigured ? 'On' : 'Try it'}</div><div class="stat-label">AI writing co-pilot</div></div></div></section>
    <div class="section-head"><h2>Recently celebrated</h2><button class="text-button" data-action="navigate" data-view="gallery">See all awards →</button></div>
    <section class="activity-grid"><div class="panel activity-panel">${certificates.length ? certificates.map(activityRow).join('') : `<div class="empty-activity"><p>No awards yet. Your first one can be a little extraordinary.</p><button class="button small" data-action="navigate" data-view="studio">Create the first one</button></div>`}</div><div class="side-prompt"><div class="prompt-icon">✧</div><h3>Got a great story?</h3><p>Tell your co-pilot what someone did. We’ll shape it into a thoughtful note together.</p><button class="button small secondary" data-action="navigate" data-view="studio">Try the writing studio <span class="arrow">→</span></button></div></section>`;
}
function activityRow(c) {
  const status = c.status === 'revoked' ? `<span class="status-tag revoked">● Revoked</span>` : `<span class="status-tag"><span class="check">✓</span> Verified</span>`;
  return `<div class="activity-row"><div class="activity-thumb">✧</div><div><strong>${esc(c.recipientName)} · ${esc(c.achievement)}</strong><small>${esc(c.issuerName)} · ${prettyDate(c.issuedAt)}</small></div>${status}</div>`;
}

function renderStudio() {
  const today = new Date().toISOString().slice(0, 10);
  return `<section class="page-intro"><div class="eyebrow">The recognition studio</div><h1>Let's make a little magic.</h1><p class="subhead">Add the essentials, then let your AI co-pilot help with the words and the finishing touches.</p></section>
    <section class="studio-layout"><div class="studio-form"><div class="section-title"><span class="step-badge">1</span><div><h2>The important details</h2><p>Start with the facts. We’ll make them shine.</p></div></div>
      <form id="certificate-form"><div class="form-grid">
        <div class="field"><label for="recipientName">Who are we celebrating?</label><input id="recipientName" name="recipientName" maxlength="100" placeholder="e.g. Jamie Rivera" required /></div>
        <div class="field"><label for="achievement">What are they being recognized for?</label><input id="achievement" name="achievement" maxlength="120" placeholder="e.g. Community builder" required /></div>
        <div class="field"><label for="issuerName">Presented by</label><input id="issuerName" name="issuerName" maxlength="120" value="${esc(state.user?.companyName || '')}" placeholder="Your organization" required /></div>
        <div class="field"><label for="issuedAt">Date of recognition</label><input id="issuedAt" name="issuedAt" type="date" value="${today}" required /></div>
        <div class="field full"><label for="achievementBrief">Tell me what made this special <span class="optional">(optional, but lovely)</span></label><textarea id="achievementBrief" name="achievementBrief" maxlength="1800" placeholder="What did they do? Who did it help? Add a few specifics so the note feels like them, not a template."></textarea><span class="helper">The co-pilot only uses what you share here. It won’t make up achievements.</span></div>
      </div>
      <div class="ai-card"><div class="ai-card-head"><span class="ai-spark">✦</span><div><strong>Let your co-pilot find the words</strong><small>${state.health.aiConfigured ? 'Powered by OpenAI · you review every suggestion' : 'Demo preview · add your API key to connect OpenAI'}</small></div></div>
        <button type="button" class="button small secondary" data-action="draft">Write certificate copy with AI ✨</button>
        <div class="ai-result" id="ai-result" hidden><div class="result-label"><span>Your citation · edit me</span><span id="draft-mode" class="live-label"></span></div><textarea id="citation" name="citation" maxlength="500" placeholder="A thoughtful note will appear here..."></textarea><div class="result-label" style="margin-top:13px"><span>A little note for them</span></div><textarea id="recipientNote" name="recipientNote" maxlength="500" placeholder="A personal note for the recipient..."></textarea><div id="missing-facts"></div></div>
      </div>
      <section class="theme-designer"><div class="theme-designer-heading"><span class="ai-spark">✦</span><div><strong>Design a custom certificate theme</strong><small>Describe the look, brand, mood, background, and details you want.</small></div></div><label class="field theme-brief-field" for="theme-brief"><span class="sr-only">Describe your custom certificate theme</span><textarea id="theme-brief" maxlength="1200" placeholder="Example: A modern botanical certificate for our urban garden volunteers. Cream paper, deep forest green and soft sage, hand-drawn leaves, an arched frame, and elegant but friendly lettering."></textarea></label><button type="button" class="button small secondary" data-action="generate-theme">Design theme with AI ✨</button><div id="theme-result" class="theme-result" hidden></div></section>
      <div class="theme-selection" id="theme-selection"><div class="result-label"><span>Choose a certificate design</span><span id="theme-selection-name">${esc(themeName(state.theme))}</span></div><div class="tone-picker" role="group" aria-label="Preset certificate designs">${themeChips()}</div><div class="saved-themes"><div class="helper">Your saved custom themes</div><div class="tone-picker" id="saved-theme-list">${savedThemeChips()}</div></div></div>
      <div class="form-footer"><span class="privacy-note">Your AI suggestion is a draft. You stay in charge of the final certificate.</span><button class="button" type="submit">Issue this keepsake <span class="arrow">→</span></button></div></form>
    </div>
    <aside class="preview-wrap"><div class="preview-top"><strong>Your certificate, taking shape</strong><span class="live-label"><i class="mode-dot"></i> Live preview</span></div><div class="preview-board" id="preview-board">${certificateMarkup(emptyPreview(), true)}</div><div class="preview-caption"><span>Details update as you type</span><span>✦ Brightside original</span></div></aside></section>`;
}
function emptyPreview() { return { recipientName: 'Their lovely name', achievement: 'Something worth celebrating', issuerName: state.user?.companyName || 'Your team', issuerCompany: state.user?.companyName || 'Your team', issuerLogo: state.user?.logoData || '', signatureName: state.user?.signatureName || state.user?.name || '', signatureData: state.user?.signatureData || '', issuedAt: new Date().toISOString().slice(0,10), citation: 'A small preview of a very big thank you.', theme: state.theme, themeSpec: state.themeSpec, id: 'Assigned when issued' }; }
const THEMES = [ ['radiant','☀','Radiant'], ['calm','☁','Calm'], ['bold','✳','Bold'], ['garden','❀','Garden'], ['starlight','✦','Starlight'], ['confetti','✧','Confetti'], ['ocean','≈','Ocean'], ['citrus','✹','Citrus'] ];
function themeChips() { return THEMES.map(([id,icon,label])=>`<button type="button" class="tone-chip ${state.theme===id?'selected':''}" data-action="theme" data-theme="${id}">${icon} ${label}</button>`).join(''); }
function savedThemeChips() { return (state.user?.customThemes||[]).map(theme=>`<button type="button" class="tone-chip ${state.theme==='custom'&&state.themeSpec?.id===theme.id?'selected':''}" data-action="saved-theme" data-theme-id="${esc(theme.id)}">✦ ${esc(theme.name)}</button>`).join('') || `<span class="helper">No saved themes yet. Generate one above and save it here.</span>`; }
function certificateMarkup(certificate, reveal = false) {
  const c = { ...emptyPreview(), ...(certificate || {}) };
  const theme = ['radiant','calm','bold','garden','starlight','confetti','ocean','citrus'].includes(c.theme) ? c.theme : 'radiant';
  const custom = c.theme === 'custom' && c.themeSpec;
  const spec = custom ? c.themeSpec : null;
  const designClass = custom ? `theme-custom layout-${spec.layout} bg-${spec.background} frame-${spec.frame} motif-${spec.motif} type-${spec.typography}` : `theme-${theme}`;
  const designStyle = custom ? `style="--custom-paper:${esc(spec.palette.paper)};--custom-ink:${esc(spec.palette.ink)};--custom-accent:${esc(spec.palette.accent)};--custom-accent-soft:${esc(spec.palette.accentSoft)};--custom-secondary:${esc(spec.palette.secondary)}"` : '';
  const artwork = c.artwork ? `<img class="artwork-image" src="${esc(c.artwork)}" alt="AI-generated decorative achievement artwork" />` : '';
  const logo = c.issuerLogo ? `<img class="cert-logo" src="${esc(c.issuerLogo)}" alt="${esc(c.issuerCompany || c.issuerName)} logo" />` : `<span class="cert-logo-placeholder">${esc((c.issuerCompany || c.issuerName || 'B').split(/\s+/).map(word => word[0]).slice(0,2).join(''))}</span>`;
  const signature = c.signatureData ? `<img class="cert-signature-image" src="${esc(c.signatureData)}" alt="Issuer signature" />` : `<span class="cert-signature-script">${esc(c.signatureName || c.issuerName || '')}</span>`;
  return `<div class="certificate ${designClass} ${reveal ? 'in-reveal' : ''}" ${designStyle} id="certificate-card"><div class="cert-decoration" aria-hidden="true">${custom ? motifIcon(spec.motif) : themeDecoration(theme)}</div>${artwork}<div class="cert-branding">${logo}<span>${esc(c.issuerCompany || c.issuerName || 'Your organization')}</span></div><div class="cert-topline">A little note of recognition</div><div class="cert-emblem">${custom ? motifIcon(spec.motif) : '✦'}</div><h2 class="cert-title">Certificate of<br />Achievement</h2><div class="cert-presented">PROUDLY PRESENTED TO</div><div class="cert-recipient" id="preview-recipient">${esc(c.recipientName || 'Their lovely name')}</div><div class="cert-divider"></div><div class="cert-achievement" id="preview-achievement">${esc(c.achievement || 'Something worth celebrating')}</div><p class="cert-citation" id="preview-citation">${esc(c.citation || 'A small preview of a very big thank you.')}</p><div class="cert-seal">${custom ? motifIcon(spec.motif) : '✧'}</div><div class="cert-meta"><span class="cert-signature">${signature}<small>Authorized signature</small></span><span class="cert-date">Issued on<br /><strong>${prettyDate(c.issuedAt)}</strong></span><span class="cert-id">Certificate ID<br /><strong>${esc(c.id || 'Assigned when issued')}</strong></span></div></div>`;
}
function motifIcon(motif) { return ({stars:'✦',floral:'❀',laurel:'❧',confetti:'✧',waves:'≈',geometric:'◆',sun:'☼',none:'✦'}[motif] || '✦'); }
function themeDecoration(theme) { return ({radiant:'☼',calm:'❧',bold:'✳',garden:'❀',starlight:'✦',confetti:'✧',ocean:'≈',citrus:'✹'}[theme] || '✦'); }
function bindPreviewInputs() {
  const form = document.querySelector('#certificate-form');
  form?.addEventListener('input', updatePreview);
  updatePreview();
}
function updatePreview() {
  const form = document.querySelector('#certificate-form');
  const board = document.querySelector('#preview-board');
  if (!form || !board) return;
  const data = Object.fromEntries(new FormData(form).entries());
  data.theme = state.theme;
  data.themeSpec = state.themeSpec;
  data.issuerCompany = state.user?.companyName || data.issuerName;
  data.issuerLogo = state.user?.logoData || '';
  data.signatureData = state.user?.signatureData || '';
  data.signatureName = state.user?.signatureName || state.user?.name || '';
  board.innerHTML = certificateMarkup({ ...emptyPreview(), ...data });
}

function themeResultMarkup(theme, mode='demo') {
  const palette = theme.palette;
  const swatches = Object.entries(palette).map(([name,color])=>`<span class="palette-swatch" title="${esc(name)} · ${esc(color)}" style="--swatch:${esc(color)}"><i></i><small>${esc(name)}</small></span>`).join('');
  return `<article class="theme-result-card"><div class="theme-result-preview bg-${esc(theme.background)} layout-${esc(theme.layout)} frame-${esc(theme.frame)} motif-${esc(theme.motif)} type-${esc(theme.typography)}" style="--custom-paper:${esc(palette.paper)};--custom-ink:${esc(palette.ink)};--custom-accent:${esc(palette.accent)};--custom-accent-soft:${esc(palette.accentSoft)};--custom-secondary:${esc(palette.secondary)}"><span class="theme-preview-motif">${motifIcon(theme.motif)}</span><small>${esc(theme.name)}</small><strong>Certificate<br />of achievement</strong><em>Recipient name</em><i class="theme-preview-frame"></i></div><div class="theme-result-info"><div class="result-label"><span>Your custom design</span><span class="live-label">✦ ${mode==='live'?'OpenAI':'Demo preview'}</span></div><h3>${esc(theme.name)}</h3><p>${esc(theme.description)}</p><div class="theme-spec-chips"><span>${esc(theme.layout)}</span><span>${esc(theme.background)}</span><span>${esc(theme.frame)}</span><span>${esc(theme.typography)}</span></div><div class="theme-palette">${swatches}</div><div class="theme-result-actions"><button class="button small" data-action="apply-generated-theme">Use this theme</button><button class="button small secondary" data-action="save-generated-theme">Save to My themes</button></div></div></article>`;
}
async function generateCustomTheme(button) {
  const brief = document.querySelector('#theme-brief').value.trim();
  if (brief.length < 12) { toast('Describe the style you want—colors, mood, layout, and a few visual details.','error');return; }
  setLoading(button,'Designing the certificate');
  try {
    const result=await api('/api/ai/theme',{method:'POST',body:JSON.stringify({brief})});
    state.generatedTheme=result.theme;
    const output=document.querySelector('#theme-result');output.hidden=false;output.innerHTML=themeResultMarkup(result.theme,result.mode);
    toast(result.mode==='live'?'Your custom theme is ready to preview.':'Demo theme concept ready. Connect OpenAI for live design generation.','success');
  }catch(error){toast(error.message,'error');}
  finally{restoreButton(button);}
}
function applyTheme(theme) {
  state.theme='custom';state.themeSpec=theme;updatePreview();
  document.querySelectorAll('#theme-selection .tone-chip').forEach(chip=>chip.classList.toggle('selected',chip.dataset.themeId===theme.id));
  const label=document.querySelector('#theme-selection-name');if(label)label.textContent=theme.name;
  toast(`${theme.name} applied to the live certificate preview.`,'success');
}
async function saveGeneratedTheme(button) {
  if(!state.generatedTheme)return;
  setLoading(button,'Saving theme');
  try {
    const result=await api('/api/themes',{method:'POST',body:JSON.stringify(state.generatedTheme)});
    state.user.customThemes=result.themes;state.generatedTheme=result.theme;
    document.querySelector('#saved-theme-list').innerHTML=savedThemeChips();
    button.textContent='Saved to My themes';button.disabled=true;
    toast('Custom design saved in your issuer studio.','success');
  }catch(error){toast(error.message,'error');restoreButton(button);}
}
function studioFormValues() {
  const form = document.querySelector('#certificate-form');
  return form ? Object.fromEntries(new FormData(form).entries()) : {};
}

function renderVerify() {
  return `<section class="page-intro"><div class="eyebrow">A little peace of mind</div><h1>Is this award the real deal?</h1><p class="subhead">Check a certificate ID or let the co-pilot read a photo. The record—not the AI—decides the result.</p></section>
    <section class="verify-grid"><div class="panel verify-panel"><h2>Check a certificate</h2><p>Enter the ID from the certificate, or paste its Brightside link.</p><form id="verify-form"><div class="verify-row"><input id="verify-id" name="id" placeholder="e.g. SPK-A19C42F0" autocomplete="off" /><button class="button" type="submit">Check it <span class="arrow">→</span></button></div></form><div id="verify-result" class="verify-result"></div>
      <div class="scan-box"><div class="scan-box-head"><span class="ai-spark">✧</span><strong>Have a photo instead?</strong></div><p>Upload a clear image. AI will read candidate details; our certificate records will determine whether they match.</p><label class="file-label">↥ Choose a certificate photo<input id="photo-input" type="file" accept="image/png,image/jpeg,image/webp" /></label><div id="scan-result" class="scan-result"></div></div></div>
      <aside class="seed-card"><h3>Try the demo</h3><p>These sample records are saved locally so the verification flow works without setting up an account.</p><div class="seed-buttons"><button class="seed-button" data-action="verify-seed" data-id="SPK-STAR-0042"><span>✦ Jamie’s community star</span><code>SPK-STAR-0042</code></button><button class="seed-button" data-action="verify-seed" data-id="SPK-BLOOM-0201"><span>♡ A revoked sample award</span><code>SPK-BLOOM-0201</code></button></div><div class="agent-note" style="margin-top:15px">Verification is a database check. The AI can help read the card, never declare it genuine.</div></aside></section>`;
}
function renderGallery() {
  const cards = state.certificates.length ? state.certificates.map(c => `<article class="gallery-card"><div class="gallery-art theme-art-${esc(c.theme)}"><div class="mini-cert"><div class="mini-star">✦</div><div class="mini-name">${esc((c.recipientName || 'A friend').split(' ')[0])}</div><div class="mini-text">${esc(c.achievement || 'Little wins')}</div></div></div><h3>${esc(c.recipientName)} · ${esc(c.achievement)}</h3><p>${esc(c.issuerName)} · ${prettyDate(c.issuedAt)}</p><div class="gallery-foot"><span class="status-tag ${c.status === 'revoked' ? 'revoked' : ''}">${c.status === 'revoked' ? '● Revoked' : '✓ Verified'}</span><button class="text-button" data-action="open-certificate" data-id="${esc(c.id)}">Open →</button></div>${c.canRevoke && c.status==='valid' ? `<button class="revoke-link" data-action="revoke" data-id="${esc(c.id)}">Revoke certificate</button>` : ''}</article>`).join('') : `<div class="panel" style="padding:22px;color:#96929f;font-size:12px">Your keepsakes will live here. Create one to get started.</div>`;
  return `<section class="page-intro intro-row"><div><div class="eyebrow">Little moments, saved</div><h1>My awards.</h1><p class="subhead">Every kind word and big achievement, in one happy place.</p></div><button class="button" data-action="navigate" data-view="studio">Create a certificate <span class="arrow">↗</span></button></section><section class="gallery-grid">${cards}</section>`;
}
function renderProfile() {
  const user = state.user || {};
  const logo = state.clearLogo ? '' : (state.pendingLogo || user.logoData || '');
  const signature = state.clearSignature ? '' : (state.pendingSignature || user.signatureData || '');
  return `<section class="page-intro"><div class="eyebrow">Your issuer workspace</div><h1>Profile & certificate details.</h1><p class="subhead">Your company identity is saved with every certificate you issue, so the keepsake stays consistent.</p></section><section class="profile-layout"><div class="panel profile-panel"><form id="profile-form"><h2>Issuer profile</h2><p>Your account role is Issuer. Company details and signature are copied onto new certificates.</p><div class="form-grid"><div class="field"><label for="profile-name">Your name</label><input id="profile-name" value="${esc(user.name)}" disabled /></div><div class="field"><label for="profile-email">Email</label><input id="profile-email" value="${esc(user.email)}" disabled /></div><div class="field full"><label for="company-name">Company or organization</label><input id="company-name" name="companyName" maxlength="120" value="${esc(user.companyName)}" required /></div><div class="field"><label for="signature-name">Signature name</label><input id="signature-name" name="signatureName" maxlength="80" value="${esc(user.signatureName || user.name)}" placeholder="Name shown below signature" /></div><div class="field"><label for="issuer-logo">Company logo <span class="optional">(PNG, JPG, WEBP · max 1 MB)</span></label><input id="issuer-logo" type="file" accept="image/png,image/jpeg,image/webp" /><span id="logo-preview" class="asset-preview">${logo ? `<img src="${esc(logo)}" alt="Company logo preview" /><button type="button" data-action="clear-logo">Remove</button>` : 'No logo uploaded'}</span></div><div class="field full"><label for="issuer-signature">Signature image <span class="optional">(optional)</span></label><input id="issuer-signature" type="file" accept="image/png,image/jpeg,image/webp" /><span id="signature-preview" class="asset-preview">${signature ? `<img class="signature-preview-img" src="${esc(signature)}" alt="Signature preview" /><button type="button" data-action="clear-signature">Remove</button>` : 'No signature image · a script-style name is used'}</span></div><div class="field full"><label for="style-guide">Issuer writing style guide</label><textarea id="style-guide" name="styleGuide" maxlength="700" style="min-height:105px">${esc(user.styleGuide || state.styleGuide)}</textarea><span class="helper">Your co-pilot uses these tone preferences when drafting certificate copy.</span></div></div><div style="margin-top:18px"><button class="button" type="submit">Save issuer profile <span class="arrow">→</span></button></div></form></div><aside class="profile-preview"><h3>How roles work</h3><p><strong>Issuer:</strong> signs in here to create and revoke awards. This prototype assigns the Issuer role at registration and does not let users change it.</p><p><strong>Recipient:</strong> opens a personal certificate link without an account.</p><p><strong>Verifier:</strong> opens a public verification link or checks an ID without an account.</p></aside></section>`;
}

function renderCertificateLoading() { app.innerHTML = publicShell(`<div class="not-found"><div class="sad-mark">✧</div><h2>Finding your keepsake…</h2><p>Just a little moment.</p></div>`); }
async function loadCertificate(id) {
  try { state.current = await api(`/api/certificates/${encodeURIComponent(id)}`); renderCertificate(); }
  catch (error) { state.current = null; app.innerHTML = publicShell(`<div class="not-found"><div class="sad-mark">☁</div><h2>We couldn't find that keepsake.</h2><p>${esc(error.message)}</p><button class="button small" data-action="navigate" data-view="verify">Try verification <span class="arrow">→</span></button></div>`); }
}
function renderCertificate() {
  const c = state.current;
  if (!c) return renderCertificateLoading();
  const status = c.status === 'revoked' ? `<span class="status-tag revoked">● This certificate was revoked</span>` : `<span class="status-tag"><span class="check">✓</span> Verified certificate</span>`;
  const revokeAction = c.canRevoke && c.status !== 'revoked' ? `<button class="button ghost small" data-action="revoke" data-id="${esc(c.id)}">Revoke certificate</button>` : '';
  app.innerHTML = publicShell(`<section class="certificate-page"><div class="certificate-page-head"><div><div class="eyebrow">A keepsake made with care</div><h1 style="font-size:31px;margin-top:6px">A little recognition, for ${esc(c.recipientName.split(' ')[0])}.</h1></div>${status}</div><div class="certificate-stage">${certificateMarkup(c,true)}</div><div class="certificate-actions"><button class="button" data-action="copy-link">Copy share link <span>↗</span></button><button class="button secondary" data-action="verify-current">Verify details</button><button class="button secondary" data-action="translate-toggle">Translate</button>${c.artwork ? '' : '<button class="button secondary" data-action="artwork">✨ Make badge art</button>'}${revokeAction}</div><div class="translation-box" id="translation-box" hidden><p>Share this keepsake in another language. Names and IDs stay as written.</p><div class="verify-row"><select id="translation-language" aria-label="Choose translation language"><option>Spanish</option><option>Hindi</option><option>French</option><option>Japanese</option></select><button class="button small" data-action="translate">Translate copy</button></div><div id="translation-result" class="translation-result"></div></div><div class="preview-caption"><span>Certificate ID · <strong>${esc(c.id)}</strong></span><span>${esc(c.issuerCompany || c.issuerName)} · ${prettyDate(c.issuedAt)}</span></div></section>`);
  if (c.artwork) { const img = document.querySelector('#certificate-card .artwork-image'); if (img) img.src = c.artwork; }
  if (matchMedia('(prefers-reduced-motion: no-preference)').matches) sprinkleConfetti();
}
function renderPublicVerifyLoading() { app.innerHTML = publicShell(`<div class="not-found"><div class="sad-mark">✦</div><h2>Checking the certificate record…</h2></div>`); }
async function loadPublicVerification(id) {
  try {
    const record = await api(`/api/certificates/${encodeURIComponent(id)}`);
    app.innerHTML = publicShell(`<section class="public-verify-head"><div class="eyebrow">Certificate verification</div><h1>${record.status === 'revoked' ? 'This award has been revoked.' : 'This award is verified.'}</h1><p>The status below comes from the issuer’s saved certificate record.</p></section><section class="public-verify-card">${verifyCard(record,record.status === 'revoked'?'revoked':'valid')}<div class="public-result-actions"><a class="button secondary" href="/?certificate=${encodeURIComponent(record.id)}" data-action="open-certificate" data-id="${esc(record.id)}">View certificate</a><span>Verified against the Brightside record · ${esc(record.id)}</span></div></section>`);
  } catch (error) { app.innerHTML = publicShell(`<section class="public-verify-head"><div class="eyebrow">Certificate verification</div><h1>We couldn't verify this award.</h1><p>${esc(error.message)}</p></section>${renderPublicVerifier()}`); }
}
function sprinkleConfetti() {
  const layer = document.createElement('div'); layer.className = 'confetti-layer'; document.body.append(layer);
  const colors = ['#887bf0','#ff9a77','#f6cf77','#93d2b5','#c2a8e9'];
  for (let i=0;i<32;i++) { const piece=document.createElement('i'); piece.className='confetti'; piece.style.left=`${Math.random()*100}%`; piece.style.background=colors[i%colors.length]; piece.style.setProperty('--drift',`${Math.random()*160-80}px`);piece.style.setProperty('--spin',`${Math.random()*600-300}deg`);piece.style.animationDelay=`${Math.random()*.35}s`;layer.append(piece); }
  setTimeout(()=>layer.remove(),2400);
}

async function makeDraft(button) {
  const form = document.querySelector('#certificate-form');
  if (!form.reportValidity()) return;
  const values = studioFormValues();
  if (!values.achievementBrief && !values.achievement) { toast('Add a few achievement details first.', 'error'); return; }
  setLoading(button, 'Finding the right words');
  const resultBox = document.querySelector('#ai-result');
  resultBox.hidden = false;
  try {
    const result = await api('/api/ai/draft', { method: 'POST', body: JSON.stringify({ ...values, styleGuide: state.styleGuide }) });
    document.querySelector('#citation').value = result.citation || '';
    document.querySelector('#recipientNote').value = result.recipientNote || '';
    state.theme = result.theme || 'radiant';
    const themeLabel = document.querySelector('#theme-selection-name'); if (themeLabel) themeLabel.textContent = themeName(state.theme);
    document.querySelector('#draft-mode').textContent = result.mode === 'live' ? '✦ OpenAI · review before issuing' : '✦ Demo co-pilot · review before issuing';
    state.themeSpec = null;
    document.querySelectorAll('#theme-selection .tone-chip').forEach(chip => chip.classList.toggle('selected', chip.dataset.theme === state.theme));
    const missing = document.querySelector('#missing-facts');
    missing.innerHTML = result.missingFacts?.length ? `<div class="missing-facts"><strong>A little more detail could make this even better:</strong><br>${result.missingFacts.map(esc).join(' · ')}</div>` : (result.themeReason ? `<div class="agent-note">${esc(result.themeReason)}</div>` : '');
    updatePreview();
    toast(result.mode === 'live' ? 'Your co-pilot made a first draft. Make it yours.' : 'Demo draft ready. Connect your API key for live AI.', 'success');
  } catch (error) { toast(error.message, 'error'); }
  finally { restoreButton(button); }
}

async function issueCertificate(form, button) {
  if (!form.reportValidity()) return;
  const values = Object.fromEntries(new FormData(form).entries());
  values.theme = state.theme;
  values.themeSpec = state.theme === 'custom' ? state.themeSpec : null;
  values.language = 'English';
  values.issuerCompany = state.user?.companyName || values.issuerName;
  values.issuerLogo = state.user?.logoData || '';
  values.signatureName = state.user?.signatureName || state.user?.name || '';
  values.signatureData = state.user?.signatureData || '';
  values.artwork = '';
  values.citation = values.citation || `In recognition of ${values.achievement}, and the care and effort that made it possible.`;
  values.recipientNote = values.recipientNote || '';
  setLoading(button, 'Making it official');
  try {
    const record = await api('/api/certificates', { method: 'POST', body: JSON.stringify(values) });
    await refreshBase();
    toast('A little something lovely is on its way.', 'success');
    goCertificate(record.id);
  } catch (error) { toast(error.message, 'error'); restoreButton(button); }
}

async function verifyId(value) {
  const cleaned = value.trim().replace(/^.*(?:certificate=|\/verify\/)/i,'').replace(/[?#].*$/,'');
  const target = document.querySelector('#verify-result');
  if (!cleaned) { toast('Enter a certificate ID or link.', 'error'); return; }
  target.innerHTML = `<div class="agent-note">Checking the certificate record<span class="loading-dots"><i></i><i></i><i></i></span></div>`;
  try {
    const result = await api(`/api/certificates/${encodeURIComponent(cleaned)}`);
    state.verify = result; target.innerHTML = verifyCard(result, result.status === 'revoked' ? 'revoked' : 'valid');
  } catch (error) {
    if (error.message.includes('could not find')) target.innerHTML = `<div class="result-card mismatch"><div class="result-status">? Not found</div><div class="agent-note">We don’t have a certificate record with that ID. Double-check the link with the issuer.</div></div>`;
    else target.innerHTML = `<div class="agent-note">${esc(error.message)}</div>`;
  }
}
function verifyCard(c, status, mismatches=[]) {
  const label = status === 'revoked' ? 'Revoked certificate' : status === 'mismatch' ? 'Details need a closer look' : 'Verified certificate';
  const values = [ ['Recipient',c.recipientName], ['Achievement',c.achievement], ['Issuer',c.issuerName], ['Issue date',prettyDate(c.issuedAt)], ['Certificate ID',c.id] ];
  return `<div class="result-card ${status}"><div class="result-status">${status === 'valid' ? '✓' : status === 'revoked' ? '!' : '↔'} ${label}</div><div class="result-details">${values.map(([label,value])=>`<div><small>${label}</small><strong>${esc(value)}</strong></div>`).join('')}</div>${mismatches.length ? `<div class="missing-facts" style="margin-top:12px">The photo and saved record differ in: ${mismatches.map(esc).join(', ')}. Please compare with the issuer.</div>` : ''}</div>`;
}
async function scanPhoto(file) {
  if (!file) return;
  if (file.size > 4*1024*1024) { toast('Please choose an image under 4 MB.', 'error'); return; }
  const output = document.querySelector('#scan-result');
  output.innerHTML = `<div class="agent-note">Reading the details…<span class="loading-dots"><i></i><i></i><i></i></span></div>`;
  try {
    const image = await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
    const result = await api('/api/ai/verify-photo',{method:'POST',body:JSON.stringify({image})});
    if (!result.match) {
      const f=result.fields||{};
      output.innerHTML = `<div class="result-card mismatch"><div class="result-status">? No matching record yet</div><div class="agent-note">I read ID <strong>${esc(f.id||'not clear')}</strong>. This image alone cannot prove authenticity. Correct the ID below or ask the issuer.</div><div class="scan-fields">${esc(f.recipientName||'Recipient unclear')} · ${esc(f.achievement||'Achievement unclear')}<br>${esc(f.confidenceNote||'')}</div><div class="verify-row" style="margin-top:10px"><input id="scan-corrected-id" value="${esc(f.id||'')}" aria-label="Corrected certificate ID" placeholder="Correct certificate ID" /><button class="button small" data-action="verify-scan-id">Check corrected ID</button></div></div>`;
    } else output.innerHTML = verifyCard(result.match,result.status,result.mismatches||[]);
  } catch(error) { output.innerHTML=`<div class="agent-note">${esc(error.message)}<br>You can still verify by entering the certificate ID above.</div>`; }
}

async function translateCertificate(button) {
  const language = document.querySelector('#translation-language').value;
  const output = document.querySelector('#translation-result');
  const text = `${state.current.citation || ''}\n\n${state.current.recipientNote || ''}`.trim();
  output.innerHTML = 'Translating…'; setLoading(button,'Translating');
  try {
    const result = await api('/api/ai/translate',{method:'POST',body:JSON.stringify({language,text})});
    output.textContent = result.translated;
    toast(`${language} version ready to review.`, 'success');
  } catch(error) { output.textContent = error.message; }
  finally { restoreButton(button); }
}
async function generateArtwork(button) {
  setLoading(button,'Painting a tiny keepsake');
  try {
    const result = await api('/api/ai/artwork',{method:'POST',body:JSON.stringify({theme:state.current.theme,achievement:state.current.achievement})});
    const artwork = `data:image/png;base64,${result.imageData}`;
    await api(`/api/certificates/${encodeURIComponent(state.current.id)}/artwork`,{method:'POST',body:JSON.stringify({artwork})});
    state.current.artwork = artwork; renderCertificate(); toast('Your custom badge art is ready.', 'success');
  } catch(error) { toast(error.message, 'error'); restoreButton(button); }
}
async function copyLink() {
  const link = `${location.origin}/?certificate=${encodeURIComponent(state.current.id)}`;
  try { await navigator.clipboard.writeText(link); toast('Share link copied. Go make someone smile.', 'success'); }
  catch { window.prompt('Copy your certificate link:', link); }
}
async function handleAuth(form, button) {
  const mode = form.dataset.mode;
  const payload = Object.fromEntries(new FormData(form).entries());
  setLoading(button, mode === 'signup' ? 'Setting up your studio' : 'Signing in');
  try {
    const result = await api(`/api/auth/${mode === 'signup' ? 'register' : 'login'}`, { method:'POST', body:JSON.stringify(payload) });
    state.user = result.user; state.styleGuide = result.user.styleGuide || ''; state.pendingLogo='';state.pendingSignature='';state.clearLogo=false;state.clearSignature=false;
    state.view='home';state.certId=null;state.verifyId=null;history.replaceState({},'','/?view=home');
    await refreshBase();render();toast(mode==='signup'?'Your issuer studio is ready.':'Welcome back. Your studio is ready.','success');
  } catch(error) { toast(error.message,'error');restoreButton(button); }
}
async function saveProfile(button) {
  const form = document.querySelector('#profile-form'); if (!form.reportValidity()) return;
  const payload = Object.fromEntries(new FormData(form).entries());
  payload.logoData = state.clearLogo ? '' : (state.pendingLogo || state.user.logoData || '');
  payload.signatureData = state.clearSignature ? '' : (state.pendingSignature || state.user.signatureData || '');
  setLoading(button,'Saving profile');
  try {
    const result=await api('/api/profile',{method:'PUT',body:JSON.stringify(payload)});
    state.user=result.user;state.styleGuide=result.user.styleGuide||'';state.pendingLogo='';state.pendingSignature='';state.clearLogo=false;state.clearSignature=false;
    await refreshBase();render();toast('Issuer profile saved. New certificates will use these details.','success');
  } catch(error){toast(error.message,'error');restoreButton(button);}
}
async function readImage(file) {
  if (!file) return '';
  if (!['image/png','image/jpeg','image/webp'].includes(file.type)) throw new Error('Choose a PNG, JPG, or WEBP image.');
  if (file.size > 1024*1024) throw new Error('Please choose an image under 1 MB.');
  return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Could not read that image.'));reader.readAsDataURL(file);});
}
async function handleProfileImage(input) {
  try {
    const image=await readImage(input.files?.[0]);
    if(input.id==='issuer-logo'){state.pendingLogo=image;state.clearLogo=false;document.querySelector('#logo-preview').innerHTML=`<img src="${esc(image)}" alt="Company logo preview" /><button type="button" data-action="clear-logo">Remove</button>`;}
    else {state.pendingSignature=image;state.clearSignature=false;document.querySelector('#signature-preview').innerHTML=`<img class="signature-preview-img" src="${esc(image)}" alt="Signature preview" /><button type="button" data-action="clear-signature">Remove</button>`;}
  } catch(error){toast(error.message,'error');input.value='';}
}
async function confirmRevoke(id) {
  const record=state.certificates.find(item=>item.id===id)||state.current;
  if(!record)return;
  const backdrop=document.createElement('div');backdrop.className='modal-backdrop';backdrop.innerHTML=`<section class="modal" role="dialog" aria-modal="true" aria-labelledby="revoke-heading"><h2 id="revoke-heading">Revoke this certificate?</h2><p><strong>${esc(record.recipientName)}</strong> · ${esc(record.achievement)}<br>The public verification page will immediately show that this award is revoked. This action cannot be undone in the prototype.</p><div class="modal-actions"><button class="button secondary" data-action="close-modal">Keep certificate</button><button class="button" data-action="confirm-revoke" data-id="${esc(id)}">Revoke certificate</button></div></section>`;document.body.append(backdrop);
}
async function revokeCertificate(id,button) {
  setLoading(button,'Revoking');
  try {
    await api(`/api/certificates/${encodeURIComponent(id)}/revoke`,{method:'POST',body:JSON.stringify({})});
    document.querySelector('.modal-backdrop')?.remove();await refreshBase();
    if(state.current?.id===id){state.current=await api(`/api/certificates/${encodeURIComponent(id)}`);renderCertificate();}
    else render();
    toast('Certificate revoked. Its public check now shows Revoked.','success');
  }catch(error){toast(error.message,'error');restoreButton(button);}
}

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]'); if (!button) return;
  if (button.tagName === 'A') event.preventDefault();
  const action = button.dataset.action;
  if (action === 'navigate') return go(button.dataset.view);
  if (action === 'public-home') return go('home');
  if (action === 'auth-mode') { state.authMode=button.dataset.mode;return render(); }
  if (action === 'logout') { await api('/api/auth/logout',{method:'POST',body:JSON.stringify({})}).catch(()=>{});state.user=null;state.certificates=[];state.authMode='login';state.view='home';history.replaceState({},'','/');return render(); }
  if (action === 'user-menu') { const menu=document.querySelector('#user-menu');menu.hidden=!menu.hidden;button.setAttribute('aria-expanded',String(!menu.hidden));return; }
  if (action === 'clear-logo') { state.clearLogo=true;state.pendingLogo='';return render(); }
  if (action === 'clear-signature') { state.clearSignature=true;state.pendingSignature='';return render(); }
  if (action === 'close-modal') { document.querySelector('.modal-backdrop')?.remove();return; }
  if (action === 'open-certificate') return goCertificate(button.dataset.id);
  if (action === 'draft') return makeDraft(button);
  if (action === 'generate-theme') return generateCustomTheme(button);
  if (action === 'apply-generated-theme') { if(state.generatedTheme)applyTheme(state.generatedTheme);return; }
  if (action === 'save-generated-theme') return saveGeneratedTheme(button);
  if (action === 'saved-theme') { const theme=(state.user?.customThemes||[]).find(item=>item.id===button.dataset.themeId);if(theme)return applyTheme(theme);return; }
  if (action === 'theme') { state.theme=button.dataset.theme;state.themeSpec=null;document.querySelectorAll('#theme-selection .tone-chip').forEach(chip=>chip.classList.toggle('selected',chip===button));const label=document.querySelector('#theme-selection-name');if(label)label.textContent=themeName(state.theme);return updatePreview(); }
  if (action === 'verify-seed') { const input=document.querySelector('#verify-id');input.value=button.dataset.id;return verifyId(button.dataset.id); }
  if (action === 'verify-scan-id') { const input=document.querySelector('#scan-corrected-id');return verifyId(input?.value||''); }
  if (action === 'copy-link') return copyLink();
  if (action === 'translate-toggle') { const box=document.querySelector('#translation-box');box.hidden=!box.hidden;return; }
  if (action === 'translate') return translateCertificate(button);
  if (action === 'artwork') return generateArtwork(button);
  if (action === 'verify-current') return goPublicVerify(state.current.id);
  if (action === 'revoke') return confirmRevoke(button.dataset.id || state.current?.id);
  if (action === 'confirm-revoke') return revokeCertificate(button.dataset.id,button);
});

document.addEventListener('submit', async event => {
  if (event.target.id === 'auth-form') { event.preventDefault();return handleAuth(event.target,event.submitter); }
  if (event.target.id === 'profile-form') { event.preventDefault();return saveProfile(event.submitter); }
  if (event.target.id === 'certificate-form') { event.preventDefault();return issueCertificate(event.target,event.submitter); }
  if (event.target.id === 'verify-form') { event.preventDefault();return verifyId(document.querySelector('#verify-id').value); }
});
document.addEventListener('change', event => {
  if (event.target.id === 'photo-input') scanPhoto(event.target.files?.[0]);
  if (event.target.id === 'issuer-logo' || event.target.id === 'issuer-signature') handleProfileImage(event.target);
});
window.addEventListener('popstate',()=>{
  const query=new URLSearchParams(location.search);state.certId=query.get('certificate');state.verifyId=query.get('verify');state.view=state.certId?'certificate':state.verifyId?'public-verify':(query.get('view')||'home');
  if(state.certId)loadCertificate(state.certId);else if(state.verifyId)loadPublicVerification(state.verifyId);else render();
});

await refreshBase();
if (state.certId) loadCertificate(state.certId); else if (state.verifyId) loadPublicVerification(state.verifyId); else render();
