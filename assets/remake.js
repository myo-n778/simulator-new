(() => {
  const THEME_KEY = 'physics-remake-theme';
  const ZOOM_KEY = 'physics-remake-page-zoom';
  const ZOOM_VALUES = ['auto', 50, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200];
  function preference(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function remember(key,value) {
    try { localStorage.setItem(key,value); } catch { /* Session-only display settings. */ }
  }
  const state = {
    theme: preference(THEME_KEY) || 'light',
    zoom: preference(ZOOM_KEY) || 'auto',
    pan: false
  };

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else {
      fn();
    }
  }

  function clampZoom(value) {
    if (value === 'auto') return 'auto';
    const next = Number(value);
    if (!Number.isFinite(next)) return 100;
    return Math.min(200, Math.max(50, next));
  }

  function applyTheme() {
    document.body.classList.toggle('remake-dark', state.theme === 'dark');
    document.querySelectorAll('[data-remake-theme]').forEach((button) => {
      const active = button.dataset.remakeTheme === state.theme;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    document.querySelectorAll('[data-theme]').forEach((button) => {
      if (button.dataset.theme === state.theme && !button.classList.contains('is-active')) {
        button.click();
      }
    });
  }

  function setTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    remember(THEME_KEY, state.theme);
    applyTheme();
  }

  function applyZoom(zoom) {
    state.zoom = clampZoom(zoom);
    remember(ZOOM_KEY, String(state.zoom));
    document.querySelectorAll('[data-remake-zoom-select]').forEach((select) => {
      select.value = String(state.zoom);
    });
    applyPageZoom(state.zoom);
  }

  function currentNumericZoom() {
    const zoom = state.zoom === 'auto' ? Number(document.body.dataset.remakeComputedZoom || 100) : Number(state.zoom);
    return Number.isFinite(zoom) ? zoom : 100;
  }

  function applyPageZoom(zoom) {
    const normalized = clampZoom(zoom);
    if (normalized === 'auto') {
      window.requestAnimationFrame(() => computeAutoPageZoom());
      return;
    }

    const scale = normalized / 100;
    document.body.style.zoom = String(scale);
    document.body.dataset.remakeComputedZoom = String(normalized);
  }

  function computeAutoPageZoom() {
    document.body.style.zoom = '1';
    const doc = document.documentElement;
    const viewportWidth = doc.clientWidth || window.innerWidth;
    const scrollWidth = Math.max(doc.scrollWidth, document.body.scrollWidth);
    const widthFit = scrollWidth > viewportWidth ? ((viewportWidth - 8) / scrollWidth) * 100 : 100;
    const raw = widthFit;
    const computed = Math.floor(Math.min(100, Math.max(50, raw)));
    document.body.style.zoom = String(computed / 100);
    document.body.dataset.remakeComputedZoom = String(computed);
  }

  function resetView() {
    applyZoom('auto');
    window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
  }

  function setPan(enabled) {
    state.pan = Boolean(enabled);
    document.querySelectorAll('[data-remake-pan]').forEach((button) => {
      button.dataset.active = String(state.pan);
      button.setAttribute('aria-pressed', String(state.pan));
    });
    document.body.classList.toggle('remake-page-panning', state.pan);
  }

  function makeButton(text, attrs = {}) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'remake-tool-button';
    button.textContent = text;
    Object.entries(attrs).forEach(([key, value]) => button.setAttribute(key, value));
    return button;
  }

  function makeZoomSelect() {
    const select = document.createElement('select');
    select.className = 'remake-tool-select';
    select.setAttribute('aria-label', 'ズーム');
    select.dataset.remakeZoomSelect = 'true';
    ZOOM_VALUES.forEach((value) => {
      const option = document.createElement('option');
      option.value = String(value);
      option.textContent = value === 'auto' ? '自動' : `${value}%`;
      select.appendChild(option);
    });
    select.value = String(state.zoom);
    select.addEventListener('change', () => applyZoom(select.value));
    return select;
  }

  function showHelp() {
    const modal = document.querySelector('.remake-modal') || createModal();
    modal.showModal();
  }

  function createModal() {
    const modal = document.createElement('dialog');
    modal.setAttribute("aria-label","リメイク版の使い方");
    modal.className = 'remake-modal';
    modal.innerHTML = `
      <div class="remake-modal-card">
        <h2>リメイク版の使い方</h2>
        <p>再生、停止、リセット、モード切替、スライダー操作で物理量の変化を確認できます。</p>
        <p>ズームはページ全体の表示倍率を変えます。自動ではブラウザ幅に収まる倍率を計算します。</p>
        <p>パンを有効にすると、画面内をドラッグして横方向や縦方向へ見渡せます。</p>
        <div class="remake-modal-actions"><button type="button" class="remake-tool-button" data-remake-close>閉じる</button></div>
      </div>`;
    modal.addEventListener('click', (event) => {
      if (event.target === modal || event.target.closest('[data-remake-close]')) {
        modal.close();
      }
    });
    document.body.appendChild(modal);
    return modal;
  }

  function installGlobalTools() {
    if (document.querySelector('.remake-global-tools')) return;

    const tools = document.createElement('div');
    tools.className = 'remake-global-tools';

    const help = makeButton('使い方');
    help.addEventListener('click', showHelp);

    const worksheet = makeButton('ワークシート');
    worksheet.addEventListener('click', () => window.print());

    const light = makeButton('ライト', { 'data-remake-theme': 'light', 'aria-pressed': 'false' });
    const dark = makeButton('ダーク', { 'data-remake-theme': 'dark', 'aria-pressed': 'false' });
    light.addEventListener('click', () => setTheme('light'));
    dark.addEventListener('click', () => setTheme('dark'));

    const pan = makeButton('パン', { 'data-remake-pan': 'true', 'aria-pressed': 'false' });
    pan.addEventListener('click', () => setPan(!state.pan));

    const reset = makeButton('表示リセット');
    reset.addEventListener('click', resetView);

    const smaller = makeButton('−', { 'aria-label': '画面を縮小' });
    const larger = makeButton('＋', { 'aria-label': '画面を拡大' });
    function stepZoom(direction) {
      const value = currentNumericZoom();
      const sizes = ZOOM_VALUES.slice(1);
      const next = direction > 0 ? sizes.find(x => x > value) : sizes.reverse().find(x => x < value);
      if (next) applyZoom(next);
    }
    smaller.onclick = () => stepZoom(-1);
    larger.onclick = () => stepZoom(1);
    tools.append(smaller, makeZoomSelect(), larger, pan, reset, light, dark, worksheet, help);

    const shellInner = document.querySelector('.sim-shell-inner');
    const header = document.querySelector('.sim-shell-header');
    if (shellInner) {
      const settings = document.createElement('details');
      settings.className = 'lesson-settings';
      const summary = document.createElement('summary');
      summary.textContent = '表示設定';
      summary.setAttribute('aria-label','表示設定・印刷・使い方');
      settings.append(summary,tools);
      shellInner.append(settings);
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && settings.open) {
          settings.open = false;
          summary.focus();
        }
      });
    } else if (header) {
      header.appendChild(tools);
    } else {
      document.body.insertBefore(tools, document.body.firstChild);
    }
  }

  function enablePageDrag() {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let scrollLeft = 0;
    let scrollTop = 0;

    document.addEventListener('pointerdown', (event) => {
      if (!state.pan || event.button !== 0) return;
      if (event.target.closest('button,select,input,textarea,a,summary,.sim-shell-header')) return;
      dragging = true;
      startX = event.clientX;
      startY = event.clientY;
      scrollLeft = window.scrollX;
      scrollTop = window.scrollY;
      document.body.classList.add('remake-page-dragging');
      event.preventDefault();
      event.stopPropagation();
      document.body.setPointerCapture(event.pointerId);
    }, true);

    document.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      window.scrollTo(scrollLeft - (event.clientX - startX), scrollTop - (event.clientY - startY));
    });

    document.addEventListener('pointerup', () => {
      dragging = false;
      document.body.classList.remove('remake-page-dragging');
    });

    document.addEventListener('pointercancel', () => {
      dragging = false;
      document.body.classList.remove('remake-page-dragging');
    });
  }

  function installAutoFit() {
    window.addEventListener('resize', () => {
      if (state.zoom === 'auto') computeAutoPageZoom();
    });
    window.setTimeout(() => {
      if (state.zoom === 'auto') computeAutoPageZoom();
    }, 1200);
  }

  function installFooter() {
    if (document.querySelector('.remake-status-footer')) return;
    const footer = document.createElement('div');
    footer.className = 'remake-status-footer';
    footer.innerHTML = '<span>リメイク版</span><span>「表示設定」で拡大・縮小、配色変更、印刷ができます。</span>';
    document.body.appendChild(footer);
  }

  ready(() => {
    document.body.classList.add('remake-ui');
    installGlobalTools();
    enablePageDrag();
    applyZoom(state.zoom);
    installAutoFit();
    installFooter();
    applyTheme();
  });
})();
