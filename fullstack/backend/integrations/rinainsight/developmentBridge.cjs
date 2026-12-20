'use strict';
// Isolated contract router. Not mounted by server.js; no default authentication.
const express = require('express');
const ROOT = '/api/v1/market-intelligence';
const forbidden = /^(current_acquisition_cost|estimated_new_acquisition_cost|acquisition_cost|supplier_history|recipient_hash|provider_message_id|reasoning_content|ai_service_token|buy_price|hpp)$/i;
const fail = (status, code) => Object.assign(new Error(code), {status, code});

function assertPublic(value) {
  if (Array.isArray(value)) return value.forEach(assertPublic);
  if (value && typeof value === 'object') for (const [key, nested] of Object.entries(value)) {
    if (forbidden.test(key)) throw fail(502, 'PRIVATE_UPSTREAM_PAYLOAD_REJECTED');
    assertPublic(nested);
  }
}

function createAIClient({baseUrl, serviceToken, fetchImpl = globalThis.fetch, timeoutMs = 10000, analysisTimeoutMs = 610000}) {
  const url = new URL(baseUrl);
  if (url.protocol !== 'http:' || !['127.0.0.1', '[::1]'].includes(url.hostname)
      || url.username || url.password || url.search || url.hash || url.pathname !== '/' || !url.port
      || typeof serviceToken !== 'string' || serviceToken.length < 16 || timeoutMs < 1 || timeoutMs > 30000
      || analysisTimeoutMs < timeoutMs || analysisTimeoutMs > 630000) {
    throw fail(503, 'PRIVATE_AI_CONFIGURATION_REQUIRED');
  }
  async function readJSON(response, publicOnly) {
      if (!response.ok) throw fail(response.status >= 400 && response.status <= 599 ? response.status : 502, 'AI_UPSTREAM_REJECTED');
      const chunks = []; let size = 0;
      for await (const chunk of response.body) {
        size += chunk.length;
        if (size > 1000000) throw fail(502, 'AI_RESPONSE_TOO_LARGE');
        chunks.push(Buffer.from(chunk));
      }
      const text = Buffer.concat(chunks).toString('utf8');
      if (text.includes(serviceToken)) throw fail(502, 'PRIVATE_UPSTREAM_PAYLOAD_REJECTED');
      const value = JSON.parse(text); if (publicOnly) assertPublic(value); return value;
  }
  async function request(path, method = 'GET') {
    try {
      const response = await fetchImpl(url.origin + ROOT + path, {method, redirect: 'error',
        headers: {'X-Service-Token': serviceToken, 'Accept': 'application/json'}, signal: AbortSignal.timeout(timeoutMs)});
      return await readJSON(response, true);
    } catch (error) {
      if (error.code && error.status) throw error;
      throw fail(502, 'AI_CONNECTION_FAILED');
    }
  }
  return {monitoring: () => request('/dashboard/monitoring'), health: () => request('/health'), run: async () => {
    // Existing /run returns confidential internals. Return only its safe identifier,
    // then obtain the allowlisted dashboard projection through the private API.
    const response = await fetchImpl(url.origin + ROOT + '/run', {method: 'POST', redirect: 'error',
      headers: {'X-Service-Token': serviceToken}, signal: AbortSignal.timeout(analysisTimeoutMs)});
    const result = await readJSON(response, false), id = result.analysis && result.analysis.analysis_id;
    if (!validId(id)) throw fail(502, 'AI_RESPONSE_INVALID');
    return request('/dashboard/analyses/' + encodeURIComponent(id));
  }, latest: () => request('/dashboard/latest'),
  history: (limit, offset) => request(`/dashboard/history?limit=${limit}&offset=${offset}`),
  notifications: (limit, offset) => request(`/dashboard/notifications?limit=${limit}&offset=${offset}`),
  analysis: id => request('/dashboard/analyses/' + encodeURIComponent(id)),
  status: id => request('/dashboard/status/' + encodeURIComponent(id)),
  preview: id => request('/dashboard/preview/' + encodeURIComponent(id))};
}

function validId(id) { return typeof id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(id); }
function pagination(query) {
  if (Object.keys(query).some(k => !['limit', 'offset'].includes(k))) throw fail(400, 'INVALID_PAGINATION');
  const limit = query.limit === undefined ? 25 : Number(query.limit), offset = query.offset === undefined ? 0 : Number(query.offset);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0 || offset > 100000) throw fail(400, 'INVALID_PAGINATION');
  return [limit, offset];
}

function createDevelopmentBridge({analysisMode='controlled_development',developmentMode, authenticate, snapshotProvider, policyProvider, aiClient, now = () => Date.now()}) {
  if (developmentMode !== true || typeof authenticate !== 'function' || typeof snapshotProvider !== 'function'
      || typeof policyProvider !== 'function' || !aiClient) throw fail(503, 'DEVELOPMENT_BRIDGE_CONFIGURATION_REQUIRED');
  const router = express.Router();
  router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  router.use(express.json({limit: '2kb'}));
  router.use(async (req, res, next) => {
    try {
      const principal = await authenticate(req); // Trusted FS verifier, never X-Role/client JSON.
      if (!principal || principal.authenticated !== true) throw fail(401, 'UNAUTHENTICATED');
      if (principal.status !== 'active' || !['admin', 'owner'].includes(principal.role)
          || !Array.isArray(principal.permissions) || !principal.permissions.includes('market:read')) throw fail(403, 'FORBIDDEN');
      res.locals.principal = principal; next();
    } catch (error) { next(error); }
  });
  const scope = permission => (req, res, next) => res.locals.principal.permissions.includes(permission) ? next() : next(fail(403, 'FORBIDDEN'));
  const handle = fn => async (req, res, next) => { try { res.json(await fn(req)); } catch (error) { next(error); } };
  async function snapshot(id) {
    const value = await snapshotProvider();
    if (!value || value.contract_version !== 'rina-market-input-2.0' || value.data_mode !== 'authorized_development_export'
        || !validId(value.snapshot_id) || !value.snapshot_version || !/(Z|[+-]\d\d:\d\d)$/.test(value.snapshot_timestamp)) throw fail(503, 'SNAPSHOT_INVALID');
    const stamp = Date.parse(value.snapshot_timestamp);
    if (!Number.isFinite(stamp) || stamp > now() || now() - stamp > 24 * 3600000) throw fail(409, 'SNAPSHOT_STALE');
    if (id && id !== value.snapshot_id) throw fail(404, 'SNAPSHOT_NOT_FOUND');
    return value;
  }
  router.get('/integration-health', handle(async () => {
    const value = await snapshot();
    return {mode: 'isolated_development_contract', production_integration: false,
      snapshot_id: value.snapshot_id, snapshot_version: value.snapshot_version};
  }));
  router.get('/workspace-context', handle(async () => {
    const value=await snapshot();
    return {contract_version:'rina-workspace-context-1.0',development_only:true,production_integration:false,
      analysis_mode:analysisMode==='live_development'?'live_development':'controlled_development',snapshot_id:value.snapshot_id,snapshot_version:value.snapshot_version,
      snapshot_timestamp:value.snapshot_timestamp,data_mode:value.data_mode,snapshot_fresh:true};
  }));
  router.get('/snapshots/latest', scope('market:cost:read'), handle(() => snapshot()));
  router.get('/snapshots/:id/freshness', handle(async req => {
    const value = await snapshot(req.params.id); return {snapshot_id: value.snapshot_id, snapshot_version: value.snapshot_version, fresh: true};
  }));
  router.get('/supplier-history', scope('market:cost:read'), handle(async () => (await snapshot()).supplier_history));
  router.get('/pricing-policy', scope('market:policy:read'), handle(async () => {
    const p = await policyProvider();
    if (!p) throw fail(404, 'PRICING_POLICY_UNAVAILABLE');
    if (p.contract_version !== 'rina-pricing-policy-1.0' || p.data_mode !== 'authorized_development_export'
        || !p.approval_reference || !(Date.parse(p.approved_at) <= now())
        || !(Date.parse(p.valid_from) <= now() && now() <= Date.parse(p.valid_until))) throw fail(409, 'PRICING_POLICY_INVALID');
    return p;
  }));
  router.post('/analyses', scope('market:analyze'), handle(async req => {
    if (Object.keys(req.query).length || (req.body && Object.keys(req.body).length)) throw fail(400, 'ANALYSIS_ARGUMENTS_NOT_ALLOWED');
    await snapshot();
    const health = await aiClient.health();
    if (health.live_notifications_enabled !== false) throw fail(409, 'DEVELOPMENT_REQUIRES_NOTIFICATIONS_DISABLED');
    return aiClient.run();
  }));
  router.get('/analyses/latest', handle(() => aiClient.latest()));
  router.get('/analyses', handle(req => aiClient.history(...pagination(req.query))));
  router.get('/notifications', handle(req => aiClient.notifications(...pagination(req.query))));
  router.get('/monitoring', handle(() => aiClient.monitoring()));
  router.get('/analyses/:id/status', handle(req => {
    if (!validId(req.params.id)) throw fail(400, 'INVALID_ANALYSIS_ID'); return aiClient.status(req.params.id);
  }));
  router.get('/analyses/:id/preview', handle(req => {
    if (!validId(req.params.id)) throw fail(400,'INVALID_ANALYSIS_ID'); return aiClient.preview(req.params.id);
  }));
  router.get('/analyses/:id', handle(req => {
    if (!validId(req.params.id)) throw fail(400, 'INVALID_ANALYSIS_ID'); return aiClient.analysis(req.params.id);
  }));
  router.use((error, req, res, next) => { // No exception messages, tokens or upstream bodies in frontend errors.
    res.status(error.status && error.code ? error.status : error.type === 'entity.too.large' ? 413 : 503)
      .json({code: error.status && error.code ? error.code : 'INTEGRATION_FAILED', manual_workflow_available: true});
  });
  return router;
}

module.exports = {createDevelopmentBridge, createAIClient};
