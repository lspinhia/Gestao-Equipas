(function (global) {
  'use strict';

  var App = global.App = global.App || {};

  App.createSeedData = function () {
    var D = App.Dates;
    var today = D.todayISO();
    var todayDate = D.parseISO(today);
    var year = todayDate.getFullYear();
    var month = todayDate.getMonth(); // 0..11
    var weekStart = D.startOfWeekISO(today);

    function nextWorkingDay(iso) {
      var cur = iso;
      for (var i = 0; i < 14; i++) {
        if (D.isWorkingDay(cur, [])) return cur;
        cur = D.addDaysISO(cur, 1);
      }
      return iso;
    }

    function monthIso(mOffset, day) {
      var target = new Date(year, month + mOffset, 1, 12, 0, 0);
      var y = target.getFullYear();
      var m = target.getMonth();
      var maxD = D.daysInMonth(y, m);
      var iso = y + '-' + D.pad2(m + 1) + '-' + D.pad2(Math.min(day, maxD));
      return iso;
    }

    var wMon = nextWorkingDay(weekStart);
    var wTue = nextWorkingDay(D.addDaysISO(wMon, 1));
    var wWed = nextWorkingDay(D.addDaysISO(wTue, 1));
    var wThu = nextWorkingDay(D.addDaysISO(wWed, 1));
    var wFri = nextWorkingDay(D.addDaysISO(wThu, 1));
    var nextWeekMon = nextWorkingDay(D.addDaysISO(weekStart, 7));
    var nextWeekWed = nextWorkingDay(D.addDaysISO(nextWeekMon, 2));

    var stayThisMonthStart = monthIso(0, 1);
    var stayThisMonthEnd = monthIso(0, 28);
    var stayQuarterStart = monthIso(-1, 1);
    var stayQuarterEnd = monthIso(1, 28);

    var members = [
      { id: 'm-01', title: 'Dr.ª', name: 'Helena Rodrigues', email: 'helena.rodrigues@equipa.pt', sector: 'Coordenação', category: 'Especialista', specialty: 'Medicina Interna', role: 'coordenador', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true },
      { id: 'm-02', title: 'Enf.ª', name: 'Sofia Almeida', email: 'sofia.almeida@equipa.pt', sector: 'Coordenação', category: 'Outro', specialty: 'Não aplicável / Outra', role: 'consulta', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true },

      { id: 'm-03', title: 'Dr.', name: 'Diogo Ferreira', email: 'diogo.ferreira@equipa.pt', sector: '1-D', category: 'Especialista', specialty: 'Medicina Interna', role: 'gestor_sector', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true },
      { id: 'm-04', title: 'Dr.ª', name: 'Mariana Costa', email: 'mariana.costa@equipa.pt', sector: '1-D', category: 'Especialista', specialty: 'Medicina Interna', role: 'membro', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true },
      { id: 'm-05', title: 'Dr.', name: 'Tiago Mendes', email: 'tiago.mendes@equipa.pt', sector: '1-D', category: 'Interno Formação Específica', specialty: 'Medicina Interna', role: 'membro', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true },
      { id: 'm-06', title: 'Dr.ª', name: 'Beatriz Lopes', email: 'beatriz.lopes@equipa.pt', sector: '1-D', category: 'Interno Formação Geral', specialty: 'Medicina Geral e Familiar', role: 'membro', vacationQuota: 22, stayStartDate: stayQuarterStart, stayEndDate: stayQuarterEnd, active: true },

      { id: 'm-07', title: 'Dr.', name: 'João Nogueira', email: 'joao.nogueira@equipa.pt', sector: '2-A', category: 'Especialista', specialty: 'Medicina Interna', role: 'gestor_sector', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true },
      { id: 'm-08', title: 'Dr.ª', name: 'Inês Carvalho', email: 'ines.carvalho@equipa.pt', sector: '2-A', category: 'Especialista', specialty: 'Medicina Interna', role: 'membro', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true },
      { id: 'm-09', title: 'Dr.ª', name: 'Catarina Pinto', email: 'catarina.pinto@equipa.pt', sector: '2-A', category: 'Interno Formação Específica', specialty: 'Medicina Interna', role: 'membro', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true },
      { id: 'm-10', title: 'Dr.', name: 'Miguel Tavares', email: 'miguel.tavares@equipa.pt', sector: '2-A', category: 'Interno Formação Geral', specialty: 'Cardiologia', role: 'membro', vacationQuota: 22, stayStartDate: stayThisMonthStart, stayEndDate: stayThisMonthEnd, active: true },
      { id: 'm-11', title: 'Outro(a)', name: 'Ana Rita Sousa', email: 'ana.sousa@equipa.pt', sector: '2-A', category: 'Outro', specialty: 'Não aplicável / Outra', role: 'membro', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true },

      { id: 'm-12', title: 'Dr.', name: 'Rui Baptista', email: 'rui.baptista@equipa.pt', sector: '2-C', category: 'Especialista', specialty: 'Medicina Interna', role: 'gestor_sector', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true },
      { id: 'm-13', title: 'Dr.ª', name: 'Marta Teixeira', email: 'marta.teixeira@equipa.pt', sector: '2-C', category: 'Especialista', specialty: 'Medicina Interna', role: 'membro', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true },
      { id: 'm-14', title: 'Dr.', name: 'André Figueiredo', email: 'andre.figueiredo@equipa.pt', sector: '2-C', category: 'Interno Formação Específica', specialty: 'Medicina Interna', role: 'membro', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true },
      { id: 'm-15', title: 'Dr.ª', name: 'Leonor Azevedo', email: 'leonor.azevedo@equipa.pt', sector: '2-C', category: 'Interno Formação Geral', specialty: 'Medicina Interna', role: 'membro', vacationQuota: 22, stayStartDate: stayQuarterStart, stayEndDate: stayQuarterEnd, active: true },
      { id: 'm-16', title: 'Outro(a)', name: 'Pedro Magalhães', email: 'pedro.magalhaes@equipa.pt', sector: '1-D', category: 'Outro', specialty: 'Não aplicável / Outra', role: 'membro', vacationQuota: 22, stayStartDate: null, stayEndDate: null, active: true }
    ];

    var absences = [
      // Semana atual (para visibilidade imediata no Diário, Semanal, Mensal e Alerta de Cobertura no sector 1-D)
      { id: 'a-01', memberId: 'm-04', startDate: wMon, endDate: wWed, period: 'full', reason: 'Férias', status: 'aprovada', notes: 'Férias programadas' },
      { id: 'a-02', memberId: 'm-05', startDate: wTue, endDate: wThu, period: 'full', reason: 'Estágio', status: 'aprovada', notes: 'Estágio externo' },
      { id: 'a-03', memberId: 'm-06', startDate: wWed, endDate: wWed, period: 'morning', reason: 'Descanso compensatório', status: 'aprovada', notes: 'Após banco de horas' },
      { id: 'a-04', memberId: 'm-08', startDate: wMon, endDate: wFri, period: 'full', reason: 'Baixa/Atestado', status: 'aprovada', notes: 'Atestado médico' },
      { id: 'a-05', memberId: 'm-10', startDate: wThu, endDate: wFri, period: 'full', reason: 'Folgas', status: 'aprovada', notes: 'Folga semanal compensada' },
      { id: 'a-06', memberId: 'm-14', startDate: wTue, endDate: wTue, period: 'afternoon', reason: 'Outro', status: 'aprovada', notes: 'Formação acreditada' },
      { id: 'a-07', memberId: 'm-15', startDate: wMon, endDate: wTue, period: 'full', reason: 'Licença', status: 'aprovada', notes: 'Licença de casamento/parental' },

      // Pedidos pendentes para demonstração do fluxo de aprovação
      { id: 'a-08', memberId: 'm-03', startDate: nextWeekMon, endDate: nextWeekWed, period: 'full', reason: 'Férias', status: 'pendente', notes: 'Pedido de férias do gestor 1-D' },
      { id: 'a-09', memberId: 'm-04', startDate: nextWeekMon, endDate: nextWeekMon, period: 'full', reason: 'Descanso compensatório', status: 'pendente', notes: 'Troca de turno' },
      { id: 'a-10', memberId: 'm-09', startDate: nextWeekMon, endDate: nextWeekWed, period: 'full', reason: 'Férias', status: 'pendente', notes: 'Férias em família' },
      { id: 'a-11', memberId: 'm-16', startDate: wFri, endDate: wFri, period: 'morning', reason: 'Folgas', status: 'pendente', notes: 'Consulta médica' },

      // Pedido rejeitado de exemplo
      { id: 'a-12', memberId: 'm-11', startDate: monthIso(0, 4), endDate: monthIso(0, 6), period: 'full', reason: 'Férias', status: 'rejeitada', notes: 'Sobreposição no sector 2-A' },

      // Histórico do ano corrente (outros meses) para enriquecer Anual e Análises
      { id: 'a-13', memberId: 'm-01', startDate: monthIso(-2, 10), endDate: monthIso(-2, 14), period: 'full', reason: 'Férias', status: 'aprovada', notes: 'Férias coordenação' },
      { id: 'a-14', memberId: 'm-02', startDate: monthIso(-1, 5), endDate: monthIso(-1, 9), period: 'full', reason: 'Férias', status: 'aprovada', notes: 'Férias' },
      { id: 'a-15', memberId: 'm-03', startDate: monthIso(-3, 12), endDate: monthIso(-3, 16), period: 'full', reason: 'Férias', status: 'aprovada', notes: 'Férias 1.º período' },
      { id: 'a-16', memberId: 'm-04', startDate: monthIso(-2, 3), endDate: monthIso(-2, 7), period: 'full', reason: 'Estágio', status: 'aprovada', notes: 'Curso avançado' },
      { id: 'a-17', memberId: 'm-05', startDate: monthIso(-1, 18), endDate: monthIso(-1, 21), period: 'full', reason: 'Férias', status: 'aprovada', notes: 'Férias internas' },
      { id: 'a-18', memberId: 'm-06', startDate: monthIso(-2, 20), endDate: monthIso(-2, 22), period: 'full', reason: 'Baixa/Atestado', status: 'aprovada', notes: 'Síndrome gripal' },
      { id: 'a-19', memberId: 'm-07', startDate: monthIso(-1, 8), endDate: monthIso(-1, 12), period: 'full', reason: 'Férias', status: 'aprovada', notes: 'Férias programadas' },
      { id: 'a-20', memberId: 'm-08', startDate: monthIso(-3, 2), endDate: monthIso(-3, 6), period: 'full', reason: 'Férias', status: 'aprovada', notes: 'Férias' },
      { id: 'a-21', memberId: 'm-09', startDate: monthIso(-2, 14), endDate: monthIso(-2, 16), period: 'full', reason: 'Descanso compensatório', status: 'aprovada', notes: 'Urgências' },
      { id: 'a-22', memberId: 'm-10', startDate: monthIso(-1, 24), endDate: monthIso(-1, 26), period: 'full', reason: 'Estágio', status: 'aprovada', notes: 'Estágio hospitalar' },
      { id: 'a-23', memberId: 'm-12', startDate: monthIso(-2, 24), endDate: monthIso(-2, 28), period: 'full', reason: 'Férias', status: 'aprovada', notes: 'Férias' },
      { id: 'a-24', memberId: 'm-13', startDate: monthIso(-1, 11), endDate: monthIso(-1, 13), period: 'full', reason: 'Folgas', status: 'aprovada', notes: 'Folgas' },
      { id: 'a-25', memberId: 'm-14', startDate: monthIso(-3, 18), endDate: monthIso(-3, 22), period: 'full', reason: 'Estágio', status: 'aprovada', notes: 'Rotação' },
      { id: 'a-26', memberId: 'm-15', startDate: monthIso(-1, 2), endDate: monthIso(-1, 4), period: 'full', reason: 'Férias', status: 'aprovada', notes: 'Férias' },
      { id: 'a-27', memberId: 'm-16', startDate: monthIso(-2, 11), endDate: monthIso(-2, 12), period: 'full', reason: 'Outro', status: 'aprovada', notes: 'Formação interna' },
      { id: 'a-28', memberId: 'm-11', startDate: monthIso(-3, 9), endDate: monthIso(-3, 11), period: 'full', reason: 'Licença', status: 'aprovada', notes: 'Assistência familiar' },
      { id: 'a-29', memberId: 'm-12', startDate: monthIso(1, 7), endDate: monthIso(1, 11), period: 'full', reason: 'Férias', status: 'aprovada', notes: 'Férias planeadas' },
      { id: 'a-30', memberId: 'm-07', startDate: monthIso(1, 14), endDate: monthIso(1, 15), period: 'morning', reason: 'Descanso compensatório', status: 'aprovada', notes: 'Manhãs de descanso' }
    ];

    var coverageRules = [
      { id: 'cr-1d-esp', sector: '1-D', category: 'Especialista', minPresent: 2 },
      { id: 'cr-1d-tot', sector: '1-D', category: 'TOTAL', minPresent: 3 },
      { id: 'cr-2a-esp', sector: '2-A', category: 'Especialista', minPresent: 2 },
      { id: 'cr-2a-tot', sector: '2-A', category: 'TOTAL', minPresent: 3 },
      { id: 'cr-2c-esp', sector: '2-C', category: 'Especialista', minPresent: 1 },
      { id: 'cr-2c-tot', sector: '2-C', category: 'TOTAL', minPresent: 2 },
      { id: 'cr-co-esp', sector: 'Coordenação', category: 'Especialista', minPresent: 1 },
      { id: 'cr-co-tot', sector: 'Coordenação', category: 'TOTAL', minPresent: 1 }
    ];

    var settings = {
      customHolidays: [],
      alertOnlyWorkingDays: true
    };

    return {
      members: members,
      absences: absences,
      coverageRules: coverageRules,
      settings: settings,
      demoUserId: 'm-01'
    };
  };
})(window);
