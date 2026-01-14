/* app.js
 * Main application logic.
 * - SPA-like section switching
 * - CRUD for logs
 * - Search/filter
 * - Export/import integration
 */

(() => {
  const sections = document.querySelectorAll('.app-section');
  const navButtons = document.querySelectorAll('.nav-button');
  const modeButtons = document.querySelectorAll('.toggle-button');
  const detailPanel = document.getElementById('detail-panel');
  const detailBody = document.getElementById('detail-body');
  const detailEdit = document.getElementById('detail-edit');
  const detailDelete = document.getElementById('detail-delete');
  const listElement = document.getElementById('log-list');
  const listEmpty = document.getElementById('list-empty');
  const logForm = document.getElementById('log-form');
  const quickAddButton = document.getElementById('quick-add');
  const cancelEditButton = document.getElementById('cancel-edit');
  const formTitle = document.getElementById('form-title');

  const searchForm = document.getElementById('search-form');
  const searchResult = document.getElementById('search-result');
  const searchReset = document.getElementById('search-reset');

  const exportJsonButton = document.getElementById('export-json');
  const exportCsvButton = document.getElementById('export-csv');
  const importInput = document.getElementById('import-json');
  const importRunButton = document.getElementById('import-run');
  const deleteAllButton = document.getElementById('delete-all');
  const shareBlock = document.getElementById('share-block');
  const shareLatestButton = document.getElementById('share-latest');

  let logs = [];
  let activeMode = 'quick';
  let lastExportBlob = null;

  const escapeHTML = (value) =>
    String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const switchSection = (targetId) => {
    sections.forEach((section) => section.classList.toggle('is-active', section.id === targetId));
    navButtons.forEach((button) =>
      button.classList.toggle('is-active', button.dataset.target === targetId),
    );
    if (targetId !== 'section-list') {
      detailPanel.hidden = true;
    }
  };

  const setMode = (mode) => {
    activeMode = mode;
    modeButtons.forEach((button) =>
      button.classList.toggle('is-active', button.dataset.mode === mode),
    );
    document.querySelectorAll('.mode-section').forEach((section) => {
      section.style.display = mode === 'detail' ? 'grid' : 'none';
    });
  };

  const generateId = (dateValue, timeValue) => {
    const date = dateValue || new Date().toISOString().slice(0, 10);
    const time = timeValue || new Date().toISOString().slice(11, 16);
    const base = `${date.replace(/-/g, '')}-${time.replace(':', '')}`;
    if (!logs.find((log) => log.id === base)) return base;
    return `${base}-${Math.random().toString(36).slice(2, 6)}`;
  };

  const mapEvidence = (formData) => ({
    line: formData.get('evidenceLine') === 'on',
    screenshot: formData.get('evidenceScreenshot') === 'on',
    audio: formData.get('evidenceAudio') === 'on',
    photo: formData.get('evidencePhoto') === 'on',
    otherText: formData.get('evidenceOtherText') || '',
  });

  const mapArrayField = (formData, key) =>
    formData
      .getAll(key)
      .map((value) => value.trim())
      .filter(Boolean);

  const formToLog = (formData) => {
    const now = new Date().toISOString();
    const createdAt = formData.get('createdAt') || now;
    const id = formData.get('id') || generateId(formData.get('date'), formData.get('timeStart'));
    const escalationRaw = formData.get('escalationTimeline') || '';
    return {
      id,
      createdAt,
      updatedAt: now,
      date: formData.get('date') || now.slice(0, 10),
      timeStart: formData.get('timeStart') || '',
      timeEnd: formData.get('timeEnd') || '',
      place: formData.get('place') || '',
      attendees: mapArrayField(formData, 'attendees'),
      trigger: formData.get('trigger') || '',
      preContext: formData.get('preContext') || '',
      partnerSpeech: formData.get('partnerSpeech') || '',
      partnerActionObserved: mapArrayField(formData, 'partnerActionObserved'),
      mySpeech: formData.get('mySpeech') || '',
      myProposal: formData.get('myProposal') || '',
      conflictPivot: formData.get('conflictPivot') || '',
      escalationTimeline: escalationRaw
        ? escalationRaw.split(',').map((item) => item.trim()).filter(Boolean)
        : [],
      result: formData.get('result') || '',
      childImpact: formData.get('childImpact') || 'なし',
      evidence: mapEvidence(formData),
      notes: formData.get('notes') || '',
    };
  };

  const resetForm = () => {
    logForm.reset();
    logForm.querySelector('[name="id"]').value = '';
    logForm.querySelector('[name="createdAt"]').value = '';
    formTitle.textContent = '追加';
    cancelEditButton.hidden = true;
    setMode('quick');
  };

  const fillForm = (log) => {
    resetForm();
    formTitle.textContent = '編集';
    cancelEditButton.hidden = false;
    logForm.querySelector('[name="id"]').value = log.id;
    logForm.querySelector('[name="createdAt"]').value = log.createdAt;
    logForm.querySelector('[name="date"]').value = log.date;
    logForm.querySelector('[name="timeStart"]').value = log.timeStart;
    logForm.querySelector('[name="timeEnd"]').value = log.timeEnd;
    logForm.querySelector('[name="place"]').value = log.place;
    logForm.querySelector('[name="trigger"]').value = log.trigger;
    logForm.querySelector('[name="preContext"]').value = log.preContext;
    logForm.querySelector('[name="partnerSpeech"]').value = log.partnerSpeech;
    logForm.querySelector('[name="mySpeech"]').value = log.mySpeech;
    logForm.querySelector('[name="myProposal"]').value = log.myProposal;
    logForm.querySelector('[name="conflictPivot"]').value = log.conflictPivot;
    logForm.querySelector('[name="escalationTimeline"]').value =
      (log.escalationTimeline || []).join(',');
    logForm.querySelector('[name="result"]').value = log.result;
    logForm.querySelector('[name="childImpact"]').value = log.childImpact || 'なし';
    logForm.querySelector('[name="notes"]').value = log.notes;
    logForm.querySelector('[name="evidenceOtherText"]').value = log.evidence?.otherText || '';

    logForm
      .querySelectorAll('input[name="attendees"]')
      .forEach((input) => (input.checked = (log.attendees || []).includes(input.value)));
    logForm
      .querySelectorAll('input[name="partnerActionObserved"]')
      .forEach((input) =>
        (input.checked = (log.partnerActionObserved || []).includes(input.value)),
      );
    logForm.querySelector('[name="evidenceLine"]').checked = log.evidence?.line || false;
    logForm.querySelector('[name="evidenceScreenshot"]').checked = log.evidence?.screenshot || false;
    logForm.querySelector('[name="evidenceAudio"]').checked = log.evidence?.audio || false;
    logForm.querySelector('[name="evidencePhoto"]').checked = log.evidence?.photo || false;

    setMode('detail');
  };

  const renderList = () => {
    listElement.innerHTML = '';
    listEmpty.style.display = logs.length ? 'none' : 'block';
    logs.forEach((log) => {
      const item = document.createElement('li');
      item.className = 'log-item';
      const button = document.createElement('button');
      button.type = 'button';
      button.innerHTML = `
        <div class="log-item-title">${escapeHTML(log.date)} ${escapeHTML(
        log.timeStart || '',
      )}</div>
        <div class="log-item-meta">
          <span>トリガー: ${escapeHTML(log.trigger || '未記入')}</span>
          <span>結果: ${escapeHTML(log.result || '未記入')}</span>
          <span>子影響: ${escapeHTML(log.childImpact || '未記入')}</span>
        </div>
      `;
      button.addEventListener('click', () => showDetail(log.id));
      item.appendChild(button);
      listElement.appendChild(item);
    });
  };

  const createTags = (values) =>
    (values || [])
      .map((value) => `<span class="tag">${escapeHTML(value)}</span>`)
      .join('');

  const formatDetailRow = (title, content, emphasize = false) => {
    if (!content) return '';
    const className = emphasize ? 'detail-highlight' : '';
    return `<div class="detail-row ${className}"><h4>${title}</h4><div>${content}</div></div>`;
  };

  const showDetail = (id) => {
    const log = logs.find((item) => item.id === id);
    if (!log) return;
    detailPanel.hidden = false;
    detailPanel.dataset.id = id;

    const evidence = log.evidence || {};
    const evidenceText = [
      evidence.line ? 'LINE' : '',
      evidence.screenshot ? 'スクショ' : '',
      evidence.audio ? '音声' : '',
      evidence.photo ? '写真' : '',
      evidence.otherText || '',
    ]
      .filter(Boolean)
      .join(' / ');

    detailBody.innerHTML = `
      ${formatDetailRow(
        '日時',
        `${escapeHTML(log.date)} ${escapeHTML(log.timeStart || '')}〜${escapeHTML(
          log.timeEnd || '',
        )}`,
      )}
      ${formatDetailRow('場所', escapeHTML(log.place))}
      ${formatDetailRow('参加者', createTags(log.attendees))}
      ${formatDetailRow('トリガー', escapeHTML(log.trigger), true)}
      ${formatDetailRow('直前状況', escapeHTML(log.preContext))}
      ${formatDetailRow('相手の言動 原文', `<div class="quote">${
        escapeHTML(log.partnerSpeech || '未記入')
      }</div>`)}
      ${formatDetailRow('観測（行動）', createTags(log.partnerActionObserved))}
      ${formatDetailRow('あなたの返答 原文', `<div class="quote">${
        escapeHTML(log.mySpeech || '未記入')
      }</div>`)}
      ${formatDetailRow('提案/代案 原文', `<div class="quote">${
        escapeHTML(log.myProposal || '未記入')
      }</div>`)}
      ${formatDetailRow('揉め起点 原文', `<div class="quote">${
        escapeHTML(log.conflictPivot || '未記入')
      }</div>`)}
      ${formatDetailRow(
        'エスカレーション',
        createTags(log.escalationTimeline || []),
      )}
      ${formatDetailRow('結果', escapeHTML(log.result), true)}
      ${formatDetailRow('子への影響', escapeHTML(log.childImpact), true)}
      ${formatDetailRow('証拠', escapeHTML(evidenceText || 'なし'), true)}
      ${formatDetailRow('補足', escapeHTML(log.notes))}
    `;
  };

  const renderSearchResults = (items) => {
    if (!items.length) {
      searchResult.innerHTML = '<p class="empty-state">該当するログがありません。</p>';
      return;
    }
    const list = document.createElement('ul');
    list.className = 'log-list';
    items.forEach((log) => {
      const li = document.createElement('li');
      li.className = 'log-item';
      li.innerHTML = `
        <div class="log-item-title">${escapeHTML(log.date)} ${escapeHTML(
        log.timeStart || '',
      )}</div>
        <div class="log-item-meta">
          <span>トリガー: ${escapeHTML(log.trigger || '未記入')}</span>
          <span>結果: ${escapeHTML(log.result || '未記入')}</span>
          <span>子影響: ${escapeHTML(log.childImpact || '未記入')}</span>
        </div>
      `;
      list.appendChild(li);
    });
    searchResult.innerHTML = '';
    searchResult.appendChild(list);
  };

  const loadLogs = async () => {
    await storageAPI.initDemoIfEmpty();
    logs = await storageAPI.getAllLogs();
    renderList();
  };

  logForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(logForm);
    const log = formToLog(formData);
    await storageAPI.saveLog(log);
    logs = await storageAPI.getAllLogs();
    renderList();
    showDetail(log.id);
    resetForm();
    switchSection('section-list');
  });

  cancelEditButton.addEventListener('click', () => {
    resetForm();
    switchSection('section-list');
  });

  quickAddButton.addEventListener('click', () => {
    resetForm();
    switchSection('section-add');
  });

  navButtons.forEach((button) => {
    button.addEventListener('click', () => switchSection(button.dataset.target));
  });

  modeButtons.forEach((button) => {
    button.addEventListener('click', () => setMode(button.dataset.mode));
  });

  detailEdit.addEventListener('click', () => {
    const id = detailPanel.dataset.id;
    const log = logs.find((item) => item.id === id);
    if (!log) return;
    fillForm(log);
    switchSection('section-add');
  });

  detailDelete.addEventListener('click', async () => {
    const id = detailPanel.dataset.id;
    if (!id) return;
    if (!window.confirm('このログを削除しますか？')) return;
    await storageAPI.deleteLog(id);
    logs = await storageAPI.getAllLogs();
    renderList();
    detailPanel.hidden = true;
  });

  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(searchForm);
    const keyword = (formData.get('keyword') || '').toLowerCase();
    const from = formData.get('from');
    const to = formData.get('to');
    const trigger = formData.get('trigger');
    const result = formData.get('result');
    const childImpact = formData.get('childImpact');

    const filtered = logs.filter((log) => {
      if (from && log.date < from) return false;
      if (to && log.date > to) return false;
      if (trigger && log.trigger !== trigger) return false;
      if (result && log.result !== result) return false;
      if (childImpact && log.childImpact !== childImpact) return false;
      if (keyword) {
        const stack = [
          log.preContext,
          log.partnerSpeech,
          log.mySpeech,
          log.myProposal,
          log.conflictPivot,
          log.notes,
        ]
          .join(' ')
          .toLowerCase();
        if (!stack.includes(keyword)) return false;
      }
      return true;
    });

    renderSearchResults(filtered);
  });

  searchReset.addEventListener('click', () => {
    searchForm.reset();
    searchResult.innerHTML = '';
  });

  exportJsonButton.addEventListener('click', async () => {
    const data = await storageAPI.getAllLogs();
    lastExportBlob = exportImportAPI.exportJson(data);
    if (shareBlock && navigator.canShare) shareBlock.hidden = false;
  });

  exportCsvButton.addEventListener('click', async () => {
    const data = await storageAPI.getAllLogs();
    lastExportBlob = exportImportAPI.exportCsv(data);
    if (shareBlock && navigator.canShare) shareBlock.hidden = false;
  });

  shareLatestButton.addEventListener('click', async () => {
    if (!lastExportBlob) return;
    const filename = lastExportBlob.type === 'text/csv' ? 'conflict-logs.csv' : 'conflict-logs.json';
    try {
      await exportImportAPI.shareFile(lastExportBlob, filename, '夫婦の諍いログ記録');
    } catch (error) {
      console.error(error);
      alert('共有に失敗しました。');
    }
  });

  importRunButton.addEventListener('click', async () => {
    const file = importInput.files[0];
    if (!file) {
      alert('JSONファイルを選択してください。');
      return;
    }
    const text = await file.text();
    let data = [];
    try {
      data = JSON.parse(text);
      if (!Array.isArray(data)) throw new Error('JSON must be an array');
    } catch (error) {
      alert('JSONの形式が正しくありません。');
      return;
    }

    const mode = document.querySelector('input[name="importMode"]:checked').value;
    if (mode === 'replace') {
      if (!window.confirm('既存データを削除し、インポート内容で置換しますか？')) return;
      await storageAPI.clearLogs();
    }

    for (const log of data) {
      if (!log.id) {
        log.id = generateId(log.date, log.timeStart);
      }
      if (!log.createdAt) log.createdAt = new Date().toISOString();
      if (!log.updatedAt) log.updatedAt = log.createdAt;
      if (!log.childImpact) log.childImpact = 'なし';
      if (!log.evidence) {
        log.evidence = { line: false, screenshot: false, audio: false, photo: false, otherText: '' };
      }
      await storageAPI.saveLog(log);
    }

    logs = await storageAPI.getAllLogs();
    renderList();
    alert('インポートが完了しました。');
  });

  deleteAllButton.addEventListener('click', async () => {
    if (!window.confirm('全データを削除しますか？')) return;
    if (!window.confirm('本当に削除します。元に戻せません。よろしいですか？')) return;
    await storageAPI.clearLogs();
    logs = await storageAPI.getAllLogs();
    renderList();
    detailPanel.hidden = true;
  });

  const registerServiceWorker = () => {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch((error) => console.error(error));
    });
  };

  setMode('quick');
  loadLogs();
  registerServiceWorker();
})();
