import './styles/tokens.css';
import './styles/workspace.css';
import './styles/concept-a.css';
import './styles/cashier-workspace.css';
import './styles/operational-workspaces.css';
import './styles/review-corrections.css';
import './styles/user-workspace.css';
import {initConceptA} from './ui/conceptA.js';
import {installUserDataProjection} from './ui/userPresentation.js';
/**
 * app.js
 * Entry point aplikasi frontend Toko Rina 2 POS (F-POS26).
 * Menerapkan Clean Architecture: Menggabungkan Layout, Views, Services, dan Parameter Router.
 */

import { renderHeaderBar } from './components/layout/HeaderBar.js';
import { renderRibbonNav } from './components/layout/RibbonNav.js';
import { renderModals } from './components/layout/Modals.js';

import { renderMasterTab } from './views/tabs/MasterTab.js';
import { renderPembelianTab } from './views/tabs/PembelianTab.js';
import { renderPenjualanTab } from './views/tabs/PenjualanTab.js';
import { renderPersediaanTab } from './views/tabs/PersediaanTab.js';
import { renderDashboardTab } from './views/tabs/DashboardTab.js';
import { renderLaporanTab } from './views/tabs/LaporanTab.js';
import { renderPengaturanTab } from './views/tabs/PengaturanTab.js';
import { renderKasirStandalone } from './views/tabs/KasirStandaloneView.js';
import { renderLoginModal } from './views/tabs/LoginModalView.js';

import { initLegacyLogic } from './services/legacyLogic.js';
import { AppRouter } from './router.js';

function bootstrapApp() {
  console.log('🚀 Memulai inisialisasi Toko Rina 2 POS (Clean Architecture)...');

  // 1. Mount Header Bar
  const headerContainer = document.getElementById('app-header');
  if (headerContainer) {
    headerContainer.outerHTML = renderHeaderBar();
  }

  // 2. Mount Ribbon Nav
  const ribbonContainer = document.getElementById('app-ribbon');
  if (ribbonContainer) {
    ribbonContainer.outerHTML = renderRibbonNav();
  }

  // 3. Mount Content Tabs
  const contentContainer = document.getElementById('app-content');
  if (contentContainer) {
    contentContainer.innerHTML = [
      renderMasterTab(),
      renderPembelianTab(),
      renderPenjualanTab(),
      renderPersediaanTab(),
      renderDashboardTab(),
      renderLaporanTab(),
      renderPengaturanTab()
    ].join('\n');
  }

  // 4. Mount Kasir Standalone & Login
  const kasirContainer = document.getElementById('app-kasir-container');
  if (kasirContainer) {
    kasirContainer.outerHTML = renderKasirStandalone();
  }

  const loginContainer = document.getElementById('app-login-container');
  if (loginContainer) {
    loginContainer.outerHTML = renderLoginModal();
  }

  // 5. Mount Modals
  const modalsContainer = document.getElementById('app-modals');
  if (modalsContainer) {
    modalsContainer.outerHTML = renderModals();
  }

  // 6. Jalankan Logika Bisnis & Controller
  installUserDataProjection();
  initLegacyLogic();

  // 7. Inisialisasi Parameter Router
  initConceptA();
  AppRouter.init();

  console.log('✅ Inisialisasi Toko Rina 2 POS (Clean Architecture) Selesai!');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapApp);
} else {
  bootstrapApp();
}
