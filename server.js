const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const storeConfig = require('./public/supabase-config.js');
const {
  SECURITY_HEADERS,
  createAllowedOrigins,
  createRateLimiter,
  getClientIp,
  getRateLimitPolicy,
} = require('./functions/security-utils');

const root = __dirname;
const publicDir = path.join(root, 'public');
const port = Number(process.env.PORT || 10000);
const supabaseUrl = process.env.SUPABASE_URL || storeConfig.url;
const supabaseKey = process.env.SUPABASE_ANON_KEY || storeConfig.anonKey;
const defaultAllowedOrigins = [
  'https://bstartechnologies-da1fe.web.app',
  'https://bstartechnologies-da1fe.firebaseapp.com',
  'http://localhost:5000',
  'http://127.0.0.1:5000',
  'http://localhost:5500',
  'http://127.0.0.1:5500',
  'http://localhost:10000',
  'http://127.0.0.1:10000',
];
const qrAllowedOrigins = createAllowedOrigins(
  defaultAllowedOrigins,
  process.env.CORS_ALLOWED_ORIGINS || '',
  process.env.QR_ALLOWED_ORIGINS || '',
);
const diraImageAllowedOrigins = createAllowedOrigins(
  defaultAllowedOrigins,
  process.env.CORS_ALLOWED_ORIGINS || '',
  process.env.QR_ALLOWED_ORIGINS || '',
  process.env.DIRA_IMAGE_ALLOWED_ORIGINS || '',
);
const trustProxy = process.env.TRUST_PROXY === 'true' || process.env.RENDER === 'true';
const enforceRateLimit = createRateLimiter({ trustProxy });
const diraImageApiPaths = new Set([
  '/api/image/generate',
  '/api/image/pro/access',
  '/api/image/pro/payment',
]);
const toolSubscriptionApiPaths = new Set([
  '/api/tools/subscriptions',
  '/api/tools/subscriptions/activate',
]);
const DIRA_IMAGE_PRO_TOOL_ID = 'dira-image-pro';
const DIRA_IMAGE_PRO_PRICE_KES = 700;
const TOOL_SUBSCRIPTION_PRICE_KES = Object.freeze({
  'compress-pdf': 10,
  'pdf-to-jpg': 10,
  'image-to-pdf': 10,
  'pdf-merge': 10,
  'pdf-split': 10,
  'passport-photo': 10,
  'image-compress': 10,
  'image-resize': 10,
  'format-converter': 10,
  'image-crop': 10,
  'whatsapp-link': 10,
  'qr-generator': 10,
  'age-calculator': 10,
  'file-size': 10,
  'letter-maker': 10,
  'vat-calculator': 10,
  'percentage-calculator': 10,
  'invoice-maker': 10,
  'mpesa-sheet': 10,
  'cv-checklist': 10,
  'business-checklist': 10,
  'business-email-transformer': 50,
  'graphic-design-studio': 900,
  '3d-modeler-maker': 50,
  '3d-modeler-pro': 300,
});
const DIRA_IMAGE_TIER_CONFIG = {
  base: {
    model: process.env.DIRA_IMAGE_BASE_MODEL || 'gpt-image-2.5-flare',
    quality: process.env.DIRA_IMAGE_BASE_QUALITY || 'medium',
  },
  pro: {
    model: process.env.DIRA_IMAGE_PRO_MODEL || 'gpt-image-2.5-sunburst',
    quality: process.env.DIRA_IMAGE_PRO_QUALITY || 'high',
  },
};
const DIRA_IMAGE_QUALITY_VALUES = new Set(['low', 'medium', 'high', 'xhigh', 'max', 'auto']);
const DIRA_IMAGE_ASPECT_SIZES = new Map([
  ['1:1', '1024x1024'],
  ['4:5', '1024x1280'],
  ['16:9', '1536x864'],
]);
const publicFiles = new Set(['Index.html', 'app.js', 'tools.js', 'service-platform.js', 'styles.css', 'supabase-config.js', 'modeler.html', 'voice-assistant.js', 'voice-assistant.css', 'security-diagnostics.js', 'payment-info.js', 'favicon.svg', 'og-image.svg', 'privacy.html', 'terms.html', 'refunds.html']);
const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp'],
]);

function sendText(response, status, message) {
  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  response.end(message);
}

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  response.end(body);
}

async function readJson(request, maxBytes = 12000) {
  const mediaType = String(request.headers['content-type'] || '').split(';', 1)[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    throw new Error('Content-Type must be application/json.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBytes) throw new Error('Request body is too large.');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new Error('Request body must be valid JSON.');
  }
}

function buildCorporateEmail({ roughText, tone, audience }) {
  const notes = roughText.split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const isBullet = /^[-*•]\s+/.test(line);
      const cleaned = line.replace(/^(?:[-*•]|\d+[.)])\s+/, '')
        .replace(/\s+/g, ' ')
        .replace(/\bpls\b/gi, 'please')
        .replace(/\basap\b/gi, 'as soon as possible')
        .replace(/\bthx\b/gi, 'thank you')
        .replace(/\bi\b/g, 'I')
        .trim();
      const sentence = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      const punctuated = /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
      return cleaned ? `${isBullet ? '• ' : ''}${punctuated}` : '';
    })
    .filter(Boolean);
  const lead = {
    formal: 'I am writing to share the following information for your consideration:',
    diplomatic: 'Thank you for your continued engagement. To move forward constructively, I would like to discuss the following:',
    urgent: 'I am following up on this time-sensitive matter and would appreciate your prompt attention to the following:',
    decline: 'Thank you for considering us. After careful review, we are unable to proceed with the following request at this time:',
  }[tone];
  const close = {
    formal: 'Please let me know if you have any questions or would like to discuss this further.',
    diplomatic: 'I would welcome your perspective so we can agree on a constructive next step.',
    urgent: 'Please confirm receipt and advise on the next steps at your earliest convenience.',
    decline: 'We appreciate your understanding and hope there may be an opportunity to work together in the future.',
  }[tone];
  const audienceSalutation = {
    client: 'Client',
    supplier: 'Supplier',
    investor: 'Investor',
    colleague: 'Team',
  }[audience];
  const subjectSeed = (notes[0] || 'Business correspondence')
    .replace(/^•\s+/, '')
    .replace(/[.!?]+$/, '')
    .slice(0, 90);
  return {
    subject: `Regarding: ${subjectSeed}`,
    salutation: `Dear ${audienceSalutation},`,
    body: `${lead}\n\n${notes.join('\n')}\n\n${close}`,
    signoff: 'Kind regards,\nDIRA PULSE TECHNOLOGIES',
  };
}

async function handleEmailTransform(request, response) {
  let payload;
  try {
    payload = await readJson(request);
  } catch (error) {
    sendJson(response, 400, { error: error.message });
    return;
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    sendJson(response, 400, { error: 'Request body must be a JSON object.' });
    return;
  }
  const { roughText, tone, audience, phone, mpesaCode } = payload;
  if (typeof roughText !== 'string' || !roughText.trim() || roughText.length > 6000) {
    sendJson(response, 400, { error: 'Enter rough notes between 1 and 6,000 characters.' });
    return;
  }
  if (!roughText.split(/\r?\n/).some((line) => line.replace(/^(?:[-*•]|\d+[.)])\s+/, '').trim())) {
    sendJson(response, 400, { error: 'Add at least one note or key point to transform.' });
    return;
  }
  if (!['formal', 'diplomatic', 'urgent', 'decline'].includes(tone)) {
    sendJson(response, 400, { error: 'Select a supported email tone.' });
    return;
  }
  if (!['client', 'supplier', 'investor', 'colleague'].includes(audience)) {
    sendJson(response, 400, { error: 'Select a supported target audience.' });
    return;
  }
  if (typeof phone !== 'string' || !/^[0-9]{9,15}$/.test(phone)) {
    sendJson(response, 400, { error: 'Enter the phone number used for your payment.' });
    return;
  }
  if (typeof mpesaCode !== 'string' || !/^[A-Z0-9]{8,20}$/i.test(mpesaCode)) {
    sendJson(response, 400, { error: 'Enter a valid M-Pesa transaction code.' });
    return;
  }
  if (!supabaseUrl || !supabaseKey) {
    sendJson(response, 503, { error: 'Payment verification is not configured. Please contact DIRA PULSE TECHNOLOGIES.' });
    return;
  }

  try {
    const verificationResponse = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/has_active_tool_payment`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_phone: phone,
        p_tool_id: 'business-email-transformer',
        p_mpesa_code: mpesaCode.toUpperCase(),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!verificationResponse.ok) throw new Error(`Supabase returned HTTP ${verificationResponse.status}.`);
    if (await verificationResponse.json() !== true) {
      sendJson(response, 402, { error: 'Payment has not been approved yet. Your email tool unlocks after an administrator verifies your M-Pesa transaction.' });
      return;
    }
    sendJson(response, 200, buildCorporateEmail({ roughText: roughText.trim(), tone, audience }));
  } catch (error) {
    console.error('Business email payment verification failed:', error);
    sendJson(response, 503, { error: 'Could not verify payment right now. Please try again shortly.' });
  }
}

const MODELER_TIERS = new Map([
  ['maker', { toolId: '3d-modeler-maker', amount: 50 }],
  ['pro', { toolId: '3d-modeler-pro', amount: 300 }],
]);

async function readModelerPayment(request, response) {
  let payload;
  try {
    payload = await readJson(request, 4000);
  } catch (error) {
    sendJson(response, 400, { error: error.message });
    return null;
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    sendJson(response, 400, { error: 'Request body must be a JSON object.' });
    return null;
  }
  const tier = MODELER_TIERS.get(payload.tier);
  const phone = typeof payload.phone === 'string' ? payload.phone.replace(/\D/g, '') : '';
  const mpesaCode = typeof payload.mpesaCode === 'string' ? payload.mpesaCode.trim().toUpperCase() : '';
  if (!tier || payload.amount_kes !== tier.amount) {
    sendJson(response, 400, { error: 'Select a valid modeler license and matching price.' });
    return null;
  }
  if (!/^[0-9]{9,15}$/.test(phone)) {
    sendJson(response, 400, { error: 'Enter the phone number used for your M-Pesa payment.' });
    return null;
  }
  if (!/^[A-Z0-9]{8,20}$/.test(mpesaCode)) {
    sendJson(response, 400, { error: 'Enter a valid M-Pesa transaction code.' });
    return null;
  }
  if (!supabaseUrl || !supabaseKey) {
    sendJson(response, 503, { error: 'Payment verification is not configured. Please contact DIRA PULSE TECHNOLOGIES.' });
    return null;
  }
  return { ...tier, phone, mpesaCode };
}

async function callSupabaseRpc(name, body) {
  const result = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!result.ok) throw new Error(`Supabase payment verification returned HTTP ${result.status}.`);
  return result.json();
}

async function callDiraImageRpc(name, body) {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl) throw new Error('SUPABASE_URL is missing; set it on the backend.');
  if (!serviceRoleKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for DIRA image access and usage limits.');
  const result = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!result.ok) throw new Error(`Supabase RPC ${name} returned HTTP ${result.status}.`);
  return result.json();
}

function normalizeKenyanPayerPhone(value) {
  const digits = typeof value === 'string' ? value.replace(/\D/g, '') : '';
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return '';
}

async function readDiraImagePayload(request, response) {
  try {
    const payload = await readJson(request, 20000);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      sendJson(response, 400, { error: 'Request body must be a JSON object.' });
      return null;
    }
    return payload;
  } catch (error) {
    sendJson(response, 400, { error: error.message });
    return null;
  }
}

async function authenticateToolSubscriptionAdmin(request, response) {
  const authorization = request.headers.authorization || '';
  const tokenMatch = authorization.match(/^Bearer\s+([^\s]+)$/i);
  if (!tokenMatch) {
    sendJson(response, 401, { error: 'Sign in as an administrator to manage tool subscriptions.' });
    return false;
  }
  if (!supabaseUrl || !supabaseKey) {
    sendJson(response, 503, { error: 'Administrator authentication is not configured on the backend.' });
    return false;
  }
  try {
    const result = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/user`, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${tokenMatch[1]}`,
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!result.ok) {
      sendJson(response, result.status === 401 ? 401 : 503, {
        error: result.status === 401
          ? 'Your administrator session is invalid or expired. Sign in again.'
          : 'Could not verify the administrator session.',
      });
      return false;
    }
    const user = await result.json();
    if (user.app_metadata?.role !== 'admin') {
      sendJson(response, 403, { error: 'Administrator access required.' });
      return false;
    }
    return true;
  } catch (error) {
    console.error('Tool subscription administrator check failed:', error.message);
    sendJson(response, 503, { error: 'Could not verify the administrator session.' });
    return false;
  }
}

function getToolSubscriptionServiceKey(response) {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    const missing = [
      !supabaseUrl ? 'SUPABASE_URL' : '',
      !serviceRoleKey ? 'SUPABASE_SERVICE_ROLE_KEY' : '',
    ].filter(Boolean);
    sendJson(response, 503, {
      error: 'Tool subscription management is not configured on the backend.',
      details: `Set ${missing.join(' and ')} on the backend.`,
    });
    return '';
  }
  return serviceRoleKey;
}

async function readToolSubscriptionPayload(request, response) {
  try {
    const payload = await readJson(request, 4000);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      sendJson(response, 400, { error: 'Request body must be a JSON object.' });
      return null;
    }
    return payload;
  } catch (error) {
    sendJson(response, 400, { error: error.message });
    return null;
  }
}

async function handleToolSubscriptionPayment(request, response) {
  const payload = await readToolSubscriptionPayload(request, response);
  if (!payload) return;
  const phone = normalizeKenyanPayerPhone(payload.phone);
  const toolId = payload.toolId;
  const mpesaCode = typeof payload.mpesaCode === 'string' ? payload.mpesaCode.trim().toUpperCase() : '';
  const amount = TOOL_SUBSCRIPTION_PRICE_KES[toolId];
  if (!phone || phone === '254794940193') {
    sendJson(response, 400, { error: 'Enter the Kenyan payer phone number used for your payment.' });
    return;
  }
  if (typeof toolId !== 'string' || !Object.prototype.hasOwnProperty.call(TOOL_SUBSCRIPTION_PRICE_KES, toolId)) {
    sendJson(response, 400, { error: 'Choose a supported paid tool.' });
    return;
  }
  if (!/^[A-Z0-9]{8,20}$/.test(mpesaCode)) {
    sendJson(response, 400, { error: 'Enter a valid M-Pesa transaction code.' });
    return;
  }
  const serviceRoleKey = getToolSubscriptionServiceKey(response);
  if (!serviceRoleKey) return;

  const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/tool_subscriptions`;
  const subscription = {
    phone,
    tool_id: toolId,
    mpesa_code: mpesaCode,
    amount_kes: amount,
    status: 'pending_approval',
  };
  try {
    let result = await fetch(endpoint, {
      method: 'POST',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(subscription),
      signal: AbortSignal.timeout(10000),
    });
    let detail = result.ok ? '' : await result.text();
    if (!result.ok && /amount_kes/i.test(detail) && /column|schema cache/i.test(detail)) {
      const compatibleSubscription = { ...subscription };
      delete compatibleSubscription.amount_kes;
      result = await fetch(endpoint, {
        method: 'POST',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify(compatibleSubscription),
        signal: AbortSignal.timeout(10000),
      });
      detail = result.ok ? '' : await result.text();
    }
    if (!result.ok) {
      const duplicate = result.status === 409 || /duplicate key|unique constraint/i.test(detail);
      sendJson(response, duplicate ? 409 : 503, {
        error: duplicate
          ? 'This M-Pesa transaction code has already been submitted.'
          : 'Could not record the payment. Please try again later.',
        code: duplicate ? 'duplicate_mpesa_code' : 'supabase_payment_insert_failed',
      });
      if (!duplicate) console.error('Tool payment could not be recorded:', detail);
      return;
    }
    sendJson(response, 202, { submitted: true, amount_kes: amount });
  } catch (error) {
    console.error('Could not submit tool payment:', error.message);
    sendJson(response, 503, { error: 'Could not submit this payment right now. Please try again shortly.' });
  }
}

async function handleToolSubscriptionList(request, response) {
  if (!(await authenticateToolSubscriptionAdmin(request, response))) return;
  const serviceRoleKey = getToolSubscriptionServiceKey(response);
  if (!serviceRoleKey) return;
  const fields = ['id', 'phone', 'tool_id', 'mpesa_code', 'amount_kes', 'exported_at', 'expires_at', 'status', 'created_at'];
  const optionalFields = ['amount_kes', 'exported_at', 'expires_at'];
  try {
    while (true) {
      const query = new URLSearchParams({
        select: fields.join(','),
        order: 'created_at.desc',
      });
      const result = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/tool_subscriptions?${query}`, {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        signal: AbortSignal.timeout(10000),
      });
      if (result.ok) {
        sendJson(response, 200, { subscriptions: await result.json() });
        return;
      }
      const detail = await result.text();
      const missingField = optionalFields.find((field) => fields.includes(field)
        && new RegExp(field, 'i').test(detail)
        && /column|schema cache/i.test(detail));
      if (missingField) {
        fields.splice(fields.indexOf(missingField), 1);
        continue;
      }
      console.error('Could not load tool subscriptions:', detail);
      sendJson(response, 503, { error: 'Unable to load tool payments from Supabase.' });
      return;
    }
  } catch (error) {
    console.error('Could not load tool subscriptions:', error.message);
    sendJson(response, 503, { error: 'Unable to load tool payments from Supabase.' });
  }
}

async function handleToolSubscriptionActivation(request, response) {
  if (!(await authenticateToolSubscriptionAdmin(request, response))) return;
  const payload = await readToolSubscriptionPayload(request, response);
  if (!payload) return;
  if (typeof payload.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.id)) {
    sendJson(response, 400, { error: 'Choose a valid tool payment to activate.' });
    return;
  }
  const serviceRoleKey = getToolSubscriptionServiceKey(response);
  if (!serviceRoleKey) return;
  try {
    const query = new URLSearchParams({ id: `eq.${payload.id}` });
    const result = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/tool_subscriptions?${query}`, {
      method: 'PATCH',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify({ status: 'active' }),
      signal: AbortSignal.timeout(10000),
    });
    if (!result.ok) {
      console.error('Could not activate tool subscription:', await result.text());
      sendJson(response, 503, { error: 'Could not activate this tool payment.' });
      return;
    }
    const updated = await result.json();
    if (!updated.length) {
      sendJson(response, 404, { error: 'The selected tool payment was not found.' });
      return;
    }
    sendJson(response, 200, { activated: true });
  } catch (error) {
    console.error('Could not activate tool subscription:', error.message);
    sendJson(response, 503, { error: 'Could not activate this tool payment.' });
  }
}

async function handleDiraImageProAccess(request, response) {
  const payload = await readDiraImagePayload(request, response);
  if (!payload) return;
  const phone = normalizeKenyanPayerPhone(payload.phone);
  if (!phone || phone === '254794940193') {
    sendJson(response, 400, { error: 'Enter the Kenyan payer phone number used for your Pro payment.' });
    return;
  }
  try {
    const approved = await callDiraImageRpc('has_active_tool_subscription', {
      p_phone: phone,
      p_tool_id: DIRA_IMAGE_PRO_TOOL_ID,
    });
    sendJson(response, 200, { approved: approved === true, amount_kes: DIRA_IMAGE_PRO_PRICE_KES });
  } catch (error) {
    console.error('DIRA Pro access check failed:', error.message);
    sendJson(response, 503, {
      error: 'Could not check Pro approval in Supabase.',
      code: 'supabase_subscription_query_failed',
      details: error.message,
    });
  }
}

async function handleDiraImageProPayment(request, response) {
  const payload = await readDiraImagePayload(request, response);
  if (!payload) return;
  const phone = normalizeKenyanPayerPhone(payload.phone);
  const mpesaCode = typeof payload.mpesaCode === 'string' ? payload.mpesaCode.trim().toUpperCase() : '';
  if (!phone || phone === '254794940193') {
    sendJson(response, 400, { error: 'Enter the Kenyan payer phone number used for your Pro payment, not recipient number 0794940193.' });
    return;
  }
  if (!/^[A-Z0-9]{8,20}$/.test(mpesaCode)) {
    sendJson(response, 400, { error: 'Enter a valid M-Pesa confirmation code for the KES 700/month Pro payment.' });
    return;
  }
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    const missing = [
      !supabaseUrl ? 'SUPABASE_URL' : '',
      !serviceRoleKey ? 'SUPABASE_SERVICE_ROLE_KEY' : '',
    ].filter(Boolean);
    sendJson(response, 503, {
      error: 'Pro payment submission is not configured on the backend.',
      code: 'supabase_configuration_missing',
      details: `Set ${missing.join(' and ')} on the backend.`,
    });
    return;
  }
  try {
    const approved = await callDiraImageRpc('has_active_tool_subscription', {
      p_phone: phone,
      p_tool_id: DIRA_IMAGE_PRO_TOOL_ID,
    });
    if (approved === true) {
      sendJson(response, 200, { approved: true, amount_kes: DIRA_IMAGE_PRO_PRICE_KES });
      return;
    }
    const insertResponse = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/tool_subscriptions`, {
      method: 'POST',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        phone,
        tool_id: DIRA_IMAGE_PRO_TOOL_ID,
        mpesa_code: mpesaCode,
        amount_kes: DIRA_IMAGE_PRO_PRICE_KES,
        status: 'pending_approval',
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!insertResponse.ok) {
      const detail = await insertResponse.text();
      console.error('DIRA Pro payment could not be recorded:', detail);
      sendJson(response, insertResponse.status === 409 ? 409 : 503, {
        error: insertResponse.status === 409
          ? 'This M-Pesa transaction code has already been submitted.'
          : 'Could not record the Pro payment. Run the latest supabase-setup.sql and try again.',
        code: insertResponse.status === 409 ? 'duplicate_mpesa_code' : 'supabase_payment_insert_failed',
        details: `Supabase returned HTTP ${insertResponse.status}.`,
      });
      return;
    }
    sendJson(response, 202, {
      approved: false,
      pending: true,
      message: 'KES 700/month Pro payment submitted. Access starts for one month after admin approval.',
    });
  } catch (error) {
    console.error('Could not process DIRA Pro payment:', error.message);
    sendJson(response, 503, {
      error: 'Could not check or submit this payment in Supabase.',
      code: 'supabase_payment_request_failed',
      details: error.message,
    });
  }
}

async function handleDiraImageGeneration(request, response) {
  const payload = await readDiraImagePayload(request, response);
  if (!payload) return;
  const prompt = typeof payload.prompt === 'string' ? payload.prompt.trim() : '';
  const modelTier = payload.modelTier;
  const aspectRatio = payload.aspectRatio;
  const phone = modelTier === 'pro' ? normalizeKenyanPayerPhone(payload.phone) : '';
  if (!prompt || prompt.length > 12000) {
    sendJson(response, 400, { error: 'Enter an image prompt between 1 and 12,000 characters.' });
    return;
  }
  if (!['base', 'pro'].includes(modelTier) || !DIRA_IMAGE_ASPECT_SIZES.has(aspectRatio)) {
    sendJson(response, 400, { error: 'Choose a supported model tier and aspect ratio.' });
    return;
  }
  if (modelTier === 'pro' && (!phone || phone === '254794940193')) {
    sendJson(response, 402, { error: 'Pro access requires the approved payer phone number.' });
    return;
  }
  const providerKey = process.env.OPENAI_API_KEY;
  const tierConfig = DIRA_IMAGE_TIER_CONFIG[modelTier];
  const tierEnvPrefix = modelTier.toUpperCase();
  const configurationIssues = [];
  if (!providerKey) configurationIssues.push('Set OPENAI_API_KEY on the backend.');
  if (!supabaseUrl) configurationIssues.push('Set SUPABASE_URL or provide the Supabase project URL in public configuration.');
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) configurationIssues.push('Set SUPABASE_SERVICE_ROLE_KEY on the backend.');
  if (!tierConfig.model) configurationIssues.push(`Set DIRA_IMAGE_${tierEnvPrefix}_MODEL.`);
  if (!DIRA_IMAGE_QUALITY_VALUES.has(tierConfig.quality)) {
    configurationIssues.push(`Set DIRA_IMAGE_${tierEnvPrefix}_QUALITY to low, medium, high, xhigh, max, or auto.`);
  }
  if (configurationIssues.length) {
    sendJson(response, 503, {
      error: 'DIRA AI Image Generator backend configuration is incomplete.',
      code: 'backend_configuration_error',
      details: configurationIssues.join(' '),
    });
    return;
  }

  const clientIp = getClientIp(request, trustProxy);
  const usageKey = modelTier === 'pro'
    ? phone
    : crypto.createHash('sha256').update(clientIp).digest('hex');
  let reservation;
  try {
    reservation = await callDiraImageRpc('reserve_dira_image_generation', {
      p_model_tier: modelTier,
      p_usage_key: usageKey,
      p_phone: phone || null,
    });
  } catch (error) {
    console.error('DIRA image access or usage reservation failed:', error.message);
    sendJson(response, 503, {
      error: 'Could not check Supabase approval or reserve image usage.',
      code: 'supabase_usage_check_failed',
      details: `${error.message} Confirm the latest supabase-setup.sql is installed and the backend Supabase settings are correct.`,
    });
    return;
  }
  if (reservation === 'pro_not_approved') {
    sendJson(response, 402, {
      error: 'Pro approval is required for DIRA AI Image Generator.',
      code: 'pro_not_approved',
      details: 'Submit KES 700/month via M-Pesa to 0794940193, then wait for admin approval.',
    });
    return;
  }
  if (reservation === 'limit_reached') {
    sendJson(response, 429, {
      error: modelTier === 'base'
        ? 'Base reached its limit of 5 image generations today. Try again tomorrow or choose Pro.'
        : 'Pro reached its limit of 60 image generations in the last 30 days.',
      code: 'usage_limit_reached',
    });
    return;
  }
  if (reservation !== 'allowed') {
    console.error('DIRA image usage reservation returned an unexpected result.');
    sendJson(response, 503, {
      error: 'Supabase returned an unexpected image-usage reservation result.',
      code: 'invalid_usage_reservation',
      details: 'Confirm the latest supabase-setup.sql is installed and reserve_dira_image_generation returns an expected status.',
    });
    return;
  }

  let providerResponse;
  try {
    providerResponse = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${providerKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: tierConfig.model,
        prompt,
        size: DIRA_IMAGE_ASPECT_SIZES.get(aspectRatio),
        quality: tierConfig.quality,
        output_format: 'png',
        n: 1,
      }),
      signal: AbortSignal.timeout(180000),
    });
  } catch (error) {
    console.error('OpenAI image request failed:', error.message);
    sendJson(response, 502, {
      error: 'The backend could not connect to OpenAI image generation.',
      code: 'image_provider_unreachable',
      details: 'Check the Render service network and retry the request.',
    });
    return;
  }
  if (!providerResponse.ok) {
    console.error(`OpenAI image request returned HTTP ${providerResponse.status}.`);
    const providerDetails = providerResponse.status === 401 || providerResponse.status === 403
      ? 'OpenAI rejected the configured API key or its image-generation permissions. Check OPENAI_API_KEY in Render.'
      : providerResponse.status === 404
        ? `The configured ${modelTier} model "${tierConfig.model}" was not found or is unavailable to this account. Check DIRA_IMAGE_${tierEnvPrefix}_MODEL.`
        : providerResponse.status === 429
          ? 'OpenAI rate limit or usage quota was reached. Check the OpenAI account limits and billing, then retry.'
          : `OpenAI returned HTTP ${providerResponse.status}. Check the configured model and quality settings.`;
    sendJson(response, providerResponse.status === 429 ? 503 : 502, {
      error: providerResponse.status === 429
        ? 'OpenAI image generation is rate-limited or out of quota.'
        : 'OpenAI image generation rejected the request.',
      code: providerResponse.status === 429 ? 'image_provider_rate_limited' : 'image_provider_error',
      details: providerDetails,
    });
    return;
  }
  let providerData;
  try {
    providerData = await providerResponse.json();
  } catch (error) {
    console.error('OpenAI image response was not valid JSON:', error.message);
    sendJson(response, 502, {
      error: 'OpenAI returned an invalid image response.',
      code: 'invalid_provider_response',
      details: 'Check the Render service logs and the configured OpenAI model.',
    });
    return;
  }
  const image = providerData.data?.[0]?.b64_json;
  if (typeof image !== 'string' || !image) {
    console.error('OpenAI image response did not contain generated image bytes.');
    sendJson(response, 502, {
      error: 'OpenAI did not return image data.',
      code: 'provider_image_missing',
      details: `The ${modelTier} model response did not include image bytes. Check its configured model and access.`,
    });
    return;
  }
  sendJson(response, 200, {
    image,
    mimeType: 'image/png',
    modelTier,
    aspectRatio,
  });
}

async function handleModelerPayment(request, response) {
  const payment = await readModelerPayment(request, response);
  if (!payment) return;
  try {
    const rpcInput = {
      p_phone: payment.phone,
      p_tool_id: payment.toolId,
      p_mpesa_code: payment.mpesaCode,
      p_amount_kes: payment.amount,
    };
    const state = await callSupabaseRpc('get_modeler_payment_state', rpcInput);
    if (state === 'approved') {
      sendJson(response, 200, { approved: true, tier: payment.toolId, amount_kes: payment.amount });
      return;
    }
    if (state === 'used') {
      sendJson(response, 409, { error: 'This M-Pesa transaction has already been used for an STL export.' });
      return;
    }
    if (state === 'pending') {
      sendJson(response, 202, { approved: false, pending: true, message: 'Payment submitted. An administrator must verify it before the STL export is enabled.' });
      return;
    }
    if (state === 'rejected') {
      sendJson(response, 402, { error: 'This payment request was not approved. Contact DIRA PULSE TECHNOLOGIES for help.' });
      return;
    }

    const insertResponse = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/tool_subscriptions`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        phone: payment.phone,
        tool_id: payment.toolId,
        mpesa_code: payment.mpesaCode,
        amount_kes: payment.amount,
        status: 'pending_approval',
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!insertResponse.ok) {
      const detail = await insertResponse.text();
      console.error('Modeler payment request could not be recorded:', detail);
      sendJson(response, insertResponse.status === 409 ? 409 : 503, {
        error: insertResponse.status === 409
          ? 'This M-Pesa transaction code has already been submitted.'
          : 'Could not record the payment request. Run the latest supabase-setup.sql and try again.',
      });
      return;
    }
    sendJson(response, 202, { approved: false, pending: true, message: 'Payment submitted. An administrator must verify it before the STL export is enabled.' });
  } catch (error) {
    console.error('Could not process modeler payment:', error);
    sendJson(response, 503, { error: 'Could not check or submit this payment right now. Please try again shortly.' });
  }
}

async function handleModelerExport(request, response) {
  const payment = await readModelerPayment(request, response);
  if (!payment) return;
  try {
    const consumed = await callSupabaseRpc('consume_modeler_export_payment', {
      p_phone: payment.phone,
      p_tool_id: payment.toolId,
      p_mpesa_code: payment.mpesaCode,
      p_amount_kes: payment.amount,
    });
    if (consumed !== true) {
      sendJson(response, 409, { error: 'Payment is not approved, or this transaction has already been used for an STL export.' });
      return;
    }
    sendJson(response, 200, { consumed: true });
  } catch (error) {
    console.error('Could not authorize modeler STL export:', error);
    sendJson(response, 503, { error: 'Could not authorize the STL export right now. Please try again shortly.' });
  }
}

async function handleCreateImageQr(request, response) {
  let payload;
  try {
    payload = await readJson(request, 20000);
  } catch (error) {
    sendJson(response, 400, { error: error.message });
    return;
  }
  try {
    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase URL or key is not configured.');
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)
      || typeof payload.code !== 'string' || !/^IMG-[A-Z0-9]{6}$/.test(payload.code)
      || typeof payload.phone !== 'string' || !/^[0-9]{9,15}$/.test(payload.phone)
      || typeof payload.mpesaCode !== 'string' || !/^[A-Z0-9]{8,20}$/.test(payload.mpesaCode)
      || typeof payload.imageUrl !== 'string'
      || payload.amount !== 99) {
      sendJson(response, 400, { error: 'Check the QR code details, phone number, M-Pesa confirmation code and KES 99 amount.' });
      return;
    }
    let imageUrl;
    try {
      imageUrl = new URL(payload.imageUrl);
    } catch {
      sendJson(response, 400, { error: 'The uploaded image URL is invalid.' });
      return;
    }
    const projectUrl = new URL(supabaseUrl);
    if (imageUrl.origin !== projectUrl.origin
      || !imageUrl.pathname.startsWith('/storage/v1/object/public/qr-images/uploads/')
      || imageUrl.search
      || imageUrl.hash) {
      sendJson(response, 400, { error: 'The image URL must point to an uploaded image in the QR images bucket.' });
      return;
    }
    const insertResponse = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/dynamic_image_qrs`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        code: payload.code,
        image_url: imageUrl.toString(),
        phone: payload.phone,
        mpesa_code: payload.mpesaCode,
        amount_kes: payload.amount,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!insertResponse.ok) {
      const errText = await insertResponse.text();
      if (insertResponse.status === 409 || /duplicate key|unique constraint/i.test(errText)) {
        if (/dynamic_image_qrs_mpesa_code_key|mpesa_code/i.test(errText)) {
          sendJson(response, 409, {
            kind: 'duplicate_mpesa_code',
            error: 'That M-Pesa confirmation code has already been submitted.',
          });
        } else if (/dynamic_image_qrs_pkey|duplicate key.*\(code\)/i.test(errText)) {
          sendJson(response, 409, { kind: 'code_collision', error: 'A QR code collision occurred. Please retry.' });
        } else {
          sendJson(response, 409, { error: 'The QR request conflicts with an existing record.' });
        }
        return;
      }
      console.error('Supabase rejected dynamic image QR insert:', errText);
      throw new Error('Supabase rejected the dynamic image QR record.');
    }
    sendJson(response, 200, { success: true });
  } catch (error) {
    console.error('Could not create dynamic image QR record:', error);
    sendJson(response, 503, { error: 'Could not create your dynamic image QR record right now. Please try again shortly.' });
  }
}

function sendHtml(response, status, html, headOnly = false) {
  const body = headOnly ? '' : html;
  response.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': 'no-store',
  });
  response.end(body);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function imageQrPage(title, message, options = {}) {
  const image = options.imageUrl
    ? `<img class="qr-image" src="${escapeHtml(options.imageUrl)}" data-download-name="${escapeHtml(options.downloadName || 'shared-image.jpg')}" alt="Image shared through DIRA PULSE Dynamic Image QR">`
    : '';
  const saveButton = options.imageUrl
    ? '<button class="save-image" id="save-image" type="button">Save Image</button>'
    : '';
  const contact = options.contact
    ? `<a class="contact-link" href="${escapeHtml(options.contact)}">Contact DIRA PULSE on WhatsApp</a>`
    : '';
  const expiry = options.expiresAt
    ? `<p class="expiry">Active until ${escapeHtml(new Date(options.expiresAt).toLocaleDateString('en-KE'))}</p>`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#080b12">
  <title>${escapeHtml(title)} — DIRA PULSE TECHNOLOGIES</title>
  <script src="/security-diagnostics.js?v=2"></script>
  <style>
    :root{color-scheme:dark;--bg:#080b12;--panel:#111620;--line:rgba(255,255,255,.1);--text:#f5f7fb;--muted:#a0a6b3;--lime:#c7f24d}
    *{box-sizing:border-box}body{min-height:100vh;margin:0;padding:24px;background:radial-gradient(ellipse at 50% 0,rgba(199,242,77,.08),transparent 48%),var(--bg);color:var(--text);font:15px/1.6 "DM Sans",system-ui,sans-serif}
    .page{width:min(100%,760px);margin:0 auto}.brand{display:flex;align-items:center;gap:11px;margin:0 0 32px;color:var(--text);font:700 13px/1.2 system-ui,sans-serif;letter-spacing:.1em;text-decoration:none}
    .mark{display:grid;width:38px;height:38px;place-items:center;border-radius:11px;background:var(--lime);color:#141a0b;font-size:21px}.brand small{display:block;padding-top:4px;color:var(--muted);font-size:8px;letter-spacing:.2em}
    .card{padding:clamp(20px,5vw,36px);border:1px solid var(--line);border-radius:16px;background:rgba(17,22,32,.92);box-shadow:0 24px 80px rgba(0,0,0,.35)}
    .eyebrow{margin:0 0 10px;color:var(--lime);font-size:10px;font-weight:700;letter-spacing:.18em;text-transform:uppercase}h1{margin:0 0 14px;font-size:clamp(25px,6vw,38px);line-height:1.15;letter-spacing:-.04em}
    .message{margin:0;color:var(--muted);white-space:pre-line}.qr-image{display:block;width:100%;height:auto;max-height:75vh;margin:24px auto 16px;border-radius:10px;object-fit:contain;background:#080b12}
    .save-image,.contact-link{display:inline-flex;min-height:46px;align-items:center;justify-content:center;margin:4px 8px 0 0;padding:0 18px;border:1px solid transparent;border-radius:8px;background:var(--lime);color:#141a0b;font:700 14px system-ui,sans-serif;text-decoration:none;cursor:pointer}
    .contact-link{border-color:var(--line);background:transparent;color:var(--text)}.expiry{color:var(--muted);font-size:12px}.footer{margin-top:20px;color:#7e8491;font-size:10px}
  </style>
</head>
<body>
  <main class="page">
    <a class="brand" href="/">
      <span class="mark" aria-hidden="true">B</span>
      <span>DIRA PULSE<small>TECHNOLOGIES</small></span>
    </a>
    <section class="card">
      <p class="eyebrow">DYNAMIC IMAGE QR</p>
      <h1>${escapeHtml(title)}</h1>
      <p class="message">${escapeHtml(message)}</p>
      ${image}${saveButton}${contact}${expiry}
    </section>
    <footer class="footer">©️ DIRA PULSE TECHNOLOGIES · Technology that moves with you.</footer>
  </main>
  ${options.imageUrl ? `<script>
    document.getElementById('save-image').addEventListener('click', async function () {
      const button = this;
      button.disabled = true;
      try {
        const image = document.querySelector('.qr-image');
        const response = await fetch(image.src, { mode: 'cors' });
        if (!response.ok) throw new Error('Image download failed.');
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = image.dataset.downloadName;
        document.body.append(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(objectUrl);
      } catch (error) {
        const imageUrl = document.querySelector('.qr-image').src;
        window.DIRASecurityDiagnostics?.reportNavigationAttempt(imageUrl, 'QR image open fallback');
        window.open(imageUrl, '_blank', 'noopener,noreferrer');
      } finally {
        button.disabled = false;
      }
    });
  <\/script>` : ''}
</body>
</html>`;
}

function redirect(response, targetUrl) {
  response.writeHead(302, { Location: targetUrl, 'Cache-Control': 'no-store' });
  response.end();
}

async function handleImageQr(response, code, headOnly = false) {
  if (!/^IMG-[A-Z0-9]{6}$/.test(code)) {
    sendHtml(response, 404, imageQrPage('QR code not found', 'This DIRA PULSE Dynamic Image QR could not be found.'), headOnly);
    return;
  }
  try {
    if (!supabaseUrl || !supabaseKey) throw new Error('Supabase is not configured.');
    const lookupResponse = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/get_dynamic_image_qr`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_code: code }),
      signal: AbortSignal.timeout(10000),
    });
    if (!lookupResponse.ok) throw new Error(`Supabase returned HTTP ${lookupResponse.status}.`);
    const result = await lookupResponse.json();
    const record = Array.isArray(result) ? result[0] : result;
    if (!record) {
      sendHtml(response, 404, imageQrPage('QR code not found', 'This DIRA PULSE Dynamic Image QR could not be found.'), headOnly);
      return;
    }

    const imageUrl = new URL(record.image_url);
    const projectOrigin = new URL(supabaseUrl).origin;
    if (imageUrl.protocol !== 'https:' || imageUrl.origin !== projectOrigin || !imageUrl.pathname.startsWith('/storage/v1/object/public/qr-images/uploads/')) {
      throw new Error('The hosted image URL failed validation.');
    }

    if (record.status === 'pending_payment') {
      const contact = 'https://wa.me/254794940193?text=Hello%20DIRA%20PULSE%2C%20please%20help%20activate%20my%20Dynamic%20Image%20QR%20' + encodeURIComponent(code);
      sendHtml(response, 200, imageQrPage(
        'Awaiting Payment Confirmation',
        'This Dynamic Image QR is awaiting payment confirmation (KES 99 to 0794940193). Contact admin to activate.',
        { contact },
      ), headOnly);
      return;
    }

    const expiry = Date.parse(record.expires_at || '');
    if (record.status !== 'active' || !Number.isFinite(expiry) || expiry <= Date.now()) {
      sendHtml(response, 200, imageQrPage('Image QR Not Active', 'This Dynamic Image QR is expired or inactive. Contact DIRA PULSE for assistance.', {
        contact: 'https://wa.me/254794940193?text=Hello%20DIRA%20PULSE%2C%20please%20help%20with%20Dynamic%20Image%20QR%20' + encodeURIComponent(code),
      }), headOnly);
      return;
    }
    sendHtml(response, 200, imageQrPage('Your shared image', 'This image was shared with DIRA PULSE Dynamic Image QR.', {
      imageUrl: imageUrl.href,
      downloadName: `${code}.${imageUrl.pathname.match(/\.(jpe?g|png|webp)$/i)?.[1] || 'jpg'}`,
      expiresAt: record.expires_at,
    }), headOnly);
  } catch (error) {
    console.error(`Dynamic image QR lookup failed for ${code}:`, error);
    sendHtml(response, 503, imageQrPage('Temporarily Unavailable', 'This Dynamic Image QR could not be loaded right now. Please try again later.'), headOnly);
  }
}

async function handleQrRedirect(response, code) {
  console.log(`Processing QR scan for code: ${code}`);
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    sendText(response, 404, 'QR code not found');
    return;
  }

  try {
    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase URL or key is not configured.');
    }

    const lookupResponse = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/get_dynamic_qr_code`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_short_code: code }),
      signal: AbortSignal.timeout(10000),
    });
    if (!lookupResponse.ok) {
      throw new Error(`Supabase returned HTTP ${lookupResponse.status}.`);
    }

    const records = await lookupResponse.json();
    const record = Array.isArray(records) ? records[0] : records;
    if (!record) {
      sendText(response, 404, 'QR code not found');
      return;
    }

    const cleanPhone = '254794940193';
    const message = `Hello DIRA PULSE, scanned QR ${code}`;
    redirect(response, `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`);
  } catch (error) {
    console.error(`Error looking up QR code ${code}:`, error);
    if (!response.writableEnded && !response.destroyed) {
      sendText(response, 503, 'QR link temporarily unavailable. Please try again later.');
    }
  }
}

const server = http.createServer((request, response) => {
  for (const [header, value] of Object.entries(SECURITY_HEADERS)) {
    response.setHeader(header, value);
  }
  const requestPath = request.url.split('?', 1)[0];
  console.log(`[ROUTE HIT] ${request.method} ${request.url}`);
  if (diraImageApiPaths.has(requestPath) && ['OPTIONS', 'POST'].includes(request.method)) {
    const origin = request.headers.origin;
    if (origin && !diraImageAllowedOrigins.has(origin)) {
      sendJson(response, 403, { error: 'This website is not allowed to submit DIRA image requests.' });
      return;
    }
    if (origin) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Access-Control-Expose-Headers', 'Retry-After');
      response.setHeader('Vary', 'Origin');
    }
    if (request.method === 'OPTIONS') {
      response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      response.setHeader('Access-Control-Max-Age', '600');
      response.writeHead(204);
      response.end();
      return;
    }
  }
  if (requestPath === '/api/qr/create' && ['OPTIONS', 'POST'].includes(request.method)) {
    const origin = request.headers.origin;
    if (origin && !qrAllowedOrigins.has(origin)) {
      sendJson(response, 403, { error: 'This website is not allowed to submit QR requests.' });
      return;
    }
    if (origin) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Vary', 'Origin');
    }
    if (request.method === 'OPTIONS') {
      response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      response.setHeader('Access-Control-Max-Age', '600');
      response.writeHead(204);
      response.end();
      return;
    }
  }
  if (toolSubscriptionApiPaths.has(requestPath) && ['OPTIONS', 'GET', 'POST'].includes(request.method)) {
    const origin = request.headers.origin;
    if (origin && !diraImageAllowedOrigins.has(origin)) {
      sendJson(response, 403, { error: 'This website is not allowed to manage tool subscriptions.' });
      return;
    }
    if (origin) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Vary', 'Origin');
    }
    if (request.method === 'OPTIONS') {
      response.setHeader('Access-Control-Allow-Methods', requestPath.endsWith('/activate') ? 'POST, OPTIONS' : 'GET, POST, OPTIONS');
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      response.setHeader('Access-Control-Max-Age', '600');
      response.writeHead(204);
      response.end();
      return;
    }
  }
  const rateLimitPolicy = getRateLimitPolicy(request.method, requestPath);
  if (rateLimitPolicy && !enforceRateLimit(request, response, `${request.method} ${requestPath}`, rateLimitPolicy)) {
    return;
  }
  if (request.method === 'POST' && requestPath === '/api/email/transform') {
    void handleEmailTransform(request, response);
    return;
  }
  if (request.method === 'POST' && requestPath === '/api/modeler/payment') {
    void handleModelerPayment(request, response);
    return;
  }
  if (request.method === 'POST' && requestPath === '/api/modeler/export') {
    void handleModelerExport(request, response);
    return;
  }
  if (request.method === 'POST' && requestPath === '/api/image/generate') {
    void handleDiraImageGeneration(request, response);
    return;
  }
  if (request.method === 'POST' && requestPath === '/api/image/pro/access') {
    void handleDiraImageProAccess(request, response);
    return;
  }
  if (request.method === 'POST' && requestPath === '/api/image/pro/payment') {
    void handleDiraImageProPayment(request, response);
    return;
  }
  if (request.method === 'POST' && requestPath === '/api/tools/subscriptions') {
    void handleToolSubscriptionPayment(request, response);
    return;
  }
  if (request.method === 'GET' && requestPath === '/api/tools/subscriptions') {
    void handleToolSubscriptionList(request, response);
    return;
  }
  if (request.method === 'POST' && requestPath === '/api/tools/subscriptions/activate') {
    void handleToolSubscriptionActivation(request, response);
    return;
  }
  if (request.method === 'POST' && requestPath === '/api/qr/create') {
    void handleCreateImageQr(request, response);
    return;
  }
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD');
    sendText(response, 405, 'Method not allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    sendText(response, 400, 'Invalid request path');
    return;
  }

  if (pathname === '/modeller.html') {
    response.writeHead(301, {
      Location: '/modeler.html',
      'Cache-Control': 'public, max-age=3600',
    });
    response.end();
    return;
  }

  const qrMatch = pathname.match(/^\/(?:qr|r)\/([^/]+)\/?$/i);
  if (qrMatch) {
    void handleQrRedirect(response, qrMatch[1].trim().toUpperCase());
    return;
  }

  const imageQrMatch = pathname.match(/^\/img-qr\/([^/]+)\/?$/i);
  if (imageQrMatch) {
    void handleImageQr(response, imageQrMatch[1].trim().toUpperCase(), request.method === 'HEAD');
    return;
  }

  const requestedPath = pathname === '/' ? '/Index.html' : pathname;
  const filePath = path.resolve(publicDir, `.${requestedPath}`);
  const relativePath = path.relative(publicDir, filePath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    sendText(response, 403, 'Forbidden');
    return;
  }
  const isAppRoute = !path.extname(relativePath);
  const isToolRenderAsset = /^assets[\\/]+tools[\\/]+[a-z0-9][a-z0-9-]*\.(?:webp|png)$/i.test(relativePath);
  if (!publicFiles.has(relativePath) && !isAppRoute && !isToolRenderAsset) {
    sendText(response, 404, 'Not found');
    return;
  }

  const staticFilePath = publicFiles.has(relativePath) || isToolRenderAsset ? filePath : path.join(publicDir, 'Index.html');
  fs.stat(staticFilePath, (statError, stats) => {
    if (statError || !stats.isFile()) {
      sendText(response, 404, 'Not found');
      return;
    }
    response.writeHead(200, {
      'Content-Type': contentTypes.get(path.extname(staticFilePath).toLowerCase()) || 'application/octet-stream',
      'Content-Length': stats.size,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cache-Control': path.extname(staticFilePath) === '.html' ? 'no-cache' : 'public, max-age=3600',
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    const stream = fs.createReadStream(staticFilePath);
    stream.on('error', (error) => {
      console.error('Static file read failed:', error);
      if (!response.headersSent) sendText(response, 500, 'Unable to read file');
      else response.destroy(error);
    });
    stream.pipe(response);
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`DIRA PULSE TECHNOLOGIES is available on port ${port}`);
});

server.on('error', (error) => {
  console.error('Unable to start the DIRA PULSE web server:', error);
  process.exitCode = 1;
});