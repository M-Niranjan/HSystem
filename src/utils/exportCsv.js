/**
 * Export tabular records to a clean RFC-4180 CSV file for Excel / spreadsheet download.
 */
export const exportRecordsToCsv = (filename, columns = [], rows = []) => {
  if (!Array.isArray(rows) || rows.length === 0) return false;
  const escapeCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = columns.map((c) => escapeCell(c.label)).join(',');
  const dataLines = rows.map((row) =>
    columns
      .map((c) => {
        const value = typeof c.accessor === 'function' ? c.accessor(row) : row?.[c.key];
        return escapeCell(value);
      })
      .join(',')
  );

  const csvContent = [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
};
