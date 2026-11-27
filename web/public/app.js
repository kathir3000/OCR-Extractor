document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const dropZone = document.getElementById('drop-zone');
  const dropzoneEmpty = document.getElementById('dropzone-empty');
  const fileInput = document.getElementById('file-input');
  const fileCard = document.getElementById('file-card');
  const fileName = document.getElementById('file-name');
  const fileSizeText = document.getElementById('file-size-text');
  const fileTypeBadge = document.getElementById('file-type-badge');
  const filePreviewThumbnail = document.getElementById('file-preview-thumbnail');
  const removeFileBtn = document.getElementById('remove-file-btn');

  const pagesInput = document.getElementById('pages-input');
  const presetPills = document.querySelectorAll('.pill-btn');
  const formatTiles = document.querySelectorAll('.format-tiles .tile');
  const formatSelect = document.getElementById('format-select');
  const layoutOptions = document.querySelectorAll('.layout-option');
  const layoutSelect = document.getElementById('layout-select');
  const preserveStyles = document.getElementById('preserve-styles');
  const forceOcr = document.getElementById('force-ocr');
  const extractBtn = document.getElementById('extract-btn');

  const progressCard = document.getElementById('progress-card');
  const progressIcon = document.getElementById('progress-icon');
  const progressTitle = document.getElementById('progress-title');
  const progressBar = document.getElementById('progress-bar');
  const progressPercent = document.getElementById('progress-percent');
  const progressStatus = document.getElementById('progress-status');
  const elapsedTimer = document.getElementById('elapsed-timer');
  const orderedSteps = [
    document.getElementById('step-detect'),
    document.getElementById('step-enhance'),
    document.getElementById('step-ocr'),
    document.getElementById('step-pair')
  ];

  const stageToStepIndex = {
    detecting: 0,
    rasterizing: 0,
    preprocessing: 1,
    ocr: 2,
    pairing: 3,
    writing: 3,
    completed: 4
  };

  function updateStepper(stage) {
    const activeIdx = stageToStepIndex[stage] !== undefined ? stageToStepIndex[stage] : 0;
    orderedSteps.forEach((el, idx) => {
      if (!el) return;
      if (idx < activeIdx) {
        el.classList.remove('active');
        el.classList.add('completed');
      } else if (idx === activeIdx) {
        el.classList.remove('completed');
        el.classList.add('active');
      } else {
        el.classList.remove('active', 'completed');
      }
    });
  }

  function resetStepper() {
    orderedSteps.forEach((el, idx) => {
      if (!el) return;
      el.classList.remove('active', 'completed');
      if (idx === 0) el.classList.add('active');
    });
  }

  const resultCard = document.getElementById('result-card');
  const downloadBtn = document.getElementById('download-btn');
  const copyAllBtn = document.getElementById('copy-all-btn');
  const restartBtn = document.getElementById('restart-btn');
  const statPages = document.getElementById('stat-pages');
  const statEntries = document.getElementById('stat-entries');
  const statConfidence = document.getElementById('stat-confidence');
  const qualityPill = document.getElementById('quality-pill');
  const previewBody = document.getElementById('preview-body');
  const rawPreviewContent = document.getElementById('raw-preview-content');
  const previewSearch = document.getElementById('preview-search');
  const previewCountLabel = document.getElementById('preview-count-label');
  const previewTabs = document.querySelectorAll('.preview-tab');
  const historyBar = document.getElementById('history-bar');
  const jobHistorySelect = document.getElementById('job-history-select');

  let currentFile = null;
  let currentJobId = null;
  let timerInterval = null;
  let startTime = null;
  let rawExtractedText = '';
  let entriesData = [];

  function updateDownloadLink() {
    if (!currentJobId) return;
    const fmt = formatSelect.value || 'docx';
    const layout = layoutSelect.value || 'table';
    const styles = preserveStyles.checked ? 'true' : 'false';
    downloadBtn.href = `/api/export/${encodeURIComponent(currentJobId)}?format=${encodeURIComponent(fmt)}&layout=${encodeURIComponent(layout)}&preserveStyles=${styles}`;
    downloadBtn.removeAttribute('download');
    downloadBtn.querySelector('span').textContent = `Download ${fmt.toUpperCase()}`;
  }

  function showCompletedResults(data, statusMessage) {
    progressCard.classList.remove('hidden');
    updateStepper('completed');
    progressIcon.className = 'progress-done-icon';
    progressIcon.textContent = '✓';
    progressTitle.textContent = 'Extraction Complete';
    progressBar.style.width = '100%';
    progressPercent.textContent = '100%';
    progressStatus.textContent = statusMessage || 'Document successfully extracted!';

    currentJobId = data.jobId;
    statPages.textContent = `${data.totalPagesProcessed} / ${data.totalPagesProcessed}`;
    statEntries.textContent = data.totalEntriesExtracted;
    statConfidence.textContent = `${data.averageConfidence}%`;

    qualityPill.textContent = `${data.qualityRating} Quality (${data.averageConfidence}%)`;
    qualityPill.className = `badge ${data.qualityRating === 'High' ? 'badge-success' : 'badge-warning'}`;

    entriesData = data.preview || [];
    if (previewCountLabel) {
      if (entriesData.length < data.totalEntriesExtracted) {
        previewCountLabel.textContent = `Showing first ${entriesData.length} of ${data.totalEntriesExtracted} entries`;
      } else {
        previewCountLabel.textContent = `Showing all ${entriesData.length} entries`;
      }
    }
    renderTable(entriesData);

    rawExtractedText = entriesData.map(e => `${e.english}\n${e.tamil}\n---`).join('\n\n');
    rawPreviewContent.textContent = rawExtractedText;

    updateDownloadLink();

    resultCard.classList.remove('hidden');
    resultCard.scrollIntoView({ behavior: 'smooth' });
  }

  async function loadJobHistory() {
    if (!historyBar || !jobHistorySelect) return;
    try {
      const res = await fetch('/api/jobs');
      if (!res.ok) return;
      const { jobs } = await res.json();
      if (!jobs || jobs.length === 0) {
        historyBar.classList.add('hidden');
        return;
      }

      jobHistorySelect.innerHTML = '<option value="">-- Select a saved extraction to export --</option>';
      jobs.forEach(job => {
        const opt = document.createElement('option');
        opt.value = job.jobId;
        const dt = new Date(job.createdAt);
        const timeStr = isNaN(dt.getTime())
          ? ''
          : dt.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        const statusTag = job.status !== 'completed' ? ' (partial)' : '';
        opt.textContent = `${job.originalName} · ${job.completedPagesCount}/${job.totalTargetPages} pages${statusTag} · ${timeStr}`;
        jobHistorySelect.appendChild(opt);
      });
      historyBar.classList.remove('hidden');
    } catch {
      // ignore history fetch errors
    }
  }

  if (jobHistorySelect) {
    jobHistorySelect.addEventListener('change', async (e) => {
      const selectedJobId = e.target.value;
      if (!selectedJobId) return;
      try {
        const res = await fetch(`/api/jobs/${encodeURIComponent(selectedJobId)}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to load job');
        }
        clearInterval(timerInterval);
        elapsedTimer.textContent = 'Saved';
        showCompletedResults(data, `Loaded saved extraction: ${data.originalName}`);
      } catch (err) {
        alert(`Error loading saved job: ${err.message}`);
      }
    });
  }

  loadJobHistory();
  dropZone.addEventListener('click', (e) => {
    if (e.target.closest('#remove-file-btn')) return;
    if (!currentFile) fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  });

  removeFileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resetFileSelection();
  });

  function handleFileSelected(file) {
    currentFile = file;
    fileName.textContent = file.name;
    fileSizeText.textContent = `${(file.size / (1024 * 1024)).toFixed(2)} MB`;

    const ext = file.name.split('.').pop().toUpperCase();
    fileTypeBadge.textContent = ext;

    // Show image thumbnail preview if image
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        filePreviewThumbnail.innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:4px;">`;
      };
      reader.readAsDataURL(file);
    } else {
      filePreviewThumbnail.innerHTML = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>`;
    }

    dropzoneEmpty.classList.add('hidden');
    fileCard.classList.remove('hidden');
    extractBtn.disabled = false;
  }

  function resetFileSelection() {
    currentFile = null;
    fileInput.value = '';
    dropzoneEmpty.classList.remove('hidden');
    fileCard.classList.add('hidden');
    extractBtn.disabled = true;
  }

  // 2. Preset Pills
  presetPills.forEach(pill => {
    pill.addEventListener('click', () => {
      presetPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      pagesInput.value = pill.dataset.range;
    });
  });

  pagesInput.addEventListener('input', () => {
    presetPills.forEach(p => p.classList.remove('active'));
  });

  // 3. Format Tile Selection
  formatTiles.forEach(tile => {
    tile.addEventListener('click', () => {
      formatTiles.forEach(t => t.classList.remove('active'));
      tile.classList.add('active');
      formatSelect.value = tile.dataset.format;
      updateDownloadLink();
    });
  });

  // 4. Layout Radio Selection
  layoutOptions.forEach(opt => {
    opt.addEventListener('click', () => {
      layoutOptions.forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      const radio = opt.querySelector('input[type="radio"]');
      radio.checked = true;
      layoutSelect.value = radio.value;
      updateDownloadLink();
    });
  });

  if (preserveStyles) {
    preserveStyles.addEventListener('change', updateDownloadLink);
  }

  // 5. Start Extraction
  extractBtn.addEventListener('click', async () => {
    if (!currentFile) return;

    extractBtn.disabled = true;
    resetStepper();
    progressCard.classList.remove('hidden');
    resultCard.classList.add('hidden');
    progressIcon.className = 'spinner-pulse';
    progressIcon.textContent = '';
    progressTitle.textContent = 'Processing Document';
    progressBar.style.width = '5%';
    progressPercent.textContent = '5%';
    progressStatus.textContent = 'Initializing extraction pipeline...';
    statPages.textContent = '0 / --';
    statEntries.textContent = '0';
    statConfidence.textContent = '--';
    qualityPill.classList.add('hidden');

    // Start timer
    startTime = Date.now();
    timerInterval = setInterval(updateTimer, 1000);

    const jobId = `job-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    let donePagesCount = 0;

    // Real-time SSE progress
    let eventSource = null;
    try {
      eventSource = new EventSource(`/api/progress/${jobId}`);
      eventSource.onmessage = (event) => {
        try {
          const update = JSON.parse(event.data);
          if (update.percent !== undefined) {
            const p = Math.min(100, Math.max(5, update.percent));
            progressBar.style.width = `${p}%`;
            progressPercent.textContent = `${p}%`;
          }
          if (update.message) {
            progressStatus.textContent = update.message;
          }
          if (update.stage) {
            updateStepper(update.stage);
          }
          if (update.completedPagesCount !== undefined) {
            donePagesCount = update.completedPagesCount;
          }
          if (update.totalPages !== undefined) {
            statPages.textContent = `${donePagesCount} / ${update.totalPages}`;
          }
          if (update.entriesExtracted !== undefined) {
            statEntries.textContent = update.entriesExtracted;
          }
          if (update.averageConfidence !== undefined) {
            statConfidence.textContent = `${update.averageConfidence}%`;
          }
        } catch {
          // ignore
        }
      };

      eventSource.onerror = () => {
        if (eventSource) eventSource.close();
      };
    } catch {
      // ignore
    }

    const formData = new FormData();
    formData.append('file', currentFile);
    formData.append('jobId', jobId);
    formData.append('pages', pagesInput.value.trim() || 'all');
    formData.append('format', formatSelect.value);
    formData.append('layout', layoutSelect.value);
    formData.append('preserveStyles', preserveStyles.checked);
    formData.append('forceOcr', forceOcr.checked);

    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Extraction failed');
      }

      showCompletedResults(data, 'Document successfully extracted!');
      loadJobHistory();
    } catch (err) {
      progressIcon.className = 'progress-error-icon';
      progressIcon.textContent = '!';
      progressTitle.textContent = 'Extraction Failed';
      alert(`Error: ${err.message}`);
      progressStatus.textContent = `Failed: ${err.message}`;
    } finally {
      clearInterval(timerInterval);
      if (eventSource) eventSource.close();
      extractBtn.disabled = false;
    }
  });

  function updateTimer() {
    const elapsedSec = Math.floor((Date.now() - startTime) / 1000);
    const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const secs = String(elapsedSec % 60).padStart(2, '0');
    elapsedTimer.textContent = `${mins}:${secs}`;
  }

  function renderTable(entries) {
    previewBody.innerHTML = '';
    if (!entries || entries.length === 0) {
      previewBody.innerHTML = '<tr><td colspan="2" style="text-align:center;color:#94a3b8;padding:2rem;">No matching entries found</td></tr>';
      return;
    }

    entries.forEach(item => {
      const row = document.createElement('tr');
      const tdEng = document.createElement('td');
      tdEng.innerHTML = escapeHtml(item.english).replace(/\n/g, '<br>');
      const tdTam = document.createElement('td');
      tdTam.innerHTML = escapeHtml(item.tamil).replace(/\n/g, '<br>');
      row.appendChild(tdEng);
      row.appendChild(tdTam);
      previewBody.appendChild(row);
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // 6. Search Filter
  previewSearch.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    if (!query) {
      renderTable(entriesData);
      return;
    }
    const filtered = entriesData.filter(item =>
      item.english.toLowerCase().includes(query) ||
      item.tamil.toLowerCase().includes(query)
    );
    renderTable(filtered);
  });

  // 7. Preview Tabs
  previewTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      previewTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      const activePane = document.getElementById(`tab-${tab.dataset.tab}`);
      if (activePane) activePane.classList.add('active');
    });
  });

  // 8. Copy All Button
  copyAllBtn.addEventListener('click', async () => {
    if (!rawExtractedText) return;
    try {
      await navigator.clipboard.writeText(rawExtractedText);
      const span = copyAllBtn.querySelector('span');
      const orig = span.textContent;
      span.textContent = 'Copied! ✓';
      setTimeout(() => { span.textContent = orig; }, 2000);
    } catch {
      alert('Unable to copy to clipboard.');
    }
  });

  // 9. Restart
  restartBtn.addEventListener('click', () => {
    resultCard.classList.add('hidden');
    progressCard.classList.add('hidden');
    resetStepper();
    resetFileSelection();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});
