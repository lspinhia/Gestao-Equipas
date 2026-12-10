(function (global) {
  'use strict';

  var App = global.App = global.App || {};

  var client = null;
  var activeConfig = null;
  var realtimeChannel = null;

  function loadSavedConfig() {
    try {
      var raw = global.localStorage.getItem(App.CONFIG.CLOUD_CFG_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.url && parsed.anonKey) {
          return parsed;
        }
      }
    } catch (e) {
      // Ignorar erro de localStorage
    }
    if (App.CONFIG.DEFAULT_SUPABASE.url && App.CONFIG.DEFAULT_SUPABASE.anonKey) {
      return App.CONFIG.DEFAULT_SUPABASE;
    }
    return null;
  }

  function saveConfig(url, anonKey) {
    var clean = { url: (url || '').trim(), anonKey: (anonKey || '').trim() };
    try {
      if (!clean.url || !clean.anonKey) {
        global.localStorage.removeItem(App.CONFIG.CLOUD_CFG_KEY);
      } else {
        global.localStorage.setItem(App.CONFIG.CLOUD_CFG_KEY, JSON.stringify(clean));
      }
    } catch (e) {
      // Ignorar erro de localStorage
    }
    client = null;
    activeConfig = null;
    return initClient();
  }

  function initClient() {
    var cfg = loadSavedConfig();
    if (!cfg || !cfg.url || !cfg.anonKey) {
      client = null;
      activeConfig = null;
      return null;
    }
    if (!global.supabase || typeof global.supabase.createClient !== 'function') {
      return null;
    }
    if (client && activeConfig && activeConfig.url === cfg.url && activeConfig.anonKey === cfg.anonKey) {
      return client;
    }
    activeConfig = cfg;
    client = global.supabase.createClient(cfg.url, cfg.anonKey);
    return client;
  }

  function isConfigured() {
    return !!loadSavedConfig();
  }

  function isSdkAvailable() {
    return !!(global.supabase && typeof global.supabase.createClient === 'function');
  }

  function getClient() {
    return client || initClient();
  }

  function mapMemberFromDb(row) {
    return {
      id: row.id,
      userId: row.user_id || null,
      title: row.title || '',
      name: row.name,
      email: row.email || '',
      sector: row.sector,
      category: row.category,
      specialty: row.specialty || App.CONFIG.DEFAULT_SPECIALTY,
      role: row.role,
      vacationQuota: Number(row.vacation_quota != null ? row.vacation_quota : 22),
      stayStartDate: row.stay_start_date || null,
      stayEndDate: row.stay_end_date || null,
      active: row.active !== false
    };
  }

  function mapMemberToDb(m) {
    return {
      id: m.id,
      user_id: m.userId || null,
      title: m.title != null ? String(m.title).trim() : '',
      name: m.name,
      email: (m.email || '').trim().toLowerCase() || null,
      sector: m.sector,
      category: m.category,
      specialty: m.specialty || App.CONFIG.DEFAULT_SPECIALTY,
      role: m.role,
      vacation_quota: Number(m.vacationQuota != null ? m.vacationQuota : 22),
      stay_start_date: m.stayStartDate || null,
      stay_end_date: m.stayEndDate || null,
      active: m.active !== false
    };
  }

  function mapAbsenceFromDb(row) {
    return {
      id: row.id,
      memberId: row.member_id,
      startDate: row.start_date,
      endDate: row.end_date,
      period: row.period || 'full',
      reason: row.reason,
      status: row.status || 'pendente',
      notes: row.notes || '',
      decisionNote: row.decision_note || '',
      decidedAt: row.decided_at || null
    };
  }

  function mapAbsenceToDb(a) {
    return {
      id: a.id,
      member_id: a.memberId,
      start_date: a.startDate,
      end_date: a.endDate,
      period: a.period || 'full',
      reason: a.reason,
      status: a.status || 'pendente',
      notes: a.notes || '',
      decision_note: a.decisionNote || '',
      decided_at: a.decidedAt || null
    };
  }

  function mapRuleFromDb(row) {
    return {
      id: row.id,
      sector: row.sector,
      category: row.category,
      minPresent: Number(row.min_present || 0)
    };
  }

  function mapRuleToDb(r) {
    return {
      id: r.id,
      sector: r.sector,
      category: r.category,
      min_present: Number(r.minPresent || 0)
    };
  }

  async function getSession() {
    var sb = getClient();
    if (!sb) return null;
    var res = await sb.auth.getSession();
    return res.data ? res.data.session : null;
  }

  async function signIn(email, password) {
    var sb = getClient();
    if (!sb) throw new Error('Supabase não configurado.');
    var res = await sb.auth.signInWithPassword({ email: email, password: password });
    if (res.error) throw res.error;
    try {
      await sb.rpc('claim_member_profile');
    } catch (e) {
      // RPC opcional caso não exista membro correspondente ainda
    }
    return res.data;
  }

  async function signUp(email, password) {
    var sb = getClient();
    if (!sb) throw new Error('Supabase não configurado.');
    var res = await sb.auth.signUp({ email: email, password: password });
    if (res.error) throw res.error;
    if (res.data && res.data.session) {
      try {
        await sb.rpc('claim_member_profile');
      } catch (e) {
        // Ignorar se ainda aguardar confirmação
      }
    }
    return res.data;
  }

  async function signOut() {
    var sb = getClient();
    if (!sb) return;
    await sb.auth.signOut();
  }

  async function claimProfile() {
    var sb = getClient();
    if (!sb) return null;
    var res = await sb.rpc('claim_member_profile');
    if (res.error) throw res.error;
    return res.data;
  }

  async function fetchAllData() {
    var sb = getClient();
    if (!sb) throw new Error('Supabase não configurado.');

    var results = await Promise.all([
      sb.from('members').select('*').order('name'),
      sb.from('absences').select('*').order('start_date', { ascending: false }),
      sb.from('coverage_rules').select('*'),
      sb.from('app_settings').select('*').eq('id', 1).maybeSingle(),
      sb.rpc('get_anonymous_aggregates').then(function (r) { return r; }, function () { return { data: null }; })
    ]);

    for (var i = 0; i < 4; i++) {
      if (results[i].error) throw results[i].error;
    }

    var settingsRow = results[3].data;
    var anonData = (results[4] && !results[4].error && results[4].data) ? results[4].data : { members: [], absences: [] };
    return {
      members: (results[0].data || []).map(mapMemberFromDb),
      absences: (results[1].data || []).map(mapAbsenceFromDb),
      anonMembers: Array.isArray(anonData.members) ? anonData.members : [],
      anonAbsences: Array.isArray(anonData.absences) ? anonData.absences : [],
      coverageRules: (results[2].data || []).map(mapRuleFromDb),
      settings: {
        customHolidays: (settingsRow && settingsRow.custom_holidays) || [],
        alertOnlyWorkingDays: settingsRow ? settingsRow.alert_only_working_days !== false : true
      }
    };
  }

  async function upsertMember(member) {
    var sb = getClient();
    var res = await sb.from('members').upsert(mapMemberToDb(member)).select().single();
    if (res.error) throw res.error;
    return mapMemberFromDb(res.data);
  }

  async function upsertMembers(members) {
    var sb = getClient();
    if (!sb) throw new Error('Supabase não configurado.');
    if (!members || !members.length) return [];
    var res = await sb.from('members').upsert(members.map(mapMemberToDb)).select();
    if (res.error) throw res.error;
    return (res.data || []).map(mapMemberFromDb);
  }

  async function deleteMember(id) {
    var sb = getClient();
    var res = await sb.from('members').delete().eq('id', id);
    if (res.error) throw res.error;
  }

  async function upsertAbsence(absence) {
    var sb = getClient();
    var res = await sb.from('absences').upsert(mapAbsenceToDb(absence)).select().single();
    if (res.error) throw res.error;
    return mapAbsenceFromDb(res.data);
  }

  async function deleteAbsence(id) {
    var sb = getClient();
    var res = await sb.from('absences').delete().eq('id', id);
    if (res.error) throw res.error;
  }

  async function upsertCoverageRule(rule) {
    var sb = getClient();
    var res = await sb.from('coverage_rules').upsert(mapRuleToDb(rule)).select().single();
    if (res.error) throw res.error;
    return mapRuleFromDb(res.data);
  }

  async function saveSettings(settings) {
    var sb = getClient();
    var res = await sb.from('app_settings').upsert({
      id: 1,
      custom_holidays: settings.customHolidays || [],
      alert_only_working_days: settings.alertOnlyWorkingDays !== false
    }).select().single();
    if (res.error) throw res.error;
    return res.data;
  }

  async function pushLocalDataToCloud(localState) {
    var sb = getClient();
    if (!sb) throw new Error('Supabase não configurado.');
    if (localState.members && localState.members.length) {
      var r1 = await sb.from('members').upsert(localState.members.map(mapMemberToDb));
      if (r1.error) throw r1.error;
    }
    if (localState.coverageRules && localState.coverageRules.length) {
      var r2 = await sb.from('coverage_rules').upsert(localState.coverageRules.map(mapRuleToDb));
      if (r2.error) throw r2.error;
    }
    if (localState.absences && localState.absences.length) {
      var r3 = await sb.from('absences').upsert(localState.absences.map(mapAbsenceToDb));
      if (r3.error) throw r3.error;
    }
    await saveSettings(localState.settings || { customHolidays: [], alertOnlyWorkingDays: true });
  }

  function subscribeRealtime(onChange) {
    var sb = getClient();
    if (!sb) return;
    unsubscribeRealtime();
    realtimeChannel = sb
      .channel('equipa-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'absences' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'coverage_rules' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_settings' }, onChange)
      .subscribe();
  }

  function unsubscribeRealtime() {
    var sb = getClient();
    if (sb && realtimeChannel) {
      sb.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
  }

  App.Cloud = {
    loadSavedConfig: loadSavedConfig,
    saveConfig: saveConfig,
    initClient: initClient,
    isConfigured: isConfigured,
    isSdkAvailable: isSdkAvailable,
    getSession: getSession,
    signIn: signIn,
    signUp: signUp,
    signOut: signOut,
    claimProfile: claimProfile,
    fetchAllData: fetchAllData,
    upsertMember: upsertMember,
    upsertMembers: upsertMembers,
    deleteMember: deleteMember,
    upsertAbsence: upsertAbsence,
    deleteAbsence: deleteAbsence,
    upsertCoverageRule: upsertCoverageRule,
    saveSettings: saveSettings,
    pushLocalDataToCloud: pushLocalDataToCloud,
    subscribeRealtime: subscribeRealtime,
    unsubscribeRealtime: unsubscribeRealtime
  };
})(window);
