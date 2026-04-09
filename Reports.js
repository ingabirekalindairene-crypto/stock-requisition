import React, { useState, useEffect, useRef } from 'react';
import Layout from '../components/dashboard/Layout';
import API from '../utils/api';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, CartesianGrid,
} from 'recharts';

const STATUS_COLORS = {
  pending: '#f59e0b', approved: '#10b981', rejected: '#ef4444',
  purchased: '#3b82f6', paid: '#8b5cf6', completed: '#06b6d4',
};
const PRIORITY_COLORS = { low: '#10b981', medium: '#f59e0b', high: '#ef4444', urgent: '#7c3aed' };
const DEPARTMENTS = ['', 'Administration', 'Finance', 'HR', 'IT', 'Operations', 'Procurement', 'Sales', 'Marketing', 'Legal', 'Other'];

// ─── EXPORT UTILITIES ────────────────────────────────────────────────────────

// Convert array of objects to CSV string
function toCSV(headers, rows) {
  const escape = (v) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.map(escape).join(',')];
  rows.forEach(row => lines.push(row.map(escape).join(',')));
  return lines.join('\n');
}

// Trigger browser file download
function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Export to Excel using raw XML SpreadsheetML (no library needed)
function exportToExcel(data, filters) {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const filterInfo = [
    filters.department ? `Department: ${filters.department}` : 'All Departments',
    filters.dateFrom ? `From: ${filters.dateFrom}` : '',
    filters.dateTo ? `To: ${filters.dateTo}` : '',
  ].filter(Boolean).join(' | ');

  const requests = data.recentRequests || [];
  const totalRequests = data.totals?.totalRequests || 0;
  const totalEstimated = Number(data.totals?.totalEstimated || 0);
  const totalActual = Number(data.totals?.totalActual || 0);
  const completionRate = totalRequests > 0
    ? Math.round((parseInt(data.byStatus?.find(s => s.status === 'completed')?.count || 0) / totalRequests) * 100)
    : 0;

  // Helper: styled cell
  const styleIdx = {
    title: 1, header: 2, normal: 3, number: 4, currency: 5,
    pending: 6, approved: 7, rejected: 8, purchased: 9, paid: 10, completed: 11,
    sectionHeader: 12, bold: 13,
  };

  const cell = (ref, value, style = 'normal', type = 'String') => {
    if (value === null || value === undefined || value === '') {
      return `<Cell ss:StyleID="${styleIdx[style]}"><Data ss:Type="String"></Data></Cell>`;
    }
    if (type === 'Number') {
      return `<Cell ss:StyleID="${styleIdx[style]}"><Data ss:Type="Number">${value}</Data></Cell>`;
    }
    return `<Cell ss:StyleID="${styleIdx[style]}"><Data ss:Type="String">${String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</Data></Cell>`;
  };

  const mergedCell = (value, style, merge) =>
    `<Cell ss:StyleID="${styleIdx[style]}" ss:MergeAcross="${merge}"><Data ss:Type="String">${String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</Data></Cell>`;

  const emptyCell = (style = 'normal') =>
    `<Cell ss:StyleID="${styleIdx[style]}"><Data ss:Type="String"></Data></Cell>`;

  const row = (...cells) => `<Row>${cells.join('')}</Row>`;
  const emptyRow = () => `<Row ss:Height="8"></Row>`;

  // ── Sheet 1: Summary ──────────────────────────────────────────────────────
  const summarySheet = `
<Worksheet ss:Name="Summary">
  <Table ss:DefaultColumnWidth="120">
    <Column ss:Width="200"/>
    <Column ss:Width="160"/>
    <Column ss:Width="160"/>
    <Column ss:Width="160"/>
    <Column ss:Width="160"/>

    ${row(mergedCell('STOCKREQ – Stock Requisition Report', 'title', 4))}
    ${row(mergedCell(`Generated: ${now.toLocaleString()}`, 'bold', 4))}
    ${row(mergedCell(`Filter: ${filterInfo || 'None'}`, 'normal', 4))}
    ${emptyRow()}

    ${row(mergedCell('SUMMARY STATISTICS', 'sectionHeader', 4))}
    ${row(cell('', 'header'), cell('Metric', 'header'), cell('Value', 'header'), cell('', 'header'), cell('', 'header'))}
    ${row(emptyCell('normal'), cell('Total Requests', 'bold'), cell(totalRequests, 'number', 'Number'), emptyCell(), emptyCell())}
    ${row(emptyCell('normal'), cell('Total Estimated Cost (RWF)', 'bold'), cell(totalEstimated, 'currency', 'Number'), emptyCell(), emptyCell())}
    ${row(emptyCell('normal'), cell('Total Actual Paid (RWF)', 'bold'), cell(totalActual, 'currency', 'Number'), emptyCell(), emptyCell())}
    ${row(emptyCell('normal'), cell('Completion Rate', 'bold'), cell(`${completionRate}%`, 'normal'), emptyCell(), emptyCell())}
    ${emptyRow()}

    ${row(mergedCell('REQUESTS BY STATUS', 'sectionHeader', 4))}
    ${row(cell('Status', 'header'), cell('Count', 'header'), cell('Percentage', 'header'), emptyCell('header'), emptyCell('header'))}
    ${(data.byStatus || []).map(s => {
      const pct = totalRequests > 0 ? ((parseInt(s.count) / totalRequests) * 100).toFixed(1) : '0.0';
      return row(cell(s.status.toUpperCase(), s.status), cell(s.count, 'number', 'Number'), cell(`${pct}%`, 'normal'), emptyCell(), emptyCell());
    }).join('\n')}
    ${emptyRow()}

    ${row(mergedCell('REQUESTS BY DEPARTMENT', 'sectionHeader', 4))}
    ${row(cell('Department', 'header'), cell('Count', 'header'), cell('Percentage', 'header'), emptyCell('header'), emptyCell('header'))}
    ${(data.byDepartment || []).map(d => {
      const pct = totalRequests > 0 ? ((parseInt(d.count) / totalRequests) * 100).toFixed(1) : '0.0';
      return row(cell(d.department || 'Unknown', 'bold'), cell(d.count, 'number', 'Number'), cell(`${pct}%`, 'normal'), emptyCell(), emptyCell());
    }).join('\n')}
    ${emptyRow()}

    ${row(mergedCell('REQUESTS BY PRIORITY', 'sectionHeader', 4))}
    ${row(cell('Priority', 'header'), cell('Count', 'header'), cell('Percentage', 'header'), emptyCell('header'), emptyCell('header'))}
    ${(data.byPriority || []).map(p => {
      const pct = totalRequests > 0 ? ((parseInt(p.count) / totalRequests) * 100).toFixed(1) : '0.0';
      return row(cell(p.priority.toUpperCase(), 'bold'), cell(p.count, 'number', 'Number'), cell(`${pct}%`, 'normal'), emptyCell(), emptyCell());
    }).join('\n')}
  </Table>
</Worksheet>`;

  // ── Sheet 2: All Requests ──────────────────────────────────────────────────
  const requestsSheet = `
<Worksheet ss:Name="All Requests">
  <Table ss:DefaultColumnWidth="120">
    <Column ss:Width="150"/>
    <Column ss:Width="180"/>
    <Column ss:Width="160"/>
    <Column ss:Width="130"/>
    <Column ss:Width="100"/>
    <Column ss:Width="100"/>
    <Column ss:Width="130"/>
    <Column ss:Width="130"/>
    <Column ss:Width="130"/>

    ${row(
      cell('Request #', 'header'),
      cell('Item Name', 'header'),
      cell('Requested By', 'header'),
      cell('Department', 'header'),
      cell('Priority', 'header'),
      cell('Status', 'header'),
      cell('Est. Cost (RWF)', 'header'),
      cell('Actual Cost (RWF)', 'header'),
      cell('Date Submitted', 'header'),
    )}
    ${requests.map((r, i) => row(
      cell(r.requestNumber, 'bold'),
      cell(r.itemName, 'normal'),
      cell(`${r.requestedBy?.firstName || ''} ${r.requestedBy?.lastName || ''}`.trim(), 'normal'),
      cell(r.department, 'normal'),
      cell(r.priority?.toUpperCase(), r.priority || 'normal'),
      cell(r.status?.toUpperCase(), r.status || 'normal'),
      cell(r.estimatedCost ? Number(r.estimatedCost) : '', 'currency', 'Number'),
      cell(r.actualCost ? Number(r.actualCost) : '', 'currency', 'Number'),
      cell(new Date(r.createdAt).toLocaleDateString(), 'normal'),
    )).join('\n')}
  </Table>
</Worksheet>`;

  // ── Sheet 3: Payment Tracking ──────────────────────────────────────────────
  const paidRequests = requests.filter(r => r.status === 'paid' || r.status === 'completed');
  const paymentsSheet = `
<Worksheet ss:Name="Payment Tracking">
  <Table ss:DefaultColumnWidth="130">
    <Column ss:Width="150"/>
    <Column ss:Width="180"/>
    <Column ss:Width="160"/>
    <Column ss:Width="130"/>
    <Column ss:Width="130"/>
    <Column ss:Width="130"/>

    ${row(
      cell('Request #', 'header'),
      cell('Item Name', 'header'),
      cell('Department', 'header'),
      cell('Est. Cost (RWF)', 'header'),
      cell('Actual Cost (RWF)', 'header'),
      cell('Status', 'header'),
    )}
    ${paidRequests.length === 0
      ? row(mergedCell('No paid/completed requests found for selected filters.', 'normal', 5))
      : paidRequests.map(r => row(
          cell(r.requestNumber, 'bold'),
          cell(r.itemName, 'normal'),
          cell(r.department, 'normal'),
          cell(r.estimatedCost ? Number(r.estimatedCost) : '', 'currency', 'Number'),
          cell(r.actualCost ? Number(r.actualCost) : '', 'currency', 'Number'),
          cell(r.status?.toUpperCase(), r.status || 'normal'),
        )).join('\n')
    }
    ${emptyRow()}
    ${row(
      mergedCell('TOTALS', 'sectionHeader', 2),
      emptyCell('sectionHeader'),
      cell(paidRequests.reduce((s, r) => s + Number(r.estimatedCost || 0), 0), 'currency', 'Number'),
      cell(paidRequests.reduce((s, r) => s + Number(r.actualCost || 0), 0), 'currency', 'Number'),
      emptyCell('sectionHeader'),
    )}
  </Table>
</Worksheet>`;

  // ── Styles ─────────────────────────────────────────────────────────────────
  const styles = `
<Styles>
  <Style ss:ID="1">
    <Font ss:Bold="1" ss:Size="14" ss:Color="#1F3864"/>
    <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
    <Interior ss:Color="#D6E4F0" ss:Pattern="Solid"/>
    <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#2E75B6"/></Borders>
  </Style>
  <Style ss:ID="2">
    <Font ss:Bold="1" ss:Size="10" ss:Color="#FFFFFF"/>
    <Interior ss:Color="#2E75B6" ss:Pattern="Solid"/>
    <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
    <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#1F3864"/></Borders>
  </Style>
  <Style ss:ID="3">
    <Font ss:Size="10" ss:Color="#333333"/>
    <Alignment ss:Vertical="Center" ss:WrapText="0"/>
    <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="4">
    <Font ss:Size="10" ss:Color="#333333"/>
    <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
    <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="5">
    <Font ss:Size="10" ss:Color="#065f46"/>
    <NumberFormat ss:Format="#,##0.00"/>
    <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
    <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="6"><Font ss:Bold="1" ss:Color="#92400e"/><Interior ss:Color="#fef3c7" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="7"><Font ss:Bold="1" ss:Color="#065f46"/><Interior ss:Color="#d1fae5" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="8"><Font ss:Bold="1" ss:Color="#991b1b"/><Interior ss:Color="#fee2e2" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="9"><Font ss:Bold="1" ss:Color="#1e40af"/><Interior ss:Color="#dbeafe" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="10"><Font ss:Bold="1" ss:Color="#5b21b6"/><Interior ss:Color="#ede9fe" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="11"><Font ss:Bold="1" ss:Color="#065f46"/><Interior ss:Color="#d1fae5" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="12">
    <Font ss:Bold="1" ss:Size="11" ss:Color="#FFFFFF"/>
    <Interior ss:Color="#1F3864" ss:Pattern="Solid"/>
    <Alignment ss:Vertical="Center"/>
  </Style>
  <Style ss:ID="13">
    <Font ss:Bold="1" ss:Size="10" ss:Color="#1A1A2E"/>
    <Alignment ss:Vertical="Center"/>
    <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
</Styles>`;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
          xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
          xmlns:x="urn:schemas-microsoft-com:office:excel">
  <DocumentProperties>
    <Title>StockReq Report - ${dateStr}</Title>
    <Author>StockReq System</Author>
    <Created>${now.toISOString()}</Created>
  </DocumentProperties>
  ${styles}
  ${summarySheet}
  ${requestsSheet}
  ${paymentsSheet}
</Workbook>`;

  downloadFile(xml, `StockReq_Report_${dateStr}.xls`, 'application/vnd.ms-excel');
}

// Export to CSV
function exportToCSV(data, filters) {
  const dateStr = new Date().toISOString().split('T')[0];
  const requests = data.recentRequests || [];
  const headers = ['Request #', 'Item Name', 'Requested By', 'Department', 'Priority', 'Status', 'Est. Cost (RWF)', 'Actual Cost (RWF)', 'Date Submitted', 'Description'];
  const rows = requests.map(r => [
    r.requestNumber,
    r.itemName,
    `${r.requestedBy?.firstName || ''} ${r.requestedBy?.lastName || ''}`.trim(),
    r.department,
    r.priority,
    r.status,
    r.estimatedCost || '',
    r.actualCost || '',
    new Date(r.createdAt).toLocaleDateString(),
    r.description || '',
  ]);
  downloadFile('\uFEFF' + toCSV(headers, rows), `StockReq_Requests_${dateStr}.csv`, 'text/csv;charset=utf-8;');
}

// Export summary CSV
function exportSummaryCSV(data) {
  const dateStr = new Date().toISOString().split('T')[0];
  const totalRequests = data.totals?.totalRequests || 0;
  let content = 'STOCKREQ SUMMARY REPORT\n';
  content += `Generated,${new Date().toLocaleString()}\n\n`;
  content += `Total Requests,${totalRequests}\n`;
  content += `Total Estimated Cost (RWF),${data.totals?.totalEstimated || 0}\n`;
  content += `Total Actual Paid (RWF),${data.totals?.totalActual || 0}\n\n`;
  content += 'STATUS BREAKDOWN\nStatus,Count,Percentage\n';
  (data.byStatus || []).forEach(s => {
    const pct = totalRequests > 0 ? ((parseInt(s.count) / totalRequests) * 100).toFixed(1) : '0.0';
    content += `${s.status},${s.count},${pct}%\n`;
  });
  content += '\nDEPARTMENT BREAKDOWN\nDepartment,Count,Percentage\n';
  (data.byDepartment || []).forEach(d => {
    const pct = totalRequests > 0 ? ((parseInt(d.count) / totalRequests) * 100).toFixed(1) : '0.0';
    content += `${d.department || 'Unknown'},${d.count},${pct}%\n`;
  });
  content += '\nPRIORITY BREAKDOWN\nPriority,Count,Percentage\n';
  (data.byPriority || []).forEach(p => {
    const pct = totalRequests > 0 ? ((parseInt(p.count) / totalRequests) * 100).toFixed(1) : '0.0';
    content += `${p.priority},${p.count},${pct}%\n`;
  });
  downloadFile('\uFEFF' + content, `StockReq_Summary_${dateStr}.csv`, 'text/csv;charset=utf-8;');
}

// Export to printable HTML (opens in new tab → Ctrl+P to save as PDF)
function exportToPrint(data, filters) {
  const now = new Date();
  const dateStr = now.toLocaleString();
  const filterInfo = [
    filters.department ? `Department: ${filters.department}` : 'All Departments',
    filters.dateFrom ? `From: ${filters.dateFrom}` : '',
    filters.dateTo ? `To: ${filters.dateTo}` : '',
  ].filter(Boolean).join(' | ');
  const requests = data.recentRequests || [];
  const totalRequests = data.totals?.totalRequests || 0;
  const completionRate = totalRequests > 0
    ? Math.round((parseInt(data.byStatus?.find(s => s.status === 'completed')?.count || 0) / totalRequests) * 100)
    : 0;

  const STATUS_BG = { pending: '#fef3c7', approved: '#d1fae5', rejected: '#fee2e2', purchased: '#dbeafe', paid: '#ede9fe', completed: '#d1fae5' };
  const STATUS_COLOR = { pending: '#92400e', approved: '#065f46', rejected: '#991b1b', purchased: '#1e40af', paid: '#5b21b6', completed: '#065f46' };

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<title>StockReq Report – ${now.toISOString().split('T')[0]}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 12px; color: #1a1a1a; padding: 24px; }
  .header { border-bottom: 3px solid #2E75B6; padding-bottom: 16px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
  .header h1 { font-size: 22px; color: #1F3864; font-weight: 700; }
  .header p { font-size: 11px; color: #666; margin-top: 3px; }
  .header .meta { text-align: right; font-size: 11px; color: #666; }
  .section-title { font-size: 13px; font-weight: 700; color: #1F3864; text-transform: uppercase; letter-spacing: 0.05em; margin: 20px 0 8px; padding: 6px 10px; background: #D6E4F0; border-left: 4px solid #2E75B6; }
  .stats-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 10px; margin-bottom: 16px; }
  .stat-box { border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 12px; }
  .stat-box .val { font-size: 18px; font-weight: 700; color: #1F3864; }
  .stat-box .lbl { font-size: 10px; color: #666; margin-top: 2px; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
  .mini-table { width: 100%; border-collapse: collapse; font-size: 11px; }
  .mini-table th { background: #2E75B6; color: white; padding: 5px 8px; text-align: left; font-size: 10px; text-transform: uppercase; }
  .mini-table td { padding: 5px 8px; border-bottom: 1px solid #f1f5f9; }
  .mini-table tr:nth-child(even) td { background: #f8fafc; }
  .badge { display: inline-block; padding: 2px 7px; border-radius: 10px; font-size: 10px; font-weight: 600; text-transform: uppercase; }
  table.main { width: 100%; border-collapse: collapse; font-size: 10.5px; margin-top: 8px; }
  table.main th { background: #1F3864; color: white; padding: 6px 8px; text-align: left; font-size: 10px; }
  table.main td { padding: 5px 8px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
  table.main tr:nth-child(even) td { background: #fafbfc; }
  .footer { margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 10px; display: flex; justify-content: space-between; font-size: 10px; color: #999; }
  @media print { body { padding: 12px; } @page { margin: 15mm; } }
</style>
</head>
<body>
<div class="header">
  <div>
    <h1>&#9632; StockReq</h1>
    <p>Internal Stock Requisition Management System – Report</p>
    <p style="margin-top:4px;color:#2E75B6;font-weight:600;">Filter: ${filterInfo || 'All Records'}</p>
  </div>
  <div class="meta">
    <p><strong>Generated:</strong> ${dateStr}</p>
    <p><strong>Total Records:</strong> ${requests.length}</p>
  </div>
</div>

<div class="stats-grid">
  <div class="stat-box"><div class="val">${totalRequests}</div><div class="lbl">Total Requests</div></div>
  <div class="stat-box"><div class="val">RWF ${Number(data.totals?.totalEstimated || 0).toLocaleString()}</div><div class="lbl">Total Estimated</div></div>
  <div class="stat-box"><div class="val">RWF ${Number(data.totals?.totalActual || 0).toLocaleString()}</div><div class="lbl">Total Actual Paid</div></div>
  <div class="stat-box"><div class="val">${completionRate}%</div><div class="lbl">Completion Rate</div></div>
</div>

<div class="two-col">
  <div>
    <div class="section-title">By Status</div>
    <table class="mini-table">
      <thead><tr><th>Status</th><th>Count</th><th>%</th></tr></thead>
      <tbody>
        ${(data.byStatus || []).map(s => {
          const pct = totalRequests > 0 ? ((parseInt(s.count) / totalRequests) * 100).toFixed(1) : '0.0';
          return `<tr><td><span class="badge" style="background:${STATUS_BG[s.status]||'#f1f5f9'};color:${STATUS_COLOR[s.status]||'#333'}">${s.status}</span></td><td><strong>${s.count}</strong></td><td>${pct}%</td></tr>`;
        }).join('')}
      </tbody>
    </table>
  </div>
  <div>
    <div class="section-title">By Department</div>
    <table class="mini-table">
      <thead><tr><th>Department</th><th>Count</th><th>%</th></tr></thead>
      <tbody>
        ${(data.byDepartment || []).map(d => {
          const pct = totalRequests > 0 ? ((parseInt(d.count) / totalRequests) * 100).toFixed(1) : '0.0';
          return `<tr><td>${d.department || 'Unknown'}</td><td><strong>${d.count}</strong></td><td>${pct}%</td></tr>`;
        }).join('')}
      </tbody>
    </table>
  </div>
</div>

<div class="section-title">All Requests (${requests.length})</div>
<table class="main">
  <thead>
    <tr>
      <th>Request #</th><th>Item Name</th><th>Requested By</th>
      <th>Department</th><th>Priority</th><th>Status</th>
      <th>Est. Cost (RWF)</th><th>Actual (RWF)</th><th>Date</th>
    </tr>
  </thead>
  <tbody>
    ${requests.map(r => `
    <tr>
      <td><strong>${r.requestNumber}</strong></td>
      <td>${r.itemName}</td>
      <td>${(r.requestedBy?.firstName || '') + ' ' + (r.requestedBy?.lastName || '')}</td>
      <td>${r.department}</td>
      <td><span class="badge" style="background:#f1f5f9;color:#333">${r.priority?.toUpperCase()}</span></td>
      <td><span class="badge" style="background:${STATUS_BG[r.status]||'#f1f5f9'};color:${STATUS_COLOR[r.status]||'#333'}">${r.status?.toUpperCase()}</span></td>
      <td style="text-align:right">${r.estimatedCost ? Number(r.estimatedCost).toLocaleString() : '—'}</td>
      <td style="text-align:right">${r.actualCost ? Number(r.actualCost).toLocaleString() : '—'}</td>
      <td>${new Date(r.createdAt).toLocaleDateString()}</td>
    </tr>`).join('')}
  </tbody>
</table>

<div class="footer">
  <span>StockReq – Internal Stock Requisition Management System</span>
  <span>Report generated on ${dateStr} | Confidential</span>
</div>
<script>window.onload = () => window.print();</script>
</body>
</html>`;

  const w = window.open('', '_blank');
  w.document.write(html);
  w.document.close();
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────

export default function Reports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');
  const [filters, setFilters] = useState({ department: '', dateFrom: '', dateTo: '' });

  useEffect(() => { fetchReports(); }, [filters]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
      const res = await API.get(`/requests/reports?${params}`);
      setData(res.data.data);
    } catch {
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = (e) => setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleExport = (type) => {
    if (!data) return toast.error('No data to export');
    setExporting(type);
    try {
      if (type === 'excel') {
        exportToExcel(data, filters);
        toast.success('Excel file downloaded!');
      } else if (type === 'csv') {
        exportToCSV(data, filters);
        toast.success('CSV file downloaded!');
      } else if (type === 'summary-csv') {
        exportSummaryCSV(data);
        toast.success('Summary CSV downloaded!');
      } else if (type === 'pdf') {
        exportToPrint(data, filters);
        toast.success('Print/PDF view opened — use Ctrl+P to save as PDF');
      }
    } catch (e) {
      toast.error('Export failed: ' + e.message);
    } finally {
      setTimeout(() => setExporting(''), 1000);
    }
  };

  const statusData = data?.byStatus?.map(s => ({ name: s.status, value: parseInt(s.count) })) || [];
  const deptData = data?.byDepartment?.map(d => ({ name: d.department || 'Unknown', count: parseInt(d.count) })) || [];
  const priorityData = data?.byPriority?.map(p => ({ name: p.priority, value: parseInt(p.count) })) || [];
  const totalRequests = parseInt(data?.totals?.totalRequests || 0);
  const completionRate = totalRequests > 0
    ? Math.round((parseInt(data?.byStatus?.find(s => s.status === 'completed')?.count || 0) / totalRequests) * 100)
    : 0;

  return (
    <Layout title="Reports & Analytics">
      {/* Page header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Reports & Analytics</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Overview of all stock requisition activity</p>
        </div>

        {/* Export buttons */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', alignSelf: 'center' }}>Export:</span>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleExport('excel')}
            disabled={loading || !!exporting}
            style={{ display: 'flex', alignItems: 'center', gap: 5, borderColor: '#16a34a', color: '#16a34a', fontWeight: 600 }}
          >
            {exporting === 'excel' ? '⏳' : '📊'} Excel (.xls)
          </button>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleExport('csv')}
            disabled={loading || !!exporting}
            style={{ display: 'flex', alignItems: 'center', gap: 5, borderColor: '#0891b2', color: '#0891b2', fontWeight: 600 }}
          >
            {exporting === 'csv' ? '⏳' : '📋'} Requests CSV
          </button>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleExport('summary-csv')}
            disabled={loading || !!exporting}
            style={{ display: 'flex', alignItems: 'center', gap: 5, borderColor: '#7c3aed', color: '#7c3aed', fontWeight: 600 }}
          >
            {exporting === 'summary-csv' ? '⏳' : '📄'} Summary CSV
          </button>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleExport('pdf')}
            disabled={loading || !!exporting}
            style={{ display: 'flex', alignItems: 'center', gap: 5, borderColor: '#dc2626', color: '#dc2626', fontWeight: 600 }}
          >
            {exporting === 'pdf' ? '⏳' : '🖨️'} Print / PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 20, padding: '14px 16px' }}>
        <div className="filters-bar" style={{ marginBottom: 0 }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, whiteSpace: 'nowrap' }}>Filter:</span>
          <select name="department" className="form-control" style={{ width: 'auto' }} value={filters.department} onChange={handleFilter}>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d || 'All Departments'}</option>)}
          </select>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>From:</label>
            <input type="date" name="dateFrom" className="form-control" style={{ width: 'auto' }} value={filters.dateFrom} onChange={handleFilter} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>To:</label>
            <input type="date" name="dateTo" className="form-control" style={{ width: 'auto' }} value={filters.dateTo} onChange={handleFilter} />
          </div>
          {Object.values(filters).some(Boolean) && (
            <button className="btn btn-secondary btn-sm" onClick={() => setFilters({ department: '', dateFrom: '', dateTo: '' })}>Clear</button>
          )}
          {Object.values(filters).some(Boolean) && (
            <span style={{ fontSize: 12, color: 'var(--primary-light)', fontWeight: 500 }}>
              ✓ Export will apply these filters
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="page-loader"><div className="spinner" /></div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="stats-grid" style={{ marginBottom: 24 }}>
            {[
              { label: 'Total Requests', value: totalRequests, color: '#dbeafe', iconColor: '#2563eb' },
              { label: 'Total Estimated', value: `RWF ${Number(data?.totals?.totalEstimated || 0).toLocaleString()}`, color: '#fef3c7', iconColor: '#d97706' },
              { label: 'Total Actual Paid', value: `RWF ${Number(data?.totals?.totalActual || 0).toLocaleString()}`, color: '#d1fae5', iconColor: '#059669' },
              { label: 'Completion Rate', value: `${completionRate}%`, color: '#ede9fe', iconColor: '#7c3aed' },
            ].map(s => (
              <div key={s.label} className="stat-card">
                <div className="stat-icon" style={{ background: s.color }}>
                  <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke={s.iconColor}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                </div>
                <div>
                  <div className="stat-value" style={{ fontSize: 22 }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
            <div className="card">
              <div className="card-header"><h3 className="card-title">Requests by Status</h3></div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={statusData} cx="50%" cy="50%" outerRadius={85} dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                      {statusData.map(entry => <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#94a3b8'} />)}
                    </Pie>
                    <Tooltip formatter={(v) => [v, 'Requests']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><h3 className="card-title">Requests by Priority</h3></div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={priorityData} cx="50%" cy="50%" outerRadius={85} dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                      {priorityData.map(entry => <Cell key={entry.name} fill={PRIORITY_COLORS[entry.name] || '#94a3b8'} />)}
                    </Pie>
                    <Tooltip formatter={(v) => [v, 'Requests']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3 className="card-title">Requests by Department</h3></div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={deptData} margin={{ top: 0, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Requests" fill="var(--primary-light)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Requests table */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">All Requests ({data?.recentRequests?.length || 0})</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" onClick={() => handleExport('excel')} disabled={!!exporting} style={{ color: '#16a34a', borderColor: '#16a34a' }}>
                  📊 Excel
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => handleExport('csv')} disabled={!!exporting} style={{ color: '#0891b2', borderColor: '#0891b2' }}>
                  📋 CSV
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => handleExport('pdf')} disabled={!!exporting} style={{ color: '#dc2626', borderColor: '#dc2626' }}>
                  🖨️ PDF
                </button>
              </div>
            </div>
            <div className="table-wrap">
              {!data?.recentRequests?.length ? (
                <div className="empty-state" style={{ padding: '40px 20px' }}>
                  <h3>No data</h3><p>No requests found for selected filters.</p>
                </div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Request #</th><th>Item</th><th>Requested By</th>
                      <th>Department</th><th>Priority</th><th>Status</th>
                      <th>Est. Cost</th><th>Actual Cost</th><th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentRequests.map(r => (
                      <tr key={r.id}>
                        <td><code style={{ fontSize: 11, background: '#f1f5f9', padding: '2px 5px', borderRadius: 3 }}>{r.requestNumber}</code></td>
                        <td style={{ fontWeight: 500 }}>{r.itemName}</td>
                        <td>{r.requestedBy?.firstName} {r.requestedBy?.lastName}</td>
                        <td>{r.department}</td>
                        <td><span className={`badge badge-${r.priority}`}>{r.priority}</span></td>
                        <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                        <td>{r.estimatedCost ? `RWF ${Number(r.estimatedCost).toLocaleString()}` : '—'}</td>
                        <td>{r.actualCost ? `RWF ${Number(r.actualCost).toLocaleString()}` : '—'}</td>
                        <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Export help box */}
          <div className="alert alert-info" style={{ marginTop: 16 }}>
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ flexShrink: 0 }}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <div>
              <strong>Export Guide:</strong>
              <span style={{ marginLeft: 6 }}>
                <strong>📊 Excel</strong> — 3 tabs (Summary, All Requests, Payment Tracking) with color coding, opens in Excel/LibreOffice.
                <strong style={{ marginLeft: 8 }}>📋 CSV</strong> — Raw data for Excel, Google Sheets, or databases.
                <strong style={{ marginLeft: 8 }}>🖨️ PDF</strong> — Opens print preview, press <kbd style={{ background: '#f1f5f9', padding: '1px 5px', borderRadius: 3, fontSize: 11 }}>Ctrl+P</kbd> then choose <em>"Save as PDF"</em>.
                All exports respect the active filters above.
              </span>
            </div>
          </div>
        </>
      )}
    </Layout>
  );
}
