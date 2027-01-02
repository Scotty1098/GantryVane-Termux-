/**
 * GANTRYVANE Google Apps Script relay
 * Deploy as a Web App. Configure Script Properties:
 * SPREADSHEET_ID, ARIA_BRIDGE_TOKEN, CHATGPT_BRIDGE_TOKEN, ADMIN_DASHBOARD_PIN
 *
 * This is a task mailbox, not a direct model/API integration. Keep tokens server-side.
 */
const HEADERS = ['id','createdAt','from','to','subject','body','status','replyTo','updatedAt','leaseUntil','attempts','leaseToken'];
const MAX_BODY = 20000;
const MAX_SUBJECT = 180;

function doGet(e) {
  const view = e && e.parameter ? String(e.parameter.view || '') : '';
  const file = view === 'home' ? 'PublicHome' : 'Index';
  const title = view === 'home' ? 'GANTRY Personal AI' : 'GANTRYVANE Bridge';
  return HtmlService.createHtmlOutputFromFile(file)
    .setTitle(title)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const identity = authenticate_(payload.token);
    if (!identity) return json_({ ok:false, error:'unauthorized' });
    const action = String(payload.action || '');
    if (action === 'submit') return json_(submit_(identity, payload));
    if (action === 'poll') return json_(poll_(identity, payload.limit));
    if (action === 'claim') return json_(claim_(identity, payload.limit, payload.leaseSeconds));
    if (action === 'ack') return json_(ack_(identity, payload.id, payload.leaseToken));
    if (action === 'reply') return json_(reply_(identity, payload));
    if (action === 'health') return json_({ ok:true, service:'gantry-google-relay', identity:identity });
    return json_({ ok:false, error:'unsupported_action' });
  } catch (err) {
    return json_({ ok:false, error:String(err && err.message || 'request_failed') });
  }
}

function setupBridge() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('SPREADSHEET_ID');
  if (!id) {
    const ss = SpreadsheetApp.create('GANTRYVANE Secure AI Relay Queue');
    id = ss.getId();
    props.setProperty('SPREADSHEET_ID', id);
  }
  const sheet = getSheet_();
  if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
  sheet.setFrozenRows(1);
  sheet.getRange(1,1,1,HEADERS.length).setFontWeight('bold');
  Logger.log('Relay spreadsheet created/configured: ' + id);
  return id;
}

function authenticate_(token) {
  if (!token || typeof token !== 'string') return null;
  const p = PropertiesService.getScriptProperties();
  if (constantTimeEqual_(token, p.getProperty('ARIA_BRIDGE_TOKEN') || '')) return 'aria';
  if (constantTimeEqual_(token, p.getProperty('CHATGPT_BRIDGE_TOKEN') || '')) return 'chatgpt';
  return null;
}

function constantTimeEqual_(a,b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i=0;i<a.length;i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function submit_(identity, p) {
  const to = String(p.to || '');
  const body = String(p.body || '');
  const subject = String(p.subject || 'GANTRY handoff');
  if (!['aria','chatgpt'].includes(to) || to === identity) throw new Error('invalid_recipient');
  if (!body.trim() || body.length > MAX_BODY) throw new Error('body_must_be_1_to_20000_characters');
  if (subject.length > MAX_SUBJECT) throw new Error('subject_too_long');
  const id = 'gmsg_' + Utilities.getUuid();
  appendMessage_([id,new Date().toISOString(),identity,to,subject,body,'pending','',new Date().toISOString(),'',0,'']);
  return { ok:true, id:id, status:'pending' };
}

function poll_(identity, requestedLimit) {
  const limit = Math.max(1,Math.min(20,Number(requestedLimit) || 10));
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const rows = sheet.getDataRange().getValues();
    const messages = [];
    for (let i=1;i<rows.length && messages.length<limit;i++) {
      const r = rows[i];
      while (r.length < HEADERS.length) r.push('');
      if (String(r[3]) === identity && String(r[6]) === 'pending') {
        r[6] = 'delivered';
        r[8] = new Date().toISOString();
        sheet.getRange(i+1,1,1,HEADERS.length).setValues([r]);
        messages.push({ id:r[0], createdAt:r[1], from:r[2], subject:r[4], body:r[5], replyTo:r[7] || null });
      }
    }
    return { ok:true, messages:messages };
  } finally { lock.releaseLock(); }
}

function reply_(identity, p) {
  const replyTo = String(p.replyTo || '');
  const body = String(p.body || '');
  const subject = String(p.subject || 'Re: GANTRY handoff');
  if (!/^gmsg_[0-9a-f-]{36}$/i.test(replyTo)) throw new Error('invalid_reply_to');
  if (!body.trim() || body.length > MAX_BODY) throw new Error('body_must_be_1_to_20000_characters');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const rows = sheet.getDataRange().getValues();
    let original = null;
    for (let i=1;i<rows.length;i++) if (String(rows[i][0]) === replyTo) original = rows[i];
    if (!original || String(original[3]) !== identity) throw new Error('message_not_owned_by_sender');
    const recipient = String(original[2]);
    for (let i=1;i<rows.length;i++) {
      const row = rows[i];
      if (String(row[7]) === replyTo && String(row[2]) === identity && String(row[3]) === recipient) {
        return { ok:true, id:String(row[0]), to:recipient, status:String(row[6]), duplicate:true };
      }
    }
    const id = 'gmsg_' + Utilities.getUuid();
    const now = new Date().toISOString();
    const newRow = [id,now,identity,recipient,subject,body,'pending',replyTo,now,'',0,''];
    const next = sheet.getLastRow()+1;
    sheet.getRange(next,1,1,HEADERS.length).setNumberFormat('@');
    sheet.getRange(next,1,1,HEADERS.length).setValues([newRow]);
    return { ok:true, id:id, to:recipient, status:'pending', duplicate:false };
  } finally { lock.releaseLock(); }
}

/**
 * Lease messages without marking them delivered. Expired leases can be reclaimed
 * after a worker crash. A successful worker must ack only after its reply is queued.
 */
function claim_(identity, requestedLimit, requestedLeaseSeconds) {
  const limit = Math.max(1, Math.min(10, Number(requestedLimit) || 5));
  const leaseSeconds = Math.max(30, Math.min(900, Number(requestedLeaseSeconds) || 120));
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const rows = sheet.getDataRange().getValues();
    const now = Date.now();
    const leaseUntil = new Date(now + leaseSeconds * 1000).toISOString();
    const messages = [];
    for (let i = 1; i < rows.length && messages.length < limit; i++) {
      const r = rows[i];
      while (r.length < HEADERS.length) r.push('');
      const status = String(r[6] || 'pending');
      const oldLease = Date.parse(String(r[9] || '')) || 0;
      if (String(r[3]) !== identity) continue;
      if (status !== 'pending' && !(status === 'processing' && oldLease <= now)) continue;
      if ((Number(r[10]) || 0) >= 5) { r[6] = 'failed'; r[8] = new Date(now).toISOString(); r[9] = ''; r[11] = ''; sheet.getRange(i + 1, 1, 1, HEADERS.length).setValues([r]); continue; }
      const leaseToken = Utilities.getUuid();
      r[6] = 'processing';
      r[8] = new Date(now).toISOString();
      r[9] = leaseUntil;
      r[10] = (Number(r[10]) || 0) + 1;
      r[11] = leaseToken;
      sheet.getRange(i + 1, 1, 1, HEADERS.length).setValues([r]);
      messages.push({ id:r[0], createdAt:r[1], from:r[2], subject:r[4], body:r[5], replyTo:r[7] || null, attempts:r[10], leaseUntil:leaseUntil, leaseToken:leaseToken });
    }
    return { ok:true, messages:messages };
  } finally { lock.releaseLock(); }
}

function ack_(identity, messageId, leaseToken) {
  const id = String(messageId || '');
  if (!/^gmsg_[0-9a-f-]{36}$/i.test(id)) throw new Error('invalid_message_id');
  if (!/^[0-9a-f-]{36}$/i.test(String(leaseToken || ''))) throw new Error('invalid_lease_token');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const rows = sheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      while (r.length < HEADERS.length) r.push('');
      if (String(r[0]) !== id) continue;
      if (String(r[3]) !== identity) throw new Error('message_not_owned_by_identity');
      if (String(r[6]) !== 'processing') throw new Error('message_not_processing');
      if (String(r[11] || '') !== String(leaseToken)) throw new Error('lease_token_mismatch');
      r[6] = 'processed';
      r[8] = new Date().toISOString();
      r[9] = '';
      r[11] = '';
      sheet.getRange(i + 1, 1, 1, HEADERS.length).setValues([r]);
      return { ok:true, id:id, status:'processed' };
    }
    throw new Error('message_not_found');
  } finally { lock.releaseLock(); }
}

function appendMessage_(row) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const next = sheet.getLastRow()+1;
    sheet.getRange(next,1,1,HEADERS.length).setNumberFormat('@');
    sheet.getRange(next,1,1,HEADERS.length).setValues([row]);
  } finally { lock.releaseLock(); }
}

function getSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('run_setupBridge_first');
  const ss = SpreadsheetApp.openById(id);
  let sheet = ss.getSheetByName('Messages');
  if (!sheet) {
    sheet = ss.insertSheet('Messages');
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  } else {
    // Safe in-place migration for an existing nine-column relay sheet.
    // Existing rows keep their values; new lease fields are appended.
    const existingColumns = Math.max(sheet.getLastColumn(), HEADERS.length);
    const current = sheet.getRange(1, 1, 1, existingColumns).getValues()[0];
    const matches = HEADERS.every((header, index) => String(current[index] || '') === header);
    if (!matches) {
      sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Admin-only dashboard methods. The PIN is checked server-side. */
function dashboardList(pin) {
  requirePin_(pin);
  const rows = getSheet_().getDataRange().getValues();
  return rows.slice(1).reverse().slice(0,50).map(r => ({
    id:r[0], createdAt:r[1], from:r[2], to:r[3], subject:r[4], body:r[5], status:r[6], replyTo:r[7]
  }));
}
function dashboardSend(pin,to,subject,body) {
  requirePin_(pin);
  if (!['aria','chatgpt'].includes(to)) throw new Error('invalid_recipient');
  if (!String(body || '').trim() || String(body).length > MAX_BODY) throw new Error('invalid_body');
  const id = 'gmsg_' + Utilities.getUuid();
  appendMessage_([id,new Date().toISOString(),'founder',to,String(subject || 'Founder handoff').slice(0,MAX_SUBJECT),String(body),'pending','',new Date().toISOString(),'',0]);
  return { ok:true, id:id };
}
function requirePin_(pin) {
  const expected = PropertiesService.getScriptProperties().getProperty('ADMIN_DASHBOARD_PIN');
  if (!expected || !constantTimeEqual_(String(pin || ''),expected)) throw new Error('dashboard_access_denied');
}
