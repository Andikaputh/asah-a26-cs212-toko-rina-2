/**
 * app.js
 * Entry point aplikasi frontend Toko Rina 2 POS (F.OS 26).
 * Menerapkan Clean Architecture: Menggabungkan Layout, Views, Services, dan Parameter Router.
 */

import { renderHeaderBar } from './components/layout/HeaderBar.js';
import { renderRibbonNav } from './components/layout/RibbonNav.js';
import { renderModals } from './components/layout/Modals.js';

import { renderMasterTab } from './views/tabs/MasterTab.js';
import { renderRadarPasarTab } from './views/tabs/RadarPasarTab.js';
import { renderPembelianTab } from './views/tabs/PembelianTab.js';
import { renderPenjualanTab } from './views/tabs/PenjualanTab.js';
import { renderPersediaanTab } from './views/tabs/PersediaanTab.js';
import { renderDashboardTab } from './views/tabs/DashboardTab.js';
import { renderLaporanTab } from './views/tabs/LaporanTab.js';
import { renderPengaturanTab } from './views/tabs/PengaturanTab.js';
import { renderKasirStandalone } from './views/tabs/KasirStandaloneView.js';
import { renderLoginModal } from './views/tabs/LoginModalView.js';

import { initLegacyLogic } from './services/legacyLogic.js';
import { initCleanModeService } from './services/cleanModeService.js';
import './styles/cleanMode.css';
import { initHelpTourService } from './services/helpTourService.js';
import { initLicenseGate } from './services/licenseGateService.js';
import './services/dbModePanel.js';
import './services/marketRadarService.js';
import './services/localizationTaxService.js';
import './services/storeHoursTimezoneService.js';
import './services/i18nPrintLocalizationService.js';
import './services/telegramOrderQueueService.js';
import { AppRouter } from './router.js';

async function bootstrapApp() {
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
      renderRadarPasarTab(),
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

  // 6. Helper Lipat / Perlebar Sidebar Kiri (hanya UI, tanpa ubah logika bisnis)
  window.toggleAppSidebar = function toggleAppSidebar() {
    const sb = document.getElementById('app-header-bar');
    if (!sb) return;
    const collapsed = sb.classList.toggle('sidebar-collapsed');
    try { localStorage.setItem('fpos26_sidebar_collapsed', collapsed ? '1' : '0'); } catch (_) {}
  };
  try {
    if (localStorage.getItem('fpos26_sidebar_collapsed') === '1') {
      const sb = document.getElementById('app-header-bar');
      if (sb) sb.classList.add('sidebar-collapsed');
    }
  } catch (_) {}

  // 7. Jalankan Logika Bisnis & Controller
  if(import.meta.env.DEV && import.meta.env.VITE_RINA_UNIFIED_DEVELOPMENT){const {prepareMainCompatibility}=await import('./rinainsight/mainCompatibility.js');prepareMainCompatibility();}
  initLegacyLogic();
  if(import.meta.env.DEV && import.meta.env.VITE_RINA_UNIFIED_DEVELOPMENT){const {installUnifiedIntegration}=await import('./rinainsight/integration.js');installUnifiedIntegration();}

  // 7a. Inisialisasi Mode Clean / Advance (UI-only, zero DB impact)
  initCleanModeService();

  // 7b. Inisialisasi Modul Bantuan & Tur Awal (Read-only, mengikuti Matriks Hak Akses)
  initHelpTourService();

  // 7c. Gerbang Aktivasi Lisensi 100% Offline (per ID Perangkat, Lifetime / Berjangka)
  initLicenseGate();

  // 7. Inisialisasi Parameter Router
  AppRouter.init();

  // 8. Hilangkan Boot Splash dengan transisi fade-out mulus (minimal tampil 1,35 detik agar animasi terasa halus)
  const bootSplash = document.getElementById('app-boot-splash');
  if (bootSplash) {
    const elapsed = Date.now() - (window.__fposBootStart || Date.now());
    const remaining = Math.max(0, 1350 - elapsed);
    setTimeout(() => {
      requestAnimationFrame(() => {
        bootSplash.classList.add('boot-splash-hide');
        setTimeout(() => { try { bootSplash.remove(); } catch (_) {} }, 480);
      });
    }, remaining);
  }

  console.log('✅ Inisialisasi Toko Rina 2 POS (Clean Architecture) Selesai!');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapApp);
} else {
  bootstrapApp();
}
