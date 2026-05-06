// MiniLink Modular - Firebase Auth + Firestore + Handles + Plantillas + Bloques + Spotify
// Requiere que firebase-config.js se cargue ANTES que este archivo.

const DEFAULT_PORTFOLIO = {
  ownerUid: '',
  handle: '',
  profile: {
    avatar: '',
    name: 'Nuevo perfil',
    bio: 'Mi mini sitio personal.',
    status: '',
    badges: [],
  },
  featured: {
    icon: '⭐',
    title: 'Link principal',
    subtitle: 'Mi contenido destacado',
    url: 'https://example.com',
  },
  links: [],
  blocks: [],
  style: {
    template: 'glass',
    layoutStyle: 'stack',
    buttonStyle: 'pill',
    animationStyle: 'soft',
    backgroundType: 'gradient',
    backgroundColorA: '#4f46e5',
    backgroundColorB: '#06b6d4',
    backgroundImage: '',
    accentColor: '#4f46e5',
    cardOpacity: 88,
    cardRadius: 24,
  },
  music: {
    enabled: false,
    title: '',
    url: '',
  },
  extras: {
    show: false,
    title: 'Sobre mí',
    text: '',
    contactEmail: '',
  },
};

const TEMPLATE_PRESETS = {
  minimal: { backgroundType: 'solid', backgroundColorA: '#f8fafc', backgroundColorB: '#e2e8f0', accentColor: '#111827', cardOpacity: 95, cardRadius: 18, buttonStyle: 'rounded', layoutStyle: 'stack', animationStyle: 'soft' },
  glass: { backgroundType: 'gradient', backgroundColorA: '#4f46e5', backgroundColorB: '#06b6d4', accentColor: '#4f46e5', cardOpacity: 88, cardRadius: 24, buttonStyle: 'pill', layoutStyle: 'stack', animationStyle: 'soft' },
  neon: { backgroundType: 'gradient', backgroundColorA: '#111827', backgroundColorB: '#7c3aed', accentColor: '#22d3ee', cardOpacity: 78, cardRadius: 26, buttonStyle: 'pill', layoutStyle: 'grid', animationStyle: 'float' },
  gamer: { backgroundType: 'gradient', backgroundColorA: '#09090b', backgroundColorB: '#16a34a', accentColor: '#22c55e', cardOpacity: 82, cardRadius: 14, buttonStyle: 'sharp', layoutStyle: 'stack', animationStyle: 'float' },
  pastel: { backgroundType: 'gradient', backgroundColorA: '#f9a8d4', backgroundColorB: '#a7f3d0', accentColor: '#db2777', cardOpacity: 91, cardRadius: 32, buttonStyle: 'pill', layoutStyle: 'grid', animationStyle: 'soft' },
  terminal: { backgroundType: 'solid', backgroundColorA: '#020617', backgroundColorB: '#020617', accentColor: '#84cc16', cardOpacity: 86, cardRadius: 8, buttonStyle: 'sharp', layoutStyle: 'compact', animationStyle: 'none' },
  magazine: { backgroundType: 'solid', backgroundColorA: '#fff7ed', backgroundColorB: '#fed7aa', accentColor: '#ea580c', cardOpacity: 96, cardRadius: 4, buttonStyle: 'sharp', layoutStyle: 'grid', animationStyle: 'soft' },
  brutalist: { backgroundType: 'solid', backgroundColorA: '#fef08a', backgroundColorB: '#fef08a', accentColor: '#111827', cardOpacity: 100, cardRadius: 0, buttonStyle: 'sharp', layoutStyle: 'stack', animationStyle: 'none' },
};

const THEME_KEY = 'minilink-theme';

let APP_STATE = clone(DEFAULT_PORTFOLIO);
let currentUser = null;
let viewedUid = null;
let isOwner = false;
let isEditing = false;
let activeLinkId = null;
let activeBlockId = null;
let unsubscribePortfolio = null;

const $ = selector => document.querySelector(selector);

function clone(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function safe(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function normalizeUrl(url) {
  const clean = String(url || '').trim();
  if (!clean) return '#';
  return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
}

function normalizeHandle(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 32);
}

function parseBadges(value) {
  if (Array.isArray(value)) return value.map(item => String(item).trim()).filter(Boolean).slice(0, 8);
  return String(value || '').split(',').map(item => item.trim()).filter(Boolean).slice(0, 8);
}

function parseLines(value) {
  return String(value || '').split('\n').map(item => item.trim()).filter(Boolean);
}

function publicPageUrl() {
  const originPath = `${location.origin}${location.pathname}`;
  if (APP_STATE.handle) return `${originPath}?u=${encodeURIComponent(APP_STATE.handle)}`;
  if (APP_STATE.ownerUid) return `${originPath}?user=${encodeURIComponent(APP_STATE.ownerUid)}`;
  return location.href;
}

function showToast(message) {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove('hidden');
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.classList.add('hidden'), 160);
  }, 1800);
}

function getDb() {
  if (!window.initFirebase) throw new Error('firebase-config.js no está cargado antes que script.js');
  return window.initFirebase();
}

function portfolioRef(uid) {
  return getDb().collection('portfolios').doc(uid);
}

function handleRef(handle) {
  return getDb().collection('handles').doc(handle);
}

async function resolveHandle(handle) {
  const cleanHandle = normalizeHandle(handle);
  if (!cleanHandle) return null;
  const snap = await handleRef(cleanHandle).get();
  if (!snap.exists) return null;
  return snap.data().uid || null;
}

async function getViewedPortfolioUid() {
  const params = new URLSearchParams(location.search);
  const uid = params.get('user');
  if (uid) return uid;
  const handle = params.get('u');
  if (handle) return resolveHandle(handle);
  const pathParts = location.pathname.split('/').filter(Boolean);
  const pathHandle = pathParts[pathParts.length - 1];
  if (pathHandle && !pathHandle.includes('.')) return resolveHandle(pathHandle);
  return null;
}

async function createPortfolioIfMissing(uid) {
  const ref = portfolioRef(uid);
  const snap = await ref.get();

  if (!snap.exists) {
    const data = clone(DEFAULT_PORTFOLIO);
    data.ownerUid = uid;
    data.profile.name = currentUser?.email?.split('@')[0] || 'Nuevo perfil';
    data.links = [
      { id: `link-${Date.now()}`, icon: '✨', title: 'Mi primer link', description: 'Editá esto desde tu panel.', url: 'https://example.com', featured: true },
    ];
    data.blocks = [
      { id: `block-${Date.now()}`, type: 'text', enabled: true, title: 'Bienvenido', subtitle: 'Este es mi mini sitio personal', url: '', image: '', content: 'Agregá bloques, música, galería, horarios, precios o Discord desde el editor.' },
    ];
    await ref.set(data);
    return data;
  }

  return snap.data();
}

function mergePortfolioData(rawData, fallbackUid = '') {
  const data = rawData || {};
  return {
    ...clone(DEFAULT_PORTFOLIO),
    ...data,
    ownerUid: data.ownerUid || fallbackUid,
    handle: data.handle || '',
    profile: { ...DEFAULT_PORTFOLIO.profile, ...(data.profile || {}), badges: parseBadges(data.profile?.badges || []) },
    featured: { ...DEFAULT_PORTFOLIO.featured, ...(data.featured || {}) },
    style: { ...DEFAULT_PORTFOLIO.style, ...(data.style || {}) },
    music: { ...DEFAULT_PORTFOLIO.music, ...(data.music || {}) },
    extras: { ...DEFAULT_PORTFOLIO.extras, ...(data.extras || {}) },
    links: Array.isArray(data.links) ? data.links : [],
    blocks: Array.isArray(data.blocks) ? data.blocks : [],
  };
}

function listenPortfolio(uid) {
  if (unsubscribePortfolio) unsubscribePortfolio();

  unsubscribePortfolio = portfolioRef(uid).onSnapshot(
    snap => {
      if (!snap.exists) {
        APP_STATE = clone(DEFAULT_PORTFOLIO);
        APP_STATE.ownerUid = uid;
        isOwner = !!currentUser && currentUser.uid === uid;
        isEditing = false;

        if (isOwner) {
          createPortfolioIfMissing(uid).catch(() => showLobby('No pude crear tu página. Revisá las reglas de Firestore.'));
          return;
        }

        showLobby('Ese perfil todavía no existe.');
        return;
      }

      APP_STATE = mergePortfolioData(snap.data(), uid);
      isOwner = !!currentUser && currentUser.uid === APP_STATE.ownerUid;
      if (!isOwner) isEditing = false;
      renderApp();
    },
    () => showLobby('No se pudo cargar ese perfil. Revisá permisos o nombre público.')
  );
}

async function savePortfolio() {
  if (!isOwner) return showToast('Solo el dueño puede guardar');

  try {
    APP_STATE.ownerUid = currentUser.uid;
    await portfolioRef(APP_STATE.ownerUid).set(APP_STATE, { merge: true });
    showToast('Guardado');
  } catch {
    showToast('No se pudo guardar');
  }
}

async function claimHandle(rawHandle) {
  if (!currentUser) {
    showToast('Primero iniciá sesión');
    return false;
  }

  const handle = normalizeHandle(rawHandle);

  if (handle.length < 3) {
    showToast('El nombre público necesita mínimo 3 caracteres');
    return false;
  }

  const ref = handleRef(handle);
  const snap = await ref.get();

  if (snap.exists && snap.data().uid !== currentUser.uid) {
    showToast('Ese nombre público ya está usado');
    return false;
  }

  if (APP_STATE.handle && APP_STATE.handle !== handle) {
    const oldRef = handleRef(APP_STATE.handle);
    const oldSnap = await oldRef.get();
    if (oldSnap.exists && oldSnap.data().uid === currentUser.uid) await oldRef.delete();
  }

  await ref.set({ uid: currentUser.uid, updatedAt: firebase.firestore.Timestamp.now() });
  APP_STATE.handle = handle;
  APP_STATE.ownerUid = currentUser.uid;
  await savePortfolio();
  history.replaceState(null, '', `?u=${encodeURIComponent(handle)}`);
  showToast('Nombre público guardado');
  return true;
}

/* -------------------------- Lobby -------------------------- */

function ensureLobbyExists() {
  if ($('#lobbyContainer')) return;
  const shell = $('.app-shell');
  if (!shell) return;

  const lobby = document.createElement('section');
  lobby.id = 'lobbyContainer';
  lobby.className = 'lobby-card hidden';
  lobby.setAttribute('aria-label', 'Inicio');

  lobby.innerHTML = `
    <div class="lobby-badge">Mini sitio modular</div>
    <h1 class="lobby-title">Mucho más que una lista de links</h1>
    <p class="lobby-description">
      Crea una página pública con bloques personalizados: galería, Twitch, Spotify, precios, horarios, Discord, donaciones y enlaces.
    </p>

    <div class="lobby-actions">
      <button id="lobbyLoginBtn" class="btn btn-save" type="button">Entrar / Crear mi página</button>
      <button id="lobbyMyPageBtn" class="btn btn-secondary hidden" type="button">Ir a mi página</button>
    </div>

    <div class="lobby-search" aria-label="Buscar una página pública">
      <label for="lobbyUserInput">Ver una página pública</label>
      <div class="lobby-search-row">
        <input id="lobbyUserInput" type="text" placeholder="nombrepublico o UID" autocomplete="off">
        <button id="lobbyGoBtn" class="btn btn-secondary" type="button">Ver</button>
      </div>
      <p class="lobby-hint">Ejemplo: si alguien eligió <strong>limon</strong>, puede entrar con <strong>?u=limon</strong>.</p>
    </div>

    <div class="lobby-preview-grid">
      <article><span aria-hidden="true">🧩</span><strong>Bloques modulares</strong><p>Agrega secciones reales, no solo botones.</p></article>
      <article><span aria-hidden="true">🎨</span><strong>Plantillas con identidad</strong><p>Minimal, Neon, Gamer, Terminal, Magazine y más.</p></article>
      <article><span aria-hidden="true">🔐</span><strong>Edición protegida</strong><p>Firebase Auth decide quién puede editar cada página.</p></article>
    </div>
  `;

  shell.prepend(lobby);
}

function showProfileSections() {
  $('#lobbyContainer')?.classList.add('hidden');
  $('#profileContainer')?.classList.remove('hidden');
  $('#featuredContainer')?.classList.remove('hidden');
  $('#linksContainer')?.classList.remove('hidden');
  renderBlocksVisibility();
  renderExtrasVisibility();
}

function hideProfileSections() {
  $('#profileContainer')?.classList.add('hidden');
  $('#musicContainer')?.classList.add('hidden');
  $('#featuredContainer')?.classList.add('hidden');
  $('#blocksContainer')?.classList.add('hidden');
  $('#extrasContainer')?.classList.add('hidden');
  $('#linksContainer')?.classList.add('hidden');
  $('#editBar')?.classList.add('hidden');
  $('#editToggleBtn')?.classList.add('hidden');
}

function showLobby(message = '') {
  ensureLobbyExists();
  hideProfileSections();

  const lobby = $('#lobbyContainer');
  if (!lobby) return;

  document.body.style.background = '';
  document.body.dataset.template = 'lobby';
  lobby.classList.remove('hidden');
  $('#lobbyMyPageBtn')?.classList.toggle('hidden', !currentUser);
  $('#loginBtn')?.classList.remove('hidden');
  if ($('#loginBtn')) $('#loginBtn').textContent = currentUser ? '✅' : '👤';
  if (message) showToast(message);
}

function hideLobby() {
  $('#lobbyContainer')?.classList.add('hidden');
  showProfileSections();
}

/* -------------------------- Estilo -------------------------- */

function applyStyle() {
  const style = APP_STATE.style || DEFAULT_PORTFOLIO.style;

  document.body.dataset.template = style.template || 'glass';
  document.body.dataset.layout = style.layoutStyle || 'stack';
  document.body.dataset.buttons = style.buttonStyle || 'pill';
  document.body.dataset.animation = style.animationStyle || 'soft';

  document.documentElement.style.setProperty('--accent-color', style.accentColor);
  document.documentElement.style.setProperty('--accent', style.accentColor);
  document.documentElement.style.setProperty('--accent-strong', style.accentColor);
  document.documentElement.style.setProperty('--card-opacity', String(style.cardOpacity / 100));
  document.documentElement.style.setProperty('--card-radius', `${style.cardRadius}px`);
  document.documentElement.style.setProperty('--radius', `${style.cardRadius}px`);

  if (style.backgroundType === 'image' && style.backgroundImage) {
    document.body.style.background = `linear-gradient(rgba(0,0,0,.34), rgba(0,0,0,.34)), url("${style.backgroundImage}") center / cover fixed no-repeat`;
  } else if (style.backgroundType === 'solid') {
    document.body.style.background = style.backgroundColorA;
  } else {
    document.body.style.background = `radial-gradient(circle at top left, ${style.backgroundColorA}, transparent 42%), radial-gradient(circle at bottom right, ${style.backgroundColorB}, transparent 38%), linear-gradient(135deg, ${style.backgroundColorA}, ${style.backgroundColorB})`;
  }
}

function applyTemplatePreset(templateName) {
  const preset = TEMPLATE_PRESETS[templateName];
  if (!preset) return;
  APP_STATE.style = { ...APP_STATE.style, ...preset, template: templateName };
  applyStyle();
}

function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  document.body.classList.toggle('dark-mode', saved === 'dark');
}

function toggleTheme() {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
}

/* -------------------------- Spotify / audio -------------------------- */

function getSpotifyEmbedInfo(url) {
  const raw = String(url || '').trim();
  if (!raw) return null;

  const uriMatch = raw.match(/^spotify:(track|album|playlist|artist|episode|show):([a-zA-Z0-9]+)$/);
  if (uriMatch) return { type: uriMatch[1], id: uriMatch[2] };

  let parsedUrl;
  try {
    parsedUrl = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
  } catch {
    return null;
  }

  const hostname = parsedUrl.hostname.replace(/^www\./, '');
  if (hostname !== 'open.spotify.com') return null;

  const parts = parsedUrl.pathname.split('/').map(part => part.trim()).filter(Boolean);
  const cleanParts = parts.filter(part => !/^intl-[a-z]{2}$/i.test(part) && part !== 'embed');
  const validTypes = ['track', 'album', 'playlist', 'artist', 'episode', 'show'];

  for (let i = 0; i < cleanParts.length - 1; i += 1) {
    if (validTypes.includes(cleanParts[i]) && /^[a-zA-Z0-9]+$/.test(cleanParts[i + 1])) {
      return { type: cleanParts[i], id: cleanParts[i + 1] };
    }
  }

  return null;
}

function looksLikeSpotifyUrl(url) {
  const raw = String(url || '').trim().toLowerCase();
  return raw.includes('spotify.com') || raw.startsWith('spotify:');
}

/* -------------------------- Render -------------------------- */

function renderOwnerControls() {
  $('#editToggleBtn')?.classList.toggle('hidden', !isOwner);
  $('#editBar')?.classList.toggle('hidden', !isEditing);
  if ($('#loginBtn')) $('#loginBtn').textContent = currentUser ? '✅' : '👤';
}

function renderProfile() {
  const container = $('#profileContainer');
  if (!container) return;

  const profile = APP_STATE.profile;
  const badges = parseBadges(profile.badges);

  container.innerHTML = `
    <div class="profile-avatar"><img src="${safe(profile.avatar || 'https://api.dicebear.com/9.x/bottts/svg?seed=linktree')}" alt="Avatar"></div>
    <div class="profile-meta">
      ${isEditing ? `
        <input id="profileNameInput" class="inline-edit-input" value="${safe(profile.name)}" placeholder="Nombre">
        <textarea id="profileBioInput" class="inline-edit-input inline-edit-area" placeholder="Bio">${safe(profile.bio)}</textarea>
        <input id="profileAvatarInput" class="inline-edit-input" value="${safe(profile.avatar)}" placeholder="URL del avatar">
      ` : `
        <div class="profile-name">${safe(profile.name)}</div>
        ${profile.status ? `<div class="profile-status">${safe(profile.status)}</div>` : ''}
        <div class="profile-bio">${safe(profile.bio)}</div>
        ${badges.length ? `<div class="profile-badges">${badges.map(badge => `<span>${safe(badge)}</span>`).join('')}</div>` : ''}
        ${APP_STATE.handle ? `<div class="profile-handle">@${safe(APP_STATE.handle)}</div>` : ''}
      `}
    </div>
  `;

  if (isEditing) {
    $('#profileNameInput').oninput = event => APP_STATE.profile.name = event.target.value;
    $('#profileBioInput').oninput = event => APP_STATE.profile.bio = event.target.value;
    $('#profileAvatarInput').oninput = event => APP_STATE.profile.avatar = event.target.value;
  }
}

function renderMusic() {
  const box = $('#musicContainer');
  if (!box) return;

  const music = APP_STATE.music || DEFAULT_PORTFOLIO.music;
  if (!music.enabled || !music.url) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }

  const spotify = getSpotifyEmbedInfo(music.url);
  box.classList.remove('hidden');

  if (spotify) {
    const embedUrl = `https://open.spotify.com/embed/${spotify.type}/${spotify.id}?utm_source=generator&theme=0`;
    const openUrl = `https://open.spotify.com/${spotify.type}/${spotify.id}`;
    box.innerHTML = `
      <div class="music-info"><span class="music-disc" aria-hidden="true">♫</span><div><strong>${safe(music.title || 'Música del perfil')}</strong><small>Spotify</small></div></div>
      <div class="spotify-player"><iframe src="${safe(embedUrl)}" title="${safe(music.title || 'Spotify player')}" loading="lazy" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe></div>
      <a class="btn btn-secondary" href="${safe(openUrl)}" target="_blank" rel="noopener noreferrer">Abrir en Spotify</a>
    `;
    return;
  }

  if (looksLikeSpotifyUrl(music.url)) {
    box.innerHTML = `
      <div class="music-info"><span class="music-disc" aria-hidden="true">♫</span><div><strong>${safe(music.title || 'Spotify')}</strong><small>Link de Spotify no reconocido</small></div></div>
      <p class="music-error">Usa un enlace de canción, álbum o playlist de Spotify.</p>
      <a class="btn btn-secondary" href="${safe(normalizeUrl(music.url))}" target="_blank" rel="noopener noreferrer">Abrir link</a>
    `;
    return;
  }

  const rawUrl = String(music.url || '').trim();
  const isLikelyAudioFile = /\.(mp3|ogg|wav|m4a|aac)(\?.*)?$/i.test(rawUrl);

  if (!isLikelyAudioFile) {
    box.innerHTML = `
      <div class="music-info"><span class="music-disc" aria-hidden="true">♪</span><div><strong>${safe(music.title || 'Música')}</strong><small>URL no compatible</small></div></div>
      <p class="music-error">Usa un link de Spotify o un archivo de audio directo (.mp3, .ogg, .wav, .m4a).</p>
    `;
    return;
  }

  box.innerHTML = `
    <div class="music-info"><span class="music-disc" aria-hidden="true">♪</span><div><strong>${safe(music.title || 'Música del perfil')}</strong><small>Audio directo</small></div></div>
    <audio id="profileMusic" loop preload="none" src="${safe(rawUrl)}"></audio>
    <button id="musicToggleBtn" class="btn btn-save" type="button">▶ Música</button>
  `;

  const audio = $('#profileMusic');
  const button = $('#musicToggleBtn');
  if (!audio || !button) return;

  button.onclick = async () => {
    try {
      if (audio.paused) {
        await audio.play();
        button.textContent = '⏸ Música';
      } else {
        audio.pause();
        button.textContent = '▶ Música';
      }
    } catch {
      showToast('No se pudo reproducir el audio');
      button.textContent = '▶ Música';
    }
  };
}

function renderFeatured() {
  const container = $('#featuredContainer');
  if (!container) return;
  const featured = APP_STATE.featured;

  container.innerHTML = `
    <a class="featured-link" href="${isEditing ? '#!' : normalizeUrl(featured.url)}" ${isEditing ? '' : 'target="_blank" rel="noreferrer"'}>
      <div class="featured-icon">${safe(featured.icon)}</div>
      <div class="featured-text">
        ${isEditing ? `
          <input id="featuredIconInput" class="inline-edit-input small" value="${safe(featured.icon)}" maxlength="2" placeholder="⭐">
          <input id="featuredTitleInput" class="inline-edit-input" value="${safe(featured.title)}" placeholder="Título destacado">
          <input id="featuredSubtitleInput" class="inline-edit-input" value="${safe(featured.subtitle)}" placeholder="Subtítulo">
          <input id="featuredUrlInput" class="inline-edit-input" value="${safe(featured.url)}" placeholder="https://...">
        ` : `
          <div class="featured-title">${safe(featured.title)}</div>
          <div class="featured-subtitle">${safe(featured.subtitle)}</div>
        `}
      </div>
    </a>
  `;

  if (isEditing) {
    $('#featuredIconInput').oninput = event => APP_STATE.featured.icon = event.target.value;
    $('#featuredTitleInput').oninput = event => APP_STATE.featured.title = event.target.value;
    $('#featuredSubtitleInput').oninput = event => APP_STATE.featured.subtitle = event.target.value;
    $('#featuredUrlInput').oninput = event => APP_STATE.featured.url = event.target.value;
  }
}

/* -------------------------- Blocks -------------------------- */

function blockIcon(type) {
  const icons = { text: '📝', video: '🎬', stream: '📡', gallery: '🖼️', pricing: '💸', schedule: '📅', discord: '💬', donation: '💖' };
  return icons[type] || '🧩';
}

function blockTypeName(type) {
  const names = { text: 'Texto', video: 'Video', stream: 'Stream', gallery: 'Galería', pricing: 'Precios', schedule: 'Horario', discord: 'Discord', donation: 'Donaciones' };
  return names[type] || 'Bloque';
}

function getYouTubeEmbed(url) {
  const raw = String(url || '').trim();
  const patterns = [
    /youtube\.com\/watch\?v=([^&]+)/,
    /youtu\.be\/([^?&]+)/,
    /youtube\.com\/shorts\/([^?&]+)/,
    /youtube\.com\/embed\/([^?&]+)/
  ];
  for (const pattern of patterns) {
    const match = raw.match(pattern);
    if (match && match[1]) return `https://www.youtube-nocookie.com/embed/${match[1]}`;
  }
  return null;
}

function getTwitchEmbed(url) {
  const raw = String(url || '').trim();
  const channelMatch = raw.match(/twitch\.tv\/([a-zA-Z0-9_]+)/);
  const channel = channelMatch?.[1] || raw.replace(/[^a-zA-Z0-9_]/g, '');
  if (!channel) return null;
  const parent = location.hostname || 'localhost';
  return `https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${encodeURIComponent(parent)}`;
}

function renderBlocksVisibility() {
  const box = $('#blocksContainer');
  if (!box) return;
  const visible = (APP_STATE.blocks || []).some(block => block.enabled !== false);
  box.classList.toggle('hidden', !visible);
}

function renderBlocks() {
  const box = $('#blocksContainer');
  if (!box) return;

  const blocks = (APP_STATE.blocks || []).filter(block => block.enabled !== false);

  if (!blocks.length) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }

  box.classList.remove('hidden');
  box.innerHTML = blocks.map(renderBlock).join('');
}

function renderBlock(block) {
  const title = safe(block.title || blockTypeName(block.type));
  const subtitle = safe(block.subtitle || '');
  const content = safe(block.content || '');
  const url = normalizeUrl(block.url || '');
  const image = safe(block.image || '');

  if (block.type === 'video') {
    const embed = getYouTubeEmbed(block.url);
    return `
      <article class="content-block block-video">
        <header><span>${blockIcon(block.type)}</span><div><strong>${title}</strong>${subtitle ? `<small>${subtitle}</small>` : ''}</div></header>
        ${embed ? `<div class="video-frame"><iframe src="${safe(embed)}" loading="lazy" allowfullscreen></iframe></div>` : `<p>${content || 'Agrega un link de YouTube para mostrar el video.'}</p>`}
      </article>
    `;
  }

  if (block.type === 'stream') {
    const embed = getTwitchEmbed(block.url);
    return `
      <article class="content-block block-stream">
        <header><span>${blockIcon(block.type)}</span><div><strong>${title}</strong>${subtitle ? `<small>${subtitle}</small>` : ''}</div></header>
        ${embed ? `<div class="video-frame"><iframe src="${safe(embed)}" loading="lazy" allowfullscreen></iframe></div>` : `<p>${content || 'Agrega tu canal de Twitch.'}</p>`}
      </article>
    `;
  }

  if (block.type === 'gallery') {
    const images = parseLines(block.content).slice(0, 6);
    return `
      <article class="content-block block-gallery">
        <header><span>${blockIcon(block.type)}</span><div><strong>${title}</strong>${subtitle ? `<small>${subtitle}</small>` : ''}</div></header>
        <div class="gallery-grid">
          ${(image ? [image, ...images] : images).slice(0, 6).map(src => `<img src="${safe(src)}" alt="Imagen de galería" loading="lazy">`).join('') || '<p>Agrega URLs de imágenes, una por línea.</p>'}
        </div>
      </article>
    `;
  }

  if (block.type === 'pricing' || block.type === 'schedule') {
    const items = parseLines(block.content);
    return `
      <article class="content-block block-list">
        <header><span>${blockIcon(block.type)}</span><div><strong>${title}</strong>${subtitle ? `<small>${subtitle}</small>` : ''}</div></header>
        <ul>${items.map(item => `<li>${safe(item)}</li>`).join('') || '<li>Agrega items, uno por línea.</li>'}</ul>
      </article>
    `;
  }

  if (block.type === 'discord' || block.type === 'donation') {
    return `
      <article class="content-block block-action">
        <header><span>${blockIcon(block.type)}</span><div><strong>${title}</strong>${subtitle ? `<small>${subtitle}</small>` : ''}</div></header>
        ${content ? `<p>${content}</p>` : ''}
        ${block.url ? `<a class="btn btn-save" href="${safe(url)}" target="_blank" rel="noopener noreferrer">${block.type === 'discord' ? 'Entrar' : 'Apoyar'}</a>` : ''}
      </article>
    `;
  }

  return `
    <article class="content-block block-text">
      <header><span>${blockIcon(block.type)}</span><div><strong>${title}</strong>${subtitle ? `<small>${subtitle}</small>` : ''}</div></header>
      ${image ? `<img class="block-cover" src="${image}" alt="" loading="lazy">` : ''}
      ${content ? `<p>${content}</p>` : ''}
      ${block.url ? `<a class="btn btn-secondary" href="${safe(url)}" target="_blank" rel="noopener noreferrer">Abrir</a>` : ''}
    </article>
  `;
}

function renderBlocksManager() {
  const list = $('#blocksManagerList');
  if (!list) return;

  if (!APP_STATE.blocks.length) {
    list.innerHTML = '<div class="empty-links"><strong>Sin bloques todavía</strong><p>Agrega tu primer bloque modular.</p></div>';
    return;
  }

  list.innerHTML = APP_STATE.blocks.map(block => `
    <article class="block-manager-card">
      <div>
        <strong>${blockIcon(block.type)} ${safe(block.title || blockTypeName(block.type))}</strong>
        <small>${safe(blockTypeName(block.type))} · ${block.enabled === false ? 'Oculto' : 'Visible'}</small>
      </div>
      <button class="btn btn-secondary" type="button" data-edit-block="${safe(block.id)}">Editar</button>
    </article>
  `).join('');

  list.querySelectorAll('[data-edit-block]').forEach(button => {
    button.addEventListener('click', () => openBlockModal(button.dataset.editBlock));
  });
}

function openBlocksModal() {
  if (!isOwner) return showToast('Solo el dueño puede editar bloques');
  renderBlocksManager();
  $('#blocksModal')?.classList.remove('hidden');
}

function closeBlocksModal() {
  $('#blocksModal')?.classList.add('hidden');
}

function createBlock(type) {
  const defaults = {
    text: { title: 'Anuncio', subtitle: '', content: 'Escribe algo importante para tus visitantes.' },
    video: { title: 'Video destacado', subtitle: '', content: '', url: 'https://youtu.be/' },
    stream: { title: 'Mi stream', subtitle: 'En vivo / canal', content: '', url: 'https://twitch.tv/' },
    gallery: { title: 'Galería', subtitle: 'Mis trabajos favoritos', content: '', image: '' },
    pricing: { title: 'Precios', subtitle: 'Comisiones / servicios', content: 'Básico — $10\nAvanzado — $25\nPremium — $50' },
    schedule: { title: 'Horario', subtitle: 'Cuándo estoy activo', content: 'Lunes — 18:00\nMiércoles — 20:00\nViernes — 22:00' },
    discord: { title: 'Discord', subtitle: 'Únete a la comunidad', content: 'Servidor, anuncios y comunidad.', url: 'https://discord.gg/' },
    donation: { title: 'Apóyame', subtitle: 'Donaciones / tips', content: 'Si te gusta mi trabajo, puedes apoyar aquí.', url: 'https://ko-fi.com/' },
  };

  return {
    id: `block-${Date.now()}`,
    type,
    enabled: true,
    url: '',
    image: '',
    ...defaults[type],
  };
}

function addBlock() {
  if (!isOwner) return;
  const type = $('#newBlockType')?.value || 'text';
  const block = createBlock(type);
  APP_STATE.blocks.push(block);
  renderBlocksManager();
  openBlockModal(block.id);
}

function openBlockModal(id) {
  if (!isOwner) return;
  activeBlockId = id;
  const block = APP_STATE.blocks.find(item => item.id === id);
  if (!block) return;

  $('#blockTitle').value = block.title || '';
  $('#blockSubtitle').value = block.subtitle || '';
  $('#blockUrl').value = block.url || '';
  $('#blockImage').value = block.image || '';
  $('#blockContent').value = block.content || '';
  $('#blockEnabled').checked = block.enabled !== false;
  $('#blockModal').classList.remove('hidden');
}

function closeBlockModal() {
  $('#blockModal')?.classList.add('hidden');
  activeBlockId = null;
}

function saveBlock(event) {
  event.preventDefault();
  if (!isOwner || !activeBlockId) return;

  APP_STATE.blocks = APP_STATE.blocks.map(block => {
    if (block.id !== activeBlockId) return block;
    return {
      ...block,
      title: $('#blockTitle').value.trim(),
      subtitle: $('#blockSubtitle').value.trim(),
      url: $('#blockUrl').value.trim(),
      image: $('#blockImage').value.trim(),
      content: $('#blockContent').value.trim(),
      enabled: $('#blockEnabled').checked,
    };
  });

  closeBlockModal();
  renderBlocksManager();
  renderBlocks();
}

function deleteBlock() {
  if (!isOwner || !activeBlockId) return;
  APP_STATE.blocks = APP_STATE.blocks.filter(block => block.id !== activeBlockId);
  closeBlockModal();
  renderBlocksManager();
  renderBlocks();
}

/* -------------------------- Extras / links -------------------------- */

function renderExtrasVisibility() {
  const extrasBox = $('#extrasContainer');
  if (!extrasBox) return;
  const extras = APP_STATE.extras || DEFAULT_PORTFOLIO.extras;
  extrasBox.classList.toggle('hidden', !extras.show && !extras.text && !extras.contactEmail);
}

function renderExtras() {
  const box = $('#extrasContainer');
  if (!box) return;
  const extras = APP_STATE.extras || DEFAULT_PORTFOLIO.extras;

  if (!extras.show && !extras.text && !extras.contactEmail) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }

  box.classList.remove('hidden');
  box.innerHTML = `
    <article class="extra-card"><span>ℹ️</span><div><strong>${safe(extras.title || 'Sobre mí')}</strong><p>${safe(extras.text || 'Sin descripción extra.')}</p></div></article>
    ${extras.contactEmail ? `<a class="extra-card" href="mailto:${safe(extras.contactEmail)}"><span>✉️</span><div><strong>Contacto</strong><p>${safe(extras.contactEmail)}</p></div></a>` : ''}
  `;
}

function createLinkCard(link) {
  const card = document.createElement('article');
  card.className = `link-card ${link.featured ? 'link-card-featured' : ''}`;
  card.innerHTML = `
    <div class="link-icon">${safe(link.icon || '🔗')}</div>
    <div class="link-preview">
      <div class="link-title">${safe(link.title || 'Sin título')} ${link.featured ? '<span class="link-pin">Destacado</span>' : ''}</div>
      <div class="link-desc">${safe(link.description || '')}</div>
    </div>
    <div class="link-actions">
      <button class="link-button" type="button">Abrir</button>
      ${isEditing ? '<button class="link-edit" type="button">Editar</button>' : ''}
    </div>
  `;

  card.querySelector('.link-button').onclick = () => {
    if (!isEditing) window.open(normalizeUrl(link.url), '_blank', 'noopener,noreferrer');
  };

  if (isEditing) card.querySelector('.link-edit').onclick = () => openLinkModal(link.id);
  return card;
}

function renderLinks() {
  const container = $('#linksContainer');
  if (!container) return;

  container.innerHTML = `
    <div class="links-header">
      <div><div class="links-title">Enlaces</div><div class="links-subtitle">${APP_STATE.links.length} link${APP_STATE.links.length === 1 ? '' : 's'}</div></div>
      ${isEditing ? '<button id="addLinkBtn" class="links-add" type="button">+ Agregar</button>' : ''}
    </div>
    <div id="linksGridInner" class="links-grid-inner"></div>
  `;

  const grid = $('#linksGridInner');
  if (!APP_STATE.links.length) {
    grid.innerHTML = `<div class="empty-links"><strong>Sin links todavía</strong><p>${isOwner ? 'Entrá en edición y agregá el primero.' : 'Este usuario aún no agregó enlaces.'}</p></div>`;
  } else {
    APP_STATE.links.forEach(link => grid.appendChild(createLinkCard(link)));
  }

  if (isEditing) $('#addLinkBtn').onclick = () => openLinkModal();
}

function renderApp() {
  hideLobby();
  applyStyle();
  renderOwnerControls();
  renderProfile();
  renderMusic();
  renderFeatured();
  renderBlocks();
  renderExtras();
  renderLinks();
}

/* -------------------------- Link modal -------------------------- */

function openLinkModal(id = null) {
  if (!isOwner) return showToast('Solo el dueño puede editar');

  activeLinkId = id;
  const link = APP_STATE.links.find(item => item.id === id) || { icon: '🔗', title: '', description: '', url: '', featured: false };

  $('#linkIcon').value = link.icon;
  $('#linkTitle').value = link.title;
  $('#linkDescription').value = link.description;
  $('#linkUrl').value = link.url;
  $('#linkFeatured').checked = !!link.featured;
  $('#deleteLinkBtn').style.display = id ? 'inline-flex' : 'none';
  $('#linkModal').classList.remove('hidden');
}

function closeLinkModal() {
  $('#linkModal')?.classList.add('hidden');
  activeLinkId = null;
}

function saveLink(event) {
  event.preventDefault();
  if (!isOwner) return showToast('Solo el dueño puede editar');

  const link = {
    id: activeLinkId || `link-${Date.now()}`,
    icon: $('#linkIcon').value.trim() || '🔗',
    title: $('#linkTitle').value.trim() || 'Nuevo enlace',
    description: $('#linkDescription').value.trim(),
    url: normalizeUrl($('#linkUrl').value.trim()),
    featured: $('#linkFeatured').checked,
  };

  if (activeLinkId) APP_STATE.links = APP_STATE.links.map(item => item.id === activeLinkId ? link : item);
  else APP_STATE.links.push(link);

  closeLinkModal();
  renderLinks();
}

function deleteLink() {
  if (!isOwner || !activeLinkId) return;
  APP_STATE.links = APP_STATE.links.filter(link => link.id !== activeLinkId);
  closeLinkModal();
  renderLinks();
}

/* -------------------------- Customize -------------------------- */

function openCustomizeModal() {
  if (!isOwner) return showToast('Solo el dueño puede personalizar');

  const style = APP_STATE.style;
  const music = APP_STATE.music;
  const profile = APP_STATE.profile;
  const extras = APP_STATE.extras;

  $('#publicHandle').value = APP_STATE.handle || '';
  $('#profileStatus').value = profile.status || '';
  $('#profileBadges').value = parseBadges(profile.badges).join(', ');
  $('#templateSelect').value = style.template;
  $('#layoutStyle').value = style.layoutStyle;
  $('#buttonStyle').value = style.buttonStyle;
  $('#animationStyle').value = style.animationStyle;
  $('#backgroundType').value = style.backgroundType;
  $('#backgroundColorA').value = style.backgroundColorA;
  $('#backgroundColorB').value = style.backgroundColorB;
  $('#backgroundImage').value = style.backgroundImage;
  $('#accentColor').value = style.accentColor;
  $('#cardOpacity').value = style.cardOpacity;
  $('#cardRadius').value = style.cardRadius;
  $('#musicEnabled').checked = music.enabled;
  $('#musicTitle').value = music.title;
  $('#musicUrl').value = music.url;
  $('#showExtras').checked = extras.show;
  $('#extraTitle').value = extras.title;
  $('#extraText').value = extras.text;
  $('#contactEmail').value = extras.contactEmail;
  $('#customizeModal').classList.remove('hidden');
}

function closeCustomizeModal() {
  $('#customizeModal')?.classList.add('hidden');
}

function readCustomizeForm() {
  APP_STATE.profile.status = $('#profileStatus').value.trim();
  APP_STATE.profile.badges = parseBadges($('#profileBadges').value);
  APP_STATE.style = {
    template: $('#templateSelect').value,
    layoutStyle: $('#layoutStyle').value,
    buttonStyle: $('#buttonStyle').value,
    animationStyle: $('#animationStyle').value,
    backgroundType: $('#backgroundType').value,
    backgroundColorA: $('#backgroundColorA').value,
    backgroundColorB: $('#backgroundColorB').value,
    backgroundImage: $('#backgroundImage').value.trim(),
    accentColor: $('#accentColor').value,
    cardOpacity: Number($('#cardOpacity').value),
    cardRadius: Number($('#cardRadius').value),
  };
  APP_STATE.music = { enabled: $('#musicEnabled').checked, title: $('#musicTitle').value.trim(), url: $('#musicUrl').value.trim() };
  APP_STATE.extras = { show: $('#showExtras').checked, title: $('#extraTitle').value.trim() || 'Sobre mí', text: $('#extraText').value.trim(), contactEmail: $('#contactEmail').value.trim() };
}

async function saveCustomize(event) {
  event.preventDefault();
  readCustomizeForm();

  const wantedHandle = $('#publicHandle')?.value.trim();
  if (wantedHandle && normalizeHandle(wantedHandle) !== APP_STATE.handle) {
    const ok = await claimHandle(wantedHandle);
    if (!ok) return;
  }

  closeCustomizeModal();
  renderApp();
}

function resetStyle() {
  APP_STATE.style = clone(DEFAULT_PORTFOLIO.style);
  APP_STATE.music = clone(DEFAULT_PORTFOLIO.music);
  APP_STATE.extras = clone(DEFAULT_PORTFOLIO.extras);
  closeCustomizeModal();
  renderApp();
}

/* -------------------------- Auth -------------------------- */

function openAuthModal() {
  $('#authModal')?.classList.remove('hidden');
  $('#logoutBtn')?.classList.toggle('hidden', !currentUser);
  $('#authForm')?.classList.toggle('hidden', !!currentUser);
}

function closeAuthModal() {
  $('#authModal')?.classList.add('hidden');
}

async function login(event) {
  event.preventDefault();
  try {
    await window.signIn($('#authEmail').value, $('#authPassword').value);
    closeAuthModal();
    showToast('Entraste');
  } catch (error) {
    showToast(error.message || 'No se pudo iniciar sesión');
  }
}

async function register() {
  try {
    await window.signUp($('#authEmail').value, $('#authPassword').value);
    closeAuthModal();
    showToast('Cuenta creada');
  } catch (error) {
    showToast(error.message || 'No se pudo registrar');
  }
}

async function logout() {
  try {
    await window.signOutUser();
    closeAuthModal();
    showToast('Sesión cerrada');
  } catch {
    showToast('No se pudo cerrar sesión');
  }
}

async function sharePage() {
  const url = publicPageUrl();
  try {
    await navigator.clipboard.writeText(url);
    showToast('Link copiado');
  } catch {
    prompt('Copiá tu link:', url);
  }
}

/* -------------------------- Events / Init -------------------------- */

function attachEvents() {
  ensureLobbyExists();

  $('#loginBtn')?.addEventListener('click', openAuthModal);
  $('#closeAuthModalBtn')?.addEventListener('click', closeAuthModal);
  $('#authForm')?.addEventListener('submit', login);
  $('#registerBtn')?.addEventListener('click', register);
  $('#logoutBtn')?.addEventListener('click', logout);
  $('#lobbyLoginBtn')?.addEventListener('click', openAuthModal);

  $('#lobbyMyPageBtn')?.addEventListener('click', async () => {
    if (!currentUser) return openAuthModal();
    try {
      await createPortfolioIfMissing(currentUser.uid);
      location.href = `?user=${encodeURIComponent(currentUser.uid)}`;
    } catch {
      showToast('No pude abrir tu página');
    }
  });

  $('#lobbyGoBtn')?.addEventListener('click', () => {
    const value = $('#lobbyUserInput')?.value.trim();
    if (!value) return showToast('Escribí un nombre público o UID');

    const cleanHandle = normalizeHandle(value);
    if (cleanHandle && cleanHandle === value.toLowerCase() && value.length < 40) {
      location.href = `?u=${encodeURIComponent(cleanHandle)}`;
      return;
    }

    location.href = `?user=${encodeURIComponent(value)}`;
  });

  $('#editToggleBtn')?.addEventListener('click', () => {
    if (!isOwner) return showToast('Solo el dueño puede editar');
    isEditing = !isEditing;
    renderApp();
  });

  $('#themeToggleBtn')?.addEventListener('click', toggleTheme);
  $('#sharePageBtn')?.addEventListener('click', sharePage);
  $('#customizeBtn')?.addEventListener('click', openCustomizeModal);
  $('#blocksBtn')?.addEventListener('click', openBlocksModal);
  $('#saveChangesBtn')?.addEventListener('click', savePortfolio);
  $('#exitEditBtn')?.addEventListener('click', () => { isEditing = false; renderApp(); });

  $('#closeCustomizeModalBtn')?.addEventListener('click', closeCustomizeModal);
  $('#customizeForm')?.addEventListener('submit', saveCustomize);
  $('#resetStyleBtn')?.addEventListener('click', resetStyle);

  $('#closeBlocksModalBtn')?.addEventListener('click', closeBlocksModal);
  $('#addBlockBtn')?.addEventListener('click', addBlock);
  $('#closeBlockModalBtn')?.addEventListener('click', closeBlockModal);
  $('#blockForm')?.addEventListener('submit', saveBlock);
  $('#deleteBlockBtn')?.addEventListener('click', deleteBlock);

  $('#templateSelect')?.addEventListener('change', event => {
    if (!isOwner) return;
    applyTemplatePreset(event.target.value);
    openCustomizeModal();
  });

  [
    '#backgroundType', '#backgroundColorA', '#backgroundColorB', '#backgroundImage',
    '#accentColor', '#cardOpacity', '#cardRadius', '#layoutStyle', '#buttonStyle',
    '#animationStyle', '#musicEnabled', '#musicTitle', '#musicUrl', '#profileStatus',
    '#profileBadges', '#showExtras', '#extraTitle', '#extraText', '#contactEmail',
  ].forEach(selector => {
    $(selector)?.addEventListener('input', () => {
      if (!isOwner) return;
      readCustomizeForm();
      applyStyle();
      renderMusic();
      renderExtras();
    });
  });

  $('#publicHandle')?.addEventListener('input', event => {
    event.target.value = normalizeHandle(event.target.value);
  });

  $('#closeModalBtn')?.addEventListener('click', closeLinkModal);
  $('#linkForm')?.addEventListener('submit', saveLink);
  $('#deleteLinkBtn')?.addEventListener('click', deleteLink);

  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    closeAuthModal();
    closeCustomizeModal();
    closeBlocksModal();
    closeBlockModal();
    closeLinkModal();
  });

  window.addEventListener('click', event => {
    if (event.target === $('#authModal')) closeAuthModal();
    if (event.target === $('#customizeModal')) closeCustomizeModal();
    if (event.target === $('#blocksModal')) closeBlocksModal();
    if (event.target === $('#blockModal')) closeBlockModal();
    if (event.target === $('#linkModal')) closeLinkModal();
  });
}

async function init() {
  loadTheme();
  attachEvents();

  if (!window.onAuthStateChanged) {
    showLobby('Firebase Auth no está cargado.');
    return;
  }

  window.onAuthStateChanged(async user => {
    currentUser = user;
    const urlUid = await getViewedPortfolioUid();

    if (urlUid) {
      viewedUid = urlUid;
      if (user && user.uid === urlUid) {
        try {
          await createPortfolioIfMissing(user.uid);
        } catch {}
      }
      listenPortfolio(urlUid);
      return;
    }

    viewedUid = null;
    isOwner = false;
    isEditing = false;
    APP_STATE = clone(DEFAULT_PORTFOLIO);
    showLobby();
  });
}

window.addEventListener('DOMContentLoaded', init);
