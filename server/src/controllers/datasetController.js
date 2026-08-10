const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');

const builtinPath = path.resolve(__dirname, '../../../data/messages.json');
const uploadedPath = path.resolve(__dirname, '../../../data/uploaded_dataset.json');
const resultsPath = path.resolve(__dirname, '../../../data/results.json');

const ALLOWED_CATEGORIES = new Set([
  'Billing',
  'Account',
  'Technical Support',
  'Refund',
  'Product Information',
  'Complaint',
  'Security',
  'Out of Scope',
  'General Inquiry'
]);

const ALLOWED_PRIORITIES = new Set(['P0', 'P1', 'P2', 'P3']);
const ALLOWED_COLUMNS = new Set(['id', 'message', 'category', 'priority', 'needs_human']);

/**
 * Helper to get current active dataset messages list.
 */
function getActiveDataset() {
  if (fs.existsSync(uploadedPath)) {
    try {
      const raw = fs.readFileSync(uploadedPath, 'utf-8');
      return { source: 'uploaded', msgs: JSON.parse(raw) };
    } catch (err) {
      console.error('Failed to read uploaded_dataset.json, falling back to builtin:', err.message);
    }
  }
  const raw = fs.readFileSync(builtinPath, 'utf-8');
  return { source: 'builtin', msgs: JSON.parse(raw) };
}

/**
 * GET /api/dataset/messages
 * Returns active dataset messages (builtin or uploaded) with processed results if available.
 */
function getAll(req, res) {
  try {
    const { source, msgs } = getActiveDataset();
    let results = [];
    if (fs.existsSync(resultsPath)) {
      try {
        results = JSON.parse(fs.readFileSync(resultsPath, 'utf-8'));
      } catch (e) {
        results = [];
      }
    }

    const merged = msgs.map((m) => {
      const entry = results.find((r) => r.id === m.id);
      return {
        ...m,
        result: entry ? entry.result : (m.result || null),
        _source: source
      };
    });

    res.setHeader('X-Dataset-Source', source);
    res.json(merged);
  } catch (err) {
    console.error('getAll dataset error:', err);
    res.status(500).json({ error: 'Failed to load dataset' });
  }
}

/**
 * GET /api/dataset/messages/:id
 * Returns a single message from active dataset and its processed result.
 */
function getById(req, res) {
  const id = parseInt(req.params.id, 10);
  try {
    const { source, msgs } = getActiveDataset();
    const msg = msgs.find((m) => m.id === id);
    if (!msg) return res.status(404).json({ error: 'Message not found in active dataset' });

    let result = null;
    if (fs.existsSync(resultsPath)) {
      try {
        const results = JSON.parse(fs.readFileSync(resultsPath, 'utf-8'));
        const entry = results.find((r) => r.id === id);
        if (entry) result = entry.result;
      } catch (e) {}
    }

    res.json({ ...msg, result: result || msg.result || null, _source: source });
  } catch (err) {
    console.error('getById dataset error:', err);
    res.status(500).json({ error: 'Failed to retrieve message' });
  }
}

/**
 * POST /api/dataset/upload
 * Process uploaded CSV dataset file (multipart/form-data).
 */
function uploadCsv(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded. Please attach a CSV file.' });
  }

  const origName = (req.file.originalname || '').toLowerCase();
  const mimeType = (req.file.mimetype || '').toLowerCase();

  if (!origName.endsWith('.csv') && !mimeType.includes('csv') && !mimeType.includes('plain') && !mimeType.includes('excel')) {
    return res.status(400).json({ error: 'Uploaded file must be a CSV dataset file (.csv).' });
  }

  const csvBuffer = req.file.buffer;
  if (!csvBuffer || csvBuffer.length === 0) {
    return res.status(400).json({ error: 'Uploaded CSV file is empty.' });
  }

  let records;
  try {
    records = parse(csvBuffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    });
  } catch (parseErr) {
    console.error('CSV parse error:', parseErr.message);
    return res.status(400).json({ error: 'Unable to parse CSV file. Ensure valid headers and formatting.' });
  }

  if (!Array.isArray(records) || records.length === 0) {
    return res.status(400).json({ error: 'No valid data records found in CSV file.' });
  }

  // Row count limit check (max 1000 rows)
  if (records.length > 1000) {
    return res.status(400).json({ error: 'CSV file exceeds maximum allowed limit of 1000 rows.' });
  }

  // Header validation check
  const sampleRow = records[0];
  const csvHeaders = Object.keys(sampleRow).map((k) => k.trim().toLowerCase());
  const unknownHeader = csvHeaders.find((h) => !ALLOWED_COLUMNS.has(h));

  if (unknownHeader) {
    return res.status(400).json({
      error: `Unknown CSV column header '${unknownHeader}'. Allowed headers: id, message, category, priority, needs_human.`
    });
  }

  // Case-insensitive check for 'message' column header
  const messageKey = Object.keys(sampleRow).find((k) => k.trim().toLowerCase() === 'message');
  if (!messageKey) {
    return res.status(400).json({ error: "CSV must contain a 'message' column." });
  }

  const catKey = Object.keys(sampleRow).find((k) => k.trim().toLowerCase() === 'category');
  const prioKey = Object.keys(sampleRow).find((k) => k.trim().toLowerCase() === 'priority');
  const humanKey = Object.keys(sampleRow).find((k) => k.trim().toLowerCase() === 'needs_human');
  const idKey = Object.keys(sampleRow).find((k) => k.trim().toLowerCase() === 'id');

  const normalized = [];
  for (let i = 0; i < records.length; i++) {
    const row = records[i];
    const rawMsg = row[messageKey];

    if (typeof rawMsg !== 'string' || !rawMsg.trim()) {
      return res.status(400).json({ error: `Message content is empty at row ${i + 1}.` });
    }

    const messageText = rawMsg.trim();
    if (messageText.length > 2000) {
      return res.status(400).json({ error: `Message content at row ${i + 1} exceeds 2000 characters limit.` });
    }

    const parsedId = idKey && row[idKey] ? parseInt(row[idKey], 10) : undefined;
    const id = !isNaN(parsedId) && parsedId > 0 ? parsedId : i + 1;

    const item = {
      id,
      message: messageText
    };

    // Ground truth field validation
    if (catKey && row[catKey] && row[catKey].trim()) {
      const catVal = row[catKey].trim();
      if (!ALLOWED_CATEGORIES.has(catVal)) {
        return res.status(400).json({
          error: `Invalid category '${catVal}' at row ${i + 1}.`
        });
      }
      item.category = catVal;
    }

    if (prioKey && row[prioKey] && row[prioKey].trim()) {
      const prioVal = row[prioKey].trim();
      if (!ALLOWED_PRIORITIES.has(prioVal)) {
        return res.status(400).json({
          error: `Invalid priority '${prioVal}' at row ${i + 1}. Allowed priorities: P0, P1, P2, P3.`
        });
      }
      item.priority = prioVal;
    }

    if (humanKey && row[humanKey] !== undefined && String(row[humanKey]).trim() !== '') {
      const valStr = String(row[humanKey]).trim().toLowerCase();
      if (!['true', 'false', '1', '0', 'yes', 'no'].includes(valStr)) {
        return res.status(400).json({
          error: `Invalid needs_human value at row ${i + 1}. Must be true or false.`
        });
      }
      item.needs_human = valStr === 'true' || valStr === '1' || valStr === 'yes';
    }

    normalized.push(item);
  }

  try {
    fs.writeFileSync(uploadedPath, JSON.stringify(normalized, null, 2), 'utf-8');

    if (fs.existsSync(resultsPath)) {
      try {
        fs.unlinkSync(resultsPath);
      } catch (e) {}
    }

    res.json({
      message: `CSV uploaded successfully: ${normalized.length} messages.`,
      count: normalized.length,
      activeSource: 'uploaded'
    });
  } catch (saveErr) {
    console.error('Failed to save uploaded dataset:', saveErr);
    res.status(500).json({ error: 'Failed to store uploaded dataset.' });
  }
}

/**
 * POST /api/dataset/reset
 * Resets active dataset back to built-in synthetic dataset.
 */
function resetDataset(req, res) {
  try {
    if (fs.existsSync(uploadedPath)) {
      fs.unlinkSync(uploadedPath);
    }
    if (fs.existsSync(resultsPath)) {
      fs.unlinkSync(resultsPath);
    }
    res.json({ message: 'Dataset reset to built-in default.', activeSource: 'builtin' });
  } catch (err) {
    console.error('Failed to reset dataset:', err);
    res.status(500).json({ error: 'Failed to reset dataset.' });
  }
}

module.exports = { getAll, getById, uploadCsv, resetDataset, getActiveDataset };
