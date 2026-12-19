#!/usr/bin/env python3
"""
build_figcraft_mockup.py [PERAN: FULLSTACK + UI/UX]
Membangun file mockup native `.figcraft` (`Hybrid_POS_TokoRina2.figcraft`)
beserta alur prototype interaktif (`proto.interaction.add`) untuk semua layar utama
RinaFlow Hybrid POS (Toko Rina 2 - A26-CS212) menggunakan FigCraft CLI.
"""

import json
import os
import subprocess
import sys

FIGCRAFT_CLI = r"C:\Program Files\ArtCraft\FigCraft\figcraft-cli.exe"
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(BASE_DIR, "..", ".."))
PASS1_JSON = os.path.join(BASE_DIR, "_pass1_nodes.json")
PASS2_JSON = os.path.join(BASE_DIR, "_pass2_interactions.json")
OUT_FIGCRAFT = os.path.join(BASE_DIR, "Hybrid_POS_TokoRina2.figcraft")
OUT_PNG = os.path.join(BASE_DIR, "Hybrid_POS_TokoRina2_preview.png")


def rect(name, x, y, w, h, fill="#1E293B", stroke=None, stroke_w=1, radius=12, children=None):
    props = {"fill": fill, "cornerRadius": radius}
    if stroke:
        props["stroke"] = stroke
        props["strokeWeight"] = stroke_w
    node = {
        "type": "rectangle",
        "name": name,
        "x": x,
        "y": y,
        "width": w,
        "height": h,
        "props": props,
    }
    if children:
        node["children"] = children
    return node


def frame(name, x, y, w, h, fill="#0F172A", stroke="#334155", stroke_w=2, radius=18, children=None):
    props = {"fill": fill, "cornerRadius": radius}
    if stroke:
        props["stroke"] = stroke
        props["strokeWeight"] = stroke_w
    node = {
        "type": "frame",
        "name": name,
        "x": x,
        "y": y,
        "width": w,
        "height": h,
        "props": props,
    }
    if children:
        node["children"] = children
    return node


def txt(name, text_val, x, y, w=None, size=14, weight=500, color="#F8FAFC", align="left"):
    props = {
        "fill": color,
        "fontSize": size,
        "fontWeight": weight,
        "fontFamily": "Inter",
        "textAlign": align,
    }
    node = {
        "type": "text",
        "name": name,
        "x": x,
        "y": y,
        "text": text_val,
        "props": props,
    }
    if w is not None:
        node["width"] = w
    return node


def button(name, label, x, y, w, h, fill="#0284C7", text_color="#FFFFFF", stroke=None, radius=10, size=13):
    props = {"fill": fill, "cornerRadius": radius}
    if stroke:
        props["stroke"] = stroke
        props["strokeWeight"] = 1
    return {
        "type": "frame",
        "name": name,
        "x": x,
        "y": y,
        "width": w,
        "height": h,
        "props": props,
        "children": [
            txt(f"{name}_lbl", label, 10, max(6, (h - size) // 2 - 2), w - 20, size=size, weight=700, color=text_color, align="center")
        ],
    }


def kpi_card(name, title, value, sub, x, y, w=245, h=88, val_color="#FFFFFF"):
    return frame(
        name, x, y, w, h, fill="#020617", stroke="#1E293B", stroke_w=1, radius=12,
        children=[
            txt(f"{name}_t", title, 14, 12, w - 28, size=12, weight=600, color="#94A3B8"),
            txt(f"{name}_v", value, 14, 34, w - 28, size=22, weight=800, color=val_color),
            txt(f"{name}_s", sub, 14, 62, w - 28, size=11, weight=500, color="#64748B"),
        ],
    )


def build_nodes():
    commands = []

    # Title Banner
    commands.append({
        "command": "node.create",
        "params": frame(
            "Banner_Header", 60, 30, 3560, 84, fill="#0F172A", stroke="#38BDF8", stroke_w=2, radius=16,
            children=[
                txt("banner_title", "RinaFlow Hybrid POS (Toko Rina 2 — A26-CS212) • Interactive UI Mockup & Button Logic Flow", 28, 16, 2200, size=26, weight=800, color="#F8FAFC"),
                txt("banner_sub", "Row 1: Desktop/Tablet (Radar Pasar DS/AI, Kasir POS, Admin DB/Backup)  |  Row 2: Mobile HP Pencatat (Tab 2, Tab 3 Antrean NLP), Live Bot Telegram & Flow Map  |  Klik tombol berwarna di Prototype Mode!", 28, 50, 3200, size=14, weight=500, color="#38BDF8"),
            ],
        ),
    })

    # SCREEN 01: Radar Pasar & DS/AI (1120x720)
    commands.append({
        "command": "node.create",
        "params": frame(
            "Screen 01 — Radar Pasar & DS/AI (Mode Online)", 60, 140, 1120, 720, fill="#0F172A", stroke="#38BDF8", stroke_w=2, radius=18,
            children=[
                # Ribbon
                frame("s1_ribbon", 0, 0, 1120, 56, fill="#020617", stroke="#1E293B", stroke_w=1, radius=0, children=[
                    txt("s1_brand", "F.OS 26 HYBRID • ADMIN", 20, 18, 240, size=14, weight=800, color="#38BDF8"),
                    button("btn_s1_radar", "1. Radar Pasar", 260, 11, 130, 34, fill="#0284C7", size=12),
                    button("btn_s1_to_kasir", "2. Kasir POS ->", 402, 11, 140, 34, fill="#1E293B", stroke="#334155", size=12),
                    button("btn_s1_to_admin", "3. Admin DB ->", 554, 11, 140, 34, fill="#1E293B", stroke="#334155", size=12),
                    button("btn_s1_to_hp", "HP Pencatat ->", 706, 11, 140, 34, fill="#1E293B", stroke="#10B981", text_color="#6EE7B7", size=12),
                    button("btn_s1_online_badge", "ONLINE: SUPABASE PG", 930, 12, 170, 32, fill="#064E3B", text_color="#6EE7B7", size=11),
                ]),
                txt("s1_h1", "Radar Harga, Prediksi Restock 7H & Sentimen AI", 24, 74, 700, size=20, weight=800),
                txt("s1_sub", "Integrasi DS Forecasting + Gen AI LLM Market Adapter + Riwayat ai_interaction_logs", 24, 100, 750, size=12, color="#94A3B8"),
                button("btn_s1_refresh", "Perbarui Berita & AI", 920, 76, 176, 36, fill="#0284C7", size=12),

                # 4 KPI Cards
                kpi_card("s1_kpi1", "Item DB Terpantau", "48 SKU", "106 Satuan Multi-UOM", 24, 136),
                kpi_card("s1_kpi2", "Sinyal Harga Naik", "3 Berita", "Minyak, Beras, Telur", 289, 136, val_color="#FB7185"),
                kpi_card("s1_kpi3", "Stok Kritis (DS)", "4 Item", "Butuh kulakan < 3 hari", 554, 136, val_color="#FBBF24"),
                kpi_card("s1_kpi4", "Interaksi Gen AI", "128 Log", "Avg 6.1 ms • 0 Bocor", 819, 136, val_color="#38BDF8"),

                # Left Panel: DS Restock Forecast 7D
                frame("s1_panel_ds", 24, 244, 526, 452, fill="#111827", stroke="#1E293B", stroke_w=1, radius=14, children=[
                    txt("s1_ds_t", "Prediksi Restock 7 Hari (Exponential Smoothing)", 18, 16, 460, size=15, weight=700),
                    txt("s1_ds_s", "Endpoint: GET /api/v1/analytics/restock-forecast", 18, 38, 460, size=11, color="#94A3B8"),
                    frame("s1_ds_row1", 16, 72, 494, 58, fill="#020617", stroke="#EF4444", stroke_w=1, radius=10, children=[
                        txt("s1_r1_n", "Minyak Goreng Sania 2L", 14, 10, 260, size=13, weight=700),
                        txt("s1_r1_d", "Stok: 4 POUCH  |  Prediksi 7H: 20 POUCH  |  Saran: +21", 14, 32, 360, size=11, color="#94A3B8"),
                        button("s1_r1_b", "KRITIS", 408, 15, 74, 26, fill="#7F1D1D", text_color="#FCA5A5", size=11),
                    ]),
                    frame("s1_ds_row2", 16, 142, 494, 58, fill="#020617", stroke="#F59E0B", stroke_w=1, radius=10, children=[
                        txt("s1_r2_n", "Beras Pandan Wangi 5kg", 14, 10, 260, size=13, weight=700),
                        txt("s1_r2_d", "Stok: 6 SAK  |  Prediksi 7H: 14 SAK  |  Saran: +10", 14, 32, 360, size=11, color="#94A3B8"),
                        button("s1_r2_b", "RESTOCK", 400, 15, 82, 26, fill="#78350F", text_color="#FDE68A", size=11),
                    ]),
                    frame("s1_ds_row3", 16, 212, 494, 58, fill="#020617", stroke="#10B981", stroke_w=1, radius=10, children=[
                        txt("s1_r3_n", "Kopi Kapal Api Special Mix", 14, 10, 260, size=13, weight=700),
                        txt("s1_r3_d", "Stok: 42 RENCENG  |  Prediksi 7H: 24 RENCENG", 14, 32, 360, size=11, color="#94A3B8"),
                        button("s1_r3_b", "AMAN", 408, 15, 74, 26, fill="#064E3B", text_color="#6EE7B7", size=11),
                    ]),
                    frame("s1_ds_metrics", 16, 290, 494, 140, fill="#0F172A", stroke="#334155", stroke_w=1, radius=10, children=[
                        txt("s1_dm_t", "Ringkasan Evaluasi Model Data Science", 14, 12, 440, size=13, weight=700, color="#38BDF8"),
                        txt("s1_dm_1", "• Intent Classifier (LogReg L2): Test Acc 100% | Macro F1 1.00", 14, 40, 460, size=12, color="#CBD5E1"),
                        txt("s1_dm_2", "• Sentiment Classifier (3 Kelas): Test Acc 100% | Latency 0.22ms", 14, 64, 460, size=12, color="#CBD5E1"),
                        txt("s1_dm_3", "• Restock Forecast (SES vs MA-7): MAE 3.79 | MAPE 12.38%", 14, 88, 460, size=12, color="#CBD5E1"),
                        txt("s1_dm_4", "• Streamlit Dashboard: data-science/dashboard_streamlit.py", 14, 112, 460, size=12, color="#6EE7B7"),
                    ]),
                ]),

                # Right Panel: Gen AI Sentiment & Logs
                frame("s1_panel_ai", 570, 244, 526, 452, fill="#111827", stroke="#1E293B", stroke_w=1, radius=14, children=[
                    txt("s1_ai_t", "Sentimen Pelanggan & Riwayat Gen AI (DB)", 18, 16, 460, size=15, weight=700),
                    txt("s1_ai_s", "Endpoint: GET /api/v1/ai-logs  |  Tabel: ai_interaction_logs", 18, 38, 460, size=11, color="#94A3B8"),
                    frame("s1_sent_bar", 16, 72, 494, 46, fill="#020617", stroke="#334155", stroke_w=1, radius=10, children=[
                        txt("s1_sb1", "POSITIF: 64%", 18, 14, 140, size=13, weight=700, color="#34D399"),
                        txt("s1_sb2", "NETRAL: 28%", 190, 14, 140, size=13, weight=700, color="#CBD5E1"),
                        txt("s1_sb3", "NEGATIF: 8%", 360, 14, 120, size=13, weight=700, color="#FB7185"),
                    ]),
                    frame("s1_log1", 16, 134, 494, 72, fill="#020617", stroke="#1E293B", stroke_w=1, radius=10, children=[
                        txt("s1_l1_m", "telegram_order_nlp • intent: pesan • POSITIF (0.98)", 14, 10, 460, size=11, weight=700, color="#38BDF8"),
                        txt("s1_l1_q", "\"pesan minyak sania 2 pouch buat warung bu siti\"", 14, 30, 460, size=12, color="#F8FAFC"),
                        txt("s1_l1_r", "-> Draft #TG-0001 dibuat (5.8 ms) | hybrid_rag_v2", 14, 50, 460, size=11, color="#94A3B8"),
                    ]),
                    frame("s1_log2", 16, 218, 494, 72, fill="#020617", stroke="#1E293B", stroke_w=1, radius=10, children=[
                        txt("s1_l2_m", "telegram_rag • intent: hitung_budget • NETRAL (0.91)", 14, 10, 460, size=11, weight=700, color="#38BDF8"),
                        txt("s1_l2_q", "\"budget 100rb buat isi warung enaknya beli apa?\"", 14, 30, 460, size=12, color="#F8FAFC"),
                        txt("s1_l2_r", "-> Rekomendasi kombinasi terlaris pas Rp 98.500", 14, 50, 460, size=11, color="#94A3B8"),
                    ]),
                    frame("s1_log3", 16, 302, 494, 72, fill="#020617", stroke="#EF4444", stroke_w=1, radius=10, children=[
                        txt("s1_l3_m", "telegram_rag • guardrail_security • BLOCKED", 14, 10, 460, size=11, weight=700, color="#FB7185"),
                        txt("s1_l3_q", "\"berapa harga modal buy_price atau api key llm?\"", 14, 30, 460, size=12, color="#F8FAFC"),
                        txt("s1_l3_r", "-> Ditolak sopan oleh Out-of-Context Guardrail (1.2 ms)", 14, 50, 460, size=11, color="#FCA5A5"),
                    ]),
                    button("btn_s1_llm", "Jalankan Analisis LLM (POST /api/v1/market-radar/llm-analyze)", 16, 390, 494, 44, fill="#4F46E5", size=13),
                ]),
            ],
        ),
    })

    # SCREEN 02: Kasir POS & Antrean Nota Sales (1120x720)
    commands.append({
        "command": "node.create",
        "params": frame(
            "Screen 02 — Kasir POS & Antrean Nota Sales", 1280, 140, 1120, 720, fill="#0F172A", stroke="#10B981", stroke_w=2, radius=18,
            children=[
                frame("s2_ribbon", 0, 0, 1120, 56, fill="#020617", stroke="#1E293B", stroke_w=1, radius=0, children=[
                    txt("s2_brand", "F.OS 26 HYBRID • KASIR", 20, 18, 240, size=14, weight=800, color="#10B981"),
                    button("btn_s2_to_radar", "<- 1. Radar Pasar", 260, 11, 140, 34, fill="#1E293B", stroke="#334155", size=12),
                    button("btn_s2_kasir", "2. Kasir POS", 412, 11, 120, 34, fill="#059669", size=12),
                    button("btn_s2_to_admin", "3. Admin DB ->", 544, 11, 140, 34, fill="#1E293B", stroke="#334155", size=12),
                    button("btn_s2_to_tab3", "Antrean Telegram ->", 696, 11, 150, 34, fill="#1E293B", stroke="#38BDF8", text_color="#38BDF8", size=12),
                    button("btn_s2_shift", "Shift Kasir: AKTIF", 940, 12, 160, 32, fill="#064E3B", text_color="#6EE7B7", size=11),
                ]),
                # Left: Catalog & Antrean Nota Sales
                frame("s2_left", 24, 76, 630, 620, fill="#111827", stroke="#1E293B", stroke_w=1, radius=14, children=[
                    txt("s2_l_t", "Scan Barcode / Cari Produk (Harga Tunggal per Satuan)", 18, 16, 560, size=15, weight=700),
                    frame("s2_search", 18, 48, 594, 42, fill="#020617", stroke="#334155", stroke_w=1, radius=10, children=[
                        txt("s2_s_ph", "Ketik nama barang / scan barcode 899... (F2)", 14, 12, 460, size=12, color="#64748B"),
                    ]),
                    txt("s2_q_t", "Produk Cepat Laku", 18, 106, 300, size=13, weight=700, color="#94A3B8"),
                    button("s2_q1", "Minyak Sania 2L\nRp 34.500 / POUCH", 18, 132, 188, 62, fill="#1E293B", stroke="#334155", size=12),
                    button("s2_q2", "Kopi Kapal Api\nRp 14.000 / RENCENG", 220, 132, 188, 62, fill="#1E293B", stroke="#334155", size=12),
                    button("s2_q3", "Indomie Goreng\nRp 3.200 / PCS", 422, 132, 188, 62, fill="#1E293B", stroke="#334155", size=12),

                    # Antrean Nota Sales (Synced from Tab 3 / Telegram)
                    frame("s2_queue_box", 18, 220, 594, 376, fill="#020617", stroke="#0284C7", stroke_w=1, radius=12, children=[
                        txt("s2_qb_t", "Antrean Nota Sales & Telegram ACC (GET /api/v1/sales-orders/pending)", 16, 14, 560, size=14, weight=700, color="#38BDF8"),
                        frame("s2_q_item", 16, 52, 562, 118, fill="#0F172A", stroke="#334155", stroke_w=1, radius=10, children=[
                            txt("s2_qi_1", "#TG-0001 • Warung Bu Siti (Telegram NLP) • Tunai", 14, 12, 420, size=13, weight=700),
                            txt("s2_qi_2", "Minyak Goreng Sania 2L (2 POUCH) = Rp 69.000", 14, 36, 420, size=12, color="#CBD5E1"),
                            txt("s2_qi_3", "Status: APPROVED (Siap Ditarik ke Keranjang Kasir)", 14, 58, 420, size=11, color="#34D399"),
                            button("btn_s2_tarik", "Tarik ke Kasir", 420, 74, 128, 32, fill="#0284C7", size=12),
                        ]),
                        frame("s2_q_item2", 16, 184, 562, 92, fill="#0F172A", stroke="#334155", stroke_w=1, radius=10, children=[
                            txt("s2_qi2_1", "#SLS-0014 • Pak Budi (HP Pencatat Wi-Fi LAN)", 14, 12, 420, size=13, weight=700),
                            txt("s2_qi2_2", "Beras Pandan Wangi 5kg (1 SAK) = Rp 74.000", 14, 36, 420, size=12, color="#CBD5E1"),
                            button("btn_s2_tarik2", "Tarik ke Kasir", 420, 48, 128, 32, fill="#1E293B", stroke="#334155", size=12),
                        ]),
                        txt("s2_qb_note", "Logika Tombol: klik 'Tarik ke Kasir' -> isi keranjang -> DELETE /api/v1/sales-orders/:inv -> status PULLED", 16, 336, 560, size=11, color="#64748B"),
                    ]),
                ]),

                # Right: Cart & Checkout
                frame("s2_right", 674, 76, 422, 620, fill="#111827", stroke="#1E293B", stroke_w=1, radius=14, children=[
                    txt("s2_r_t", "Keranjang Transaksi Kasir", 18, 16, 300, size=16, weight=800),
                    txt("s2_r_inv", "Faktur: INV-20261220-001  |  Pelanggan: Warung Bu Siti", 18, 42, 380, size=11, color="#94A3B8"),
                    frame("s2_cart_item", 18, 76, 386, 80, fill="#020617", stroke="#334155", stroke_w=1, radius=10, children=[
                        txt("s2_ci_1", "Minyak Goreng Sania 2L", 14, 12, 260, size=13, weight=700),
                        txt("s2_ci_2", "2 POUCH x Rp 34.500", 14, 36, 200, size=12, color="#94A3B8"),
                        txt("s2_ci_3", "Rp 69.000", 270, 26, 100, size=14, weight=800, color="#34D399", align="right"),
                    ]),
                    txt("s2_pay_t", "Metode Pembayaran", 18, 370, 200, size=12, weight=700, color="#94A3B8"),
                    button("s2_p1", "Tunai", 18, 396, 120, 38, fill="#059669", size=12),
                    button("s2_p2", "QRIS", 151, 396, 120, 38, fill="#1E293B", stroke="#334155", size=12),
                    button("s2_p3", "Transfer", 284, 396, 120, 38, fill="#1E293B", stroke="#334155", size=12),
                    frame("s2_tot_box", 18, 452, 386, 76, fill="#020617", stroke="#10B981", stroke_w=1, radius=10, children=[
                        txt("s2_tb_l", "TOTAL TAGIHAN", 14, 14, 160, size=12, weight=700, color="#94A3B8"),
                        txt("s2_tb_v", "Rp 69.000", 180, 18, 190, size=24, weight=800, color="#34D399", align="right"),
                    ]),
                    button("btn_s2_bayar", "Bayar & Cetak Struk (POST /api/v1/transactions)", 18, 546, 386, 52, fill="#059669", size=13),
                ]),
            ],
        ),
    })

    # SCREEN 03: Admin Mode Offline/Online & Backup (1120x720)
    commands.append({
        "command": "node.create",
        "params": frame(
            "Screen 03 — Admin: Mode Offline/Online & Backup", 2500, 140, 1120, 720, fill="#0F172A", stroke="#A855F7", stroke_w=2, radius=18,
            children=[
                frame("s3_ribbon", 0, 0, 1120, 56, fill="#020617", stroke="#1E293B", stroke_w=1, radius=0, children=[
                    txt("s3_brand", "F.OS 26 HYBRID • ADMIN DB", 20, 18, 250, size=14, weight=800, color="#C084FC"),
                    button("btn_s3_to_radar", "<- 1. Radar Pasar", 270, 11, 140, 34, fill="#1E293B", stroke="#334155", size=12),
                    button("btn_s3_to_kasir", "<- 2. Kasir POS", 422, 11, 130, 34, fill="#1E293B", stroke="#334155", size=12),
                    button("btn_s3_admin", "3. Admin DB", 564, 11, 120, 34, fill="#7E22CE", size=12),
                ]),
                txt("s3_h1", "Pengelola Mode Database Dual-Engine & Backup/Restore", 24, 78, 700, size=20, weight=800),
                txt("s3_sub", "Zero Data Loss: SQLite Lokal (Mode Offline LAN) <-> PostgreSQL Supabase (Mode Online Cloud + Bot Telegram)", 24, 104, 820, size=12, color="#94A3B8"),

                frame("s3_mode_card", 24, 148, 526, 540, fill="#111827", stroke="#A855F7", stroke_w=1, radius=14, children=[
                    txt("s3_mc_t", "1. Switch Mode Database (POST /api/v1/mode)", 20, 20, 480, size=16, weight=700),
                    frame("s3_off_box", 20, 64, 486, 130, fill="#020617", stroke="#334155", stroke_w=1, radius=12, children=[
                        txt("s3_ob_t", "MODE OFFLINE (SQLite3 Lokal)", 16, 16, 360, size=14, weight=800, color="#FBBF24"),
                        txt("s3_ob_d", "• Jalan tanpa internet di Kasir + Wi-Fi LAN HP Pencatat\n• Tab Radar Pasar & Bot Telegram otomatis disembunyikan", 16, 44, 450, size=12, color="#CBD5E1"),
                        button("s3_ob_b", "Pilih Offline", 356, 82, 114, 34, fill="#1E293B", stroke="#FBBF24", text_color="#FDE68A", size=12),
                    ]),
                    frame("s3_on_box", 20, 212, 486, 160, fill="#020617", stroke="#10B981", stroke_w=2, radius=12, children=[
                        txt("s3_on_t", "MODE ONLINE AKTIF (PostgreSQL Supabase)", 16, 16, 420, size=14, weight=800, color="#34D399"),
                        txt("s3_on_d", "• Mengaktifkan Tab Radar Pasar (DS + LLM) & Tab 3 Telegram NLP\n• Bot @tokorina2_order_bot otomatis polling & simpan ke DB\n• Tersinkron ke Dashboard Streamlit & Vercel/Render", 16, 44, 450, size=12, color="#CBD5E1"),
                        button("btn_s3_test_on", "Aktif & Terhubung", 326, 112, 144, 34, fill="#059669", size=12),
                    ]),
                    button("btn_s3_go_radar", "Buka Radar Pasar & DS/AI ->", 20, 468, 486, 48, fill="#0284C7", size=13),
                ]),

                frame("s3_bak_card", 570, 148, 526, 540, fill="#111827", stroke="#1E293B", stroke_w=1, radius=14, children=[
                    txt("s3_bc_t", "2. Backup & Restore Database (Dual Mode)", 20, 20, 480, size=16, weight=700),
                    txt("s3_bc_d", "Offline -> Ekspor file .sqlite ke backups/\nOnline -> Ekspor JSON Snapshot 48 item + transaksi ke backups/online/", 20, 48, 480, size=12, color="#94A3B8"),
                    button("btn_s3_exp", "Ekspor / Backup Sekarang (GET /api/v1/database/export)", 20, 108, 486, 46, fill="#0284C7", size=13),
                    button("btn_s3_res", "Pulihkan / Restore Backup (POST /api/v1/database/restore)", 20, 168, 486, 46, fill="#1E293B", stroke="#38BDF8", size=13),
                    frame("s3_bak_list", 20, 236, 486, 276, fill="#020617", stroke="#334155", stroke_w=1, radius=12, children=[
                        txt("s3_bl_t", "Riwayat Snapshot Tersimpan", 16, 14, 300, size=13, weight=700, color="#38BDF8"),
                        txt("s3_bl_1", "1. online_snapshot_2026-12-19.json (48 items, valid)", 16, 48, 450, size=12, color="#CBD5E1"),
                        txt("s3_bl_2", "2. backup_sabtu.sqlite (220 KB, rolling 7 hari)", 16, 78, 450, size=12, color="#CBD5E1"),
                        txt("s3_bl_3", "3. pos_toko_auto_weekly.sqlite (Arsip mingguan)", 16, 108, 450, size=12, color="#CBD5E1"),
                    ]),
                ]),
            ],
        ),
    })

    # SCREEN 04: Mobile HP Pencatat Tab 2 (390x740)
    commands.append({
        "command": "node.create",
        "params": frame(
            "Screen 04 — HP Pencatat: Tab 2 Input Penjualan", 60, 980, 390, 740, fill="#0F172A", stroke="#10B981", stroke_w=2, radius=24,
            children=[
                frame("s4_hdr", 0, 0, 390, 68, fill="#020617", stroke="#1E293B", stroke_w=1, radius=0, children=[
                    txt("s4_h_t", "HP Pencatat / Salesman", 18, 14, 240, size=15, weight=800),
                    txt("s4_h_s", "Mode Online • Terhubung ke Server", 18, 36, 260, size=11, color="#34D399"),
                ]),
                button("s4_t1", "1. Master", 14, 82, 114, 36, fill="#1E293B", stroke="#334155", size=11),
                button("s4_t2", "2. Input Jual", 138, 82, 114, 36, fill="#0284C7", size=11),
                button("btn_s4_to_tab3", "3. Telegram ->", 262, 82, 114, 36, fill="#1E293B", stroke="#38BDF8", text_color="#38BDF8", size=11),

                frame("s4_card", 16, 134, 358, 480, fill="#111827", stroke="#1E293B", stroke_w=1, radius=14, children=[
                    txt("s4_c_f", "NO. FAKTUR: ORD-DRAFT  |  Mode Revisi Siap", 16, 14, 320, size=12, weight=700, color="#38BDF8"),
                    frame("s4_cust", 16, 44, 326, 46, fill="#020617", stroke="#334155", stroke_w=1, radius=10, children=[
                        txt("s4_cu_t", "Pelanggan: Warung Bu Siti (Telegram)", 12, 14, 300, size=12, weight=600),
                    ]),
                    txt("s4_c_i", "Item Nota (1 Harga Jual per Satuan)", 16, 108, 300, size=12, weight=700, color="#94A3B8"),
                    frame("s4_it1", 16, 134, 326, 74, fill="#020617", stroke="#334155", stroke_w=1, radius=10, children=[
                        txt("s4_i1_n", "Minyak Goreng Sania 2L", 12, 12, 240, size=13, weight=700),
                        txt("s4_i1_p", "2 POUCH x Rp 34.500 = Rp 69.000", 12, 38, 280, size=12, color="#34D399"),
                    ]),
                    frame("s4_pay", 16, 224, 326, 52, fill="#020617", stroke="#334155", stroke_w=1, radius=10, children=[
                        txt("s4_pa_t", "Metode Bayar: Tunai / QRIS / Transfer", 12, 16, 300, size=12, color="#CBD5E1"),
                    ]),
                    txt("s4_tot", "Total Tagihan: Rp 69.000", 16, 420, 326, size=18, weight=800, color="#34D399"),
                ]),
                button("btn_s4_kirim_kasir", "Kirim Nota ke Kasir ->", 16, 636, 358, 52, fill="#059669", size=14),
            ],
        ),
    })

    # SCREEN 05: Mobile HP Pencatat Tab 3 Antrean Telegram (390x740)
    commands.append({
        "command": "node.create",
        "params": frame(
            "Screen 05 — HP Pencatat: Tab 3 Antrean Telegram", 560, 980, 390, 740, fill="#0F172A", stroke="#38BDF8", stroke_w=2, radius=24,
            children=[
                frame("s5_hdr", 0, 0, 390, 68, fill="#020617", stroke="#1E293B", stroke_w=1, radius=0, children=[
                    txt("s5_h_t", "Antrean Bot Telegram (NLP)", 18, 14, 240, size=15, weight=800),
                    txt("s5_h_s", "@tokorina2_order_bot LIVE • Auto-Refresh 5s", 18, 36, 300, size=11, color="#38BDF8"),
                ]),
                button("s5_t1", "1. Master", 14, 82, 114, 36, fill="#1E293B", stroke="#334155", size=11),
                button("btn_s5_to_tab2", "<- 2. Input Jual", 138, 82, 114, 36, fill="#1E293B", stroke="#334155", size=11),
                button("s5_t3", "3. Telegram", 262, 82, 114, 36, fill="#0284C7", size=11),

                frame("s5_draft", 16, 134, 358, 310, fill="#111827", stroke="#38BDF8", stroke_w=1, radius=14, children=[
                    txt("s5_d_id", "Draft #TG-0001 • PENDING", 16, 14, 260, size=13, weight=800, color="#FBBF24"),
                    txt("s5_d_cu", "Warung Bu Siti (@busiti_warung)", 16, 38, 320, size=14, weight=700),
                    txt("s5_d_raw", "\"pesan mnyak sania 2 puch bayar tunai\"", 16, 62, 326, size=11, color="#94A3B8"),
                    frame("s5_d_box", 16, 92, 326, 76, fill="#020617", stroke="#334155", stroke_w=1, radius=10, children=[
                        txt("s5_db_1", "• Minyak Goreng Sania 2L (2 POUCH)", 12, 12, 300, size=12, weight=700),
                        txt("s5_db_2", "Estimasi: Rp 69.000 • Sentimen: POSITIF", 12, 38, 300, size=12, color="#34D399"),
                    ]),
                    button("btn_s5_acc", "ACC ke Kasir ->", 16, 186, 158, 44, fill="#059669", size=12),
                    button("btn_s5_revisi", "Revisi di Tab 2", 184, 186, 158, 44, fill="#0284C7", size=12),
                    button("btn_s5_bot", "Lihat Chat Bot Telegram ->", 16, 244, 326, 40, fill="#1E293B", stroke="#38BDF8", text_color="#38BDF8", size=12),
                ]),
                frame("s5_note", 16, 464, 358, 120, fill="#020617", stroke="#334155", stroke_w=1, radius=12, children=[
                    txt("s5_n_t", "Alur Logika Tombol:", 14, 12, 320, size=12, weight=700, color="#38BDF8"),
                    txt("s5_n_b", "• ACC ke Kasir: POST .../approve -> masuk Antrean Kasir\n• Revisi di Tab 2: muatDraftTelegramKeTab2(draft)\n• Tolak: POST .../reject -> arsipkan draft", 14, 36, 330, size=11, color="#CBD5E1"),
                ]),
            ],
        ),
    })

    # SCREEN 06: Live Bot Telegram (@tokorina2_order_bot) (390x740)
    commands.append({
        "command": "node.create",
        "params": frame(
            "Screen 06 — Bot Telegram (@tokorina2_order_bot)", 1060, 980, 390, 740, fill="#0B141E", stroke="#38BDF8", stroke_w=2, radius=24,
            children=[
                frame("s6_hdr", 0, 0, 390, 68, fill="#17212B", stroke="#242F3D", stroke_w=1, radius=0, children=[
                    txt("s6_h_t", "Toko Rina 2 Order Bot", 18, 14, 260, size=15, weight=800),
                    txt("s6_h_s", "bot • RAG + Local ML + Sentiment", 18, 36, 280, size=11, color="#38BDF8"),
                ]),
                frame("s6_b1", 120, 92, 250, 48, fill="#2B5278", radius=12, children=[
                    txt("s6_b1_t", "yang recommended apa yah?", 12, 14, 226, size=12),
                ]),
                frame("s6_b2", 16, 154, 290, 108, fill="#182533", radius=12, children=[
                    txt("s6_b2_t", "Produk Terlaris Toko Rina 2:\n1. Minyak Goreng Sania 2L — Rp 34.500\n2. Beras Pandan Wangi 5kg — Rp 74.000\n3. Kopi Kapal Api — Rp 14.000/rcg", 12, 12, 266, size=11, color="#E2E8F0"),
                ]),
                frame("s6_b3", 90, 278, 280, 56, fill="#2B5278", radius=12, children=[
                    txt("s6_b3_t", "pesan mnyak sania 2 puch buat Warung Bu Siti bayar tunai", 12, 10, 256, size=12),
                ]),
                frame("s6_b4", 16, 350, 300, 118, fill="#182533", stroke="#10B981", stroke_w=1, radius=12, children=[
                    txt("s6_b4_t", "Draft Pesanan #TG-0001 Tersimpan!\n• Minyak Sania 2L: 2 POUCH (Rp 69.000)\n• Pelanggan: Warung Bu Siti (Tunai)\n• Status: Menunggu ACC Pencatat", 12, 12, 276, size=11, color="#6EE7B7"),
                ]),
                button("btn_s6_to_tab3", "Lihat Draft di Tab 3 Pencatat ->", 16, 636, 358, 52, fill="#0284C7", size=13),
            ],
        ),
    })

    # FLOW LEGEND CARD
    commands.append({
        "command": "node.create",
        "params": frame(
            "Flow Map — Arsitektur & Logika Tombol Hybrid POS", 1560, 980, 1080, 440, fill="#0F172A", stroke="#38BDF8", stroke_w=2, radius=18,
            children=[
                txt("fm_t", "Peta Alur Data & Logika Tombol End-to-End (Side Quest Capstone A26-CS212)", 28, 22, 980, size=18, weight=800, color="#38BDF8"),
                txt("fm_1", "1. Pelanggan Chat Telegram (@tokorina2_order_bot) -> 5-Layer Guardrail -> Sentiment Model + Hybrid RAG -> Buat Draft #TG-0001.", 28, 66, 1020, size=13, color="#E2E8F0"),
                txt("fm_2", "2. HP Pencatat (Tab 3 Antrean Telegram, auto-refresh 5s): klik 'ACC ke Kasir' -> Status APPROVED -> Muncul di Kasir POS.", 28, 98, 1020, size=13, color="#E2E8F0"),
                txt("fm_3", "3. HP Pencatat (Tombol 'Revisi di Tab 2'): memuat draft ke formulir Tab 2 (1 harga per UOM) -> edit item/qty -> 'Kirim Nota ke Kasir'.", 28, 130, 1020, size=13, color="#E2E8F0"),
                txt("fm_4", "4. Tablet Kasir POS: klik 'Tarik ke Kasir' -> masuk keranjang -> pilih Tunai/QRIS/Transfer -> klik 'Bayar & Cetak Struk'.", 28, 162, 1020, size=13, color="#E2E8F0"),
                txt("fm_5", "5. Admin Panel (Mode Online): Tab 1 Radar Pasar membaca histori transaksi -> Prediksi Restock 7 Hari (DS) + Sentimen & Log AI.", 28, 194, 1020, size=13, color="#E2E8F0"),
                txt("fm_6", "6. Admin DB: Mode Offline (SQLite3 + Wi-Fi Direct LAN) <-> Mode Online (PostgreSQL Supabase + Backup JSON Snapshot).", 28, 226, 1020, size=13, color="#E2E8F0"),
                button("btn_fm_s1", "Layar 01: Radar DS/AI", 28, 290, 190, 44, fill="#0284C7", size=12),
                button("btn_fm_s2", "Layar 02: Kasir POS", 232, 290, 190, 44, fill="#059669", size=12),
                button("btn_fm_s3", "Layar 03: Admin DB", 436, 290, 190, 44, fill="#7E22CE", size=12),
                button("btn_fm_s5", "Layar 05: Tab 3 NLP", 640, 290, 190, 44, fill="#1E293B", stroke="#38BDF8", size=12),
                button("btn_fm_s6", "Layar 06: Bot Telegram", 844, 290, 200, 44, fill="#1E293B", stroke="#10B981", size=12),
            ],
        ),
    })

    return commands


def index_ids(node_obj, id_map):
    if isinstance(node_obj, dict):
        if "id" in node_obj and "name" in node_obj:
            id_map[node_obj["name"]] = node_obj["id"]
        for ch in node_obj.get("children", []):
            index_ids(ch, id_map)


def main():
    os.makedirs(BASE_DIR, exist_ok=True)
    pass1_cmds = build_nodes()
    with open(PASS1_JSON, "w", encoding="utf-8") as f:
        json.dump(pass1_cmds, f, indent=2)

    res1 = subprocess.run(
        [FIGCRAFT_CLI, "run", PASS1_JSON, "--out", OUT_FIGCRAFT, "--automation-write-root", BASE_DIR],
        capture_output=True, text=True, check=True,
    )

    id_map = {}
    for idx, line in enumerate(res1.stdout.splitlines()):
        line = line.strip()
        if not line:
            continue
        parsed = json.loads(line)
        root_ret = parsed.get("result", parsed) if isinstance(parsed, dict) else parsed
        # Match by command order
        cmd_node = pass1_cmds[idx]["params"]
        def map_tree(spec, ret):
            if isinstance(ret, dict) and "id" in ret and "name" in spec:
                id_map[spec["name"]] = ret["id"]
            for s_ch, r_ch in zip(spec.get("children", []), ret.get("children", []) if isinstance(ret, dict) else []):
                map_tree(s_ch, r_ch)
        map_tree(cmd_node, root_ret)

    links = [
        ("btn_s1_to_kasir", "Screen 02 — Kasir POS & Antrean Nota Sales"),
        ("btn_s1_to_admin", "Screen 03 — Admin: Mode Offline/Online & Backup"),
        ("btn_s1_to_hp", "Screen 04 — HP Pencatat: Tab 2 Input Penjualan"),
        ("btn_s2_to_radar", "Screen 01 — Radar Pasar & DS/AI (Mode Online)"),
        ("btn_s2_to_admin", "Screen 03 — Admin: Mode Offline/Online & Backup"),
        ("btn_s2_to_tab3", "Screen 05 — HP Pencatat: Tab 3 Antrean Telegram"),
        ("btn_s3_to_radar", "Screen 01 — Radar Pasar & DS/AI (Mode Online)"),
        ("btn_s3_to_kasir", "Screen 02 — Kasir POS & Antrean Nota Sales"),
        ("btn_s3_go_radar", "Screen 01 — Radar Pasar & DS/AI (Mode Online)"),
        ("btn_s4_to_tab3", "Screen 05 — HP Pencatat: Tab 3 Antrean Telegram"),
        ("btn_s4_kirim_kasir", "Screen 02 — Kasir POS & Antrean Nota Sales"),
        ("btn_s5_to_tab2", "Screen 04 — HP Pencatat: Tab 2 Input Penjualan"),
        ("btn_s5_acc", "Screen 02 — Kasir POS & Antrean Nota Sales"),
        ("btn_s5_revisi", "Screen 04 — HP Pencatat: Tab 2 Input Penjualan"),
        ("btn_s5_bot", "Screen 06 — Bot Telegram (@tokorina2_order_bot)"),
        ("btn_s6_to_tab3", "Screen 05 — HP Pencatat: Tab 3 Antrean Telegram"),
        ("btn_fm_s1", "Screen 01 — Radar Pasar & DS/AI (Mode Online)"),
        ("btn_fm_s2", "Screen 02 — Kasir POS & Antrean Nota Sales"),
        ("btn_fm_s3", "Screen 03 — Admin: Mode Offline/Online & Backup"),
        ("btn_fm_s5", "Screen 05 — HP Pencatat: Tab 3 Antrean Telegram"),
        ("btn_fm_s6", "Screen 06 — Bot Telegram (@tokorina2_order_bot)"),
    ]

    pass2_cmds = []
    for btn_name, dest_name in links:
        if btn_name in id_map and dest_name in id_map:
            pass2_cmds.append({
                "command": "proto.interaction.add",
                "params": {
                    "id": id_map[btn_name],
                    "dest": id_map[dest_name],
                    "transition": {"type": "dissolve"},
                    "durationMs": 220,
                },
            })

    with open(PASS2_JSON, "w", encoding="utf-8") as f:
        json.dump(pass2_cmds, f, indent=2)

    subprocess.run(
        [
            FIGCRAFT_CLI, "run", PASS2_JSON,
            "--in", OUT_FIGCRAFT, "--out", OUT_FIGCRAFT, "--in-place",
            "--automation-read-root", BASE_DIR,
            "--automation-write-root", BASE_DIR,
        ],
        capture_output=True, text=True, check=True,
    )

    subprocess.run(
        [
            FIGCRAFT_CLI, "render", OUT_FIGCRAFT,
            "--out", OUT_PNG, "--scale", "0.5", "--no-system-fonts",
        ],
        capture_output=True, text=True, check=True,
    )

    info_res = subprocess.run(
        [FIGCRAFT_CLI, "info", OUT_FIGCRAFT],
        capture_output=True, text=True, check=True,
    )
    print(f"Created: {OUT_FIGCRAFT} ({os.path.getsize(OUT_FIGCRAFT)} bytes)")
    print(f"Preview: {OUT_PNG} ({os.path.getsize(OUT_PNG)} bytes)")
    print(f"Wired interactions: {len(pass2_cmds)}")
    print(info_res.stdout)

    for tmp in (PASS1_JSON, PASS2_JSON):
        if os.path.exists(tmp):
            os.remove(tmp)


if __name__ == "__main__":
    main()
