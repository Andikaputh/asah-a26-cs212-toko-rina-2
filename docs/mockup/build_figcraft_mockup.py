#!/usr/bin/env python3
"""
build_figcraft_mockup.py [PERAN: SENIOR PRODUCT DESIGNER / UI-UX]
Menghasilkan file desain standar industri 4 halaman di FigCraft + ekspor jembatan Figma (.fig) & PDF:
  Page 1: 00 - Cover & Design System (Color Tokens, Typography Scale, 8pt Grid, Component Library)
  Page 2: 01 - Low-Fidelity Wireframes (Lo-Fi) (Grayscale murni, anotasi UX [1][2][3], 1:1 struktur)
  Page 3: 02 - High-Fidelity Mockup (Hi-Fi) (F.OS 26 Left Icon Rail + Sub-Menu + Mobile 390x844 + Chart)
  Page 4: 03 - User Flow & Architecture (End-to-End Swimlane + Decision Branch + Dual-Engine DB)
"""

import json
import os
import subprocess

FIGCRAFT_CLI = r"C:\Program Files\ArtCraft\FigCraft\figcraft-cli.exe"
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_FIGCRAFT = os.path.join(BASE_DIR, "Hybrid_POS_TokoRina2.figcraft")
OUT_FIG = os.path.join(BASE_DIR, "Hybrid_POS_TokoRina2.fig")
OUT_PDF = os.path.join(BASE_DIR, "Hybrid_POS_TokoRina2.pdf")

PNG_DS = os.path.join(BASE_DIR, "00_design_system_preview.png")
PNG_LOFI = os.path.join(BASE_DIR, "01_lofi_wireframe_preview.png")
PNG_HIFI = os.path.join(BASE_DIR, "02_hifi_mockup_preview.png")
PNG_FLOW = os.path.join(BASE_DIR, "03_user_flow_preview.png")

PAGE_DS = "00 - Cover & Design System"
PAGE_LOFI = "01 - Low-Fidelity Wireframes (Lo-Fi)"
PAGE_HIFI = "02 - High-Fidelity Mockup (Hi-Fi)"
PAGE_FLOW = "03 - User Flow & Architecture"


def frame(name, x, y, w, h, fill="#0F172A", stroke="#334155", stroke_w=1.5, radius=16, children=None):
    props = {"fill": fill, "cornerRadius": radius}
    if stroke:
        props["stroke"] = stroke
        props["strokeWeight"] = stroke_w
    node = {"type": "frame", "name": name, "x": x, "y": y, "width": w, "height": h, "props": props}
    if children:
        node["children"] = children
    return node


def rect(name, x, y, w, h, fill="#1E293B", radius=6):
    return {"type": "rectangle", "name": name, "x": x, "y": y, "width": w, "height": h, "props": {"fill": fill, "cornerRadius": radius}}


def txt(name, text_val, x, y, w=None, size=14, weight=500, color="#F8FAFC", align="left"):
    node = {
        "type": "text", "name": name, "x": x, "y": y, "text": text_val,
        "props": {"fill": color, "fontSize": size, "fontWeight": weight, "fontFamily": "Inter", "textAlign": align},
    }
    if w is not None:
        node["width"] = w
    return node


def button(name, label, x, y, w, h, fill="#0284C7", text_color="#FFFFFF", stroke=None, radius=10, size=12):
    props = {"fill": fill, "cornerRadius": radius}
    if stroke:
        props["stroke"] = stroke
        props["strokeWeight"] = 1.5
    return {
        "type": "frame", "name": name, "x": x, "y": y, "width": w, "height": h, "props": props,
        "children": [
            txt(f"{name}_lbl", label, 8, max(5, (h - size) // 2 - 2), w - 16, size=size, weight=700, color=text_color, align="center")
        ],
    }


def arrow_node(name, x1, y1, x2, y2, color="#38BDF8", weight=3):
    return {
        "type": "arrow", "name": name, "x": x1, "y": y1,
        "width": max(24, abs(x2 - x1)), "height": max(2, abs(y2 - y1)),
        "props": {"stroke": color, "strokeWeight": weight},
    }


def build_design_system_page():
    """Page 1: Cover, Color Tokens, Typography Scale, 8pt Spacing & Component Library."""
    nodes = [
        frame("DS_Cover", 60, 40, 2200, 180, fill="#0F172A", stroke="#38BDF8", stroke_w=2, radius=20, children=[
            txt("dsc_tag", "CAPSTONE A26-CS212 • PRODUCT DESIGN SYSTEM v2.0", 36, 26, 800, size=12, weight=700, color="#38BDF8"),
            txt("dsc_t", "RinaFlow Hybrid POS — Toko Rina 2 (UI/UX & Design Tokens)", 36, 52, 1600, size=32, weight=800, color="#F8FAFC"),
            txt("dsc_s", "Target Viewports: Tablet/Desktop (1200x760) & Mobile Sales/Bot (390x844)  |  Contrast: WCAG AA  |  8pt Spatial Grid  |  1:1 Lo-Fi -> Hi-Fi Parity", 36, 102, 1800, size=14, color="#94A3B8"),
            button("dsc_b1", "FigCraft Native (.figcraft)", 1680, 38, 220, 40, fill="#0284C7", size=12),
            button("dsc_b2", "Figma Bridge (.fig)", 1920, 38, 220, 40, fill="#059669", size=12),
            button("dsc_b3", "Deck Export (.pdf)", 1680, 92, 460, 40, fill="#1E293B", stroke="#334155", size=12),
        ]),

        # 1. Color Tokens
        frame("DS_Colors", 60, 252, 1080, 430, fill="#0F172A", stroke="#1E293B", stroke_w=1.5, radius=18, children=[
            txt("dc_t", "01. Color Tokens (Dark-Slate System & Semantic)", 28, 24, 600, size=18, weight=800),
            txt("dc_s", "Setiap token warna memiliki peran fungsional yang konsisten untuk mencegah noise visual.", 28, 50, 760, size=12, color="#94A3B8"),
            button("sw_bg0", "#020617\nCanvas / Deep", 28, 92, 160, 88, fill="#020617", stroke="#334155", size=12),
            button("sw_bg1", "#0F172A\nSurface Base", 204, 92, 160, 88, fill="#0F172A", stroke="#334155", size=12),
            button("sw_bg2", "#111827\nCard Elevated", 380, 92, 160, 88, fill="#111827", stroke="#334155", size=12),
            button("sw_bdr", "#334155\nBorder / Divider", 556, 92, 160, 88, fill="#334155", size=12),
            button("sw_mut", "#94A3B8\nText Secondary", 732, 92, 160, 88, fill="#94A3B8", text_color="#0F172A", size=12),
            button("sw_txt", "#F8FAFC\nText Primary", 908, 92, 144, 88, fill="#F8FAFC", text_color="#0F172A", size=12),

            button("sw_pri", "#0284C7\nPrimary / Sky", 28, 206, 194, 92, fill="#0284C7", size=12),
            button("sw_suc", "#059669\nSuccess / Kasir", 238, 206, 194, 92, fill="#059669", size=12),
            button("sw_wrn", "#D97706\nWarning / Restock", 448, 206, 194, 92, fill="#D97706", size=12),
            button("sw_err", "#DC2626\nDanger / Kritis", 658, 206, 194, 92, fill="#DC2626", size=12),
            button("sw_adm", "#7E22CE\nAdmin / Dual-DB", 868, 206, 184, 92, fill="#7E22CE", size=12),

            txt("dc_note", "Aturan Kontras: Teks utama (#F8FAFC) di atas #0F172A memiliki rasio kontras 15.8:1 (WCAG AAA). Hanya 1 Primary CTA solid per layar agar fokus mata kasir cepat.", 28, 330, 1020, size=12, color="#CBD5E1"),
        ]),

        # 2. Typography & 8pt Grid
        frame("DS_Typography", 1180, 252, 1080, 430, fill="#0F172A", stroke="#1E293B", stroke_w=1.5, radius=18, children=[
            txt("dt_t", "02. Typography Scale (Inter) & 8pt Spatial Grid", 28, 24, 700, size=18, weight=800),
            txt("dt_1", "Display / Banner — Inter ExtraBold 28px", 28, 72, 900, size=24, weight=800),
            txt("dt_2", "H1 Page Title — Inter ExtraBold 20px", 28, 114, 900, size=20, weight=800),
            txt("dt_3", "H2 Section Header — Inter Bold 15px", 28, 150, 900, size=15, weight=700, color="#38BDF8"),
            txt("dt_4", "Body / List Row — Inter Medium 13px (Readable at arm's length on tablet)", 28, 182, 900, size=13, color="#E2E8F0"),
            txt("dt_5", "Caption / Endpoint Metadata — Inter Medium 11px", 28, 212, 900, size=11, color="#94A3B8"),
            txt("dt_6", "Tabular Price KPI — Rp 69.000 (22px Bold)", 28, 240, 900, size=22, weight=800, color="#34D399"),

            txt("dg_t", "8pt Spacing Tokens & Corner Radius:", 28, 294, 500, size=14, weight=700, color="#38BDF8"),
            rect("sp_8", 28, 330, 16, 16, fill="#38BDF8", radius=4),
            txt("sp_8l", "8px (Gap)", 52, 330, 110, size=12, color="#CBD5E1"),
            rect("sp_16", 170, 326, 24, 24, fill="#38BDF8", radius=6),
            txt("sp_16l", "16px (Card Pad)", 202, 330, 140, size=12, color="#CBD5E1"),
            rect("sp_24", 350, 322, 32, 32, fill="#38BDF8", radius=8),
            txt("sp_24l", "24px (Section)", 390, 330, 140, size=12, color="#CBD5E1"),
            txt("sp_rad", "Radius: Button 10px • Card 14px • Shell 18-24px • Touch Target Min >= 44px", 28, 376, 980, size=12, color="#94A3B8"),
        ]),

        # 3. Component Library
        frame("DS_Components", 60, 716, 2200, 360, fill="#0F172A", stroke="#1E293B", stroke_w=1.5, radius=18, children=[
            txt("dcp_t", "03. UI Component Library & Interactive States", 28, 24, 800, size=18, weight=800),
            txt("dcp_b_lbl", "BUTTON VARIANTS (Touch Target >= 44px)", 28, 68, 400, size=11, weight=700, color="#94A3B8"),
            button("cp_b1", "Primary Action", 28, 92, 160, 44, fill="#0284C7", size=12),
            button("cp_b2", "Success / Checkout", 204, 92, 170, 44, fill="#059669", size=12),
            button("cp_b3", "Secondary Outline", 390, 92, 170, 44, fill="#1E293B", stroke="#38BDF8", text_color="#38BDF8", size=12),
            button("cp_b4", "Destructive", 576, 92, 140, 44, fill="#DC2626", size=12),
            button("cp_b5", "Ghost / Disabled", 732, 92, 160, 44, fill="#020617", stroke="#334155", text_color="#64748B", size=12),

            txt("dcp_p_lbl", "STATUS PILLS & BADGES", 28, 164, 400, size=11, weight=700, color="#94A3B8"),
            button("cp_p1", "MODE ONLINE", 28, 188, 130, 30, fill="#064E3B", text_color="#6EE7B7", radius=15, size=11),
            button("cp_p2", "KRITIS", 172, 188, 90, 30, fill="#7F1D1D", text_color="#FCA5A5", radius=15, size=11),
            button("cp_p3", "PERLU RESTOCK", 276, 188, 136, 30, fill="#78350F", text_color="#FDE68A", radius=15, size=11),
            button("cp_p4", "APPROVED", 426, 188, 110, 30, fill="#064E3B", text_color="#34D399", radius=15, size=11),
            button("cp_p5", "BLOCKED (OOC)", 550, 188, 130, 30, fill="#7F1D1D", text_color="#FCA5A5", radius=15, size=11),

            txt("dcp_i_lbl", "INPUT STATES & FEEDBACK STATES", 1020, 68, 500, size=11, weight=700, color="#94A3B8"),
            frame("cp_in1", 1020, 92, 360, 44, fill="#020617", stroke="#334155", stroke_w=1.5, radius=10, children=[
                txt("cp_in1_t", "Default: Ketik nama barang / scan barcode...", 14, 13, 330, size=12, color="#64748B"),
            ]),
            frame("cp_in2", 1400, 92, 360, 44, fill="#020617", stroke="#38BDF8", stroke_w=2, radius=10, children=[
                txt("cp_in2_t", "Focused: Minyak Goreng Sania 2L|", 14, 13, 330, size=12, color="#F8FAFC"),
            ]),
            frame("cp_in3", 1780, 92, 380, 44, fill="#020617", stroke="#EF4444", stroke_w=2, radius=10, children=[
                txt("cp_in3_t", "Error: Stok tidak mencukupi (tersisa 4)", 14, 13, 350, size=12, color="#FCA5A5"),
            ]),
            frame("cp_toast", 1020, 164, 560, 68, fill="#064E3B", stroke="#10B981", stroke_w=1.5, radius=12, children=[
                txt("cp_to_t", "Toast Success: Draft #TG-0001 berhasil di-ACC ke Antrean Kasir", 16, 14, 520, size=13, weight=700, color="#ECFDF5"),
                txt("cp_to_s", "Sinkron real-time ke POST /api/v1/telegram-orders/1/approve", 16, 38, 520, size=11, color="#A7F3D0"),
            ]),
            frame("cp_empty", 1600, 164, 560, 68, fill="#020617", stroke="#334155", stroke_w=1.5, radius=12, children=[
                txt("cp_em_t", "Empty State: Belum ada antrean nota Telegram saat ini", 16, 14, 520, size=13, weight=700, color="#CBD5E1"),
                txt("cp_em_s", "Auto-refresh aktif setiap 5 detik saat Mode Online berjalan.", 16, 38, 520, size=11, color="#64748B"),
            ]),
        ]),
    ]
    return nodes


def desktop_shell(prefix, s_id, title_bar, active_idx, is_lofi, x, y, children):
    """Shell asli F.OS 26: Left Icon Rail (64px) + Top Sub-Menu Bar (48px) + Content Area."""
    c_screen = "#FFFFFF" if is_lofi else "#0F172A"
    c_rail = "#E2E8F0" if is_lofi else "#020617"
    c_border = "#64748B" if is_lofi else "#1E293B"
    c_sub = "#F1F5F9" if is_lofi else "#020617"
    c_txt = "#0F172A" if is_lofi else "#F8FAFC"
    c_mut = "#475569" if is_lofi else "#94A3B8"
    c_pri = "#334155" if is_lofi else "#0284C7"
    c_sec = "#FFFFFF" if is_lofi else "#1E293B"

    stroke_outer = "#64748B" if is_lofi else ("#38BDF8" if active_idx == 1 else ("#10B981" if active_idx == 2 else "#A855F7"))

    rail_icons = [
        ("R1", "RD", f"{prefix}_btn_{s_id}_to_radar", 1),
        ("R2", "KS", f"{prefix}_btn_{s_id}_to_kasir", 2),
        ("R3", "AD", f"{prefix}_btn_{s_id}_to_admin", 3),
        ("R4", "HP", f"{prefix}_btn_{s_id}_to_hp", 4),
    ]
    rail_children = [
        button(f"{prefix}_{s_id}_logo", "F26", 10, 14, 44, 40, fill=c_pri, text_color="#FFFFFF", radius=10, size=12),
    ]
    for idx_i, (_, lbl, bname, target_idx) in enumerate(rail_icons):
        is_act = target_idx == active_idx
        rail_children.append(
            button(
                bname, lbl, 10, 80 + idx_i * 58, 44, 44,
                fill=c_pri if is_act else c_sec,
                text_color="#FFFFFF" if is_act else c_mut,
                stroke=c_border if not is_act else None, radius=10, size=11,
            )
        )

    return frame(
        title_bar, x, y, 1200, 760, fill=c_screen, stroke=stroke_outer, stroke_w=2, radius=18,
        children=[
            # Left Icon Rail (64px)
            frame(f"{prefix}_{s_id}_rail", 0, 0, 64, 760, fill=c_rail, stroke=c_border, stroke_w=1, radius=0, children=rail_children),
            # Top Sub-Menu Bar (48px)
            frame(f"{prefix}_{s_id}_top", 64, 0, 1136, 48, fill=c_sub, stroke=c_border, stroke_w=1, radius=0, children=[
                txt(f"{prefix}_{s_id}_top_t", title_bar, 20, 14, 460, size=13, weight=800, color=c_txt),
                button(f"{prefix}_{s_id}_top_1", "1. Radar", 500, 8, 96, 32, fill=c_pri if active_idx == 1 else c_sec, text_color="#FFFFFF" if active_idx == 1 else c_mut, stroke=c_border, size=11),
                button(f"{prefix}_{s_id}_top_2", "2. Kasir", 604, 8, 96, 32, fill=c_pri if active_idx == 2 else c_sec, text_color="#FFFFFF" if active_idx == 2 else c_mut, stroke=c_border, size=11),
                button(f"{prefix}_{s_id}_top_3", "3. Admin", 708, 8, 96, 32, fill=c_pri if active_idx == 3 else c_sec, text_color="#FFFFFF" if active_idx == 3 else c_mut, stroke=c_border, size=11),
                button(f"{prefix}_{s_id}_top_bd", "[MODE]" if is_lofi else "ONLINE: SUPABASE PG", 940, 8, 176, 32, fill="#E2E8F0" if is_lofi else "#064E3B", text_color=c_txt if is_lofi else "#6EE7B7", stroke=c_border, size=11),
            ]),
            *children,
        ],
    )


def mobile_shell(prefix, s_id, title_bar, app_title, app_sub, is_lofi, x, y, stroke_col, children):
    """Viewport standar Mobile 390x844 lengkap dengan Status Bar & Home Indicator."""
    c_screen = "#FFFFFF" if is_lofi else ("#0E1621" if s_id == "s6" else "#0F172A")
    c_hdr = "#E2E8F0" if is_lofi else ("#17212B" if s_id == "s6" else "#020617")
    c_border = "#64748B" if is_lofi else "#1E293B"
    c_txt = "#0F172A" if is_lofi else "#F8FAFC"
    c_acc = "#475569" if is_lofi else "#38BDF8"

    return frame(
        title_bar, x, y, 390, 844, fill=c_screen, stroke="#64748B" if is_lofi else stroke_col, stroke_w=2, radius=28,
        children=[
            # Status Bar (28px)
            frame(f"{prefix}_{s_id}_sb", 0, 0, 390, 28, fill=c_hdr, stroke=None, radius=0, children=[
                txt(f"{prefix}_{s_id}_tm", "9:41", 20, 7, 60, size=11, weight=700, color=c_txt),
                txt(f"{prefix}_{s_id}_sig", "5G  •  100%", 280, 7, 90, size=11, weight=600, color=c_txt, align="right"),
            ]),
            # App Bar (56px)
            frame(f"{prefix}_{s_id}_ab", 0, 28, 390, 56, fill=c_hdr, stroke=c_border, stroke_w=1, radius=0, children=[
                txt(f"{prefix}_{s_id}_at", app_title, 18, 10, 280, size=15, weight=800, color=c_txt),
                txt(f"{prefix}_{s_id}_as", app_sub, 18, 32, 300, size=11, color=c_acc),
            ]),
            *children,
            # Home Indicator
            rect(f"{prefix}_{s_id}_hi", 135, 826, 120, 5, fill="#94A3B8" if is_lofi else "#475569", radius=3),
        ],
    )


def build_lofi_or_hifi(mode="hifi"):
    is_lofi = mode == "lofi"
    prefix = "wf" if is_lofi else "hf"

    c_panel = "#F8FAFC" if is_lofi else "#111827"
    c_card = "#F1F5F9" if is_lofi else "#020617"
    c_screen = "#FFFFFF" if is_lofi else "#0F172A"
    c_border = "#64748B" if is_lofi else "#334155"
    c_bsoft = "#94A3B8" if is_lofi else "#1E293B"
    c_txt = "#0F172A" if is_lofi else "#F8FAFC"
    c_mut = "#475569" if is_lofi else "#94A3B8"
    c_pri = "#334155" if is_lofi else "#0284C7"
    c_suc = "#334155" if is_lofi else "#059669"
    c_sec = "#E2E8F0" if is_lofi else "#1E293B"
    c_sec_t = "#0F172A" if is_lofi else "#F8FAFC"
    c_sky = "#475569" if is_lofi else "#38BDF8"
    c_grn = "#334155" if is_lofi else "#34D399"
    c_amb = "#475569" if is_lofi else "#FBBF24"
    c_ros = "#334155" if is_lofi else "#FB7185"

    nodes = []

    # Banner
    nodes.append(frame(
        f"{prefix}_Banner", 60, 24, 3800, 84, fill="#FFFFFF" if is_lofi else "#0F172A", stroke="#64748B" if is_lofi else "#38BDF8", stroke_w=2, radius=14,
        children=[
            txt(f"{prefix}_bt", "01. LOW-FIDELITY WIREFRAMES (LO-FI) — Struktur & Anotasi UX" if is_lofi else "02. HIGH-FIDELITY MOCKUP (HI-FI) — F.OS 26 Design System", 28, 14, 2400, size=22, weight=800, color=c_txt),
            txt(f"{prefix}_bs", "Grayscale murni, shell Left Icon Rail (64px) + Mobile (390x844), anotasi UX [1][2][3]. Klik Prototype Mode untuk uji navigasi." if is_lofi else "1:1 parity dengan Lo-Fi Wireframe, lengkap dengan visual Forecast Chart, Sentiment Bar, dan 21 interaksi prototype.", 28, 48, 2800, size=13, color=c_sky),
        ],
    ))

    def kpi_box(name, t_s, v_s, s_s, x, y, v_c=c_txt):
        return frame(name, x, y, 260, 84, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=12, children=[
            txt(f"{name}_t", t_s, 14, 10, 232, size=11, weight=600, color=c_mut),
            txt(f"{name}_v", v_s, 14, 30, 232, size=20, weight=800, color=v_c),
            txt(f"{name}_s", s_s, 14, 58, 232, size=11, color=c_mut),
        ])

    # SCREEN 01: Radar Pasar & DS/AI (1200x760)
    s1_name = "Lo-Fi 01 — Radar Pasar & DS/AI" if is_lofi else "Screen 01 — Radar Pasar & DS/AI (Mode Online)"
    s1_children = [
        txt(f"{prefix}_s1_h1", "[1] Radar Harga, Forecast 7H & Sentimen AI" if is_lofi else "Radar Harga, Prediksi Restock 7H & Sentimen AI", 88, 68, 720, size=20, weight=800, color=c_txt),
        txt(f"{prefix}_s1_sub", "[UX Note] Hanya tampil saat Mode Online & Role Admin; Mode Offline disembunyikan." if is_lofi else "Integrasi DS Forecasting (SES) + Gen AI LLM Adapter + Log Persisten DB", 88, 94, 780, size=12, color=c_mut),
        button(f"{prefix}_s1_ref", "[CTA] Refresh" if is_lofi else "Perbarui Berita & AI", 990, 70, 186, 40, fill=c_pri, size=12),
        kpi_box(f"{prefix}_s1_k1", "[KPI 1] Total SKU" if is_lofi else "Item DB Terpantau", "-- SKU" if is_lofi else "48 SKU", "[Multi-UOM]" if is_lofi else "106 Satuan Multi-UOM", 88, 128),
        kpi_box(f"{prefix}_s1_k2", "[KPI 2] Sinyal Naik" if is_lofi else "Sinyal Harga Naik", "-- Berita" if is_lofi else "3 Berita", "[Komoditas]" if is_lofi else "Minyak, Beras, Telur", 364, 128, v_c=c_ros),
        kpi_box(f"{prefix}_s1_k3", "[KPI 3] Stok Kritis" if is_lofi else "Stok Kritis (DS)", "-- Item" if is_lofi else "4 Item", "[< 3 Hari]" if is_lofi else "Butuh kulakan < 3 hari", 640, 128, v_c=c_amb),
        kpi_box(f"{prefix}_s1_k4", "[KPI 4] Log Gen AI" if is_lofi else "Interaksi Gen AI", "-- Log" if is_lofi else "128 Log", "[Avg Latency]" if is_lofi else "Avg 6.1 ms • 0 Bocor", 916, 128, v_c=c_sky),

        # Left Panel: Chart + Restock Table
        frame(f"{prefix}_s1_p1", 88, 228, 536, 508, fill=c_panel, stroke=c_bsoft, stroke_w=1.5, radius=14, children=[
            txt(f"{prefix}_s1_p1t", "[2] Chart & Tabel Prediksi Restock 7H" if is_lofi else "Prediksi Restock 7 Hari (Exponential Smoothing)", 18, 16, 480, size=15, weight=700, color=c_txt),
            # Visual Mini Bar Chart
            frame(f"{prefix}_s1_ch", 18, 46, 500, 112, fill=c_card, stroke=c_bsoft, stroke_w=1, radius=10, children=[
                txt(f"{prefix}_cht", "[BAR CHART] Stok vs Prediksi 7H" if is_lofi else "Grafik Kebutuhan 7 Hari (Sania, Beras, Gula, Kopi, Indomie)", 12, 10, 460, size=11, weight=600, color=c_mut),
                rect(f"{prefix}_b1", 24, 52, 26, 44, fill="#94A3B8" if is_lofi else "#EF4444", radius=4),
                rect(f"{prefix}_b2", 56, 36, 26, 60, fill="#64748B" if is_lofi else "#38BDF8", radius=4),
                rect(f"{prefix}_b3", 118, 56, 26, 40, fill="#94A3B8" if is_lofi else "#F59E0B", radius=4),
                rect(f"{prefix}_b4", 150, 40, 26, 56, fill="#64748B" if is_lofi else "#38BDF8", radius=4),
                rect(f"{prefix}_b5", 212, 48, 26, 48, fill="#94A3B8" if is_lofi else "#10B981", radius=4),
                rect(f"{prefix}_b6", 244, 60, 26, 36, fill="#64748B" if is_lofi else "#38BDF8", radius=4),
                rect(f"{prefix}_b7", 306, 34, 26, 62, fill="#94A3B8" if is_lofi else "#10B981", radius=4),
                rect(f"{prefix}_b8", 338, 46, 26, 50, fill="#64748B" if is_lofi else "#38BDF8", radius=4),
                rect(f"{prefix}_b9", 400, 32, 26, 64, fill="#94A3B8" if is_lofi else "#10B981", radius=4),
                rect(f"{prefix}_b10", 432, 38, 26, 58, fill="#64748B" if is_lofi else "#38BDF8", radius=4),
            ]),
            frame(f"{prefix}_s1_r1", 18, 172, 500, 62, fill=c_card, stroke=c_border if is_lofi else "#EF4444", stroke_w=1.5, radius=10, children=[
                txt(f"{prefix}_r1n", "[ROW 1] Item Kritis" if is_lofi else "Minyak Goreng Sania 2L", 14, 12, 300, size=13, weight=700, color=c_txt),
                txt(f"{prefix}_r1d", "[Stok | Pred 7H | Saran]" if is_lofi else "Stok: 4 POUCH  |  Pred 7H: 20  |  Saran: +21", 14, 34, 350, size=11, color=c_mut),
                button(f"{prefix}_r1b", "[BADGE]" if is_lofi else "KRITIS", 406, 16, 80, 28, fill=c_sec if is_lofi else "#7F1D1D", text_color=c_txt if is_lofi else "#FCA5A5", stroke=c_border, size=11),
            ]),
            frame(f"{prefix}_s1_r2", 18, 246, 500, 62, fill=c_card, stroke=c_border if is_lofi else "#F59E0B", stroke_w=1.5, radius=10, children=[
                txt(f"{prefix}_r2n", "[ROW 2] Item Restock" if is_lofi else "Beras Pandan Wangi 5kg", 14, 12, 300, size=13, weight=700, color=c_txt),
                txt(f"{prefix}_r2d", "[Stok | Pred 7H | Saran]" if is_lofi else "Stok: 6 SAK  |  Pred 7H: 14  |  Saran: +10", 14, 34, 350, size=11, color=c_mut),
                button(f"{prefix}_r2b", "[BADGE]" if is_lofi else "RESTOCK", 400, 16, 86, 28, fill=c_sec if is_lofi else "#78350F", text_color=c_txt if is_lofi else "#FDE68A", stroke=c_border, size=11),
            ]),
            frame(f"{prefix}_s1_dm", 18, 326, 500, 164, fill=c_screen, stroke=c_bsoft, stroke_w=1.5, radius=10, children=[
                txt(f"{prefix}_dmt", "[3] Ringkasan Model DS & Streamlit" if is_lofi else "Evaluasi Model Data Science & Dashboard", 14, 12, 460, size=13, weight=700, color=c_sky),
                txt(f"{prefix}_dm1", "• Intent Classifier (LogReg L2): Acc 100% | F1 1.00" if not is_lofi else "• Slot 1: Intent Model Accuracy & F1", 14, 42, 470, size=12, color=c_mut),
                txt(f"{prefix}_dm2", "• Sentiment Classifier (3 Kelas): Acc 100% | 0.22ms" if not is_lofi else "• Slot 2: Sentiment Model Accuracy & Latency", 14, 68, 470, size=12, color=c_mut),
                txt(f"{prefix}_dm3", "• Restock Forecast (SES vs MA-7): MAE 3.79 | MAPE 12.38%" if not is_lofi else "• Slot 3: Forecast MAE / RMSE / MAPE", 14, 94, 470, size=12, color=c_mut),
                txt(f"{prefix}_dm4", "• Streamlit: data-science/dashboard_streamlit.py" if not is_lofi else "• Slot 4: Streamlit Interactive App", 14, 120, 470, size=12, color=c_grn),
            ]),
        ]),

        # Right Panel: Sentiment & AI Logs
        frame(f"{prefix}_s1_p2", 640, 228, 536, 508, fill=c_panel, stroke=c_bsoft, stroke_w=1.5, radius=14, children=[
            txt(f"{prefix}_s1_p2t", "[PANEL KANAN] Sentimen & Log Gen AI" if is_lofi else "Sentimen Pelanggan & Riwayat Gen AI (DB)", 18, 16, 480, size=15, weight=700, color=c_txt),
            frame(f"{prefix}_s1_sb", 18, 48, 500, 52, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=10, children=[
                rect(f"{prefix}_sb_p", 16, 10, 290, 8, fill="#475569" if is_lofi else "#10B981", radius=4),
                rect(f"{prefix}_sb_n", 310, 10, 120, 8, fill="#94A3B8" if is_lofi else "#64748B", radius=4),
                rect(f"{prefix}_sb_g", 434, 10, 50, 8, fill="#CBD5E1" if is_lofi else "#EF4444", radius=4),
                txt(f"{prefix}_sb1", "[POS 64% | NET 28% | NEG 8%]" if is_lofi else "POSITIF: 64%   •   NETRAL: 28%   •   NEGATIF: 8%", 16, 26, 468, size=12, weight=700, color=c_txt),
            ]),
            frame(f"{prefix}_s1_l1", 18, 114, 500, 96, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=10, children=[
                txt(f"{prefix}_l1m", "[LOG 1] telegram_order_nlp • POSITIF" if is_lofi else "telegram_order_nlp • intent: pesan • POSITIF (0.98)", 14, 12, 460, size=11, weight=700, color=c_sky),
                txt(f"{prefix}_l1q", "[Query pelanggan...]" if is_lofi else "\"pesan mnyak sania 2 pouch buat warung bu siti\"", 14, 34, 460, size=13, color=c_txt),
                txt(f"{prefix}_l1r", "[Action & latency]" if is_lofi else "-> Draft #TG-0001 dibuat (5.8 ms) | hybrid_rag_v2", 14, 60, 460, size=11, color=c_mut),
            ]),
            frame(f"{prefix}_s1_l2", 18, 224, 500, 96, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=10, children=[
                txt(f"{prefix}_l2m", "[LOG 2] telegram_rag • NETRAL" if is_lofi else "telegram_rag • intent: hitung_budget • NETRAL (0.91)", 14, 12, 460, size=11, weight=700, color=c_sky),
                txt(f"{prefix}_l2q", "[Query budget...]" if is_lofi else "\"budget 100rb buat isi warung enaknya beli apa?\"", 14, 34, 460, size=13, color=c_txt),
                txt(f"{prefix}_l2r", "[Output solver]" if is_lofi else "-> Rekomendasi kombinasi terlaris pas Rp 98.500", 14, 60, 460, size=11, color=c_mut),
            ]),
            frame(f"{prefix}_s1_l3", 18, 334, 500, 96, fill=c_card, stroke=c_border if is_lofi else "#EF4444", stroke_w=1.5, radius=10, children=[
                txt(f"{prefix}_l3m", "[LOG 3] guardrail_security • BLOCKED" if is_lofi else "telegram_rag • guardrail_security • BLOCKED", 14, 12, 460, size=11, weight=700, color=c_ros),
                txt(f"{prefix}_l3q", "[Query OOC / rahasia...]" if is_lofi else "\"berapa harga modal buy_price atau api key llm?\"", 14, 34, 460, size=13, color=c_txt),
                txt(f"{prefix}_l3r", "[Guardrail response]" if is_lofi else "-> Ditolak sopan oleh Out-of-Context Guardrail (1.2 ms)", 14, 60, 460, size=11, color=c_mut),
            ]),
            button(f"{prefix}_s1_llm", "[CTA] Trigger Analisis LLM" if is_lofi else "Jalankan Analisis LLM (POST /api/v1/market-radar/llm-analyze)", 18, 446, 500, 46, fill=c_pri if is_lofi else "#4F46E5", size=13),
        ]),
    ]
    nodes.append(desktop_shell(prefix, "s1", s1_name, 1, is_lofi, 60, 140, s1_children))

    # SCREEN 02: Kasir POS & Antrean Nota Sales (1200x760)
    s2_name = "Lo-Fi 02 — Kasir POS & Antrean Nota" if is_lofi else "Screen 02 — Kasir POS & Antrean Nota Sales"
    s2_children = [
        frame(f"{prefix}_s2_l", 88, 68, 640, 668, fill=c_panel, stroke=c_bsoft, stroke_w=1.5, radius=14, children=[
            txt(f"{prefix}_s2_lt", "[1] Scan Barcode & Produk Cepat Laku" if is_lofi else "Scan Barcode / Cari Produk (1 Harga per Satuan)", 18, 16, 560, size=15, weight=700, color=c_txt),
            frame(f"{prefix}_s2_sr", 18, 48, 604, 44, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=10, children=[
                txt(f"{prefix}_s2_sp", "[SEARCH INPUT] Barcode / Nama Barang (F2)..." if is_lofi else "Ketik nama barang / scan barcode 899... (F2)", 14, 13, 460, size=12, color=c_mut),
            ]),
            button(f"{prefix}_s2_q1", "[ITEM 1]" if is_lofi else "Minyak Sania 2L\nRp 34.500 / POUCH", 18, 108, 192, 64, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=12),
            button(f"{prefix}_s2_q2", "[ITEM 2]" if is_lofi else "Kopi Kapal Api\nRp 14.000 / RENCENG", 224, 108, 192, 64, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=12),
            button(f"{prefix}_s2_q3", "[ITEM 3]" if is_lofi else "Indomie Goreng\nRp 3.200 / PCS", 430, 108, 192, 64, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=12),
            frame(f"{prefix}_s2_qb", 18, 192, 604, 456, fill=c_card, stroke=c_border if is_lofi else "#0284C7", stroke_w=1.5, radius=12, children=[
                txt(f"{prefix}_s2_qbt", "[2] Antrean Nota Sales (GET /api/v1/sales-orders/pending)" if is_lofi else "Antrean Nota Sales & Telegram ACC", 16, 14, 400, size=14, weight=700, color=c_sky),
                button(f"{prefix}_btn_s2_to_tab3", "Buka Tab 3 ->", 460, 10, 128, 32, fill=c_sec, text_color=c_sky, stroke=c_border, size=11),
                frame(f"{prefix}_s2_qi1", 16, 56, 572, 130, fill=c_screen, stroke=c_bsoft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_qi11", "[DRAFT #TG-0001] Pelanggan • Metode Bayar" if is_lofi else "#TG-0001 • Warung Bu Siti (Telegram NLP) • Tunai", 14, 14, 420, size=13, weight=700, color=c_txt),
                    txt(f"{prefix}_qi12", "[Ringkasan Item & Total]" if is_lofi else "Minyak Goreng Sania 2L (2 POUCH) = Rp 69.000", 14, 40, 420, size=12, color=c_mut),
                    txt(f"{prefix}_qi13", "[Status: APPROVED]" if is_lofi else "Status: APPROVED (Siap Ditarik ke Keranjang Kasir)", 14, 64, 420, size=11, color=c_grn),
                    button(f"{prefix}_s2_tarik", "Tarik ke Kasir", 420, 76, 136, 38, fill=c_pri, size=12),
                ]),
                frame(f"{prefix}_s2_qi2", 16, 200, 572, 104, fill=c_screen, stroke=c_bsoft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_qi21", "[DRAFT #SLS-0014] HP Pencatat (Wi-Fi LAN)" if is_lofi else "#SLS-0014 • Pak Budi (HP Pencatat Wi-Fi LAN)", 14, 14, 420, size=13, weight=700, color=c_txt),
                    txt(f"{prefix}_qi22", "[Ringkasan Item & Total]" if is_lofi else "Beras Pandan Wangi 5kg (1 SAK) = Rp 74.000", 14, 40, 420, size=12, color=c_mut),
                    button(f"{prefix}_s2_tarik2", "Tarik ke Kasir", 420, 50, 136, 38, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=12),
                ]),
                txt(f"{prefix}_s2_qbn", "[UX Note] Klik 'Tarik ke Kasir' -> isi keranjang -> DELETE /api/v1/sales-orders/:inv -> status PULLED", 16, 420, 570, size=11, color=c_mut),
            ]),
        ]),
        frame(f"{prefix}_s2_r", 748, 68, 428, 668, fill=c_panel, stroke=c_bsoft, stroke_w=1.5, radius=14, children=[
            txt(f"{prefix}_s2_rt", "[3] Keranjang & Pembayaran" if is_lofi else "Keranjang Transaksi Kasir", 18, 16, 340, size=16, weight=800, color=c_txt),
            txt(f"{prefix}_s2_ri", "[Faktur & Pelanggan]" if is_lofi else "Faktur: INV-20261220-001  |  Pelanggan: Warung Bu Siti", 18, 44, 390, size=11, color=c_mut),
            frame(f"{prefix}_s2_ci", 18, 78, 392, 86, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=10, children=[
                txt(f"{prefix}_ci1", "[CART ITEM 1]" if is_lofi else "Minyak Goreng Sania 2L", 14, 14, 260, size=13, weight=700, color=c_txt),
                txt(f"{prefix}_ci2", "[Qty x Harga]" if is_lofi else "2 POUCH x Rp 34.500", 14, 40, 200, size=12, color=c_mut),
                txt(f"{prefix}_ci3", "[Subtotal]" if is_lofi else "Rp 69.000", 276, 28, 100, size=14, weight=800, color=c_grn, align="right"),
            ]),
            txt(f"{prefix}_s2_pt", "[RADIO] Metode Bayar" if is_lofi else "Metode Pembayaran", 18, 412, 240, size=12, weight=700, color=c_mut),
            button(f"{prefix}_s2_p1", "Tunai", 18, 438, 122, 42, fill=c_suc, size=12),
            button(f"{prefix}_s2_p2", "QRIS", 153, 438, 122, 42, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=12),
            button(f"{prefix}_s2_p3", "Transfer", 288, 438, 122, 42, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=12),
            frame(f"{prefix}_s2_tb", 18, 500, 392, 80, fill=c_card, stroke=c_border if is_lofi else "#10B981", stroke_w=1.5, radius=10, children=[
                txt(f"{prefix}_tbl", "TOTAL TAGIHAN", 14, 14, 160, size=12, weight=700, color=c_mut),
                txt(f"{prefix}_tbv", "Rp --.---" if is_lofi else "Rp 69.000", 184, 20, 192, size=24, weight=800, color=c_grn, align="right"),
            ]),
            button(f"{prefix}_s2_pay", "[PRIMARY CTA] Bayar & Cetak Struk" if is_lofi else "Bayar & Cetak Struk (POST /api/v1/transactions)", 18, 598, 392, 52, fill=c_suc, size=13),
        ]),
    ]
    nodes.append(desktop_shell(prefix, "s2", s2_name, 2, is_lofi, 1340, 140, s2_children))

    # SCREEN 03: Admin Mode Offline/Online & Backup (1200x760)
    s3_name = "Lo-Fi 03 — Admin DB & Backup" if is_lofi else "Screen 03 — Admin: Mode Offline/Online & Backup"
    s3_children = [
        txt(f"{prefix}_s3_h1", "[1] Pengelola Mode Database & Backup" if is_lofi else "Pengelola Mode Database Dual-Engine & Backup/Restore", 88, 68, 760, size=20, weight=800, color=c_txt),
        txt(f"{prefix}_s3_sub", "[UX Note] Zero Data Loss: SQLite Lokal <-> Supabase PostgreSQL." if is_lofi else "SQLite Lokal (Mode Offline LAN) <-> PostgreSQL Supabase (Mode Online + Bot Telegram)", 88, 94, 820, size=12, color=c_mut),
        frame(f"{prefix}_s3_mc", 88, 136, 536, 600, fill=c_panel, stroke=c_bsoft, stroke_w=1.5, radius=14, children=[
            txt(f"{prefix}_s3_mct", "[PANEL 1] Switch Mode Database" if is_lofi else "1. Switch Mode Database (POST /api/v1/mode)", 20, 20, 480, size=16, weight=700, color=c_txt),
            frame(f"{prefix}_s3_off", 20, 66, 496, 146, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=12, children=[
                txt(f"{prefix}_s3_oft", "[OPTION A] MODE OFFLINE (SQLite)" if is_lofi else "MODE OFFLINE (SQLite3 Lokal)", 16, 16, 360, size=14, weight=800, color=c_amb),
                txt(f"{prefix}_s3_ofd", "• Jalan tanpa internet + Wi-Fi LAN\n• Tab Radar Pasar & Bot otomatis nonaktif" if not is_lofi else "• Deskripsi perilaku offline & LAN", 16, 46, 450, size=12, color=c_mut),
                button(f"{prefix}_s3_ofb", "Pilih Offline", 360, 96, 120, 36, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=12),
            ]),
            frame(f"{prefix}_s3_on", 20, 230, 496, 176, fill=c_card, stroke=c_border if is_lofi else "#10B981", stroke_w=2, radius=12, children=[
                txt(f"{prefix}_s3_ont", "[OPTION B] MODE ONLINE (PostgreSQL)" if is_lofi else "MODE ONLINE AKTIF (PostgreSQL Supabase)", 16, 16, 440, size=14, weight=800, color=c_grn),
                txt(f"{prefix}_s3_ond", "• Mengaktifkan Tab Radar Pasar (DS + LLM) & Tab 3 Telegram\n• Bot @tokorina2_order_bot aktif & simpan ke DB\n• Tersinkron ke Streamlit & Vercel/Render" if not is_lofi else "• Mengaktifkan Radar Pasar, Tab 3 & Bot Telegram", 16, 46, 460, size=12, color=c_mut),
                button(f"{prefix}_s3_onb", "Aktif", 360, 124, 120, 36, fill=c_suc, size=12),
            ]),
            button(f"{prefix}_btn_s3_go_radar", "Buka Radar Pasar & DS/AI ->", 20, 526, 496, 48, fill=c_pri, size=13),
        ]),
        frame(f"{prefix}_s3_bc", 640, 136, 536, 600, fill=c_panel, stroke=c_bsoft, stroke_w=1.5, radius=14, children=[
            txt(f"{prefix}_s3_bct", "[PANEL 2] Backup & Restore Database" if is_lofi else "2. Backup & Restore Database (Dual Mode)", 20, 20, 480, size=16, weight=700, color=c_txt),
            txt(f"{prefix}_s3_bcd", "[Format .sqlite (Offline) & .json (Online)]" if is_lofi else "Offline -> .sqlite ke backups/\nOnline -> JSON Snapshot 48 item + transaksi ke backups/online/", 20, 50, 490, size=12, color=c_mut),
            button(f"{prefix}_s3_exp", "[CTA] Ekspor / Backup" if is_lofi else "Ekspor / Backup Sekarang (GET /api/v1/database/export)", 20, 112, 496, 48, fill=c_pri, size=13),
            button(f"{prefix}_s3_res", "[SECONDARY] Pulihkan / Restore" if is_lofi else "Pulihkan / Restore Backup (POST /api/v1/database/restore)", 20, 174, 496, 48, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=13),
            frame(f"{prefix}_s3_bl", 20, 244, 496, 330, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=12, children=[
                txt(f"{prefix}_s3_blt", "[LIST SNAPSHOT]" if is_lofi else "Riwayat Snapshot Tersimpan", 16, 16, 300, size=13, weight=700, color=c_sky),
                txt(f"{prefix}_s3_bl1", "• Snapshot 1 (.json)" if is_lofi else "1. online_snapshot_2026-12-19.json (48 items, valid)", 16, 52, 460, size=12, color=c_mut),
                txt(f"{prefix}_s3_bl2", "• Backup 2 (.sqlite)" if is_lofi else "2. backup_sabtu.sqlite (220 KB, rolling 7 hari)", 16, 84, 460, size=12, color=c_mut),
                txt(f"{prefix}_s3_bl3", "• Arsip Mingguan" if is_lofi else "3. pos_toko_auto_weekly.sqlite (Arsip mingguan)", 16, 116, 460, size=12, color=c_mut),
            ]),
        ]),
    ]
    nodes.append(desktop_shell(prefix, "s3", s3_name, 3, is_lofi, 2620, 140, s3_children))

    # MOBILE SCREEN 04: HP Pencatat Tab 2 (390x844)
    s4_name = "Lo-Fi 04 — HP Pencatat: Tab 2" if is_lofi else "Screen 04 — HP Pencatat: Tab 2 Input Penjualan"
    nodes.append(mobile_shell(
        prefix, "s4", s4_name,
        "[MOBILE] HP Pencatat" if is_lofi else "HP Pencatat / Salesman",
        "[Status Server]" if is_lofi else "Mode Online • Terhubung ke Server",
        is_lofi, 60, 980, "#10B981",
        children=[
            button(f"{prefix}_s4_t1", "1. Master", 16, 98, 112, 40, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=11),
            button(f"{prefix}_s4_t2", "2. Input Jual", 139, 98, 112, 40, fill=c_pri, size=11),
            button(f"{prefix}_btn_s4_to_tab3", "3. Telegram ->", 262, 98, 112, 40, fill=c_sec, text_color=c_sky, stroke=c_border, size=11),
            frame(f"{prefix}_s4_c", 16, 154, 358, 560, fill=c_panel, stroke=c_bsoft, stroke_w=1.5, radius=14, children=[
                txt(f"{prefix}_s4_cf", "[1] FORM REVISI / INPUT" if is_lofi else "NO. FAKTUR: ORD-DRAFT  |  Mode Revisi Siap", 16, 16, 320, size=12, weight=700, color=c_sky),
                frame(f"{prefix}_s4_cu", 16, 48, 326, 48, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_s4_cut", "[SELECT] Nama Pelanggan" if is_lofi else "Pelanggan: Warung Bu Siti (Telegram)", 12, 15, 300, size=12, weight=600, color=c_txt),
                ]),
                txt(f"{prefix}_s4_ci", "[2] DAFTAR ITEM (1 HARGA/UOM)" if is_lofi else "Item Nota (1 Harga Jual per Satuan)", 16, 114, 300, size=12, weight=700, color=c_mut),
                frame(f"{prefix}_s4_i1", 16, 142, 326, 80, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_s4_i1n", "[ITEM] Nama Produk" if is_lofi else "Minyak Goreng Sania 2L", 12, 14, 240, size=13, weight=700, color=c_txt),
                    txt(f"{prefix}_s4_i1p", "[Qty x Harga = Subtotal]" if is_lofi else "2 POUCH x Rp 34.500 = Rp 69.000", 12, 42, 280, size=12, color=c_grn),
                ]),
                frame(f"{prefix}_s4_pa", 16, 238, 326, 52, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_s4_pat", "[SELECT] Tunai / QRIS / Transfer" if is_lofi else "Metode Bayar: Tunai / QRIS / Transfer", 12, 16, 300, size=12, color=c_mut),
                ]),
                txt(f"{prefix}_s4_tot", "[TOTAL: Rp --.---]" if is_lofi else "Total Tagihan: Rp 69.000", 16, 500, 326, size=18, weight=800, color=c_grn),
            ]),
            button(f"{prefix}_btn_s4_kirim_kasir", "Kirim Nota ke Kasir ->", 16, 738, 358, 54, fill=c_suc, size=14),
        ],
    ))

    # MOBILE SCREEN 05: HP Pencatat Tab 3 (390x844)
    s5_name = "Lo-Fi 05 — HP Pencatat: Tab 3 Antrean" if is_lofi else "Screen 05 — HP Pencatat: Tab 3 Antrean Telegram"
    nodes.append(mobile_shell(
        prefix, "s5", s5_name,
        "[MOBILE] Antrean Bot" if is_lofi else "Antrean Bot Telegram (NLP)",
        "[Auto-Refresh 5s]" if is_lofi else "@tokorina2_order_bot LIVE • Auto-Refresh 5s",
        is_lofi, 560, 980, "#38BDF8",
        children=[
            button(f"{prefix}_s5_t1", "1. Master", 16, 98, 112, 40, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=11),
            button(f"{prefix}_btn_s5_to_tab2", "<- 2. Input Jual", 139, 98, 112, 40, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=11),
            button(f"{prefix}_s5_t3", "3. Telegram", 262, 98, 112, 40, fill=c_pri, size=11),
            frame(f"{prefix}_s5_dr", 16, 154, 358, 340, fill=c_panel, stroke=c_border if is_lofi else "#38BDF8", stroke_w=1.5, radius=14, children=[
                txt(f"{prefix}_s5_did", "[DRAFT CARD] #TG-0001" if is_lofi else "Draft #TG-0001 • PENDING", 16, 16, 260, size=13, weight=800, color=c_amb),
                txt(f"{prefix}_s5_dcu", "[Pelanggan]" if is_lofi else "Warung Bu Siti (@busiti_warung)", 16, 40, 320, size=14, weight=700, color=c_txt),
                txt(f"{prefix}_s5_draw", "[Chat mentah]" if is_lofi else "\"pesan mnyak sania 2 puch bayar tunai\"", 16, 66, 326, size=11, color=c_mut),
                frame(f"{prefix}_s5_db", 16, 96, 326, 80, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_s5_db1", "• [Parsed Item + UOM]" if is_lofi else "• Minyak Goreng Sania 2L (2 POUCH)", 12, 14, 300, size=12, weight=700, color=c_txt),
                    txt(f"{prefix}_s5_db2", "[Total | Sentimen]" if is_lofi else "Estimasi: Rp 69.000 • Sentimen: POSITIF", 12, 42, 300, size=12, color=c_grn),
                ]),
                button(f"{prefix}_btn_s5_acc", "ACC ke Kasir ->", 16, 196, 158, 46, fill=c_suc, size=12),
                button(f"{prefix}_btn_s5_revisi", "Revisi di Tab 2", 184, 196, 158, 46, fill=c_sec if is_lofi else "#0284C7", text_color=c_sec_t if is_lofi else "#FFFFFF", stroke=c_border, size=12),
                button(f"{prefix}_btn_s5_bot", "Lihat Chat Bot Telegram ->", 16, 260, 326, 46, fill=c_sec, text_color=c_sky, stroke=c_border, size=12),
            ]),
            frame(f"{prefix}_s5_no", 16, 514, 358, 140, fill=c_card, stroke=c_bsoft, stroke_w=1.5, radius=12, children=[
                txt(f"{prefix}_s5_not", "[UX Note] Logika Tombol:", 14, 14, 320, size=12, weight=700, color=c_sky),
                txt(f"{prefix}_s5_nob", "• ACC -> APPROVED -> muncul di Kasir\n• Revisi -> muatDraftTelegramKeTab2(draft)\n• Tolak -> REJECTED -> arsip", 14, 42, 330, size=11, color=c_mut),
            ]),
        ],
    ))

    # MOBILE SCREEN 06: Bot Telegram (390x844)
    s6_name = "Lo-Fi 06 — Bot Telegram Pelayan Digital" if is_lofi else "Screen 06 — Bot Telegram (@tokorina2_order_bot)"
    c_cin = "#F1F5F9" if is_lofi else "#182533"
    c_cout = "#CBD5E1" if is_lofi else "#2B5278"
    nodes.append(mobile_shell(
        prefix, "s6", s6_name,
        "[CHAT BOT] Toko Rina 2" if is_lofi else "Toko Rina 2 Order Bot",
        "[RAG + ML + Sentiment]" if is_lofi else "bot • RAG + Local ML + Sentiment",
        is_lofi, 1060, 980, "#38BDF8",
        children=[
            frame(f"{prefix}_s6_b1", 120, 108, 250, 48, fill=c_cout, stroke=c_bsoft if is_lofi else None, radius=12, children=[
                txt(f"{prefix}_s6_b1t", "[USER] Tanya rekomendasi" if is_lofi else "yang recommended apa yah?", 12, 14, 226, size=12, color=c_txt),
            ]),
            frame(f"{prefix}_s6_b2", 16, 172, 294, 114, fill=c_cin, stroke=c_bsoft if is_lofi else None, radius=12, children=[
                txt(f"{prefix}_s6_b2t", "[BOT RAG REPLY]\nProduk terlaris dari DB transaksi\nbeserta harga jual per satuan." if is_lofi else "Produk Terlaris Toko Rina 2:\n1. Minyak Sania 2L — Rp 34.500\n2. Beras Pandan 5kg — Rp 74.000\n3. Kopi Kapal Api — Rp 14.000/rcg", 12, 14, 270, size=11, color=c_txt),
            ]),
            frame(f"{prefix}_s6_b3", 90, 304, 280, 58, fill=c_cout, stroke=c_bsoft if is_lofi else None, radius=12, children=[
                txt(f"{prefix}_s6_b3t", "[USER ORDER] item + qty + bayar" if is_lofi else "pesan mnyak sania 2 puch buat Warung Bu Siti bayar tunai", 12, 12, 256, size=12, color=c_txt),
            ]),
            frame(f"{prefix}_s6_b4", 16, 380, 306, 124, fill=c_cin, stroke=c_border if is_lofi else "#10B981", stroke_w=1.5, radius=12, children=[
                txt(f"{prefix}_s6_b4t", "[BOT CONFIRMATION]\n• Ringkasan item + total\n• Draft #TG-0001 tersimpan" if is_lofi else "Draft Pesanan #TG-0001 Tersimpan!\n• Minyak Sania 2L: 2 POUCH (Rp 69.000)\n• Pelanggan: Warung Bu Siti (Tunai)\n• Status: Menunggu ACC Pencatat", 12, 14, 282, size=11, color=c_grn),
            ]),
            frame(f"{prefix}_s6_inp", 16, 672, 358, 46, fill=c_cin, stroke=c_bsoft, stroke_w=1, radius=23, children=[
                txt(f"{prefix}_s6_inpt", "Ketik pesan (RAG murni, tanpa tombol)..." if not is_lofi else "[COMPOSER] Input chat teks bebas...", 16, 14, 320, size=12, color=c_mut),
            ]),
            button(f"{prefix}_btn_s6_to_tab3", "Lihat Draft di Tab 3 Pencatat ->", 16, 738, 358, 54, fill=c_pri, size=13),
        ],
    ))

    # Summary / Prototype Hub (same 1:1 position)
    nodes.append(frame(
        f"{prefix}_Summary", 1580, 980, 1200, 460, fill=c_screen, stroke=c_border if is_lofi else "#38BDF8", stroke_w=2, radius=18,
        children=[
            txt(f"{prefix}_fmt", "Anotasi UX & 1:1 Parity (Lo-Fi -> Hi-Fi)" if is_lofi else "Prototype Hub & Logika Tombol (Hi-Fi)", 28, 24, 980, size=18, weight=800, color=c_sky),
            txt(f"{prefix}_fm1", "1. Shell F.OS 26 asli: Left Icon Rail (64px) + Top Sub-Menu (48px) untuk Desktop/Tablet (1200x760).", 28, 68, 1120, size=13, color=c_txt),
            txt(f"{prefix}_fm2", "2. Mobile Viewport standar 390x844 lengkap dengan Status Bar, Touch Target >= 44px, dan Home Indicator.", 28, 100, 1120, size=13, color=c_txt),
            txt(f"{prefix}_fm3", "3. Bot Telegram murni percakapan (tanpa inline button) -> Tab 3 Antrean -> ACC ke Kasir / Revisi Tab 2.", 28, 132, 1120, size=13, color=c_txt),
            txt(f"{prefix}_fm4", "4. Kasir POS menarik nota APPROVED -> Checkout -> Radar Pasar DS/AI membaca transaksi & ai_interaction_logs.", 28, 164, 1120, size=13, color=c_txt),
            button(f"{prefix}_btn_fm_s1", "Layar 01: Radar", 28, 300, 200, 46, fill=c_pri, size=12),
            button(f"{prefix}_btn_fm_s2", "Layar 02: Kasir", 244, 300, 200, 46, fill=c_suc, size=12),
            button(f"{prefix}_btn_fm_s3", "Layar 03: Admin", 460, 300, 200, 46, fill=c_pri if is_lofi else "#7E22CE", size=12),
            button(f"{prefix}_btn_fm_s5", "Layar 05: Tab 3", 676, 300, 200, 46, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=12),
            button(f"{prefix}_btn_fm_s6", "Layar 06: Bot", 892, 300, 200, 46, fill=c_sec, text_color=c_sec_t, stroke=c_border, size=12),
        ],
    ))

    links = [
        (f"{prefix}_btn_s1_to_kasir", s2_name),
        (f"{prefix}_btn_s1_to_admin", s3_name),
        (f"{prefix}_btn_s1_to_hp", s4_name),
        (f"{prefix}_btn_s2_to_radar", s1_name),
        (f"{prefix}_btn_s2_to_admin", s3_name),
        (f"{prefix}_btn_s2_to_hp", s4_name),
        (f"{prefix}_btn_s2_to_tab3", s5_name),
        (f"{prefix}_btn_s3_to_radar", s1_name),
        (f"{prefix}_btn_s3_to_kasir", s2_name),
        (f"{prefix}_btn_s3_to_hp", s4_name),
        (f"{prefix}_btn_s3_go_radar", s1_name),
        (f"{prefix}_btn_s4_to_tab3", s5_name),
        (f"{prefix}_btn_s4_kirim_kasir", s2_name),
        (f"{prefix}_btn_s5_to_tab2", s4_name),
        (f"{prefix}_btn_s5_acc", s2_name),
        (f"{prefix}_btn_s5_revisi", s4_name),
        (f"{prefix}_btn_s5_bot", s6_name),
        (f"{prefix}_btn_s6_to_tab3", s5_name),
        (f"{prefix}_btn_fm_s1", s1_name),
        (f"{prefix}_btn_fm_s2", s2_name),
        (f"{prefix}_btn_fm_s3", s3_name),
        (f"{prefix}_btn_fm_s5", s5_name),
        (f"{prefix}_btn_fm_s6", s6_name),
    ]
    return nodes, links


def build_user_flow_nodes():
    return [
        frame("Flow_Header", 60, 40, 2140, 88, fill="#0F172A", stroke="#38BDF8", stroke_w=2, radius=16, children=[
            txt("fh_t", "03. USER FLOW, LOGIKA TOMBOL & ARSITEKTUR SISTEM — RinaFlow Hybrid POS (A26-CS212)", 28, 16, 1800, size=22, weight=800),
            txt("fh_s", "Alur lengkap: Telegram Bot -> Guardrail + RAG + Sentiment -> Tab 3 Pencatat -> Kasir POS -> Analytics DS & Dual-Mode DB", 28, 50, 1800, size=13, color="#38BDF8"),
        ]),
        frame("Step 1: Pelanggan Telegram", 60, 190, 340, 210, fill="#111827", stroke="#38BDF8", stroke_w=2, radius=16, children=[
            txt("st1_t", "1. Pelanggan Telegram", 20, 18, 300, size=16, weight=800, color="#38BDF8"),
            txt("st1_b", "@tokorina2_order_bot\n• Tanya katalog/harga/stok\n• Pesan multi-item + qty\n• Metode: Tunai / QRIS / Transfer", 20, 52, 300, size=13, color="#E2E8F0"),
        ]),
        arrow_node("arr_1_2", 408, 295, 488, 295, color="#38BDF8"),
        frame("Step 2: AI Guardrail + RAG", 496, 190, 380, 210, fill="#111827", stroke="#6366F1", stroke_w=2, radius=16, children=[
            txt("st2_t", "2. Guardrail + RAG + ML", 20, 18, 340, size=16, weight=800, color="#818CF8"),
            txt("st2_b", "• 5-Layer Guardrail (OOC block)\n• Sentiment Model (POS/NET/NEG)\n• Hybrid BM25 + Cosine RAG (6ms)\n• Simpan ke ai_interaction_logs\n• Buat Draft #TG-XXXX (PENDING)", 20, 52, 340, size=13, color="#E2E8F0"),
        ]),
        arrow_node("arr_2_3", 884, 295, 964, 295, color="#38BDF8"),
        frame("Step 3: Tab 3 Pencatat", 972, 190, 360, 210, fill="#111827", stroke="#F59E0B", stroke_w=2, radius=16, children=[
            txt("st3_t", "3. HP Pencatat (Tab 3)", 20, 18, 320, size=16, weight=800, color="#FBBF24"),
            txt("st3_b", "Auto-refresh tiap 5 detik\n• [ACC ke Kasir] -> APPROVED\n• [Revisi di Tab 2] -> Edit Form\n• [Tolak] -> REJECTED", 20, 52, 320, size=13, color="#E2E8F0"),
        ]),
        arrow_node("arr_3_4", 1340, 295, 1420, 295, color="#10B981"),
        frame("Step 4: Kasir POS", 1428, 190, 360, 210, fill="#111827", stroke="#10B981", stroke_w=2, radius=16, children=[
            txt("st4_t", "4. Tablet Kasir POS", 20, 18, 320, size=16, weight=800, color="#34D399"),
            txt("st4_b", "Antrean Nota Sales (APPROVED)\n• [Tarik ke Kasir] -> Keranjang\n• DELETE .../sales-orders/:inv\n• [Bayar & Cetak Struk]", 20, 52, 320, size=13, color="#E2E8F0"),
        ]),
        arrow_node("arr_4_5", 1796, 295, 1876, 295, color="#38BDF8"),
        frame("Step 5: Radar DS & AI", 1884, 190, 316, 210, fill="#111827", stroke="#38BDF8", stroke_w=2, radius=16, children=[
            txt("st5_t", "5. Radar Pasar DS/AI", 20, 18, 276, size=16, weight=800, color="#38BDF8"),
            txt("st5_b", "• Forecast Restock 7H (SES)\n• Ringkasan LLM (Gemini/Groq)\n• Statistik Sentimen & Log AI\n• Sinkron ke Streamlit", 20, 52, 276, size=13, color="#E2E8F0"),
        ]),
        frame("Branch: Guardrail OOC", 496, 470, 380, 170, fill="#020617", stroke="#EF4444", stroke_w=2, radius=16, children=[
            txt("bo_t", "Cabang Keamanan: Guardrail OOC", 20, 16, 340, size=15, weight=800, color="#FB7185"),
            txt("bo_b", "• Blokir HPP / buy_price / API Key / OOC\n• Catat blocked=1 ke ai_interaction_logs\n• Balas penolakan sopan otomatis", 20, 48, 340, size=13, color="#CBD5E1"),
        ]),
        frame("Branch: Revisi di Tab 2", 972, 470, 360, 170, fill="#020617", stroke="#38BDF8", stroke_w=2, radius=16, children=[
            txt("br_t", "Cabang Revisi: HP Pencatat Tab 2", 20, 16, 320, size=15, weight=800, color="#38BDF8"),
            txt("br_b", "window.muatDraftTelegramKeTab2(draft)\n• Ubah item / qty / satuan (1 harga/UOM)\n• Klik [Kirim Nota ke Kasir] -> Kasir", 20, 48, 320, size=13, color="#CBD5E1"),
        ]),
        frame("Database: Dual-Engine", 1428, 470, 772, 170, fill="#020617", stroke="#A855F7", stroke_w=2, radius=16, children=[
            txt("db_t", "Lapisan Database Hybrid (Zero Data Loss)", 20, 16, 680, size=15, weight=800, color="#C084FC"),
            txt("db_b", "• MODE OFFLINE: SQLite3 Lokal (pos_tokorina2.sqlite) + Wi-Fi Direct LAN + Backup .sqlite\n• MODE ONLINE : Supabase PostgreSQL (48 SKU, 106 UOM) + Backup JSON + Bot Telegram Live", 20, 48, 730, size=13, color="#CBD5E1"),
        ]),
    ]


def run_cli_script(cmds, extra_args):
    tmp_path = os.path.join(BASE_DIR, "_tmp_cmd.json")
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(cmds, f, indent=2)
    try:
        res = subprocess.run(
            [FIGCRAFT_CLI, "run", tmp_path, *extra_args, "--automation-read-root", BASE_DIR, "--automation-write-root", BASE_DIR],
            capture_output=True, text=True, check=True,
        )
        return res.stdout
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def extract_id_map(stdout_text, cmd_specs):
    id_map = {}
    for idx, line in enumerate(stdout_text.splitlines()):
        line = line.strip()
        if not line:
            continue
        parsed = json.loads(line)
        root_ret = parsed.get("result", parsed) if isinstance(parsed, dict) else parsed
        spec_node = cmd_specs[idx].get("params", {})

        def walk(spec, ret):
            if isinstance(ret, dict) and "id" in ret and "name" in spec:
                id_map[spec["name"]] = ret["id"]
            for sc, rc in zip(spec.get("children", []), ret.get("children", []) if isinstance(ret, dict) else []):
                walk(sc, rc)

        walk(spec_node, root_ret)
    return id_map


def main():
    os.makedirs(BASE_DIR, exist_ok=True)
    if os.path.exists(OUT_FIGCRAFT):
        os.remove(OUT_FIGCRAFT)

    # Page 1: Cover & Design System
    ds_nodes = build_design_system_page()
    ds_cmds = [{"command": "page.rename", "params": {"name": PAGE_DS}}, {"command": "page.setBackground", "params": {"color": "#020617"}}] + [
        {"command": "node.create", "params": n} for n in ds_nodes
    ]
    run_cli_script(ds_cmds, ["--out", OUT_FIGCRAFT])

    # Page 2: Low-Fidelity Wireframes (Lo-Fi)
    lofi_nodes, lofi_links = build_lofi_or_hifi("lofi")
    lofi_cmds = [{"command": "page.add", "params": {"name": PAGE_LOFI}}, {"command": "page.setBackground", "params": {"color": "#E2E8F0"}}] + [
        {"command": "node.create", "params": n} for n in lofi_nodes
    ]
    out_lofi = run_cli_script(lofi_cmds, ["--in", OUT_FIGCRAFT, "--out", OUT_FIGCRAFT, "--in-place"])
    lofi_ids = extract_id_map(out_lofi, lofi_cmds)
    lofi_proto = [
        {"command": "proto.interaction.add", "params": {"id": lofi_ids[b], "dest": lofi_ids[d], "transition": {"type": "dissolve"}, "durationMs": 220}}
        for b, d in lofi_links if b in lofi_ids and d in lofi_ids
    ]
    run_cli_script(lofi_proto, ["--in", OUT_FIGCRAFT, "--out", OUT_FIGCRAFT, "--in-place"])

    # Page 3: High-Fidelity Mockup (Hi-Fi) — Opening Page
    hifi_nodes, hifi_links = build_lofi_or_hifi("hifi")
    hifi_cmds = [{"command": "page.add", "params": {"name": PAGE_HIFI}}, {"command": "page.setBackground", "params": {"color": "#020617"}}] + [
        {"command": "node.create", "params": n} for n in hifi_nodes
    ]
    out_hifi = run_cli_script(hifi_cmds, ["--in", OUT_FIGCRAFT, "--out", OUT_FIGCRAFT, "--in-place"])
    hifi_ids = extract_id_map(out_hifi, hifi_cmds)
    hifi_proto = [
        {"command": "proto.interaction.add", "params": {"id": hifi_ids[b], "dest": hifi_ids[d], "transition": {"type": "dissolve"}, "durationMs": 220}}
        for b, d in hifi_links if b in hifi_ids and d in hifi_ids
    ]
    run_cli_script(hifi_proto, ["--in", OUT_FIGCRAFT, "--out", OUT_FIGCRAFT, "--in-place"])

    # Page 4: User Flow & Architecture
    flow_nodes = build_user_flow_nodes()
    flow_cmds = (
        [{"command": "page.add", "params": {"name": PAGE_FLOW}}, {"command": "page.setBackground", "params": {"color": "#0F172A"}}]
        + [{"command": "node.create", "params": n} for n in flow_nodes]
        + [{"command": "page.select", "params": {"index": 2}}, {"command": "page.setOpening", "params": {}}]
    )
    run_cli_script(flow_cmds, ["--in", OUT_FIGCRAFT, "--out", OUT_FIGCRAFT, "--in-place"])

    # Render 4 PNG Previews
    for p_name, p_out in [(PAGE_DS, PNG_DS), (PAGE_LOFI, PNG_LOFI), (PAGE_HIFI, PNG_HIFI), (PAGE_FLOW, PNG_FLOW)]:
        subprocess.run(
            [FIGCRAFT_CLI, "render", OUT_FIGCRAFT, "--page", p_name, "--out", p_out, "--scale", "0.5", "--no-system-fonts"],
            capture_output=True, text=True, check=True,
        )

    # Convert to Figma Bridge (.fig) & Multi-page PDF (.pdf)
    for out_file in (OUT_FIG, OUT_PDF):
        subprocess.run(
            [FIGCRAFT_CLI, "convert", OUT_FIGCRAFT, out_file, "--no-system-fonts"],
            capture_output=True, text=True, check=True,
        )

    info = subprocess.run([FIGCRAFT_CLI, "info", OUT_FIGCRAFT], capture_output=True, text=True, check=True)
    print(f"Lo-Fi interactions : {len(lofi_proto)}")
    print(f"Hi-Fi interactions : {len(hifi_proto)}")
    print(f"Exported Figma .fig: {OUT_FIG} ({os.path.getsize(OUT_FIG)} bytes)")
    print(f"Exported Deck  .pdf: {OUT_PDF} ({os.path.getsize(OUT_PDF)} bytes)")
    print(info.stdout)


if __name__ == "__main__":
    main()
