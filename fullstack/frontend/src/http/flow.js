import { emptyDraft, toPayload, validateDraft, validQuantity, createRequestId } from './order.js';

// Only the pending attempt is stored, scoped to server user. Never a fake queue or session.
export function createOrderFlow(api, { storage, userId, uuid = createRequestId, onChange = () => {} } = {}) {
  const key = `rina-v1-pending:${userId}`;
  let state = { draft: emptyDraft(), status: 'draft', confirmed: false, requestId: null, order: null, errors: {} };
  const cached = storage?.getItem(key);
  if (cached) {
    const pending = JSON.parse(cached);
    if (!pending.draft || typeof pending.requestId !== 'string') throw new Error('Data retry lokal rusak. Jangan kirim sebelum diperiksa.');
    state = { ...state, draft: pending.draft, requestId: pending.requestId, confirmed: true, status: 'unconfirmed' };
  }
  let inFlight = null;
  const change = values => { state = { ...state, ...values }; onChange(state); };
  return {
    get state() { return state; },
    edit(draft) {
      if (inFlight) return;
      if (JSON.stringify(draft) === JSON.stringify(state.draft)) return;
      const equivalent = draft.items.every(item => validQuantity(item.quantity)) && state.draft.items.every(item => validQuantity(item.quantity)) && JSON.stringify(toPayload(draft, 'same')) === JSON.stringify(toPayload(state.draft, 'same'));
      if (equivalent) {
        if (state.requestId) storage?.setItem(key, JSON.stringify({ draft, requestId: state.requestId }));
        change({ draft: structuredClone(draft), confirmed: false, errors: {} });
        return;
      }
      storage?.removeItem(key);
      change({ draft: structuredClone(draft), status: 'draft', confirmed: false, requestId: null, order: null, errors: {} });
    },
    newOrder() {
      if (inFlight) return;
      storage?.removeItem(key);
      change({ draft: emptyDraft(), status: 'draft', confirmed: false, requestId: null, order: null, errors: {} });
    },
    review(catalog) {
      const errors = validateDraft(state.draft, catalog);
      change({ errors, confirmed: Object.keys(errors).length === 0 });
      return errors;
    },
    submit() {
      if (inFlight) return inFlight;
      if (state.status === 'submitted') return Promise.resolve(state.order);
      if (!state.confirmed) return Promise.reject(new Error('Periksa ringkasan sebelum mengirim pesanan.'));
      inFlight = (async () => {
        const id = state.requestId || uuid();
        let accepted = false;
        try {
          // Fail closed if browser cannot save the retry key BEFORE network activity.
          if (!storage) throw new Error('Penyimpanan sesi browser tidak tersedia. Pengiriman diblokir agar key retry tidak hilang.');
          storage.setItem(key, JSON.stringify({ draft: state.draft, requestId: id }));
          change({ requestId: id, status: 'submitting' });
          const created = await api.createOrder(toPayload(state.draft, id));
          accepted = true;
          const order = await api.order(created.order_id);
          change({ status: 'submitted', order });
          storage.removeItem(key);
          return order;
        } catch (error) {
          change({ status: accepted || (state.status === 'submitting' && (!error.status || error.status >= 500)) ? 'unconfirmed' : 'failed' });
          throw error;
        }
      })().finally(() => { inFlight = null; });
      return inFlight;
    },
  };
}
