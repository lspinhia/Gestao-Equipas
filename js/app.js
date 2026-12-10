(function (global) {
  'use strict';

  var App = global.App = global.App || {};

  var currentRoute = 'calendarios';

  var ROUTE_META = {
    calendarios: { title: 'Calendários', subtitle: 'Anual, Mensal, Semanal, Diário e Lista de Ausências' },
    aprovacoes: { title: 'Aprovações & Pedidos', subtitle: 'Gestão de pedidos pendentes e impacto na cobertura' },
    analises: { title: 'Análises', subtitle: 'Indicadores por Período, Sector, Categoria e Pessoa' },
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

  function toast(message, type) {
    var container = document.getElementById('toast-container');
    if (!container) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3800);
  }

  App.UI = { toast: toast };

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
      approvalsLabel.textContent = user.role === 'membro' ? 'Os Meus Pedidos' : 'Aprovações';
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
      btnNewLabel.textContent = user.role === 'membro' ? 'Pedir Ausência' : 'Nova Ausência';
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

    updateChrome();

    var viewModule = App.Views.Calendars;
    if (currentRoute === 'aprovacoes') viewModule = App.Views.Approvals;
    else if (currentRoute === 'analises') viewModule = App.Views.Analytics;
    else if (currentRoute === 'equipa') viewModule = App.Views.Team;
    else if (currentRoute === 'definicoes') viewModule = App.Views.Settings;
    else if (currentRoute === 'acerca') viewModule = App.Views.About;

    main.innerHTML = viewModule.render();
    viewModule.bind(main, renderMain);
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
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    bindGlobalEvents();
    initPWA();
    App.Store.subscribe(renderMain);
    App.Store.init();
  });
})(window);
