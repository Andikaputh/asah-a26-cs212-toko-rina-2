#!/usr/bin/env python3
"""
build_figcraft_mockup.py [PERAN: FULLSTACK + UI/UX]
Membangun file desain native `.figcraft` (`Hybrid_POS_TokoRina2.figcraft`) dengan 3 halaman:
  1. `01 - Low-Fidelity Wireframes (Lo-Fi)` — Wireframe grayscale murni (1:1 struktur)
  2. `02 - High-Fidelity Mockup (Hi-Fi)` — Mockup visual F.OS 26 Dark-Slate + Design Tokens
  3. `03 - User Flow & Architecture` — Diagram alur pengguna & logika tombol end-to-end
Dilengkapi 42 interaksi prototype (`proto.interaction.add`: 21 Lo-Fi + 21 Hi-Fi) dan render PNG.
"""

import json
import os
import subprocess

FIGCRAFT_CLI = r"C:\Program Files\ArtCraft\FigCraft\figcraft-cli.exe"
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_FIGCRAFT = os.path.join(BASE_DIR, "Hybrid_POS_TokoRina2.figcraft")

PNG_LOFI = os.path.join(BASE_DIR, "01_lofi_wireframe_preview.png")
PNG_HIFI = os.path.join(BASE_DIR, "02_hifi_mockup_preview.png")
PNG_FLOW = os.path.join(BASE_DIR, "03_user_flow_preview.png")

PAGE_LOFI = "01 - Low-Fidelity Wireframes (Lo-Fi)"
PAGE_HIFI = "02 - High-Fidelity Mockup (Hi-Fi)"
PAGE_FLOW = "03 - User Flow & Architecture"


def frame(name, x, y, w, h, fill="#0F172A", stroke="#334155", stroke_w=2, radius=18, children=None):
    props = {"fill": fill, "cornerRadius": radius}
    if stroke:
        props["stroke"] = stroke
        props["strokeWeight"] = stroke_w
    node = {"type": "frame", "name": name, "x": x, "y": y, "width": w, "height": h, "props": props}
    if children:
        node["children"] = children
    return node


def txt(name, text_val, x, y, w=None, size=14, weight=500, color="#F8FAFC", align="left"):
    node = {
        "type": "text",
        "name": name,
        "x": x,
        "y": y,
        "text": text_val,
        "props": {
            "fill": color,
            "fontSize": size,
            "fontWeight": weight,
            "fontFamily": "Inter",
            "textAlign": align,
        },
    }
    if w is not None:
        node["width"] = w
    return node


def button(name, label, x, y, w, h, fill="#0284C7", text_color="#FFFFFF", stroke=None, radius=10, size=13):
    props = {"fill": fill, "cornerRadius": radius}
    if stroke:
        props["stroke"] = stroke
        props["strokeWeight"] = 1.5
    return {
        "type": "frame",
        "name": name,
        "x": x,
        "y": y,
        "width": w,
        "height": h,
        "props": props,
        "children": [
            txt(f"{name}_lbl", label, 8, max(5, (h - size) // 2 - 2), w - 16, size=size, weight=700, color=text_color, align="center")
        ],
    }


def arrow_node(name, x1, y1, x2, y2, color="#38BDF8", weight=3):
    return {
        "type": "arrow",
        "name": name,
        "x": x1,
        "y": y1,
        "width": max(20, abs(x2 - x1)),
        "height": max(2, abs(y2 - y1)),
        "props": {"stroke": color, "strokeWeight": weight},
    }


def build_screens_for_mode(mode="hifi"):
    """
    Membangun 6 layar + header dengan koordinat & struktur IDENTIK (1:1 parity)
    antara mode='lofi' (grayscale wireframe) dan mode='hifi' (F.OS 26 UI).
    """
    is_lofi = mode == "lofi"
    prefix = "wf" if is_lofi else "hf"

    # Palette switching: Lo-Fi (pure grayscale wireframe) vs Hi-Fi (F.OS 26 Dark Slate)
    if is_lofi:
        c_screen = "#FFFFFF"
        c_panel = "#F8FAFC"
        c_card = "#F1F5F9"
        c_ribbon = "#E2E8F0"
        c_border = "#64748B"
        c_border_soft = "#94A3B8"
        c_text = "#0F172A"
        c_muted = "#475569"
        c_btn_pri = "#334155"
        c_btn_pri_txt = "#FFFFFF"
        c_btn_sec = "#E2E8F0"
        c_btn_sec_txt = "#1E293B"
        c_acc_sky = "#475569"
        c_acc_grn = "#334155"
        c_acc_amb = "#475569"
        c_acc_ros = "#334155"
        c_acc_pur = "#475569"
        c_chat_bg = "#FFFFFF"
        c_chat_hdr = "#E2E8F0"
        c_chat_in = "#F1F5F9"
        c_chat_out = "#CBD5E1"
    else:
        c_screen = "#0F172A"
        c_panel = "#111827"
        c_card = "#020617"
        c_ribbon = "#020617"
        c_border = "#334155"
        c_border_soft = "#1E293B"
        c_text = "#F8FAFC"
        c_muted = "#94A3B8"
        c_btn_pri = "#0284C7"
        c_btn_pri_txt = "#FFFFFF"
        c_btn_sec = "#1E293B"
        c_btn_sec_txt = "#F8FAFC"
        c_acc_sky = "#38BDF8"
        c_acc_grn = "#34D399"
        c_acc_amb = "#FBBF24"
        c_acc_ros = "#FB7185"
        c_acc_pur = "#C084FC"
        c_chat_bg = "#0B141E"
        c_chat_hdr = "#17212B"
        c_chat_in = "#182533"
        c_chat_out = "#2B5278"

    nodes = []

    # Top Header Banner
    if is_lofi:
        nodes.append(frame(
            f"{prefix}_Banner", 60, 24, 3560, 96, fill="#FFFFFF", stroke="#475569", stroke_w=2, radius=12,
            children=[
                txt(f"{prefix}_bt", "01. LOW-FIDELITY WIREFRAMES (LO-FI) — RinaFlow Hybrid POS (Toko Rina 2)", 28, 16, 2200, size=24, weight=800, color=c_text),
                txt(f"{prefix}_bs", "Fokus pada struktur grid, hierarki informasi, slot komponen [KPI / TABLE / FORM / CHAT], dan alur klik tombol sebelum styling warna.", 28, 52, 3200, size=14, weight=500, color=c_muted),
            ],
        ))
    else:
        nodes.append(frame(
            f"{prefix}_Banner", 60, 24, 3560, 96, fill="#0F172A", stroke="#38BDF8", stroke_w=2, radius=16,
            children=[
                txt(f"{prefix}_bt", "02. HIGH-FIDELITY MOCKUP (HI-FI) — F.OS 26 Dark-Slate Design System", 28, 14, 2100, size=24, weight=800, color=c_text),
                txt(f"{prefix}_bs", "1:1 Layout Parity dari Wireframe Lo-Fi  |  Typography: Inter (800/700/500)  |  Klik Prototype Mode untuk uji alur 6 layar.", 28, 50, 2100, size=13, weight=500, color="#38BDF8"),
                # Design System Swatches
                button(f"{prefix}_sw1", "#0F172A Base", 2420, 26, 170, 42, fill="#0F172A", stroke="#334155", size=11),
                button(f"{prefix}_sw2", "#0284C7 Primary", 2604, 26, 170, 42, fill="#0284C7", size=11),
                button(f"{prefix}_sw3", "#059669 Success", 2788, 26, 170, 42, fill="#059669", size=11),
                button(f"{prefix}_sw4", "#F59E0B Warning", 2972, 26, 170, 42, fill="#D97706", size=11),
                button(f"{prefix}_sw5", "#EF4444 Critical", 3156, 26, 170, 42, fill="#DC2626", size=11),
                button(f"{prefix}_sw6", "#7E22CE Admin", 3340, 26, 170, 42, fill="#7E22CE", size=11),
            ],
        ))

    def kpi(name, t_txt, v_txt, s_txt, x, y, v_col=c_text):
        return frame(
            name, x, y, 245, 88, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=12,
            children=[
                txt(f"{name}_t", t_txt, 14, 12, 217, size=12, weight=600, color=c_muted),
                txt(f"{name}_v", v_txt, 14, 34, 217, size=20, weight=800, color=v_col),
                txt(f"{name}_s", s_txt, 14, 62, 217, size=11, weight=500, color=c_muted),
            ],
        )

    # SCREEN 01: Radar Pasar & DS/AI (1120x720)
    s1_name = "Lo-Fi 01 — Radar Pasar & DS/AI" if is_lofi else "Screen 01 — Radar Pasar & DS/AI (Mode Online)"
    nodes.append(frame(
        s1_name, 60, 148, 1120, 720, fill=c_screen, stroke=c_border if is_lofi else "#38BDF8", stroke_w=2, radius=18,
        children=[
            frame(f"{prefix}_s1_rib", 0, 0, 1120, 56, fill=c_ribbon, stroke=c_border_soft, stroke_w=1, radius=0, children=[
                txt(f"{prefix}_s1_br", "[LOGO] F.OS 26 ADMIN" if is_lofi else "F.OS 26 HYBRID • ADMIN", 20, 18, 240, size=14, weight=800, color=c_acc_sky),
                button(f"{prefix}_s1_b1", "1. Radar Pasar", 260, 11, 130, 34, fill=c_btn_pri, text_color=c_btn_pri_txt, size=12),
                button(f"{prefix}_btn_s1_to_kasir", "2. Kasir POS ->", 402, 11, 140, 34, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                button(f"{prefix}_btn_s1_to_admin", "3. Admin DB ->", 554, 11, 140, 34, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                button(f"{prefix}_btn_s1_to_hp", "HP Pencatat ->", 706, 11, 140, 34, fill=c_btn_sec, text_color=c_acc_grn, stroke=c_border, size=12),
                button(f"{prefix}_s1_bd", "[BADGE: MODE]" if is_lofi else "ONLINE: SUPABASE PG", 930, 12, 170, 32, fill=c_card if is_lofi else "#064E3B", text_color=c_text if is_lofi else "#6EE7B7", stroke=c_border_soft, size=11),
            ]),
            txt(f"{prefix}_s1_h1", "[H1] Radar Harga, Prediksi Restock 7H & Sentimen AI" if is_lofi else "Radar Harga, Prediksi Restock 7H & Sentimen AI", 24, 74, 720, size=20, weight=800, color=c_text),
            txt(f"{prefix}_s1_sub", "[SUBTITLE] Komponen: Ribbon + 4 KPI + Tabel Forecast DS + Log Sentimen AI" if is_lofi else "Integrasi DS Forecasting + Gen AI LLM Market Adapter + Riwayat ai_interaction_logs", 24, 100, 760, size=12, color=c_muted),
            button(f"{prefix}_s1_ref", "[CTA] Refresh Data" if is_lofi else "Perbarui Berita & AI", 920, 76, 176, 36, fill=c_btn_pri, text_color=c_btn_pri_txt, size=12),

            kpi(f"{prefix}_s1_k1", "[KPI 1] Total SKU" if is_lofi else "Item DB Terpantau", "-- SKU" if is_lofi else "48 SKU", "[Sub: Multi-UOM]" if is_lofi else "106 Satuan Multi-UOM", 24, 136),
            kpi(f"{prefix}_s1_k2", "[KPI 2] Sinyal Naik" if is_lofi else "Sinyal Harga Naik", "-- Berita" if is_lofi else "3 Berita", "[Sub: Komoditas]" if is_lofi else "Minyak, Beras, Telur", 289, 136, v_col=c_acc_ros),
            kpi(f"{prefix}_s1_k3", "[KPI 3] Stok Kritis" if is_lofi else "Stok Kritis (DS)", "-- Item" if is_lofi else "4 Item", "[Sub: Forecast <3H]" if is_lofi else "Butuh kulakan < 3 hari", 554, 136, v_col=c_acc_amb),
            kpi(f"{prefix}_s1_k4", "[KPI 4] Log Gen AI" if is_lofi else "Interaksi Gen AI", "-- Log" if is_lofi else "128 Log", "[Sub: Avg Latency]" if is_lofi else "Avg 6.1 ms • 0 Bocor", 819, 136, v_col=c_acc_sky),

            frame(f"{prefix}_s1_p1", 24, 244, 526, 452, fill=c_panel, stroke=c_border_soft, stroke_w=1.5, radius=14, children=[
                txt(f"{prefix}_s1_p1t", "[PANEL KIRI] Tabel Prediksi Restock 7 Hari" if is_lofi else "Prediksi Restock 7 Hari (Exponential Smoothing)", 18, 16, 480, size=15, weight=700, color=c_text),
                txt(f"{prefix}_s1_p1s", "[API] GET /api/v1/analytics/restock-forecast" if is_lofi else "Endpoint: GET /api/v1/analytics/restock-forecast", 18, 38, 460, size=11, color=c_muted),
                frame(f"{prefix}_s1_r1", 16, 72, 494, 58, fill=c_card, stroke=c_border if is_lofi else "#EF4444", stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_r1n", "[ROW 1] Nama Produk Prioritas Tinggi" if is_lofi else "Minyak Goreng Sania 2L", 14, 10, 320, size=13, weight=700, color=c_text),
                    txt(f"{prefix}_r1d", "[Stok Saat Ini | Prediksi 7H | Saran Qty]" if is_lofi else "Stok: 4 POUCH  |  Prediksi 7H: 20 POUCH  |  Saran: +21", 14, 32, 370, size=11, color=c_muted),
                    button(f"{prefix}_r1b", "[BADGE]" if is_lofi else "KRITIS", 408, 15, 74, 26, fill=c_btn_sec if is_lofi else "#7F1D1D", text_color=c_text if is_lofi else "#FCA5A5", stroke=c_border, size=11),
                ]),
                frame(f"{prefix}_s1_r2", 16, 142, 494, 58, fill=c_card, stroke=c_border if is_lofi else "#F59E0B", stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_r2n", "[ROW 2] Nama Produk Menengah" if is_lofi else "Beras Pandan Wangi 5kg", 14, 10, 320, size=13, weight=700, color=c_text),
                    txt(f"{prefix}_r2d", "[Stok Saat Ini | Prediksi 7H | Saran Qty]" if is_lofi else "Stok: 6 SAK  |  Prediksi 7H: 14 SAK  |  Saran: +10", 14, 32, 370, size=11, color=c_muted),
                    button(f"{prefix}_r2b", "[BADGE]" if is_lofi else "RESTOCK", 400, 15, 82, 26, fill=c_btn_sec if is_lofi else "#78350F", text_color=c_text if is_lofi else "#FDE68A", stroke=c_border, size=11),
                ]),
                frame(f"{prefix}_s1_r3", 16, 212, 494, 58, fill=c_card, stroke=c_border if is_lofi else "#10B981", stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_r3n", "[ROW 3] Nama Produk Aman" if is_lofi else "Kopi Kapal Api Special Mix", 14, 10, 320, size=13, weight=700, color=c_text),
                    txt(f"{prefix}_r3d", "[Stok Saat Ini | Prediksi 7H | Status]" if is_lofi else "Stok: 42 RENCENG  |  Prediksi 7H: 24 RENCENG", 14, 32, 370, size=11, color=c_muted),
                    button(f"{prefix}_r3b", "[BADGE]" if is_lofi else "AMAN", 408, 15, 74, 26, fill=c_btn_sec if is_lofi else "#064E3B", text_color=c_text if is_lofi else "#6EE7B7", stroke=c_border, size=11),
                ]),
                frame(f"{prefix}_s1_dm", 16, 290, 494, 140, fill=c_screen, stroke=c_border_soft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_dmt", "[BOX METRIK EVALUASI MODEL DS]" if is_lofi else "Ringkasan Evaluasi Model Data Science", 14, 12, 440, size=13, weight=700, color=c_acc_sky),
                    txt(f"{prefix}_dm1", "• Slot 1: Intent Classifier Metrics" if is_lofi else "• Intent Classifier (LogReg L2): Test Acc 100% | Macro F1 1.00", 14, 40, 460, size=12, color=c_muted),
                    txt(f"{prefix}_dm2", "• Slot 2: Sentiment Classifier Metrics" if is_lofi else "• Sentiment Classifier (3 Kelas): Test Acc 100% | Latency 0.22ms", 14, 64, 460, size=12, color=c_muted),
                    txt(f"{prefix}_dm3", "• Slot 3: Time-Series Forecast MAE / MAPE" if is_lofi else "• Restock Forecast (SES vs MA-7): MAE 3.79 | MAPE 12.38%", 14, 88, 460, size=12, color=c_muted),
                    txt(f"{prefix}_dm4", "• Slot 4: Link Streamlit Dashboard" if is_lofi else "• Streamlit Dashboard: data-science/dashboard_streamlit.py", 14, 112, 460, size=12, color=c_acc_grn),
                ]),
            ]),

            frame(f"{prefix}_s1_p2", 570, 244, 526, 452, fill=c_panel, stroke=c_border_soft, stroke_w=1.5, radius=14, children=[
                txt(f"{prefix}_s1_p2t", "[PANEL KANAN] Sentimen & Riwayat Log AI" if is_lofi else "Sentimen Pelanggan & Riwayat Gen AI (DB)", 18, 16, 480, size=15, weight=700, color=c_text),
                txt(f"{prefix}_s1_p2s", "[API] GET /api/v1/ai-logs" if is_lofi else "Endpoint: GET /api/v1/ai-logs  |  Tabel: ai_interaction_logs", 18, 38, 460, size=11, color=c_muted),
                frame(f"{prefix}_s1_sb", 16, 72, 494, 46, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_sb1", "[POS: --%]" if is_lofi else "POSITIF: 64%", 18, 14, 140, size=13, weight=700, color=c_acc_grn),
                    txt(f"{prefix}_sb2", "[NET: --%]" if is_lofi else "NETRAL: 28%", 190, 14, 140, size=13, weight=700, color=c_muted),
                    txt(f"{prefix}_sb3", "[NEG: --%]" if is_lofi else "NEGATIF: 8%", 360, 14, 120, size=13, weight=700, color=c_acc_ros),
                ]),
                frame(f"{prefix}_s1_l1", 16, 134, 494, 72, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_l1m", "[LOG 1] channel • intent • sentiment" if is_lofi else "telegram_order_nlp • intent: pesan • POSITIF (0.98)", 14, 10, 460, size=11, weight=700, color=c_acc_sky),
                    txt(f"{prefix}_l1q", "[Placeholder teks pertanyaan pelanggan...]" if is_lofi else "\"pesan mnyak sania 2 pouch buat warung bu siti\"", 14, 30, 460, size=12, color=c_text),
                    txt(f"{prefix}_l1r", "[Output aksi & latensi]" if is_lofi else "-> Draft #TG-0001 dibuat (5.8 ms) | hybrid_rag_v2", 14, 50, 460, size=11, color=c_muted),
                ]),
                frame(f"{prefix}_s1_l2", 16, 218, 494, 72, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_l2m", "[LOG 2] channel • intent • sentiment" if is_lofi else "telegram_rag • intent: hitung_budget • NETRAL (0.91)", 14, 10, 460, size=11, weight=700, color=c_acc_sky),
                    txt(f"{prefix}_l2q", "[Placeholder teks pertanyaan budget...]" if is_lofi else "\"budget 100rb buat isi warung enaknya beli apa?\"", 14, 30, 460, size=12, color=c_text),
                    txt(f"{prefix}_l2r", "[Output rekomendasi kombinasi]" if is_lofi else "-> Rekomendasi kombinasi terlaris pas Rp 98.500", 14, 50, 460, size=11, color=c_muted),
                ]),
                frame(f"{prefix}_s1_l3", 16, 302, 494, 72, fill=c_card, stroke=c_border if is_lofi else "#EF4444", stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_l3m", "[LOG 3] guardrail_security • BLOCKED" if is_lofi else "telegram_rag • guardrail_security • BLOCKED", 14, 10, 460, size=11, weight=700, color=c_acc_ros),
                    txt(f"{prefix}_l3q", "[Placeholder pertanyaan terlarang / OOC...]" if is_lofi else "\"berapa harga modal buy_price atau api key llm?\"", 14, 30, 460, size=12, color=c_text),
                    txt(f"{prefix}_l3r", "[Penolakan sopan otomatis]" if is_lofi else "-> Ditolak sopan oleh Out-of-Context Guardrail (1.2 ms)", 14, 50, 460, size=11, color=c_muted),
                ]),
                button(f"{prefix}_s1_llm", "[CTA] Trigger Analisis LLM" if is_lofi else "Jalankan Analisis LLM (POST /api/v1/market-radar/llm-analyze)", 16, 390, 494, 44, fill=c_btn_pri if is_lofi else "#4F46E5", text_color=c_btn_pri_txt, size=13),
            ]),
        ],
    ))

    # SCREEN 02: Kasir POS & Antrean Nota Sales (1120x720)
    s2_name = "Lo-Fi 02 — Kasir POS & Antrean Nota" if is_lofi else "Screen 02 — Kasir POS & Antrean Nota Sales"
    nodes.append(frame(
        s2_name, 1280, 148, 1120, 720, fill=c_screen, stroke=c_border if is_lofi else "#10B981", stroke_w=2, radius=18,
        children=[
            frame(f"{prefix}_s2_rib", 0, 0, 1120, 56, fill=c_ribbon, stroke=c_border_soft, stroke_w=1, radius=0, children=[
                txt(f"{prefix}_s2_br", "[LOGO] F.OS 26 KASIR" if is_lofi else "F.OS 26 HYBRID • KASIR", 20, 18, 240, size=14, weight=800, color=c_acc_grn),
                button(f"{prefix}_btn_s2_to_radar", "<- 1. Radar Pasar", 260, 11, 140, 34, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                button(f"{prefix}_s2_b2", "2. Kasir POS", 412, 11, 120, 34, fill=c_btn_pri if is_lofi else "#059669", text_color=c_btn_pri_txt, size=12),
                button(f"{prefix}_btn_s2_to_admin", "3. Admin DB ->", 544, 11, 140, 34, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                button(f"{prefix}_btn_s2_to_tab3", "Antrean Telegram ->", 696, 11, 150, 34, fill=c_btn_sec, text_color=c_acc_sky, stroke=c_border, size=12),
                button(f"{prefix}_s2_sh", "[SHIFT STATUS]" if is_lofi else "Shift Kasir: AKTIF", 940, 12, 160, 32, fill=c_card if is_lofi else "#064E3B", text_color=c_text if is_lofi else "#6EE7B7", stroke=c_border_soft, size=11),
            ]),
            frame(f"{prefix}_s2_l", 24, 76, 630, 620, fill=c_panel, stroke=c_border_soft, stroke_w=1.5, radius=14, children=[
                txt(f"{prefix}_s2_lt", "[INPUT AREA] Scan Barcode & Produk Cepat Laku" if is_lofi else "Scan Barcode / Cari Produk (Harga Tunggal per Satuan)", 18, 16, 560, size=15, weight=700, color=c_text),
                frame(f"{prefix}_s2_sr", 18, 48, 594, 42, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_s2_sp", "[SEARCH INPUT] Ketik nama barang / barcode..." if is_lofi else "Ketik nama barang / scan barcode 899... (F2)", 14, 12, 460, size=12, color=c_muted),
                ]),
                txt(f"{prefix}_s2_qt", "[QUICK GRID 3 KOLOM]" if is_lofi else "Produk Cepat Laku", 18, 106, 300, size=13, weight=700, color=c_muted),
                button(f"{prefix}_s2_q1", "[ITEM 1]\nHarga / UOM" if is_lofi else "Minyak Sania 2L\nRp 34.500 / POUCH", 18, 132, 188, 62, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                button(f"{prefix}_s2_q2", "[ITEM 2]\nHarga / UOM" if is_lofi else "Kopi Kapal Api\nRp 14.000 / RENCENG", 220, 132, 188, 62, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                button(f"{prefix}_s2_q3", "[ITEM 3]\nHarga / UOM" if is_lofi else "Indomie Goreng\nRp 3.200 / PCS", 422, 132, 188, 62, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                frame(f"{prefix}_s2_qb", 18, 220, 594, 376, fill=c_card, stroke=c_border if is_lofi else "#0284C7", stroke_w=1.5, radius=12, children=[
                    txt(f"{prefix}_s2_qbt", "[ANTREAN NOTA SALES] GET /api/v1/sales-orders/pending" if is_lofi else "Antrean Nota Sales & Telegram ACC (GET /api/v1/sales-orders/pending)", 16, 14, 560, size=13, weight=700, color=c_acc_sky),
                    frame(f"{prefix}_s2_qi1", 16, 52, 562, 118, fill=c_screen, stroke=c_border_soft, stroke_w=1.5, radius=10, children=[
                        txt(f"{prefix}_qi11", "[DRAFT #TG-0001] Pelanggan • Metode Bayar" if is_lofi else "#TG-0001 • Warung Bu Siti (Telegram NLP) • Tunai", 14, 12, 420, size=13, weight=700, color=c_text),
                        txt(f"{prefix}_qi12", "[Ringkasan Item & Estimasi Total]" if is_lofi else "Minyak Goreng Sania 2L (2 POUCH) = Rp 69.000", 14, 36, 420, size=12, color=c_muted),
                        txt(f"{prefix}_qi13", "[Status: APPROVED]" if is_lofi else "Status: APPROVED (Siap Ditarik ke Keranjang Kasir)", 14, 58, 420, size=11, color=c_acc_grn),
                        button(f"{prefix}_s2_tarik", "Tarik ke Kasir", 420, 74, 128, 32, fill=c_btn_pri, text_color=c_btn_pri_txt, size=12),
                    ]),
                    frame(f"{prefix}_s2_qi2", 16, 184, 562, 92, fill=c_screen, stroke=c_border_soft, stroke_w=1.5, radius=10, children=[
                        txt(f"{prefix}_qi21", "[DRAFT #SLS-0014] Pelanggan (Wi-Fi LAN)" if is_lofi else "#SLS-0014 • Pak Budi (HP Pencatat Wi-Fi LAN)", 14, 12, 420, size=13, weight=700, color=c_text),
                        txt(f"{prefix}_qi22", "[Ringkasan Item & Estimasi Total]" if is_lofi else "Beras Pandan Wangi 5kg (1 SAK) = Rp 74.000", 14, 36, 420, size=12, color=c_muted),
                        button(f"{prefix}_s2_tarik2", "Tarik ke Kasir", 420, 48, 128, 32, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                    ]),
                    txt(f"{prefix}_s2_qbn", "Logika Tombol: klik 'Tarik ke Kasir' -> isi keranjang -> DELETE /api/v1/sales-orders/:inv", 16, 336, 560, size=11, color=c_muted),
                ]),
            ]),
            frame(f"{prefix}_s2_r", 674, 76, 422, 620, fill=c_panel, stroke=c_border_soft, stroke_w=1.5, radius=14, children=[
                txt(f"{prefix}_s2_rt", "[KERANJANG] Transaksi Kasir" if is_lofi else "Keranjang Transaksi Kasir", 18, 16, 340, size=16, weight=800, color=c_text),
                txt(f"{prefix}_s2_ri", "[Metadata Faktur & Pelanggan]" if is_lofi else "Faktur: INV-20261220-001  |  Pelanggan: Warung Bu Siti", 18, 42, 380, size=11, color=c_muted),
                frame(f"{prefix}_s2_ci", 18, 76, 386, 80, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_ci1", "[CART ITEM 1] Nama Barang" if is_lofi else "Minyak Goreng Sania 2L", 14, 12, 260, size=13, weight=700, color=c_text),
                    txt(f"{prefix}_ci2", "[Qty x Harga Satuan]" if is_lofi else "2 POUCH x Rp 34.500", 14, 36, 200, size=12, color=c_muted),
                    txt(f"{prefix}_ci3", "[Subtotal]" if is_lofi else "Rp 69.000", 270, 26, 100, size=14, weight=800, color=c_acc_grn, align="right"),
                ]),
                txt(f"{prefix}_s2_pt", "[RADIO] Metode Pembayaran" if is_lofi else "Metode Pembayaran", 18, 370, 240, size=12, weight=700, color=c_muted),
                button(f"{prefix}_s2_p1", "Tunai", 18, 396, 120, 38, fill=c_btn_pri if is_lofi else "#059669", text_color=c_btn_pri_txt, size=12),
                button(f"{prefix}_s2_p2", "QRIS", 151, 396, 120, 38, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                button(f"{prefix}_s2_p3", "Transfer", 284, 396, 120, 38, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                frame(f"{prefix}_s2_tb", 18, 452, 386, 76, fill=c_card, stroke=c_border if is_lofi else "#10B981", stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_tbl", "TOTAL TAGIHAN", 14, 14, 160, size=12, weight=700, color=c_muted),
                    txt(f"{prefix}_tbv", "Rp --.---" if is_lofi else "Rp 69.000", 180, 18, 190, size=24, weight=800, color=c_acc_grn, align="right"),
                ]),
                button(f"{prefix}_s2_pay", "[PRIMARY CTA] Bayar & Cetak Struk" if is_lofi else "Bayar & Cetak Struk (POST /api/v1/transactions)", 18, 546, 386, 52, fill=c_btn_pri if is_lofi else "#059669", text_color=c_btn_pri_txt, size=13),
            ]),
        ],
    ))

    # SCREEN 03: Admin Mode Offline/Online & Backup (1120x720)
    s3_name = "Lo-Fi 03 — Admin DB & Backup" if is_lofi else "Screen 03 — Admin: Mode Offline/Online & Backup"
    nodes.append(frame(
        s3_name, 2500, 148, 1120, 720, fill=c_screen, stroke=c_border if is_lofi else "#A855F7", stroke_w=2, radius=18,
        children=[
            frame(f"{prefix}_s3_rib", 0, 0, 1120, 56, fill=c_ribbon, stroke=c_border_soft, stroke_w=1, radius=0, children=[
                txt(f"{prefix}_s3_br", "[LOGO] F.OS 26 ADMIN DB" if is_lofi else "F.OS 26 HYBRID • ADMIN DB", 20, 18, 250, size=14, weight=800, color=c_acc_pur),
                button(f"{prefix}_btn_s3_to_radar", "<- 1. Radar Pasar", 270, 11, 140, 34, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                button(f"{prefix}_btn_s3_to_kasir", "<- 2. Kasir POS", 422, 11, 130, 34, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                button(f"{prefix}_s3_b3", "3. Admin DB", 564, 11, 120, 34, fill=c_btn_pri if is_lofi else "#7E22CE", text_color=c_btn_pri_txt, size=12),
            ]),
            txt(f"{prefix}_s3_h1", "[H1] Pengelola Mode Database & Backup/Restore" if is_lofi else "Pengelola Mode Database Dual-Engine & Backup/Restore", 24, 78, 700, size=20, weight=800, color=c_text),
            txt(f"{prefix}_s3_sub", "[SUBTITLE] Toggle SQLite Offline <-> PostgreSQL Online + Snapshot" if is_lofi else "Zero Data Loss: SQLite Lokal (Mode Offline LAN) <-> PostgreSQL Supabase (Mode Online Cloud + Bot Telegram)", 24, 104, 820, size=12, color=c_muted),
            frame(f"{prefix}_s3_mc", 24, 148, 526, 540, fill=c_panel, stroke=c_border_soft, stroke_w=1.5, radius=14, children=[
                txt(f"{prefix}_s3_mct", "[PANEL 1] Switch Mode Database" if is_lofi else "1. Switch Mode Database (POST /api/v1/mode)", 20, 20, 480, size=16, weight=700, color=c_text),
                frame(f"{prefix}_s3_off", 20, 64, 486, 130, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=12, children=[
                    txt(f"{prefix}_s3_oft", "[OPTION A] MODE OFFLINE (SQLite)" if is_lofi else "MODE OFFLINE (SQLite3 Lokal)", 16, 16, 360, size=14, weight=800, color=c_acc_amb),
                    txt(f"{prefix}_s3_ofd", "• Deskripsi perilaku mode offline & Wi-Fi LAN" if is_lofi else "• Jalan tanpa internet di Kasir + Wi-Fi LAN HP Pencatat\n• Tab Radar Pasar & Bot Telegram otomatis disembunyikan", 16, 44, 450, size=12, color=c_muted),
                    button(f"{prefix}_s3_ofb", "Pilih Offline", 356, 82, 114, 34, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
                ]),
                frame(f"{prefix}_s3_on", 20, 212, 486, 160, fill=c_card, stroke=c_border if is_lofi else "#10B981", stroke_w=2, radius=12, children=[
                    txt(f"{prefix}_s3_ont", "[OPTION B - ACTIVE] MODE ONLINE (PostgreSQL)" if is_lofi else "MODE ONLINE AKTIF (PostgreSQL Supabase)", 16, 16, 420, size=14, weight=800, color=c_acc_grn),
                    txt(f"{prefix}_s3_ond", "• Mengaktifkan Tab Radar Pasar & Tab 3 Telegram\n• Sinkronisasi Cloud & Dashboard Streamlit" if is_lofi else "• Mengaktifkan Tab Radar Pasar (DS + LLM) & Tab 3 Telegram NLP\n• Bot @tokorina2_order_bot otomatis polling & simpan ke DB\n• Tersinkron ke Dashboard Streamlit & Vercel/Render", 16, 44, 450, size=12, color=c_muted),
                    button(f"{prefix}_s3_onb", "Aktif", 346, 112, 124, 34, fill=c_btn_pri if is_lofi else "#059669", text_color=c_btn_pri_txt, size=12),
                ]),
                button(f"{prefix}_btn_s3_go_radar", "Buka Radar Pasar & DS/AI ->", 20, 468, 486, 48, fill=c_btn_pri, text_color=c_btn_pri_txt, size=13),
            ]),
            frame(f"{prefix}_s3_bc", 570, 148, 526, 540, fill=c_panel, stroke=c_border_soft, stroke_w=1.5, radius=14, children=[
                txt(f"{prefix}_s3_bct", "[PANEL 2] Backup & Restore Database" if is_lofi else "2. Backup & Restore Database (Dual Mode)", 20, 20, 480, size=16, weight=700, color=c_text),
                txt(f"{prefix}_s3_bcd", "[Keterangan format .sqlite (Offline) & .json (Online)]" if is_lofi else "Offline -> Ekspor file .sqlite ke backups/\nOnline -> Ekspor JSON Snapshot 48 item + transaksi ke backups/online/", 20, 48, 480, size=12, color=c_muted),
                button(f"{prefix}_s3_exp", "[CTA] Ekspor / Backup" if is_lofi else "Ekspor / Backup Sekarang (GET /api/v1/database/export)", 20, 108, 486, 46, fill=c_btn_pri, text_color=c_btn_pri_txt, size=13),
                button(f"{prefix}_s3_res", "[SECONDARY] Pulihkan / Restore" if is_lofi else "Pulihkan / Restore Backup (POST /api/v1/database/restore)", 20, 168, 486, 46, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=13),
                frame(f"{prefix}_s3_bl", 20, 236, 486, 276, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=12, children=[
                    txt(f"{prefix}_s3_blt", "[LIST RIWAYAT SNAPSHOT]" if is_lofi else "Riwayat Snapshot Tersimpan", 16, 14, 300, size=13, weight=700, color=c_acc_sky),
                    txt(f"{prefix}_s3_bl1", "• File Snapshot 1 (.json)" if is_lofi else "1. online_snapshot_2026-12-19.json (48 items, valid)", 16, 48, 450, size=12, color=c_muted),
                    txt(f"{prefix}_s3_bl2", "• File Backup 2 (.sqlite)" if is_lofi else "2. backup_sabtu.sqlite (220 KB, rolling 7 hari)", 16, 78, 450, size=12, color=c_muted),
                    txt(f"{prefix}_s3_bl3", "• File Arsip Mingguan" if is_lofi else "3. pos_toko_auto_weekly.sqlite (Arsip mingguan)", 16, 108, 450, size=12, color=c_muted),
                ]),
            ]),
        ],
    ))

    # SCREEN 04: Mobile HP Pencatat Tab 2 (390x740)
    s4_name = "Lo-Fi 04 — HP Pencatat: Tab 2" if is_lofi else "Screen 04 — HP Pencatat: Tab 2 Input Penjualan"
    nodes.append(frame(
        s4_name, 60, 980, 390, 740, fill=c_screen, stroke=c_border if is_lofi else "#10B981", stroke_w=2, radius=24,
        children=[
            frame(f"{prefix}_s4_hdr", 0, 0, 390, 68, fill=c_ribbon, stroke=c_border_soft, stroke_w=1, radius=0, children=[
                txt(f"{prefix}_s4_ht", "[MOBILE] HP Pencatat" if is_lofi else "HP Pencatat / Salesman", 18, 14, 240, size=15, weight=800, color=c_text),
                txt(f"{prefix}_s4_hs", "[Status Koneksi Server]" if is_lofi else "Mode Online • Terhubung ke Server", 18, 36, 260, size=11, color=c_acc_grn),
            ]),
            button(f"{prefix}_s4_t1", "1. Master", 14, 82, 114, 36, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=11),
            button(f"{prefix}_s4_t2", "2. Input Jual", 138, 82, 114, 36, fill=c_btn_pri, text_color=c_btn_pri_txt, size=11),
            button(f"{prefix}_btn_s4_to_tab3", "3. Telegram ->", 262, 82, 114, 36, fill=c_btn_sec, text_color=c_acc_sky, stroke=c_border, size=11),
            frame(f"{prefix}_s4_c", 16, 134, 358, 480, fill=c_panel, stroke=c_border_soft, stroke_w=1.5, radius=14, children=[
                txt(f"{prefix}_s4_cf", "[HEADER FORM] ORD-DRAFT" if is_lofi else "NO. FAKTUR: ORD-DRAFT  |  Mode Revisi Siap", 16, 14, 320, size=12, weight=700, color=c_acc_sky),
                frame(f"{prefix}_s4_cu", 16, 44, 326, 46, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_s4_cut", "[SELECT] Nama Pelanggan" if is_lofi else "Pelanggan: Warung Bu Siti (Telegram)", 12, 14, 300, size=12, weight=600, color=c_text),
                ]),
                txt(f"{prefix}_s4_ci", "[CART LIST] Item Nota" if is_lofi else "Item Nota (1 Harga Jual per Satuan)", 16, 108, 300, size=12, weight=700, color=c_muted),
                frame(f"{prefix}_s4_i1", 16, 134, 326, 74, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_s4_i1n", "[ITEM] Nama Produk" if is_lofi else "Minyak Goreng Sania 2L", 12, 12, 240, size=13, weight=700, color=c_text),
                    txt(f"{prefix}_s4_i1p", "[Qty x Harga = Subtotal]" if is_lofi else "2 POUCH x Rp 34.500 = Rp 69.000", 12, 38, 280, size=12, color=c_acc_grn),
                ]),
                frame(f"{prefix}_s4_pa", 16, 224, 326, 52, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_s4_pat", "[SELECT] Tunai / QRIS / Transfer" if is_lofi else "Metode Bayar: Tunai / QRIS / Transfer", 12, 16, 300, size=12, color=c_muted),
                ]),
                txt(f"{prefix}_s4_tot", "[TOTAL: Rp --.---]" if is_lofi else "Total Tagihan: Rp 69.000", 16, 420, 326, size=18, weight=800, color=c_acc_grn),
            ]),
            button(f"{prefix}_btn_s4_kirim_kasir", "Kirim Nota ke Kasir ->", 16, 636, 358, 52, fill=c_btn_pri if is_lofi else "#059669", text_color=c_btn_pri_txt, size=14),
        ],
    ))

    # SCREEN 05: Mobile HP Pencatat Tab 3 (390x740)
    s5_name = "Lo-Fi 05 — HP Pencatat: Tab 3 Antrean" if is_lofi else "Screen 05 — HP Pencatat: Tab 3 Antrean Telegram"
    nodes.append(frame(
        s5_name, 560, 980, 390, 740, fill=c_screen, stroke=c_border if is_lofi else "#38BDF8", stroke_w=2, radius=24,
        children=[
            frame(f"{prefix}_s5_hdr", 0, 0, 390, 68, fill=c_ribbon, stroke=c_border_soft, stroke_w=1, radius=0, children=[
                txt(f"{prefix}_s5_ht", "[MOBILE] Antrean Bot" if is_lofi else "Antrean Bot Telegram (NLP)", 18, 14, 240, size=15, weight=800, color=c_text),
                txt(f"{prefix}_s5_hs", "[Polling Status 5s]" if is_lofi else "@tokorina2_order_bot LIVE • Auto-Refresh 5s", 18, 36, 300, size=11, color=c_acc_sky),
            ]),
            button(f"{prefix}_s5_t1", "1. Master", 14, 82, 114, 36, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=11),
            button(f"{prefix}_btn_s5_to_tab2", "<- 2. Input Jual", 138, 82, 114, 36, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=11),
            button(f"{prefix}_s5_t3", "3. Telegram", 262, 82, 114, 36, fill=c_btn_pri, text_color=c_btn_pri_txt, size=11),
            frame(f"{prefix}_s5_dr", 16, 134, 358, 310, fill=c_panel, stroke=c_border if is_lofi else "#38BDF8", stroke_w=1.5, radius=14, children=[
                txt(f"{prefix}_s5_did", "[DRAFT CARD] #TG-0001" if is_lofi else "Draft #TG-0001 • PENDING", 16, 14, 260, size=13, weight=800, color=c_acc_amb),
                txt(f"{prefix}_s5_dcu", "[Nama Pelanggan / Username]" if is_lofi else "Warung Bu Siti (@busiti_warung)", 16, 38, 320, size=14, weight=700, color=c_text),
                txt(f"{prefix}_s5_draw", "[Teks chat mentah pelanggan]" if is_lofi else "\"pesan mnyak sania 2 puch bayar tunai\"", 16, 62, 326, size=11, color=c_muted),
                frame(f"{prefix}_s5_db", 16, 92, 326, 76, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=10, children=[
                    txt(f"{prefix}_s5_db1", "• [Parsed Item + UOM]" if is_lofi else "• Minyak Goreng Sania 2L (2 POUCH)", 12, 12, 300, size=12, weight=700, color=c_text),
                    txt(f"{prefix}_s5_db2", "[Estimasi Total | Sentimen]" if is_lofi else "Estimasi: Rp 69.000 • Sentimen: POSITIF", 12, 38, 300, size=12, color=c_acc_grn),
                ]),
                button(f"{prefix}_btn_s5_acc", "ACC ke Kasir ->", 16, 186, 158, 44, fill=c_btn_pri if is_lofi else "#059669", text_color=c_btn_pri_txt, size=12),
                button(f"{prefix}_btn_s5_revisi", "Revisi di Tab 2", 184, 186, 158, 44, fill=c_btn_sec if is_lofi else "#0284C7", text_color=c_btn_sec_txt if is_lofi else "#FFFFFF", stroke=c_border, size=12),
                button(f"{prefix}_btn_s5_bot", "Lihat Chat Bot Telegram ->", 16, 244, 326, 40, fill=c_btn_sec, text_color=c_acc_sky, stroke=c_border, size=12),
            ]),
            frame(f"{prefix}_s5_no", 16, 464, 358, 120, fill=c_card, stroke=c_border_soft, stroke_w=1.5, radius=12, children=[
                txt(f"{prefix}_s5_not", "Alur Logika Tombol:", 14, 12, 320, size=12, weight=700, color=c_acc_sky),
                txt(f"{prefix}_s5_nob", "• ACC ke Kasir: POST .../approve -> masuk Antrean Kasir\n• Revisi di Tab 2: muatDraftTelegramKeTab2(draft)\n• Tolak: POST .../reject -> arsipkan draft", 14, 36, 330, size=11, color=c_muted),
            ]),
        ],
    ))

    # SCREEN 06: Bot Telegram (390x740)
    s6_name = "Lo-Fi 06 — Bot Telegram Pelayan Digital" if is_lofi else "Screen 06 — Bot Telegram (@tokorina2_order_bot)"
    nodes.append(frame(
        s6_name, 1060, 980, 390, 740, fill=c_chat_bg, stroke=c_border if is_lofi else "#38BDF8", stroke_w=2, radius=24,
        children=[
            frame(f"{prefix}_s6_hdr", 0, 0, 390, 68, fill=c_chat_hdr, stroke=c_border_soft, stroke_w=1, radius=0, children=[
                txt(f"{prefix}_s6_ht", "[CHAT BOT] Pelayan Toko" if is_lofi else "Toko Rina 2 Order Bot", 18, 14, 260, size=15, weight=800, color=c_text),
                txt(f"{prefix}_s6_hs", "[Pipeline: RAG + ML + Sentiment]" if is_lofi else "bot • RAG + Local ML + Sentiment", 18, 36, 280, size=11, color=c_acc_sky),
            ]),
            frame(f"{prefix}_s6_b1", 120, 92, 250, 48, fill=c_chat_out, stroke=c_border_soft if is_lofi else None, radius=12, children=[
                txt(f"{prefix}_s6_b1t", "[USER CHAT] Tanya rekomendasi" if is_lofi else "yang recommended apa yah?", 12, 14, 226, size=12, color=c_text),
            ]),
            frame(f"{prefix}_s6_b2", 16, 154, 290, 108, fill=c_chat_in, stroke=c_border_soft if is_lofi else None, radius=12, children=[
                txt(f"{prefix}_s6_b2t", "[BOT RAG REPLY]\nDaftar produk terlaris dari DB transaksi\nbeserta harga jual per satuan." if is_lofi else "Produk Terlaris Toko Rina 2:\n1. Minyak Goreng Sania 2L — Rp 34.500\n2. Beras Pandan Wangi 5kg — Rp 74.000\n3. Kopi Kapal Api — Rp 14.000/rcg", 12, 12, 266, size=11, color=c_text),
            ]),
            frame(f"{prefix}_s6_b3", 90, 278, 280, 56, fill=c_chat_out, stroke=c_border_soft if is_lofi else None, radius=12, children=[
                txt(f"{prefix}_s6_b3t", "[USER ORDER] pesan barang + qty + bayar" if is_lofi else "pesan mnyak sania 2 puch buat Warung Bu Siti bayar tunai", 12, 10, 256, size=12, color=c_text),
            ]),
            frame(f"{prefix}_s6_b4", 16, 350, 300, 118, fill=c_chat_in, stroke=c_border if is_lofi else "#10B981", stroke_w=1.5, radius=12, children=[
                txt(f"{prefix}_s6_b4t", "[BOT CONFIRMATION]\n• Ringkasan item + estimasi harga\n• Tersimpan ke Draft #TG-0001\n• Menunggu ACC Pencatat" if is_lofi else "Draft Pesanan #TG-0001 Tersimpan!\n• Minyak Sania 2L: 2 POUCH (Rp 69.000)\n• Pelanggan: Warung Bu Siti (Tunai)\n• Status: Menunggu ACC Pencatat", 12, 12, 276, size=11, color=c_acc_grn),
            ]),
            button(f"{prefix}_btn_s6_to_tab3", "Lihat Draft di Tab 3 Pencatat ->", 16, 636, 358, 52, fill=c_btn_pri, text_color=c_btn_pri_txt, size=13),
        ],
    ))

    # SUMMARY NOTE BOX (Same position on both Lo-Fi and Hi-Fi for 1:1 grid)
    nodes.append(frame(
        f"{prefix}_Summary", 1560, 980, 1080, 440, fill=c_screen, stroke=c_border if is_lofi else "#38BDF8", stroke_w=2, radius=18,
        children=[
            txt(f"{prefix}_fmt", "Spesifikasi Wireframe -> Hi-Fi (1:1 Parity)" if is_lofi else "Peta Alur & Logika Tombol Interaktif (Hi-Fi)", 28, 22, 980, size=18, weight=800, color=c_acc_sky),
            txt(f"{prefix}_fm1", "1. Setiap frame Lo-Fi (kiri/atas) dipetakan 1:1 ke komponen Hi-Fi tanpa mengubah posisi grid.", 28, 66, 1020, size=13, color=c_text),
            txt(f"{prefix}_fm2", "2. Bot Telegram (@tokorina2_order_bot) -> Tab 3 Antrean Pencatat -> ACC ke Kasir / Revisi di Tab 2.", 28, 98, 1020, size=13, color=c_text),
            txt(f"{prefix}_fm3", "3. Tablet Kasir POS menarik nota APPROVED -> Checkout -> POST /api/v1/transactions.", 28, 130, 1020, size=13, color=c_text),
            txt(f"{prefix}_fm4", "4. Radar Pasar mengambil transaksi & ai_interaction_logs -> Prediksi Restock 7H + Sentimen AI.", 28, 162, 1020, size=13, color=c_text),
            txt(f"{prefix}_fm5", "5. Halaman 3 ('03 - User Flow & Architecture') memuat diagram panah arsitektur lengkap.", 28, 194, 1020, size=13, color=c_muted),
            button(f"{prefix}_btn_fm_s1", "Layar 01: Radar", 28, 290, 190, 44, fill=c_btn_pri, text_color=c_btn_pri_txt, size=12),
            button(f"{prefix}_btn_fm_s2", "Layar 02: Kasir", 232, 290, 190, 44, fill=c_btn_pri if is_lofi else "#059669", text_color=c_btn_pri_txt, size=12),
            button(f"{prefix}_btn_fm_s3", "Layar 03: Admin", 436, 290, 190, 44, fill=c_btn_pri if is_lofi else "#7E22CE", text_color=c_btn_pri_txt, size=12),
            button(f"{prefix}_btn_fm_s5", "Layar 05: Tab 3", 640, 290, 190, 44, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
            button(f"{prefix}_btn_fm_s6", "Layar 06: Bot", 844, 290, 200, 44, fill=c_btn_sec, text_color=c_btn_sec_txt, stroke=c_border, size=12),
        ],
    ))

    links = [
        (f"{prefix}_btn_s1_to_kasir", s2_name),
        (f"{prefix}_btn_s1_to_admin", s3_name),
        (f"{prefix}_btn_s1_to_hp", s4_name),
        (f"{prefix}_btn_s2_to_radar", s1_name),
        (f"{prefix}_btn_s2_to_admin", s3_name),
        (f"{prefix}_btn_s2_to_tab3", s5_name),
        (f"{prefix}_btn_s3_to_radar", s1_name),
        (f"{prefix}_btn_s3_to_kasir", s2_name),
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
    """Halaman 3: Diagram User Flow & Arsitektur Sistem dengan panah eksplisit."""
    nodes = [
        frame("Flow_Header", 60, 40, 2140, 88, fill="#0F172A", stroke="#38BDF8", stroke_w=2, radius=16, children=[
            txt("fh_t", "03. USER FLOW, LOGIKA TOMBOL & ARSITEKTUR SISTEM — RinaFlow Hybrid POS (A26-CS212)", 28, 16, 1800, size=22, weight=800, color="#F8FAFC"),
            txt("fh_s", "Alur lengkap dari Chat Pelanggan Telegram -> NLP/RAG + Sentiment -> Pencatat -> Kasir POS -> Analytics DS & Dual-Mode Database", 28, 50, 1800, size=13, color="#38BDF8"),
        ]),
        frame("Step 1: Pelanggan Telegram", 60, 190, 340, 210, fill="#111827", stroke="#38BDF8", stroke_w=2, radius=16, children=[
            txt("st1_t", "1. Pelanggan Telegram", 20, 18, 300, size=16, weight=800, color="#38BDF8"),
            txt("st1_b", "@tokorina2_order_bot\n• Tanya katalog/harga/stok\n• Pesan multi-item + qty\n• Pilih metode bayar\n  (Tunai / QRIS / Transfer)", 20, 52, 300, size=13, color="#E2E8F0"),
        ]),
        arrow_node("arr_1_2", 408, 295, 488, 295, color="#38BDF8"),
        frame("Step 2: AI Guardrail + RAG", 496, 190, 380, 210, fill="#111827", stroke="#6366F1", stroke_w=2, radius=16, children=[
            txt("st2_t", "2. Guardrail + RAG + ML", 20, 18, 340, size=16, weight=800, color="#818CF8"),
            txt("st2_b", "• 5-Layer Guardrail (OOC block)\n• Sentiment Model (POSITIF/NETRAL/NEG)\n• Hybrid BM25 + Cosine RAG (6ms)\n• Simpan ke ai_interaction_logs\n• Buat Draft #TG-XXXX (PENDING)", 20, 52, 340, size=13, color="#E2E8F0"),
        ]),
        arrow_node("arr_2_3", 884, 295, 964, 295, color="#38BDF8"),
        frame("Step 3: Tab 3 Pencatat", 972, 190, 360, 210, fill="#111827", stroke="#F59E0B", stroke_w=2, radius=16, children=[
            txt("st3_t", "3. HP Pencatat (Tab 3)", 20, 18, 320, size=16, weight=800, color="#FBBF24"),
            txt("st3_b", "Auto-refresh tiap 5 detik\n• Tombol [ACC ke Kasir] -> APPROVED\n• Tombol [Revisi di Tab 2] -> Edit Form\n• Tombol [Tolak] -> REJECTED", 20, 52, 320, size=13, color="#E2E8F0"),
        ]),
        arrow_node("arr_3_4", 1340, 295, 1420, 295, color="#10B981"),
        frame("Step 4: Kasir POS", 1428, 190, 360, 210, fill="#111827", stroke="#10B981", stroke_w=2, radius=16, children=[
            txt("st4_t", "4. Tablet Kasir POS", 20, 18, 320, size=16, weight=800, color="#34D399"),
            txt("st4_b", "Antrean Nota Sales (APPROVED)\n• Tombol [Tarik ke Kasir] -> Keranjang\n• DELETE .../sales-orders/:inv -> PULLED\n• Tombol [Bayar & Cetak Struk]", 20, 52, 320, size=13, color="#E2E8F0"),
        ]),
        arrow_node("arr_4_5", 1796, 295, 1876, 295, color="#38BDF8"),
        frame("Step 5: Radar DS & AI", 1884, 190, 316, 210, fill="#111827", stroke="#38BDF8", stroke_w=2, radius=16, children=[
            txt("st5_t", "5. Radar Pasar DS/AI", 20, 18, 276, size=16, weight=800, color="#38BDF8"),
            txt("st5_b", "• Forecast Restock 7 Hari (SES)\n• Ringkasan LLM (Gemini/Groq)\n• Statistik Sentimen & Log AI\n• Sinkron ke Streamlit Dashboard", 20, 52, 276, size=13, color="#E2E8F0"),
        ]),

        # Bottom Row: Revisi Branch + Dual-Engine Database
        frame("Branch: Revisi di Tab 2", 972, 470, 360, 170, fill="#020617", stroke="#38BDF8", stroke_w=2, radius=16, children=[
            txt("br_t", "Cabang Revisi: HP Pencatat Tab 2", 20, 16, 320, size=15, weight=800, color="#38BDF8"),
            txt("br_b", "window.muatDraftTelegramKeTab2(draft)\n• Ubah item / qty / satuan (1 harga/UOM)\n• Klik [Kirim Nota ke Kasir] -> Antrean Kasir", 20, 48, 320, size=13, color="#CBD5E1"),
        ]),
        frame("Database: Dual-Engine", 1428, 470, 772, 170, fill="#020617", stroke="#A855F7", stroke_w=2, radius=16, children=[
            txt("db_t", "Lapisan Database Hybrid (Zero Data Loss)", 20, 16, 680, size=15, weight=800, color="#C084FC"),
            txt("db_b", "• MODE OFFLINE: SQLite3 Lokal (pos_tokorina2.sqlite) + Wi-Fi Direct WebSocket LAN + Backup .sqlite\n• MODE ONLINE : Supabase PostgreSQL (48 SKU, 106 UOM) + Backup JSON Snapshot + Bot Telegram Live", 20, 48, 730, size=13, color="#CBD5E1"),
        ]),
    ]
    return nodes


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

    # 1. Build Page 1 (Lo-Fi Wireframes) directly into new document
    lofi_nodes, lofi_links = build_screens_for_mode("lofi")
    lofi_cmds = [{"command": "page.rename", "params": {"name": PAGE_LOFI}}, {"command": "page.setBackground", "params": {"color": "#E2E8F0"}}] + [
        {"command": "node.create", "params": n} for n in lofi_nodes
    ]
    out1 = run_cli_script(lofi_cmds, ["--out", OUT_FIGCRAFT])
    lofi_id_map = extract_id_map(out1, lofi_cmds)

    lofi_proto_cmds = [
        {"command": "proto.interaction.add", "params": {"id": lofi_id_map[b], "dest": lofi_id_map[d], "transition": {"type": "dissolve"}, "durationMs": 220}}
        for b, d in lofi_links if b in lofi_id_map and d in lofi_id_map
    ]
    run_cli_script(lofi_proto_cmds, ["--in", OUT_FIGCRAFT, "--out", OUT_FIGCRAFT, "--in-place"])

    # 2. Add Page 2 (Hi-Fi Mockup)
    hifi_nodes, hifi_links = build_screens_for_mode("hifi")
    hifi_cmds = [{"command": "page.add", "params": {"name": PAGE_HIFI}}, {"command": "page.setBackground", "params": {"color": "#020617"}}] + [
        {"command": "node.create", "params": n} for n in hifi_nodes
    ]
    out2 = run_cli_script(hifi_cmds, ["--in", OUT_FIGCRAFT, "--out", OUT_FIGCRAFT, "--in-place"])
    hifi_id_map = extract_id_map(out2, hifi_cmds)

    hifi_proto_cmds = [
        {"command": "proto.interaction.add", "params": {"id": hifi_id_map[b], "dest": hifi_id_map[d], "transition": {"type": "dissolve"}, "durationMs": 220}}
        for b, d in hifi_links if b in hifi_id_map and d in hifi_id_map
    ]
    run_cli_script(hifi_proto_cmds, ["--in", OUT_FIGCRAFT, "--out", OUT_FIGCRAFT, "--in-place"])

    # 3. Add Page 3 (User Flow & Architecture) + set Hi-Fi as opening page
    flow_nodes = build_user_flow_nodes()
    flow_cmds = (
        [{"command": "page.add", "params": {"name": PAGE_FLOW}}, {"command": "page.setBackground", "params": {"color": "#0F172A"}}]
        + [{"command": "node.create", "params": n} for n in flow_nodes]
        + [{"command": "page.select", "params": {"index": 1}}, {"command": "page.setOpening", "params": {}}]
    )
    run_cli_script(flow_cmds, ["--in", OUT_FIGCRAFT, "--out", OUT_FIGCRAFT, "--in-place"])

    # 4. Render all 3 pages to PNG
    for page_name, png_path in [(PAGE_LOFI, PNG_LOFI), (PAGE_HIFI, PNG_HIFI), (PAGE_FLOW, PNG_FLOW)]:
        subprocess.run(
            [FIGCRAFT_CLI, "render", OUT_FIGCRAFT, "--page", page_name, "--out", png_path, "--scale", "0.5", "--no-system-fonts"],
            capture_output=True, text=True, check=True,
        )

    info = subprocess.run([FIGCRAFT_CLI, "info", OUT_FIGCRAFT], capture_output=True, text=True, check=True)
    print(f"Lo-Fi interactions wired : {len(lofi_proto_cmds)}")
    print(f"Hi-Fi interactions wired : {len(hifi_proto_cmds)}")
    print(info.stdout)


if __name__ == "__main__":
    main()
