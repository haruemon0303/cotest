/* export_import.js
 * JSON/CSV export & import utilities.
 */

(() => {
  const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const toCsvValue = (value) => {
    if (value === null || value === undefined) return '';
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    const escaped = text.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const logsToCsv = (logs) => {
    const headers = [
      'id',
      'createdAt',
      'updatedAt',
      'date',
      'timeStart',
      'timeEnd',
      'place',
      'attendees',
      'trigger',
      'preContext',
      'partnerSpeech',
      'partnerActionObserved',
      'mySpeech',
      'myProposal',
      'conflictPivot',
      'escalationTimeline',
      'result',
      'childImpact',
      'evidence_line',
      'evidence_screenshot',
      'evidence_audio',
      'evidence_photo',
      'evidence_otherText',
      'notes',
    ];

    const rows = logs.map((log) => {
      const evidence = log.evidence || {};
      return [
        log.id,
        log.createdAt,
        log.updatedAt,
        log.date,
        log.timeStart,
        log.timeEnd,
        log.place,
        (log.attendees || []).join(','),
        log.trigger,
        log.preContext,
        log.partnerSpeech,
        (log.partnerActionObserved || []).join(','),
        log.mySpeech,
        log.myProposal,
        log.conflictPivot,
        (log.escalationTimeline || []).join(','),
        log.result,
        log.childImpact,
        evidence.line ? 'true' : 'false',
        evidence.screenshot ? 'true' : 'false',
        evidence.audio ? 'true' : 'false',
        evidence.photo ? 'true' : 'false',
        evidence.otherText || '',
        log.notes,
      ];
    });

    const headerLine = headers.join(',');
    const dataLines = rows.map((row) => row.map(toCsvValue).join(','));
    return [headerLine, ...dataLines].join('\n');
  };

  const exportJson = (logs) => {
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `conflict-logs-${Date.now()}.json`);
    return blob;
  };

  const exportCsv = (logs) => {
    const bom = '\uFEFF';
    const csv = logsToCsv(logs);
    const blob = new Blob([bom + csv], { type: 'text/csv' });
    downloadBlob(blob, `conflict-logs-${Date.now()}.csv`);
    return blob;
  };

  const shareFile = async (blob, filename, title) => {
    if (!navigator.canShare || !navigator.share) return false;
    const file = new File([blob], filename, { type: blob.type });
    if (!navigator.canShare({ files: [file] })) return false;
    await navigator.share({ files: [file], title });
    return true;
  };

  window.exportImportAPI = {
    exportJson,
    exportCsv,
    shareFile,
  };
})();
