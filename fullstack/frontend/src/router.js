/**
 * router.js
 * Parameter-driven Router untuk iPOS 5 Standar Android POS.
 * Mengatur pergantian Tab dan Sub-Menu berdasarkan parameter URL atau fungsi navigasi langsung.
 */

export const AppRouter = {
  activeTab: 'master',
  activeSub: 'item',

  init() {
    // 1. Baca parameter dari URL browser saat pertama kali load
    const urlParams = new URLSearchParams(window.location.search);
    const tab = urlParams.get('tab') || 'master';
    let defaultSub = 'item';
    if (tab === 'pembelian') defaultSub = 'form';
    else if (tab === 'penjualan') defaultSub = 'kasir';
    else if (tab === 'persediaan') defaultSub = 'saldo-awal';
    else if (tab === 'admin-sys') defaultSub = 'user';

    const sub = urlParams.get('sub') || defaultSub;

    this.navigate(tab, sub, false);

    // 2. Tangani event PopState (tombol Back / Forward di browser)
    window.addEventListener('popstate', (e) => {
      const state = e.state;
      if (state && state.tab) {
        this.navigate(state.tab, state.sub, false);
      }
    });
  },

  navigate(tabKey, subKey, updateHistory = true) {
    this.activeTab = tabKey || 'master';
    this.activeSub = subKey;

    if (updateHistory) {
      const url = new URL(window.location);
      url.searchParams.set('tab', this.activeTab);
      if (this.activeSub) url.searchParams.set('sub', this.activeSub);
      else url.searchParams.delete('sub');
      window.history.pushState({ tab: this.activeTab, sub: this.activeSub }, '', url);
    }

    // 1. Panggil switchRibbonTab
    if (typeof window.switchRibbonTab === 'function') {
      window.switchRibbonTab(this.activeTab);
    }

    // 2. Aktifkan Sub-View yang diminta
    if (this.activeSub) {
      if (this.activeTab === 'master' && typeof window.switchMasterSubView === 'function') {
        window.switchMasterSubView(this.activeSub);
      } else if (this.activeTab === 'pembelian' && typeof window.switchPembelianSubView === 'function') {
        window.switchPembelianSubView(this.activeSub);
      } else if (this.activeTab === 'penjualan' && typeof window.switchPenjualanSubView === 'function') {
        window.switchPenjualanSubView(this.activeSub);
      } else if (this.activeTab === 'persediaan' && typeof window.switchPersediaanSubView === 'function') {
        window.switchPersediaanSubView(this.activeSub);
      } else if (this.activeTab === 'admin-sys' && typeof window.switchAdminSysSubView === 'function') {
        window.switchAdminSysSubView(this.activeSub);
      }
    }
  }
};

window.AppRouter = AppRouter;
