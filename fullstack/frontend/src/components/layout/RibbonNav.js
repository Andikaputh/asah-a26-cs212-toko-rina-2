export function renderRibbonNav() {
  return `
    <!-- SUB-MENU NAVBAR TIPIS DI ATAS WORKSPACE -->
    <div id="subtoolbar-shell" class="bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0 relative">
      <div id="subtoolbar-container" class="px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto text-xs flex-1 min-w-0">
        <!-- Sub-menu diisi otomatis via JavaScript -->
      </div>
      <div id="clean-history-slot" class="relative shrink-0"></div>
    </div>
`;
}
