#!/usr/bin/env python3
"""
train_restock_forecast.py [PERAN: DATA SCIENCE]
Evaluasi model Time-Series Forecasting permintaan 7 hari ke depan untuk produk utama Toko Rina 2.
Menggunakan dataset sintetis 60 hari berlabel eksplisit (Hari 1-46 train, Hari 47-60 test — bebas data leakage)
dan membandingkan 3 model: Moving Average (MA-7), Simple Exponential Smoothing (SES), dan Linear Trend.
"""

import csv
import datetime
import json
import math
import os
import random

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_PATH = os.path.join(BASE_DIR, "data", "tokorina_daily_sales_60d.csv")
REPORT_PATH = os.path.join(BASE_DIR, "reports", "restock_forecast_report.json")


def generate_synthetic_sales_60d(seed: int = 42):
    rng = random.Random(seed)
    skus = [
        ("Minyak Goreng Sania 2L", "Sembako", 18, 0.08),
        ("Beras Pandan Wangi 5kg", "Sembako", 12, 0.05),
        ("Gula Pasir Gulaku 1kg", "Sembako", 22, 0.06),
        ("Kopi Kapal Api Special Mix", "Minuman", 35, 0.12),
        ("Indomie Goreng Spesial", "Makanan Instan", 48, 0.15),
        ("Telur Ayam Negeri 1kg", "Bahan Segar", 26, 0.09),
        ("Sabun Lifebuoy Merah", "Kebutuhan Mandi", 14, 0.04),
        ("Teh Pucuk Harum 350ml", "Minuman", 30, 0.10),
    ]
    start_date = datetime.date(2026, 10, 20)
    rows = []
    for sku_name, category, base_qty, trend_slope in skus:
        for day_idx in range(60):
            cur_date = start_date + datetime.timedelta(days=day_idx)
            is_weekend = 1.25 if cur_date.weekday() >= 5 else 1.0
            is_payday = 1.20 if cur_date.day in (1, 2, 3, 25, 26, 27) else 1.0
            noise = rng.gauss(0, max(1.2, base_qty * 0.12))
            qty = max(1, round((base_qty + trend_slope * day_idx) * is_weekend * is_payday + noise))
            rows.append({
                "date": cur_date.isoformat(),
                "day_index": day_idx + 1,
                "item_name": sku_name,
                "category": category,
                "qty_sold": qty,
                "is_weekend": 1 if cur_date.weekday() >= 5 else 0,
                "data_origin": "synthetic_tokorina_pos_60d",
            })
    return rows


def ma7_forecast(history, horizon):
    preds = []
    buf = list(history)
    for _ in range(horizon):
        window = buf[-7:] if len(buf) >= 7 else buf
        val = sum(window) / len(window)
        preds.append(val)
        buf.append(val)
    return preds


def ses_forecast(history, horizon, alpha: float = 0.35):
    level = history[0]
    for y in history[1:]:
        level = alpha * y + (1.0 - alpha) * level
    return [level] * horizon


def linear_trend_forecast(history, horizon):
    n = len(history)
    xs = list(range(n))
    mean_x = sum(xs) / n
    mean_y = sum(history) / n
    num = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, history))
    den = sum((x - mean_x) ** 2 for x in xs) or 1.0
    slope = num / den
    intercept = mean_y - slope * mean_x
    return [max(1.0, intercept + slope * (n + h)) for h in range(horizon)]


def eval_errors(y_true, y_pred):
    n = len(y_true)
    mae = sum(abs(a - b) for a, b in zip(y_true, y_pred)) / n
    rmse = math.sqrt(sum((a - b) ** 2 for a, b in zip(y_true, y_pred)) / n)
    mape = sum(abs(a - b) / max(1.0, a) for a, b in zip(y_true, y_pred)) / n * 100.0
    return mae, rmse, mape


def main():
    os.makedirs(os.path.dirname(DATASET_PATH), exist_ok=True)
    os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)

    rows = generate_synthetic_sales_60d(seed=42)
    with open(DATASET_PATH, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=["date", "day_index", "item_name", "category", "qty_sold", "is_weekend", "data_origin"],
        )
        writer.writeheader()
        writer.writerows(rows)

    by_sku = {}
    for r in rows:
        by_sku.setdefault(r["item_name"], []).append(r["qty_sold"])

    models = {
        "moving_average_7d": {"mae": [], "rmse": [], "mape": []},
        "simple_exponential_smoothing": {"mae": [], "rmse": [], "mape": []},
        "linear_trend_regression": {"mae": [], "rmse": [], "mape": []},
    }
    sku_forecasts = []

    for sku_name, series in by_sku.items():
        train, test = series[:46], series[46:]
        horizon = len(test)
        p_ma = ma7_forecast(train, horizon)
        p_ses = ses_forecast(train, horizon, alpha=0.35)
        p_lin = linear_trend_forecast(train, horizon)

        for key, pred in [
            ("moving_average_7d", p_ma),
            ("simple_exponential_smoothing", p_ses),
            ("linear_trend_regression", p_lin),
        ]:
            mae, rmse, mape = eval_errors(test, pred)
            models[key]["mae"].append(mae)
            models[key]["rmse"].append(rmse)
            models[key]["mape"].append(mape)

        next_7d_ses = sum(ses_forecast(series, 7, alpha=0.35))
        sku_forecasts.append({
            "item_name": sku_name,
            "avg_daily_last_14d": round(sum(series[-14:]) / 14.0, 2),
            "forecast_7d_qty": round(next_7d_ses),
        })

    summary = {}
    for key, vals in models.items():
        summary[key] = {
            "avg_mae": round(sum(vals["mae"]) / len(vals["mae"]), 3),
            "avg_rmse": round(sum(vals["rmse"]) / len(vals["rmse"]), 3),
            "avg_mape_pct": round(sum(vals["mape"]) / len(vals["mape"]), 2),
        }

    best_model = min(summary.keys(), key=lambda k: summary[k]["avg_rmse"])
    report = {
        "dataset": {
            "path": "data-science/data/tokorina_daily_sales_60d.csv",
            "total_rows": len(rows),
            "skus": len(by_sku),
            "split": "chronological (Days 1-46 train, Days 47-60 test, zero data leakage)",
            "data_origin": "synthetic_tokorina_pos_60d",
        },
        "model_comparison": summary,
        "selected_model": best_model,
        "sample_7d_forecasts": sku_forecasts,
    }

    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)

    print("=== 7-Day Restock Forecasting Evaluation ===")
    for name, m in summary.items():
        print(f"{name:30s} -> MAE: {m['avg_mae']:.3f} | RMSE: {m['avg_rmse']:.3f} | MAPE: {m['avg_mape_pct']:.2f}%")
    print(f"Selected Best Model: {best_model}")


if __name__ == "__main__":
    main()
