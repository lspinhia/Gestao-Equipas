(function (global) {
  'use strict';

  var App = global.App = global.App || {};

  App.CONFIG = {
    APP_NAME: 'Gestão de Pessoas',
    DEFAULT_MUNICIPAL_HOLIDAYS: [
      { monthDay: '06-13', name: 'Dia de Santo António (Lisboa)' }
    ],
    STORAGE_KEY: 'planificacao_recursos_v1',
    CLOUD_CFG_KEY: 'planificacao_recursos_supabase_v1',
    THEME_KEY: 'planificacao_recursos_theme_v1',
    DEFAULT_SPECIALTY: 'Medicina Interna',

    TITLES: ['Dr.', 'Dr.ª', 'Prof.', 'Prof.ª', 'Enf.º', 'Enf.ª', 'Aluno(a)', 'Outro(a)'],

    MEDICAL_SPECIALTIES: [
      'Anatomia Patológica',
      'Anestesiologia',
      'Angiologia e Cirurgia Vascular',
      'Cardiologia',
      'Cardiologia Pediátrica',
      'Cirurgia Cardíaca',
      'Cirurgia Cardiotorácica',
      'Cirurgia Geral',
      'Cirurgia Maxilo-Facial',
      'Cirurgia Pediátrica',
      'Cirurgia Plástica, Reconstrutiva e Estética',
      'Cirurgia Torácica',
      'Dermato-Venereologia',
      'Doenças Infecciosas',
      'Endocrinologia e Nutrição',
      'Estomatologia',
      'Farmacologia Clínica',
      'Gastrenterologia',
      'Genética Médica',
      'Ginecologia/Obstetrícia',
      'Hematologia Clínica',
      'Imunoalergologia',
      'Imuno-hemoterapia',
      'Medicina de Urgência e Emergência',
      'Medicina Desportiva e do Movimento',
      'Medicina do Trabalho',
      'Medicina Física e de Reabilitação',
      'Medicina Geral e Familiar',
      'Medicina Intensiva',
      'Medicina Interna',
      'Medicina Legal',
      'Medicina Nuclear',
      'Medicina Tropical',
      'Nefrologia',
      'Neurocirurgia',
      'Neurologia',
      'Neurorradiologia',
      'Oftalmologia',
      'Oncologia Médica',
      'Ortopedia',
      'Otorrinolaringologia',
      'Patologia Clínica',
      'Pediatria',
      'Pneumologia',
      'Psiquiatria',
      'Psiquiatria da Infância e da Adolescência',
      'Radiologia',
      'Radioncologia',
      'Reumatologia',
      'Saúde Pública',
      'Urologia',
      'Não aplicável / Outra'
    ],

    // Para publicar a app já ligada ao Supabase da equipa, preencha url e anonKey abaixo
    // (ou configure diretamente no separador "Definições & Nuvem" na própria app).
    DEFAULT_SUPABASE: {
      url: 'https://nkfketgqbpuzurbdwfqg.supabase.co',
      anonKey: 'sb_publishable_reOV20U-6h_JSO1rpqqsLQ_hFqNWRHR'
    },

    SECTORS: [
      { id: '1-D', label: '1-D', color: '#0284c7', bg: '#e0f2fe' },
      { id: '2-A', label: '2-A', color: '#0f766e', bg: '#ccfbf1' },
      { id: '2-C', label: '2-C', color: '#7c3aed', bg: '#ede9fe' },
      { id: 'Coordenação', label: 'Coordenação', color: '#b45309', bg: '#fef3c7' }
    ],

    CATEGORIES: [
      { id: 'Especialista', label: 'Especialista', short: 'Esp.', color: '#0f766e', bg: '#ccfbf1' },
      { id: 'Interno Formação Específica', label: 'Interno Formação Específica', short: 'IFE', color: '#0284c7', bg: '#e0f2fe' },
      { id: 'Interno Formação Geral', label: 'Interno Formação Geral', short: 'IFG', color: '#7c3aed', bg: '#ede9fe' },
      { id: 'Outro', label: 'Outro', short: 'Outro', color: '#475569', bg: '#f1f5f9' }
    ],

    ABSENCE_REASONS: [
      { id: 'Férias', label: 'Férias', color: '#0284c7', bg: '#e0f2fe', text: '#075985', consumesQuota: true },
      { id: 'Folgas', label: 'Folgas', color: '#16a34a', bg: '#dcfce7', text: '#166534', consumesQuota: false },
      { id: 'Baixa/Atestado', label: 'Baixa/Atestado', color: '#dc2626', bg: '#fee2e2', text: '#991b1b', consumesQuota: false },
      { id: 'Descanso compensatório', label: 'Descanso compensatório', color: '#7c3aed', bg: '#ede9fe', text: '#5b21b6', consumesQuota: false },
      { id: 'Estágio', label: 'Estágio', color: '#d97706', bg: '#fef3c7', text: '#92400e', consumesQuota: false },
      { id: 'Licença', label: 'Licença', color: '#db2777', bg: '#fce7f3', text: '#9d174d', consumesQuota: false },
      { id: 'Outro', label: 'Outro', color: '#475569', bg: '#f1f5f9', text: '#334155', consumesQuota: false }
    ],

    PERIODS: {
      full: { id: 'full', label: 'Dia completo', short: '', factor: 1 },
      morning: { id: 'morning', label: 'Manhã', short: 'M', factor: 0.5 },
      afternoon: { id: 'afternoon', label: 'Tarde', short: 'T', factor: 0.5 }
    },

    STATUSES: {
      aprovada: { id: 'aprovada', label: 'Aprovada' },
      pendente: { id: 'pendente', label: 'Pendente' },
      rejeitada: { id: 'rejeitada', label: 'Rejeitada' }
    },

    ROLES: {
      coordenador: {
        id: 'coordenador',
        label: 'Coordenador',
        color: '#6d28d9',
        bg: '#ede9fe',
        badgeClass: 'badge-role-coordenador',
        description: 'Controlo total: equipa, regras, feriados e aprovação de todas as ausências.'
      },
      gestor_sector: {
        id: 'gestor_sector',
        label: 'Gestor de Sector',
        color: '#0f766e',
        bg: '#ccfbf1',
        badgeClass: 'badge-role-gestor_sector',
        description: 'Gere e aprova ausências dos membros do seu sector; vê toda a equipa.'
      },
      membro: {
        id: 'membro',
        label: 'Membro',
        color: '#1d4ed8',
        bg: '#dbeafe',
        badgeClass: 'badge-role-membro',
        description: 'Consulta calendários e submete pedidos de ausência próprios para aprovação.'
      },
      consulta: {
        id: 'consulta',
        label: 'Consulta',
        color: '#b45309',
        bg: '#fef3c7',
        badgeClass: 'badge-role-consulta',
        description: 'Acesso apenas de leitura a calendários, presenças e análises.'
      }
    }
  };

  App.getSectorMeta = function (sectorId) {
    return App.CONFIG.SECTORS.find(function (s) { return s.id === sectorId; }) ||
      { id: sectorId, label: sectorId, color: '#475569', bg: '#f1f5f9' };
  };

  App.getCategoryMeta = function (catId) {
    return App.CONFIG.CATEGORIES.find(function (c) { return c.id === catId; }) ||
      { id: catId, label: catId, short: catId, color: '#475569', bg: '#f1f5f9' };
  };

  App.getReasonMeta = function (reasonId) {
    return App.CONFIG.ABSENCE_REASONS.find(function (r) { return r.id === reasonId; }) ||
      App.CONFIG.ABSENCE_REASONS[App.CONFIG.ABSENCE_REASONS.length - 1];
  };

  App.formatMemberName = function (member) {
    if (!member) return '';
    var name = (member.name || '').trim();
    var title = (member.title || '').trim();
    if (!title || title === 'Outro(a)') return name;
    if (name.indexOf(title + ' ') === 0) return name;
    return title + ' ' + name;
  };

  App.escapeHtml = function (str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  App.uuid = function () {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  };
})(window);
