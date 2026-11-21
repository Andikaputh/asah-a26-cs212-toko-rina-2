// Deliberately in-memory. No persistence, authentication, payment or network adapter.
export const initialState = () => ({ role: null, draft: [], orders: [], receiptId: null, error: '', message: '' });

export function orderReducer(state, action) {
  switch (action.type) {
    case 'role':
      if (!['', 'petugas', 'kasir'].includes(action.role)) return { ...state, error: 'Peran simulasi tidak valid.', message: '' };
      return { ...state, role: action.role || null, error: '', message: '' };
    case 'addItem': {
      if (state.role !== 'petugas') return { ...state, error: 'Pilih Petugas untuk menambah barang.', message: '' };
      const item = { name: String(action.item?.name ?? '').trim(), unit: String(action.item?.unit ?? '').trim(), qty: Number(action.item?.qty), price: Number(action.item?.price) };
      if (!item.name || !item.unit || !Number.isSafeInteger(item.qty) || item.qty <= 0 || !Number.isSafeInteger(item.price) || item.price <= 0 || !Number.isSafeInteger(item.qty * item.price)) {
        return { ...state, error: 'Isi nama, satuan, jumlah dan harga rupiah bulat positif yang valid.', message: '' };
      }
      return { ...state, draft: [...state.draft, item], error: '', message: 'Barang ditambahkan ke draf lokal.' };
    }
    case 'queue': {
      if (state.role !== 'petugas') return { ...state, error: 'Pilih Petugas untuk membuat antrean.', message: '' };
      if (!state.draft.length) return { ...state, error: 'Tambahkan barang sebelum membuat antrean simulasi.', message: '' };
      const total = state.draft.reduce((sum, item) => sum + item.qty * item.price, 0);
      if (!Number.isSafeInteger(total)) return { ...state, error: 'Total terlalu besar. Periksa jumlah dan harga.', message: '' };
      const order = { id: `SIM-${state.orders.length + 1}`, items: state.draft, total, status: 'simulasi' };
      return { ...state, orders: [...state.orders, order], draft: [], error: '', message: 'Pesanan ditambahkan ke antrean simulasi di tab ini.' };
    }
    case 'receipt':
      if (state.role !== 'kasir') return { ...state, error: 'Pilih Kasir untuk melihat nota simulasi.', message: '' };
      if (!state.orders.some(order => order.id === action.id)) return { ...state, error: 'Pesanan tidak ditemukan. Periksa antrean lokal.', message: '' };
      return { ...state, receiptId: action.id, error: '', message: '' };
    default:
      return state;
  }
}
