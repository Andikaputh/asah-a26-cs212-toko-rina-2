"""
dashboard_streamlit.py [PERAN: DATA SCIENCE]
Dasbor Interaktif Bisnis UMKM Toko Rina 2 (Streamlit):
- Mendukung 2 sumber data: Live API Backend (`/api/v1/analytics/ai-overview`) atau Upload CSV.
- Menampilkan KPI bisnis, filter kategori & urgensi stok, grafik Prediksi Restock 7 Hari,
  distribusi Sentimen Pelanggan, serta riwayat interaksi AI.
"""

import os
import pandas as pd
import requests
import streamlit as st

st.set_page_config(page_title="RinaFlow DS/AI Business Dashboard", page_icon="📊", layout="wide")
st.title("📊 RinaFlow POS — Dasbor Bisnis, Forecasting & Sentimen AI (A26-CS212)")

with st.sidebar:
    st.header("Sumber Data")
    source_mode = st.radio(
        "Pilih sumber data:",
        ["Live API Backend", "Upload CSV Manual"],
        index=0,
    )
    api_base = st.text_input(
        "URL Backend POS",
        value=os.getenv("RINAFLOW_API_URL", "http://localhost:5002"),
    ).rstrip("/")
    uploaded_csv = st.file_uploader("Upload CSV Penjualan / Prediksi", type=["csv"])

if source_mode == "Upload CSV Manual" and uploaded_csv is not None:
    df_csv = pd.read_csv(uploaded_csv)
    st.success(f"Berhasil memuat {len(df_csv)} baris dari file `{uploaded_csv.name}`.")
    st.dataframe(df_csv, use_container_width=True)
    num_cols = df_csv.select_dtypes(include="number").columns.tolist()
    if num_cols:
        target_col = st.selectbox("Pilih kolom numerik untuk grafik:", num_cols)
        st.bar_chart(df_csv[target_col].head(25))
else:
    try:
        resp = requests.get(f"{api_base}/api/v1/analytics/ai-overview", timeout=8)
        resp.raise_for_status()
        payload = resp.json()
    except Exception as exc:
        st.warning(f"Tidak dapat terhubung ke `{api_base}` ({exc}). Jalankan backend atau pilih mode Upload CSV.")
        st.stop()

    restock_summary = payload.get("restock_summary", {})
    ai_stats = payload.get("ai_stats", {})
    forecasts = pd.DataFrame(payload.get("restock_forecasts", []))
    logs = pd.DataFrame(payload.get("recent_ai_logs", []))

    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Total SKU Dipantau", restock_summary.get("total_items", 0))
    c2.metric("Stok Kritis", restock_summary.get("kritis_count", 0))
    c3.metric("Perlu Restock", restock_summary.get("perlu_restock_count", 0))
    c4.metric("Total Interaksi AI", ai_stats.get("total_logged", 0))

    st.subheader("📦 Prediksi Kebutuhan Restock 7 Hari (Exponential Smoothing)")
    if not forecasts.empty:
        col_f1, col_f2 = st.columns(2)
        cats = ["SEMUA"] + sorted(forecasts["category"].dropna().unique().tolist())
        sel_cat = col_f1.selectbox("Filter Kategori", cats)
        urgencies = ["SEMUA", "KRITIS", "PERLU_RESTOCK", "AMAN"]
        sel_urg = col_f2.selectbox("Filter Urgensi", urgencies)

        filtered = forecasts.copy()
        if sel_cat != "SEMUA":
            filtered = filtered[filtered["category"] == sel_cat]
        if sel_urg != "SEMUA":
            filtered = filtered[filtered["urgency"] == sel_urg]

        st.bar_chart(filtered.set_index("name")[["current_stock", "forecast_7d_qty"]])
        st.dataframe(filtered, use_container_width=True)
    else:
        st.info("Belum ada data prediksi restock.")

    st.subheader("💬 Distribusi Sentimen Pelanggan & Riwayat Gen AI")
    sent_dist = ai_stats.get("sentiment_distribution", {})
    if sent_dist:
        st.bar_chart(pd.Series(sent_dist, name="Jumlah Chat"))
    if not logs.empty:
        st.dataframe(logs, use_container_width=True)
    else:
        st.info("Belum ada riwayat interaksi AI yang tercatat.")
