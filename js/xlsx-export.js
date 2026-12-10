(function (global) {
  'use strict';

  var App = global.App = global.App || {};
  var D = App.Dates;

  var FOOTER_TEXT = '(c) Luís Santos Pinheiro - criado com Antigravity';
  var THIN_BORDER = {
    top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
  };

  function createWorkbook() {
    if (!global.ExcelJS || !global.ExcelJS.Workbook) {
      throw new Error('Biblioteca ExcelJS não carregada.');
    }
    var wb = new global.ExcelJS.Workbook();
    wb.creator = 'Luís Santos Pinheiro - Planificação Equipa';
    wb.created = new Date();
    return wb;
  }

  async function downloadWorkbook(wb, filename) {
    var buffer = await wb.xlsx.writeBuffer();
    var blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }

  function hexArgb(hex) {
    return 'FF' + String(hex || '#475569').replace('#', '').toUpperCase();
  }

  function setupSheetHeader(ws, title, subtitle, colCount) {
    var lastCol = Math.max(2, colCount);
    ws.addRow([title]);
    ws.mergeCells(1, 1, 1, lastCol);
    var r1 = ws.getRow(1);
    r1.height = 26;
    r1.getCell(1).font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
    r1.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    r1.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

    ws.addRow([subtitle]);
    ws.mergeCells(2, 1, 2, lastCol);
    var r2 = ws.getRow(2);
    r2.height = 18;
    r2.getCell(1).font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF475569' } };
    r2.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    r2.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

    ws.addRow([]);
  }

  function styleHeaderRow(ws, rowNumber) {
    var row = ws.getRow(rowNumber);
    row.height = 22;
    row.eachCell(function (cell) {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = THIN_BORDER;
    });
  }

  function styleDataRow(row, zebra, numCols) {
    numCols = numCols || [];
    row.height = 19;
    row.eachCell({ includeEmpty: true }, function (cell, colNumber) {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      if (zebra) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
      cell.border = THIN_BORDER;
      cell.alignment = {
        vertical: 'middle',
        horizontal: numCols.indexOf(colNumber) >= 0 ? 'right' : 'left',
        wrapText: false
      };
    });
  }

  function addFooterRow(ws, colCount) {
    ws.addRow([]);
    var fRow = ws.addRow([FOOTER_TEXT + '  |  Gerado em ' + D.formatDatePT(D.todayISO())]);
    ws.mergeCells(fRow.number, 1, fRow.number, Math.max(2, colCount));
    fRow.getCell(1).font = { name: 'Calibri', size: 8.5, italic: true, color: { argb: 'FF64748B' } };
  }

  function autoFitColumns(ws, minWidth, maxWidth) {
    minWidth = minWidth || 10;
    maxWidth = maxWidth || 38;
    ws.columns.forEach(function (col) {
      var best = minWidth;
      col.eachCell({ includeEmpty: false }, function (cell) {
        if (cell.row <= 2) return;
        var val = cell.value === null || cell.value === undefined ? '' : String(cell.value);
        var len = val.split('\n')[0].length + 3;
        if (len > best) best = len;
      });
      col.width = Math.min(maxWidth, best);
    });
  }

  // 1. XLSX Lista de Ausências
  async function exportListXLSX(records, filtersSummary) {
    var wb = createWorkbook();
    var ws = wb.addWorksheet('Ausências', { views: [{ state: 'frozen', ySplit: 4 }] });
    var headers = ['Início', 'Fim', 'Pessoa', 'Sector', 'Categoria', 'Razão', 'Período', 'Dias Úteis', 'Estado', 'Observações'];
    setupSheetHeader(ws, 'Lista de Ausências da Equipa', filtersSummary || 'Todos os registos filtrados', headers.length);

    ws.addRow(headers);
    styleHeaderRow(ws, 4);

    var totalDays = 0;
    records.forEach(function (it, idx) {
      totalDays += it.calc.workingDays;
      var pMeta = App.CONFIG.PERIODS[it.absence.period] || App.CONFIG.PERIODS.full;
      var sMeta = App.CONFIG.STATUSES[it.absence.status] || App.CONFIG.STATUSES.pendente;
      var rMeta = App.getReasonMeta(it.absence.reason);

      var row = ws.addRow([
        D.formatDatePT(it.absence.startDate),
        D.formatDatePT(it.absence.endDate),
        App.formatMemberName(it.member),
        it.member.sector,
        it.member.category,
        rMeta.label,
        pMeta.label,
        it.calc.workingDays,
        sMeta.label,
        it.absence.notes || ''
      ]);
      styleDataRow(row, idx % 2 === 1, [8]);
      row.getCell(8).numFmt = '0.0';
      row.getCell(6).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: hexArgb(rMeta.bg) } };
      row.getCell(6).font = { name: 'Calibri', size: 10, bold: true, color: { argb: hexArgb(rMeta.text) } };
      var statusColors = {
        aprovada: { bg: 'FFDCFCE7', fg: 'FF166534' },
        pendente: { bg: 'FFFEF3C7', fg: 'FF92400E' },
        rejeitada: { bg: 'FFFEE2E2', fg: 'FF991B1B' }
      }[it.absence.status] || { bg: 'FFF1F5F9', fg: 'FF334155' };
      row.getCell(9).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: statusColors.bg } };
      row.getCell(9).font = { name: 'Calibri', size: 10, bold: true, color: { argb: statusColors.fg } };
    });

    var totRow = ws.addRow(['TOTAL', records.length + ' registo(s)', '', '', '', '', '', totalDays, '', '']);
    totRow.eachCell({ includeEmpty: true }, function (c, colN) {
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      c.border = THIN_BORDER;
      if (colN === 8) { c.alignment = { horizontal: 'right', vertical: 'middle' }; c.numFmt = '0.0'; }
    });

    ws.autoFilter = { from: 'A4', to: 'J4' };
    autoFitColumns(ws, 11, 36);
    addFooterRow(ws, headers.length);
    await downloadWorkbook(wb, 'ausencias_equipa_' + D.todayISO() + '.xlsx');
  }

  // 2. XLSX Mensal Resumo
  async function exportMonthlySummaryXLSX(summaryData, filtersSummary) {
    var wb = createWorkbook();
    var monthLabel = D.MONTH_NAMES[summaryData.month] + ' ' + summaryData.year;
    var numDays = summaryData.days.length;
    var ws = wb.addWorksheet('Resumo Mensal', { views: [{ state: 'frozen', xSplit: 1, ySplit: 4 }] });

    var headers = ['Categoria / Indicador'].concat(summaryData.days.map(function (iso, idx) {
      return (idx + 1) + ' (' + D.WEEKDAYS_MON_SHORT[D.weekdayMon0(iso)].slice(0, 1) + ')';
    })).concat(['Média/Dia']);

    setupSheetHeader(ws, 'Resumo Mensal por Categoria - ' + monthLabel, filtersSummary || 'Matriz anónima (FTE)', headers.length);
    ws.addRow(headers);
    styleHeaderRow(ws, 4);

    summaryData.snapshots.forEach(function (sn, idx) {
      var hCell = ws.getRow(4).getCell(idx + 2);
      if (sn.holiday) hCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB45309' } };
      else if (sn.isWeekend) hCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF475569' } };
    });

    function avgVal(sum) {
      return numDays > 0 ? Math.round((sum / numDays) * 10) / 10 : 0;
    }

    function addGroupBanner(label) {
      var r = ws.addRow([label]);
      ws.mergeCells(r.number, 1, r.number, headers.length);
      r.height = 19;
      r.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
      r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      r.getCell(1).border = THIN_BORDER;
    }

    function paintDayCells(row, rowType, catId) {
      row.height = 19;
      row.eachCell({ includeEmpty: true }, function (cell, colN) {
        cell.border = THIN_BORDER;
        cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' }, bold: rowType.indexOf('total') === 0 || colN === 1 || colN === headers.length };
        cell.alignment = { vertical: 'middle', horizontal: colN === 1 ? 'left' : 'center' };
        if (rowType.indexOf('total') === 0) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        }
        if (colN >= 2 && colN <= numDays + 1) {
          var sn = summaryData.snapshots[colN - 2];
          if (sn.holiday) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
          else if (sn.isWeekend) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };

          if (rowType === 'cat_present') {
            var hasCat = sn.coverageAlerts.some(function (al) { return al.category === catId; });
            if (hasCat) {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
              cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF991B1B' } };
            }
          } else if (rowType === 'total_present') {
            var hasTot = sn.coverageAlerts.some(function (al) { return al.category === 'TOTAL'; });
            var hasAnyCat = sn.coverageAlerts.some(function (al) { return al.category !== 'TOTAL'; });
            if (hasTot) {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
              cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF991B1B' } };
            } else if (hasAnyCat) {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
              cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF92400E' } };
            }
          }
        }
      });
    }

    addGroupBanner('Presentes por Categoria (FTE)');
    App.CONFIG.CATEGORIES.forEach(function (cat) {
      var sum = 0;
      var vals = summaryData.snapshots.map(function (sn) {
        var v = sn.categoryTotals[cat.id] ? sn.categoryTotals[cat.id].presentFTE : 0;
        sum += v;
        return v;
      });
      var r = ws.addRow([cat.label].concat(vals).concat([avgVal(sum)]));
      paintDayCells(r, 'cat_present', cat.id);
    });

    var sumTP = 0;
    var rTP = ws.addRow(['Total Presentes (FTE)'].concat(summaryData.snapshots.map(function (sn) {
      sumTP += sn.totals.presentFTE;
      return sn.totals.presentFTE;
    })).concat([avgVal(sumTP)]));
    paintDayCells(rTP, 'total_present');

    addGroupBanner('Ausentes por Categoria (FTE)');
    App.CONFIG.CATEGORIES.forEach(function (cat) {
      var sum = 0;
      var vals = summaryData.snapshots.map(function (sn) {
        var v = sn.categoryTotals[cat.id] ? sn.categoryTotals[cat.id].absentFTE : 0;
        sum += v;
        return v;
      });
      var r = ws.addRow([cat.label].concat(vals).concat([avgVal(sum)]));
      paintDayCells(r, 'cat_absent', cat.id);
    });

    var sumTA = 0;
    var rTA = ws.addRow(['Total Ausentes (FTE)'].concat(summaryData.snapshots.map(function (sn) {
      sumTA += sn.totals.absentFTE;
      return sn.totals.absentFTE;
    })).concat([avgVal(sumTA)]));
    paintDayCells(rTA, 'total_absent');

    addGroupBanner('Capacidade Diária');
    var sumEf = 0;
    var rEf = ws.addRow(['Efetivo no Período'].concat(summaryData.snapshots.map(function (sn) {
      sumEf += sn.totals.total;
      return sn.totals.total;
    })).concat([avgVal(sumEf)]));
    paintDayCells(rEf, 'normal');

    var sumRt = 0;
    var rRt = ws.addRow(['% Presença'].concat(summaryData.snapshots.map(function (sn) {
      sumRt += sn.totals.presenceRate;
      return Math.round(sn.totals.presenceRate) / 100;
    })).concat([Math.round(sumRt / Math.max(1, numDays)) / 100]));
    paintDayCells(rRt, 'normal');
    for (var c = 2; c <= headers.length; c++) rRt.getCell(c).numFmt = '0%';

    ws.getColumn(1).width = 30;
    for (var colI = 2; colI <= numDays + 1; colI++) ws.getColumn(colI).width = 6.5;
    ws.getColumn(numDays + 2).width = 11;
    addFooterRow(ws, headers.length);

    // Segunda aba: Alertas e Feriados do Mês
    var ws2 = wb.addWorksheet('Alertas e Feriados');
    setupSheetHeader(ws2, 'Alertas de Cobertura e Feriados - ' + monthLabel, filtersSummary || '', 5);
    ws2.addRow(['Tipo', 'Data', 'Sector', 'Regra / Feriado', 'Detalhe']);
    styleHeaderRow(ws2, 4);
    var rowCount2 = 0;
    summaryData.snapshots.forEach(function (sn, idx) {
      var iso = summaryData.days[idx];
      if (sn.holiday) {
        var rh = ws2.addRow(['Feriado', D.formatDatePT(iso), 'Todos', sn.holiday.name, sn.holiday.type === 'nacional' ? 'Nacional PT' : 'Municipal']);
        styleDataRow(rh, rowCount2++ % 2 === 1, []);
      }
      sn.coverageAlerts.forEach(function (al) {
        var ra = ws2.addRow(['Alerta Cobertura', D.formatDatePT(iso), al.sector, al.category === 'TOTAL' ? 'Total do Sector' : al.category, 'Presentes: ' + D.formatNumberPT(al.actualPresent) + ' / Mínimo: ' + al.minPresent]);
        styleDataRow(ra, rowCount2++ % 2 === 1, []);
        ra.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
        ra.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF991B1B' } };
      });
    });
    autoFitColumns(ws2, 14, 42);
    addFooterRow(ws2, 5);

    await downloadWorkbook(wb, 'resumo_mensal_' + summaryData.year + '_' + D.pad2(summaryData.month + 1) + '.xlsx');
  }

  // 3. XLSX Análises Multi-aba
  async function exportAnalyticsXLSX(analyticsData, filtersSummary) {
    var wb = createWorkbook();
    var periodTxt = D.formatDatePT(analyticsData.startDate) + ' a ' + D.formatDatePT(analyticsData.endDate);
    var reasons = App.CONFIG.ABSENCE_REASONS;

    // Aba 1: Resumo
    var ws1 = wb.addWorksheet('Resumo');
    setupSheetHeader(ws1, 'Resumo Analítico (' + periodTxt + ')', filtersSummary || '', 3);
    ws1.addRow(['Indicador', 'Valor', 'Notas']);
    styleHeaderRow(ws1, 4);
    [
      ['Taxa Média de Presença', analyticsData.avgPresenceRate / 100, '0.0%'],
      ['Dias Úteis de Ausência', analyticsData.totalWorkingAbsences, '0.0'],
      ['Dias Calendário de Ausência', analyticsData.totalCalendarAbsences, '0.0'],
      ['Membros Considerados', analyticsData.membersCount, '0'],
      ['Dias Úteis no Período', analyticsData.workingDaysCount, '0'],
      ['Dias com Alerta Cobertura', analyticsData.alertDaysList.length, '0'],
      ['Pedidos Pendentes', analyticsData.pendingCount, '0']
    ].forEach(function (it, idx) {
      var r = ws1.addRow([it[0], it[1], '']);
      styleDataRow(r, idx % 2 === 1, [2]);
      r.getCell(2).numFmt = it[2];
    });
    autoFitColumns(ws1, 16, 40);
    addFooterRow(ws1, 3);

    // Aba 2: Por Sector
    var ws2 = wb.addWorksheet('Por Sector', { views: [{ state: 'frozen', ySplit: 4 }] });
    var h2 = ['Sector', 'Membros', 'Dias Úteis Ausência', 'Média/Pessoa', 'Presença (%)', 'Dias Alerta'].concat(reasons.map(function (r) { return r.label; }));
    setupSheetHeader(ws2, 'Análise por Sector (' + periodTxt + ')', filtersSummary || '', h2.length);
    ws2.addRow(h2);
    styleHeaderRow(ws2, 4);
    analyticsData.bySector.forEach(function (s, idx) {
      var vals = [s.sector, s.membersCount, s.workingDays, s.avgPerPerson, s.presenceRate / 100, s.alertDays]
        .concat(reasons.map(function (r) { return s.reasons[r.id] || 0; }));
      var r = ws2.addRow(vals);
      styleDataRow(r, idx % 2 === 1, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
      r.getCell(5).numFmt = '0.0%';
    });
    ws2.autoFilter = { from: 'A4', to: String.fromCharCode(64 + h2.length) + '4' };
    autoFitColumns(ws2, 12, 30);
    addFooterRow(ws2, h2.length);

    // Aba 3: Por Categoria
    var ws3 = wb.addWorksheet('Por Categoria', { views: [{ state: 'frozen', ySplit: 4 }] });
    var h3 = ['Categoria', 'Membros', 'Dias Úteis Ausência', 'Média/Pessoa', 'Presença (%)'].concat(reasons.map(function (r) { return r.label; }));
    setupSheetHeader(ws3, 'Análise por Categoria (' + periodTxt + ')', filtersSummary || '', h3.length);
    ws3.addRow(h3);
    styleHeaderRow(ws3, 4);
    analyticsData.byCategory.forEach(function (c, idx) {
      var vals = [c.category, c.membersCount, c.workingDays, c.avgPerPerson, c.presenceRate / 100]
        .concat(reasons.map(function (r) { return c.reasons[r.id] || 0; }));
      var r = ws3.addRow(vals);
      styleDataRow(r, idx % 2 === 1, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      r.getCell(5).numFmt = '0.0%';
    });
    autoFitColumns(ws3, 12, 32);
    addFooterRow(ws3, h3.length);

    // Aba 4: Por Pessoa e Férias
    var ws4 = wb.addWorksheet('Por Pessoa e Férias', { views: [{ state: 'frozen', xSplit: 1, ySplit: 4 }] });
    var h4 = ['Pessoa', 'Sector', 'Categoria', 'Dias Úteis Ausência', 'Presença (%)', 'Férias Plafond', 'Férias Gozadas', 'Férias Pendentes', 'Férias Disponíveis'].concat(reasons.map(function (r) { return r.label; }));
    setupSheetHeader(ws4, 'Análise Individual e Plafond de Férias (' + periodTxt + ')', filtersSummary || '', h4.length);
    ws4.addRow(h4);
    styleHeaderRow(ws4, 4);
    analyticsData.byPerson.forEach(function (p, idx) {
      var vals = [
        App.formatMemberName(p.member),
        p.member.sector,
        p.member.category,
        p.workingDays,
        p.presenceRate / 100,
        p.vacation.quota,
        p.vacation.usedDays,
        p.vacation.pendingDays,
        p.vacation.remainingDays
      ].concat(reasons.map(function (r) { return p.reasons[r.id] || 0; }));
      var r = ws4.addRow(vals);
      styleDataRow(r, idx % 2 === 1, [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
      r.getCell(5).numFmt = '0.0%';
    });
    autoFitColumns(ws4, 12, 32);
    addFooterRow(ws4, h4.length);

    // Aba 5: Dias Críticos
    var ws5 = wb.addWorksheet('Dias Críticos');
    setupSheetHeader(ws5, 'Dias Críticos de Cobertura (' + periodTxt + ')', filtersSummary || '', 5);
    ws5.addRow(['Dia', 'Sector', 'Categoria / Regra', 'Presentes (FTE)', 'Mínimo Exigido']);
    styleHeaderRow(ws5, 4);
    var cIdx = 0;
    analyticsData.alertDaysList.forEach(function (item) {
      item.alerts.forEach(function (al) {
        var r = ws5.addRow([D.formatDatePT(item.date), al.sector, al.category === 'TOTAL' ? 'Total do Sector' : al.category, al.actualPresent, al.minPresent]);
        styleDataRow(r, cIdx++ % 2 === 1, [4, 5]);
      });
    });
    autoFitColumns(ws5, 14, 34);
    addFooterRow(ws5, 5);

    await downloadWorkbook(wb, 'analises_equipa_' + analyticsData.startDate + '_a_' + analyticsData.endDate + '.xlsx');
  }

  // 4. XLSX Lista da Equipa
  async function exportTeamXLSX(members, filtersSummary, year) {
    var wb = createWorkbook();
    var ws = wb.addWorksheet('Equipa', { views: [{ state: 'frozen', ySplit: 4 }] });
    var headers = ['Título', 'Nome Completo', 'Email', 'Sector', 'Categoria', 'Especialidade', 'Função', 'Permanência Início', 'Permanência Fim', 'Plafond Férias', 'Gozadas (' + year + ')', 'Disponíveis (' + year + ')', 'Estado'];

    setupSheetHeader(ws, 'Lista da Equipa (' + members.length + ' membros)', filtersSummary || 'Todos os membros', headers.length);
    ws.addRow(headers);
    styleHeaderRow(ws, 4);

    members.forEach(function (m, idx) {
      var roleMeta = App.CONFIG.ROLES[m.role] || App.CONFIG.ROLES.membro;
      var vac = App.Store.getMemberVacationBalance(m.id, year);
      var row = ws.addRow([
        m.title || 'Outro(a)',
        App.formatMemberName(m),
        m.email || '',
        m.sector,
        m.category,
        m.specialty || App.CONFIG.DEFAULT_SPECIALTY,
        roleMeta.label,
        m.stayStartDate ? D.formatDatePT(m.stayStartDate) : 'Permanente',
        m.stayEndDate ? D.formatDatePT(m.stayEndDate) : 'Permanente',
        vac.quota,
        vac.usedDays,
        vac.remainingDays,
        m.active === false ? 'Inativo' : 'Ativo'
      ]);
      styleDataRow(row, idx % 2 === 1, [10, 11, 12]);
      row.getCell(11).numFmt = '0.0';
      row.getCell(12).numFmt = '0.0';
      if (roleMeta.bg && roleMeta.color) {
        row.getCell(7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: hexArgb(roleMeta.bg) } };
        row.getCell(7).font = { name: 'Calibri', size: 10, bold: true, color: { argb: hexArgb(roleMeta.color) } };
      }
      var isAct = m.active !== false;
      row.getCell(13).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isAct ? 'FFDCFCE7' : 'FFFEE2E2' } };
      row.getCell(13).font = { name: 'Calibri', size: 10, bold: true, color: { argb: isAct ? 'FF166534' : 'FF991B1B' } };
    });

    ws.autoFilter = { from: 'A4', to: 'M4' };
    autoFitColumns(ws, 11, 34);
    addFooterRow(ws, headers.length);
    await downloadWorkbook(wb, 'equipa_' + D.todayISO() + '.xlsx');
  }

  App.XlsxExport = {
    exportListXLSX: exportListXLSX,
    exportMonthlySummaryXLSX: exportMonthlySummaryXLSX,
    exportAnalyticsXLSX: exportAnalyticsXLSX,
    exportTeamXLSX: exportTeamXLSX
  };
})(window);
