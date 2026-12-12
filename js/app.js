(function (global) {
  'use strict';

  var App = global.App = global.App || {};

  var currentRoute = 'calendarios';

  var ROUTE_META = {
    calendarios: { title: 'Calendários', subtitle: 'Anual, Mensal, Mensal (Resumo), Semanal, Diário e Lista de Ausências' },
    aprovacoes: { title: 'Aprovações & Pedidos', subtitle: 'Gestão de pedidos pendentes e impacto na cobertura' },
    analises: { title: 'Análises', subtitle: 'Indicadores por Período, Sector, Categoria e Pessoa' },
    internos: { title: 'Internos', subtitle: 'Gestão de internos (IFE/IFG), orientadores, estágios e mapa temporal' },
    equipa: { title: 'Equipa', subtitle: 'Membros, sectores, categorias e plafonds de férias' },
    definicoes: { title: 'Definições & Cloud', subtitle: 'Cobertura mínima, feriados PT e partilha multi-utilizador' },
    acerca: { title: 'Acerca / About', subtitle: 'Informação da aplicação, funcionalidades, segurança e créditos' }
  };

  function applyTheme(theme) {
    var isDark = theme === 'dark';
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      global.localStorage.setItem(App.CONFIG.THEME_KEY, isDark ? 'dark' : 'light');
    } catch (e) {}

    var btn = document.getElementById('btn-theme-toggle');
    if (btn) {
      btn.title = isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro';
      btn.setAttribute('aria-label', btn.title);
      btn.innerHTML = isDark
        ? '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>'
        : '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
    }
  }

  function initTheme() {
    var saved = 'light';
    try {
      saved = global.localStorage.getItem(App.CONFIG.THEME_KEY) || 'light';
    } catch (e) {}
    applyTheme(saved);
  }

  function toggleTheme() {
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    applyTheme(isDark ? 'light' : 'dark');
  }

  function applyPalette(paletteId) {
    var list = (App.CONFIG && App.CONFIG.COLOR_THEMES) || [];
    var valid = list.some(function (t) { return t.id === paletteId; });
    var chosen = valid ? paletteId : 'teal';
    if (chosen === 'teal') {
      document.documentElement.removeAttribute('data-palette');
    } else {
      document.documentElement.setAttribute('data-palette', chosen);
    }
    try {
      global.localStorage.setItem(App.CONFIG.PALETTE_KEY, chosen);
    } catch (e) {}
    return chosen;
  }

  function getPalette() {
    return document.documentElement.getAttribute('data-palette') || 'teal';
  }

  function initPalette() {
    var saved = 'teal';
    try {
      saved = global.localStorage.getItem(App.CONFIG.PALETTE_KEY) || 'teal';
    } catch (e) {}
    applyPalette(saved);
  }

  function applyFont(fontId) {
    var list = (App.CONFIG && App.CONFIG.FONT_THEMES) || [];
    var valid = list.some(function (f) { return f.id === fontId; });
    var chosen = valid ? fontId : 'system';
    if (chosen === 'system') {
      document.documentElement.removeAttribute('data-font');
    } else {
      document.documentElement.setAttribute('data-font', chosen);
    }
    try {
      global.localStorage.setItem(App.CONFIG.FONT_KEY, chosen);
    } catch (e) {}
    return chosen;
  }

  function getFont() {
    return document.documentElement.getAttribute('data-font') || 'system';
  }

  function initFont() {
    var saved = 'system';
    try {
      saved = global.localStorage.getItem(App.CONFIG.FONT_KEY) || 'system';
    } catch (e) {}
    applyFont(saved);
  }

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function toast(message, type, durationMs) {
    var container = document.getElementById('toast-container');
    if (!container) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, durationMs || 3800);
  }

  function enhanceDateInputs(root) {
    var scope = root || document;
    var inputs = scope.querySelectorAll('input[type="date"]:not([data-pt-enhanced])');
    inputs.forEach(function (nativeInput) {
      nativeInput.setAttribute('data-pt-enhanced', '1');
      var wrap = document.createElement('span');
      wrap.className = 'pt-date-wrap';

      var textInput = document.createElement('input');
      textInput.type = 'text';
      textInput.className = (nativeInput.className || 'input') + ' pt-date-text';
      textInput.setAttribute('inputmode', 'numeric');
      textInput.setAttribute('maxlength', '10');
      textInput.setAttribute('placeholder', 'dd/mm/aaaa');
      textInput.setAttribute('autocomplete', 'off');
      textInput.value = nativeInput.value ? App.Dates.formatDatePT(nativeInput.value) : '';
      textInput.disabled = nativeInput.disabled;
      if (nativeInput.getAttribute('aria-label')) {
        textInput.setAttribute('aria-label', nativeInput.getAttribute('aria-label'));
      }

      var pickerBtn = document.createElement('button');
      pickerBtn.type = 'button';
      pickerBtn.className = 'pt-date-btn';
      pickerBtn.tabIndex = -1;
      pickerBtn.title = 'Escolher data no calendário';
      pickerBtn.setAttribute('aria-label', 'Escolher data no calendário');
      pickerBtn.disabled = nativeInput.disabled;
      pickerBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';

      nativeInput.parentNode.insertBefore(wrap, nativeInput);
      nativeInput.classList.add('pt-date-native');
      nativeInput.tabIndex = -1;
      wrap.appendChild(textInput);
      wrap.appendChild(pickerBtn);
      wrap.appendChild(nativeInput);

      var syncing = false;
      function commitText(isBlur) {
        if (syncing) return;
        var raw = textInput.value.trim();
        if (!raw) {
          if (nativeInput.value !== '') {
            syncing = true;
            nativeInput.value = '';
            nativeInput.dispatchEvent(new Event('change', { bubbles: true }));
            syncing = false;
          }
          return;
        }
        var iso = App.Dates.parseDatePT(raw);
        if (iso) {
          var prev = nativeInput.value;
          syncing = true;
          nativeInput.value = iso;
          if (isBlur) textInput.value = App.Dates.formatDatePT(iso);
          if (prev !== iso) {
            nativeInput.dispatchEvent(new Event('change', { bubbles: true }));
          }
          syncing = false;
        } else if (isBlur) {
          textInput.value = nativeInput.value ? App.Dates.formatDatePT(nativeInput.value) : '';
        }
      }

      textInput.addEventListener('input', function () {
        var digits = textInput.value.replace(/\D/g, '').slice(0, 8);
        var formatted = digits;
        if (digits.length > 4) {
          formatted = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
        } else if (digits.length > 2) {
          formatted = digits.slice(0, 2) + '/' + digits.slice(2);
        }
        if (textInput.value !== formatted) {
          textInput.value = formatted;
        }
        if (digits.length === 8) {
          commitText(false);
        }
      });

      textInput.addEventListener('blur', function () {
        commitText(true);
      });

      textInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          commitText(true);
        }
      });

      nativeInput.addEventListener('change', function () {
        if (syncing) return;
        textInput.value = nativeInput.value ? App.Dates.formatDatePT(nativeInput.value) : '';
      });

      nativeInput.addEventListener('focus', function () {
        textInput.focus();
      });

      pickerBtn.addEventListener('click', function () {
        if (nativeInput.disabled) return;
        if (typeof nativeInput.showPicker === 'function') {
          try {
            nativeInput.showPicker();
            return;
          } catch (err) {}
        }
        nativeInput.focus();
        nativeInput.click();
      });
    });
  }

  function parseSemver(ver) {
    var clean = String(ver || '').trim().replace(/^v/i, '').split('-')[0];
    var parts = clean.split('.').map(function (p) {
      var n = parseInt(p, 10);
      return isFinite(n) && n >= 0 ? n : 0;
    });
    return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
  }

  function compareSemver(a, b) {
    var pa = parseSemver(a);
    var pb = parseSemver(b);
    for (var i = 0; i < 3; i++) {
      if (pa[i] > pb[i]) return 1;
      if (pa[i] < pb[i]) return -1;
    }
    return 0;
  }

  function showUpdateBanner(newVersion, releaseUrl) {
    if (!newVersion) return;
    var main = document.getElementById('main-content');
    var parent = main ? main.parentNode : null;
    if (!parent) return;

    var existing = document.getElementById('app-update-banner');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    var banner = document.createElement('div');
    banner.id = 'app-update-banner';
    banner.className = 'update-banner no-print';
    banner.setAttribute('role', 'status');

    var repo = (App.CONFIG && App.CONFIG.GITHUB_REPO) || 'lspinhia/Gestao-Equipas';
    var cleanVer = String(newVersion).trim().replace(/^v/i, '');
    var safeVer = App.escapeHtml(cleanVer);
    var currVer = App.escapeHtml((App.CONFIG && App.CONFIG.APP_VERSION) || '');
    var installerUrl = App.escapeHtml('https://github.com/' + repo + '/releases/download/v' + cleanVer + '/Gestao-de-Pessoas-Setup-' + cleanVer + '.exe');
    var portableUrl = App.escapeHtml('https://github.com/' + repo + '/releases/latest/download/Gestao-de-Pessoas-Portable.exe');
    var safeReleaseUrl = releaseUrl && /^https?:\/\//i.test(releaseUrl)
      ? App.escapeHtml(releaseUrl)
      : App.escapeHtml('https://github.com/' + repo + '/releases/latest');

    banner.innerHTML = (
      '<div class="update-banner-text">' +
      '  <strong>Nova versão v' + safeVer + ' disponível</strong>' +
      (currVer ? ' <span>(versão atual: v' + currVer + ')</span>' : '') +
      '</div>' +
      '<div class="update-banner-actions">' +
      '  <a class="btn btn-primary btn-xs" id="update-banner-installer" href="' + installerUrl + '" target="_blank" rel="noopener noreferrer">Descarregar Instalador (v' + safeVer + ')</a>' +
      '  <a class="btn btn-secondary btn-xs" id="update-banner-portable" href="' + portableUrl + '" target="_blank" rel="noopener noreferrer">Descarregar Portátil</a>' +
      '  <a class="btn btn-ghost btn-xs" id="update-banner-release" href="' + safeReleaseUrl + '" target="_blank" rel="noopener noreferrer">Ver Release</a>' +
      '  <button type="button" class="btn btn-ghost btn-xs" id="btn-dismiss-update-banner" aria-label="Dispensar aviso">✕</button>' +
      '</div>'
    );

    parent.insertBefore(banner, main);
    var dismissBtn = document.getElementById('btn-dismiss-update-banner');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', function () {
        if (banner.parentNode) banner.parentNode.removeChild(banner);
      });
    }
  }

  async function fetchWithTimeout(url, opts, timeoutMs) {
    if (typeof global.fetch !== 'function') {
      throw new Error('fetch indisponível');
    }
    var controller = typeof global.AbortController === 'function' ? new global.AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs || 6000) : null;
    try {
      var fetchOpts = Object.assign({}, opts || {});
      if (controller) fetchOpts.signal = controller.signal;
      return await global.fetch(url, fetchOpts);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function checkForUpdates() {
    var localVersion = (App.CONFIG && App.CONFIG.APP_VERSION) || '1.0.0';
    var repo = (App.CONFIG && App.CONFIG.GITHUB_REPO) || 'lspinhia/Gestao-Equipas';

    if (global.navigator && 'serviceWorker' in global.navigator && global.navigator.serviceWorker.getRegistration) {
      global.navigator.serviceWorker.getRegistration().then(function (reg) {
        if (reg && typeof reg.update === 'function') reg.update().catch(function () {});
      }).catch(function () {});
    }

    var remoteVersion = null;
    var releaseUrl = 'https://github.com/' + repo + '/releases/latest';

    try {
      var res = await fetchWithTimeout('https://api.github.com/repos/' + repo + '/releases/latest', {
        headers: { 'Accept': 'application/vnd.github+json' }
      }, 6000);
      if (res && res.ok) {
        var json = await res.json();
        if (json && json.tag_name) {
          remoteVersion = String(json.tag_name).trim().replace(/^v/i, '');
          if (json.html_url) releaseUrl = json.html_url;
        }
      }
    } catch (err) {}

    if (!remoteVersion) {
      try {
        var cfgRes = await fetchWithTimeout('https://lspinhia.github.io/Gestao-Equipas/js/config.js?t=' + Date.now(), {
          cache: 'no-store'
        }, 6000);
        if (cfgRes && cfgRes.ok) {
          var txt = await cfgRes.text();
          var m = txt.match(/APP_VERSION\s*:\s*['"]([^'"]+)['"]/);
          if (m && m[1]) {
            remoteVersion = m[1].trim();
          }
        }
      } catch (err2) {}
    }

    if (!remoteVersion) {
      return { status: 'error', localVersion: localVersion, remoteVersion: null, releaseUrl: releaseUrl };
    }

    if (compareSemver(remoteVersion, localVersion) > 0) {
      showUpdateBanner(remoteVersion, releaseUrl);
      return { status: 'update', localVersion: localVersion, remoteVersion: remoteVersion, releaseUrl: releaseUrl };
    }

    return { status: 'up_to_date', localVersion: localVersion, remoteVersion: remoteVersion, releaseUrl: releaseUrl };
  }

  App.UI = {
    toast: toast,
    getTheme: getTheme,
    setTheme: applyTheme,
    getPalette: getPalette,
    setPalette: applyPalette,
    getFont: getFont,
    setFont: applyFont,
    enhanceDateInputs: enhanceDateInputs,
    compareSemver: compareSemver,
    showUpdateBanner: showUpdateBanner,
    checkForUpdates: checkForUpdates
  };

  function updateChrome() {
    var state = App.Store.getState();
    var user = App.Store.getCurrentUser();
    var roleMeta = App.CONFIG.ROLES[user.role] || App.CONFIG.ROLES.consulta;

    // Título
    var meta = ROUTE_META[currentRoute] || ROUTE_META.calendarios;
    document.getElementById('page-title').textContent = meta.title;
    document.getElementById('page-subtitle').textContent = meta.subtitle;

    // Nav ativa e badge de pendentes
    document.querySelectorAll('#sidebar-nav .nav-item').forEach(function (btn) {
      var r = btn.getAttribute('data-route');
      btn.classList.toggle('active', r === currentRoute);
      if (r === 'aprovacoes') {
        btn.classList.toggle('hidden', !App.Store.Permissions.canViewApprovalsTab());
      }
      if (r === 'internos') {
        btn.classList.toggle('hidden', !App.Store.Permissions.canViewInternsTab());
      }
    });

    var pendingCount = state.absences.filter(function (a) {
      return App.Store.Permissions.canApproveAbsence(a);
    }).length;
    var badge = document.getElementById('nav-pending-badge');
    if (pendingCount > 0) {
      badge.textContent = String(pendingCount);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }

    var approvalsLabel = document.getElementById('nav-approvals-label');
    if (approvalsLabel) {
      approvalsLabel.textContent = App.isMemberRole(user.role) ? 'Os Meus Pedidos' : 'Aprovações';
    }

    // Pill do utilizador atual
    var displayName = App.formatMemberName(user);
    var roleCls = roleMeta.badgeClass || 'badge-role';
    var initials = (user.name || 'U').split(' ').filter(Boolean).slice(0, 2).map(function (p) { return p[0]; }).join('').toUpperCase();
    document.getElementById('current-user-pill').innerHTML = (
      '<span class="user-avatar">' + App.escapeHtml(initials) + '</span>' +
      '<span><strong>' + App.escapeHtml(displayName) + '</strong></span>' +
      '<span class="badge ' + App.escapeHtml(roleCls) + '">' + App.escapeHtml(roleMeta.label) + '</span>'
    );

    // Botão Nova Ausência
    var btnNew = document.getElementById('btn-new-absence');
    var btnNewLabel = document.getElementById('btn-new-absence-label');
    if (App.Store.Permissions.canCreateAbsence()) {
      btnNew.classList.remove('hidden');
      btnNewLabel.textContent = App.isMemberRole(user.role) ? 'Pedir Ausência' : 'Nova Ausência';
    } else {
      btnNew.classList.add('hidden');
    }

    // Indicador Local vs Cloud
    var modeCard = document.getElementById('mode-status-card');
    var modeTitle = document.getElementById('mode-title');
    var modeSub = document.getElementById('mode-subtitle');
    var cloudAuthBtn = document.getElementById('btn-cloud-auth');
    var demoBox = document.getElementById('demo-role-box');

    if (state.mode === 'cloud') {
      modeCard.classList.add('cloud');
      modeTitle.textContent = 'Cloud Sincronizada';
      modeSub.textContent = state.cloudUser ? state.cloudUser.email : 'Supabase ativo';
      cloudAuthBtn.classList.add('hidden');
      if (demoBox) demoBox.classList.add('hidden');
    } else {
      modeCard.classList.remove('cloud');
      modeTitle.textContent = 'Modo Local';
      modeSub.textContent = 'Guardado neste dispositivo';
      if (demoBox) demoBox.classList.add('hidden');
      if (App.Cloud.isConfigured()) {
        cloudAuthBtn.classList.remove('hidden');
      } else {
        cloudAuthBtn.classList.add('hidden');
      }

      var sel = document.getElementById('demo-user-select');
      if (sel) {
        var active = App.Store.getActiveMembers();
        sel.innerHTML = active.map(function (m) {
          var rLbl = (App.CONFIG.ROLES[m.role] && App.CONFIG.ROLES[m.role].label) || m.role;
          return '<option value="' + App.escapeHtml(m.id) + '"' + (m.id === user.id ? ' selected' : '') + '>' + App.escapeHtml(App.formatMemberName(m)) + ' — ' + App.escapeHtml(rLbl) + ' (' + App.escapeHtml(m.sector) + ')</option>';
        }).join('');
      }
      var demoDesc = document.getElementById('demo-role-desc');
      if (demoDesc) demoDesc.textContent = roleMeta.description;
    }
  }

  function renderMain() {
    var main = document.getElementById('main-content');
    if (!main) return;

    if (currentRoute === 'aprovacoes' && !App.Store.Permissions.canViewApprovalsTab()) {
      currentRoute = 'calendarios';
    }
    if (currentRoute === 'internos' && !App.Store.Permissions.canViewInternsTab()) {
      currentRoute = 'calendarios';
    }

    updateChrome();

    var viewModule = App.Views.Calendars;
    if (currentRoute === 'aprovacoes') viewModule = App.Views.Approvals;
    else if (currentRoute === 'analises') viewModule = App.Views.Analytics;
    else if (currentRoute === 'internos') viewModule = App.Views.Interns;
    else if (currentRoute === 'equipa') viewModule = App.Views.Team;
    else if (currentRoute === 'definicoes') viewModule = App.Views.Settings;
    else if (currentRoute === 'acerca') viewModule = App.Views.About;

    main.innerHTML = viewModule.render();
    viewModule.bind(main, renderMain);
    enhanceDateInputs(main);
  }

  App.Router = {
    navigate: function (route) {
      currentRoute = route;
      renderMain();
      closeMobileSidebar();
    },
    refresh: renderMain
  };

  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.add('hidden');
  }

  function bindGlobalEvents() {
    document.querySelectorAll('#sidebar-nav .nav-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        App.Router.navigate(btn.getAttribute('data-route'));
      });
    });

    document.getElementById('btn-new-absence').addEventListener('click', function () {
      App.Modals.openAbsenceModal({});
    });

    document.getElementById('btn-cloud-auth').addEventListener('click', function () {
      App.Modals.openAuthModal();
    });

    document.getElementById('btn-theme-toggle').addEventListener('click', toggleTheme);

    var demoUserSel = document.getElementById('demo-user-select');
    if (demoUserSel) {
      demoUserSel.addEventListener('change', function (e) {
        App.Store.setDemoUser(e.target.value);
      });
    }

    document.getElementById('btn-open-sidebar').addEventListener('click', function () {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('sidebar-backdrop').classList.remove('hidden');
    });

    document.getElementById('btn-toggle-sidebar').addEventListener('click', closeMobileSidebar);
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        App.Modals.closeModal();
      }
    });

    document.addEventListener('click', function (e) {
      var jumpBtn = e.target && e.target.closest ? e.target.closest('[data-jump-member]') : null;
      if (!jumpBtn) return;
      e.stopPropagation();
      var memberId = jumpBtn.getAttribute('data-jump-member');
      if (!memberId) return;
      if (App.Views && App.Views.Calendars && typeof App.Views.Calendars.openMemberList === 'function') {
        App.Views.Calendars.openMemberList(memberId);
        App.Router.navigate('calendarios');
      }
    });
  }

  function initPWA() {
    var installBtn = document.getElementById('btn-install-pwa');
    var deferredPrompt = null;

    global.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      if (installBtn) installBtn.classList.remove('hidden');
    });

    if (installBtn) {
      installBtn.addEventListener('click', async function () {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        try {
          await deferredPrompt.userChoice;
        } catch (err) {}
        deferredPrompt = null;
        installBtn.classList.add('hidden');
      });
    }

    global.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      if (installBtn) installBtn.classList.add('hidden');
    });

    if ('serviceWorker' in navigator && (
      global.location.protocol === 'https:' ||
      global.location.hostname === 'localhost' ||
      global.location.hostname === '127.0.0.1'
    )) {
      var hadController = !!navigator.serviceWorker.controller;
      var swReloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (hadController && !swReloading) {
          swReloading = true;
          global.location.reload();
        }
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
        reg.update().catch(function () {});
      }).catch(function () {});
    }
  }

  function initTooltips() {
    var tipEl = document.getElementById('app-tooltip');
    if (!tipEl) {
      tipEl = document.createElement('div');
      tipEl.id = 'app-tooltip';
      tipEl.className = 'app-tooltip';
      tipEl.setAttribute('role', 'tooltip');
      tipEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(tipEl);
    }

    var activeTarget = null;
    var showTimer = null;

    function hideTip() {
      if (showTimer) {
        clearTimeout(showTimer);
        showTimer = null;
      }
      activeTarget = null;
      tipEl.classList.remove('visible');
      tipEl.setAttribute('aria-hidden', 'true');
    }

    function positionTip(target) {
      var rect = target.getBoundingClientRect();
      tipEl.style.left = '0px';
      tipEl.style.top = '0px';
      var tipRect = tipEl.getBoundingClientRect();
      var margin = 8;

      var left = rect.left + (rect.width / 2) - (tipRect.width / 2);
      if (left < margin) left = margin;
      if (left + tipRect.width > global.innerWidth - margin) {
        left = Math.max(margin, global.innerWidth - tipRect.width - margin);
      }

      var top = rect.top - tipRect.height - 8;
      if (top < margin) {
        top = rect.bottom + 8;
      }
      if (top + tipRect.height > global.innerHeight - margin) {
        top = Math.max(margin, global.innerHeight - tipRect.height - margin);
      }

      tipEl.style.left = Math.round(left) + 'px';
      tipEl.style.top = Math.round(top) + 'px';
    }

    function scheduleTip(target) {
      var text = target.getAttribute('data-tooltip');
      if (!text) return;
      if (showTimer) clearTimeout(showTimer);
      activeTarget = target;
      showTimer = setTimeout(function () {
        if (activeTarget !== target || !document.body.contains(target)) return;
        tipEl.textContent = text;
        tipEl.classList.add('visible');
        tipEl.setAttribute('aria-hidden', 'false');
        positionTip(target);
      }, 140);
    }

    document.addEventListener('mouseover', function (e) {
      var target = e.target && e.target.closest ? e.target.closest('[data-tooltip]') : null;
      if (!target) {
        if (activeTarget) hideTip();
        return;
      }
      if (target !== activeTarget) {
        scheduleTip(target);
      }
    });

    document.addEventListener('mouseout', function (e) {
      if (!activeTarget) return;
      var related = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('[data-tooltip]') : null;
      if (related !== activeTarget) {
        hideTip();
      }
    });

    document.addEventListener('focusin', function (e) {
      var target = e.target && e.target.closest ? e.target.closest('[data-tooltip]') : null;
      if (target) scheduleTip(target);
    });

    document.addEventListener('focusout', hideTip);
    document.addEventListener('mousedown', hideTip);
    document.addEventListener('scroll', hideTip, true);
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initPalette();
    initFont();
    var footerEl = document.getElementById('app-footer-text');
    if (footerEl && App.getCopyrightText) {
      footerEl.textContent = App.getCopyrightText();
    }
    bindGlobalEvents();
    initPWA();
    initTooltips();
    App.Store.subscribe(renderMain);
    App.Store.init();
  });
})(window);
