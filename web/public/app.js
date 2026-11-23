document.addEventListener('DOMContentLoaded', () => {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const selectedFileDiv = document.getElementById('selected-file');
  const extractBtn = document.getElementById('extract-btn');
  const progressCard = document.getElementById('progress-card');
  const progressBar = document.getElementById('progress-bar');
  const progressStatus = document.getElementById('progress-status');
  const resultCard = document.getElementById('result-card');
  const statPages = document.getElementById('stat-pages');
  const statEntries = document.getElementById('stat-entries');
  const previewBody = document.getElementById('preview-body');
  const downloadBtn = document.getElementById('download-btn');

  let currentFile = null;

  // Click to browse
  dropZone.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  });

  // Drag and drop handlers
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

  function handleFileSelected(file) {
    currentFile = file;
    selectedFileDiv.textContent = `Selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
    selectedFileDiv.classList.remove('hidden');
    extractBtn.disabled = false;
  }

  // Extract button click
  extractBtn.addEventListener('click', async () => {
    if (!currentFile) return;

    extractBtn.disabled = true;
    progressCard.classList.remove('hidden');
    resultCard.classList.add('hidden');
    progressBar.style.width = '5%';
    progressStatus.textContent = 'Connecting to extraction engine...';

    const jobId = 'job-' + Date.now() + '-' + Math.round(Math.random() * 1e6);

    // Initialize Server-Sent Events (SSE) for live streaming progress
    let eventSource = null;
    try {
      eventSource = new EventSource(`/api/progress/${jobId}`);
      eventSource.onmessage = (event) => {
        try {
          const update = JSON.parse(event.data);
          if (update.percent !== undefined) {
            progressBar.style.width = `${Math.min(100, Math.max(5, update.percent))}%`;
          }
          if (update.message) {
            progressStatus.textContent = update.message;
          }
        } catch {
          // ignore parse errors
        }
      };

      eventSource.onerror = () => {
        if (eventSource) {
          eventSource.close();
        }
      };
    } catch {
      // EventSource fallback
    }

    const formData = new FormData();
    formData.append('file', currentFile);
    formData.append('jobId', jobId);
    formData.append('pages', document.getElementById('pages-input').value.trim() || 'all');
    formData.append('format', document.getElementById('format-select').value);
    formData.append('layout', document.getElementById('layout-select').value);
    formData.append('preserveStyles', document.getElementById('preserve-styles').checked);
    formData.append('forceOcr', document.getElementById('force-ocr').checked);

    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Extraction failed');
      }

      progressBar.style.width = '100%';
      progressStatus.textContent = 'Extraction complete!';

      // Populate results
      statPages.textContent = data.totalPagesProcessed;
      statEntries.textContent = data.totalEntriesExtracted;
      const statConf = document.getElementById('stat-confidence');
      const statQual = document.getElementById('stat-quality');
      if (statConf) statConf.textContent = `${data.averageConfidence}%`;
      if (statQual) statQual.textContent = `${data.qualityRating} Quality`;

      previewBody.innerHTML = '';
      if (data.preview && data.preview.length > 0) {
        data.preview.forEach(item => {
          const row = document.createElement('tr');
          const tdEng = document.createElement('td');
          tdEng.textContent = item.english;
          const tdTam = document.createElement('td');
          tdTam.textContent = item.tamil;
          row.appendChild(tdEng);
          row.appendChild(tdTam);
          previewBody.appendChild(row);
        });
      }

      downloadBtn.href = data.downloadUrl;
      resultCard.classList.remove('hidden');
    } catch (err) {
      alert(`Error: ${err.message}`);
      progressStatus.textContent = `Failed: ${err.message}`;
    } finally {
      if (eventSource) {
        eventSource.close();
      }
      extractBtn.disabled = false;
    }
  });
});
