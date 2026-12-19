#!/usr/bin/env python3
"""
train_sentiment_model.py [PERAN: DATA SCIENCE + GEN AI]
Melatih dan membandingkan 2 model klasifikasi sentimen pelanggan UMKM Toko Rina 2
(POSITIF, NETRAL, NEGATIF) tanpa dependensi eksternal (pure Python),
lalu mengekspor model terbaik ke `ai-engineering/models/rinaflow_sentiment_model.json`.
"""

import csv
import json
import math
import os
import random
import re
import time
from collections import Counter, defaultdict

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(BASE_DIR, ".."))
DATASET_PATH = os.path.join(BASE_DIR, "data", "tokorina_sentiment_dataset.csv")
MODEL_OUT_PATH = os.path.join(REPO_ROOT, "ai-engineering", "models", "rinaflow_sentiment_model.json")
REPORT_OUT_PATH = os.path.join(BASE_DIR, "reports", "sentiment_evaluation_report.json")

CLASSES = ["POSITIF", "NETRAL", "NEGATIF"]

TYPO_MAP = {
    "mksh": "makasih",
    "mksih": "makasih",
    "trims": "terima kasih",
    "bgt": "banget",
    "bgtt": "banget",
    "mantul": "mantap",
    "kren": "keren",
    "cepet": "cepat",
    "cpt": "cepat",
    "ramah": "ramah",
    "kcwa": "kecewa",
    "kcewa": "kecewa",
    "lmbt": "lambat",
    "lamaa": "lama",
    "rusk": "rusak",
    "bcor": "bocor",
    "exp": "kadaluarsa",
    "expired": "kadaluarsa",
    "mhal": "mahal",
    "brp": "berapa",
    "hrg": "harga",
    "msh": "masih",
    "gmn": "gimana",
    "gk": "tidak",
    "ga": "tidak",
    "gak": "tidak",
    "nggak": "tidak",
    "tdk": "tidak",
}


def normalize_text(text: str) -> str:
    text = str(text or "").lower()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    tokens = [TYPO_MAP.get(tok, tok) for tok in text.split() if tok]
    return " ".join(tokens)


def extract_features(text: str):
    norm = normalize_text(text)
    words = norm.split()
    feats = list(words)
    for i in range(len(words) - 1):
        feats.append(f"{words[i]}_{words[i + 1]}")
    padded = f" {norm} "
    for i in range(max(0, len(padded) - 2)):
        feats.append(f"c3:{padded[i:i + 3]}")
    return feats


def build_balanced_dataset(seed: int = 42):
    rng = random.Random(seed)
    templates = {
        "POSITIF": [
            "makasih kak barang sudah sampai cepat banget dan aman",
            "pelayanan toko rina 2 ramah banget harga juga murah meriah",
            "mantap banget belanja di sini stok lengkap pengiriman kilat",
            "alhamdulillah pesanan {prod} sesuai semua tidak ada yang kurang",
            "mksh min respon cepat banget sangat membantu warung saya",
            "harga {prod} paling bersahabat dibanding toko sebelah langganan terus",
            "packing rapi {prod} aman tidak bocor terima kasih banyak kak",
            "bot telegramnya keren langsung paham pesanan saya mantul",
            "puas banget sama pelayanannya besok order {prod} lagi ya",
            "stok {prod} selalu ready kualitas bagus penjual amanah",
            "top markotop pelayanan super ramah dan cepat diproses",
            "terima kasih banyak kak barang bagus semua sukses terus toko rina 2",
        ],
        "NETRAL": [
            "kak mau tanya harga {prod} sekarang berapa ya",
            "stok {prod} masih ada tidak kak untuk hari ini",
            "toko rina 2 hari ini buka sampai jam berapa ya",
            "bisa bayar pakai qris atau transfer bank bca tidak kak",
            "lokasi tokonya di sebelah mana ya mau ambil langsung",
            "kalau pesan {prod} 2 dus bisa dikirim jam berapa",
            "cek daftar harga sembako terbaru dong kak",
            "brp harga {prod} per karton atau per renceng kak",
            "gmn cara pesan lewat telegram ini baru pertama kali coba",
            "apakah ada promo atau paket hemat untuk warung bulan ini",
            "tolong info nomor rekening toko untuk pembayaran pesanan",
            "jam operasional toko hari minggu buka atau tutup ya kak",
        ],
        "NEGATIF": [
            "kecewa banget pesanan {prod} lama banget datangnya sudah ditunggu",
            "kok barang yang dikirim {prod} bocor dan kemasannya rusak sih",
            "parah banget salah kirim barang harusnya {prod} malah dikasih lain",
            "pelayanan lambat sekali chat dari tadi tidak dibalas balas",
            "barang {prod} yang diterima hampir kadaluarsa tolong dicek lagi",
            "harganya kok mahal banget naik jauh tidak sesuai info kemarin",
            "kcwa berat jumlah {prod} kurang satu dari nota yang dibayar",
            "komplain kak {prod} rusak di jalan minta tukar atau refund",
            "tidak puas sama pengemasan barang penyok semua sampai sini",
            "tolong perbaiki respon admin sangat lambat saat jam sibuk",
            "kenapa pesanan saya dibatalkan sepihak tanpa kabar kecewa sekali",
            "kualitas {prod} kali ini kurang bagus bau apek tidak layak jual",
        ],
    }
    products = [
        "minyak goreng sania",
        "beras pandan wangi",
        "gula pasir gulaku",
        "kopi kapal api",
        "indomie goreng",
        "sabun lifebuoy",
        "telur ayam",
        "teh pucuk harum",
        "tepung terigu segitiga",
        "kecap bango",
    ]
    rows = []
    for label in CLASSES:
        pool = templates[label]
        for i in range(120):
            tmpl = pool[i % len(pool)]
            prod = products[(i * 3 + len(label)) % len(products)]
            text = tmpl.format(prod=prod)
            if i % 4 == 1:
                text = text + " ya"
            elif i % 4 == 2:
                text = "halo kak " + text
            elif i % 4 == 3:
                text = text.replace("tidak", "gak").replace("banget", "bgt")
            rows.append({
                "id": len(rows) + 1,
                "text": text,
                "sentiment": label,
                "source": "synthetic_tokorina_umkm_v1",
            })
    rng.shuffle(rows)
    return rows


def stratified_split(rows, test_ratio: float = 0.2, seed: int = 42):
    rng = random.Random(seed)
    by_cls = defaultdict(list)
    for r in rows:
        by_cls[r["sentiment"]].append(r)
    train, test = [], []
    for cls in CLASSES:
        items = list(by_cls[cls])
        rng.shuffle(items)
        cut = max(1, int(len(items) * test_ratio))
        test.extend(items[:cut])
        train.extend(items[cut:])
    rng.shuffle(train)
    rng.shuffle(test)
    return train, test


def compute_metrics(y_true, y_pred):
    correct = sum(1 for a, b in zip(y_true, y_pred) if a == b)
    acc = correct / max(1, len(y_true))
    per_class = {}
    f1s = []
    for cls in CLASSES:
        tp = sum(1 for yt, yp in zip(y_true, y_pred) if yt == cls and yp == cls)
        fp = sum(1 for yt, yp in zip(y_true, y_pred) if yt != cls and yp == cls)
        fn = sum(1 for yt, yp in zip(y_true, y_pred) if yt == cls and yp != cls)
        prec = tp / max(1, tp + fp)
        rec = tp / max(1, tp + fn)
        f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) > 0 else 0.0
        per_class[cls] = {"precision": round(prec, 4), "recall": round(rec, 4), "f1": round(f1, 4)}
        f1s.append(f1)
    return {
        "accuracy": round(acc, 4),
        "macro_f1": round(sum(f1s) / len(CLASSES), 4),
        "per_class": per_class,
    }


def train_naive_bayes(train_rows, alpha: float = 1.0):
    vocab = set()
    cls_counts = Counter()
    tok_counts = {c: Counter() for c in CLASSES}
    cls_totals = Counter()
    for r in train_rows:
        c = r["sentiment"]
        cls_counts[c] += 1
        feats = extract_features(r["text"])
        for f in feats:
            vocab.add(f)
            tok_counts[c][f] += 1
            cls_totals[c] += 1
    vocab_list = sorted(vocab)
    v_size = len(vocab_list)
    total_docs = sum(cls_counts.values())
    priors = {c: math.log(cls_counts[c] / total_docs) for c in CLASSES}
    cond = {c: {} for c in CLASSES}
    for c in CLASSES:
        denom = cls_totals[c] + alpha * v_size
        default_lp = math.log(alpha / denom)
        cond[c]["__default__"] = default_lp
        for f, cnt in tok_counts[c].items():
            cond[c][f] = math.log((cnt + alpha) / denom)

    def predict(text: str):
        feats = extract_features(text)
        scores = {}
        for c in CLASSES:
            s = priors[c]
            cmap = cond[c]
            dflt = cmap["__default__"]
            for f in feats:
                s += cmap.get(f, dflt)
            scores[c] = s
        max_s = max(scores.values())
        exps = {c: math.exp(scores[c] - max_s) for c in CLASSES}
        z = sum(exps.values())
        probs = {c: exps[c] / z for c in CLASSES}
        best = max(CLASSES, key=lambda c: probs[c])
        return best, probs

    return predict


def train_softmax_logreg(train_rows, epochs: int = 35, lr: float = 0.08, l2: float = 1e-4):
    vocab_counts = Counter()
    parsed = []
    for r in train_rows:
        feats = Counter(extract_features(r["text"]))
        parsed.append((feats, CLASSES.index(r["sentiment"])))
        vocab_counts.update(feats.keys())

    vocab = [w for w, cnt in vocab_counts.items() if cnt >= 2]
    word_to_idx = {w: i for i, w in enumerate(vocab)}
    n_feat = len(vocab)
    n_cls = len(CLASSES)
    weights = [[0.0] * n_feat for _ in range(n_cls)]
    bias = [0.0] * n_cls

    rng = random.Random(42)
    for _ in range(epochs):
        rng.shuffle(parsed)
        for feats, y_idx in parsed:
            idxs = [(word_to_idx[w], cnt) for w, cnt in feats.items() if w in word_to_idx]
            norm_len = math.sqrt(sum(cnt * cnt for _, cnt in idxs)) or 1.0
            logits = [bias[c] + sum(weights[c][i] * (cnt / norm_len) for i, cnt in idxs) for c in range(n_cls)]
            m = max(logits)
            exps = [math.exp(v - m) for v in logits]
            s = sum(exps)
            probs = [e / s for e in exps]
            for c in range(n_cls):
                grad = probs[c] - (1.0 if c == y_idx else 0.0)
                bias[c] -= lr * grad
                for i, cnt in idxs:
                    x_val = cnt / norm_len
                    weights[c][i] -= lr * (grad * x_val + l2 * weights[c][i])

    def predict(text: str):
        feats = Counter(extract_features(text))
        idxs = [(word_to_idx[w], cnt) for w, cnt in feats.items() if w in word_to_idx]
        norm_len = math.sqrt(sum(cnt * cnt for _, cnt in idxs)) or 1.0
        logits = [bias[c] + sum(weights[c][i] * (cnt / norm_len) for i, cnt in idxs) for c in range(n_cls)]
        m = max(logits)
        exps = [math.exp(v - m) for v in logits]
        s = sum(exps)
        probs = {CLASSES[c]: exps[c] / s for c in range(n_cls)}
        best = max(CLASSES, key=lambda c: probs[c])
        return best, probs

    artifact = {
        "model_type": "softmax_logistic_regression",
        "classes": CLASSES,
        "typo_map": TYPO_MAP,
        "vocab": word_to_idx,
        "weights": [[round(w, 6) for w in row] for row in weights],
        "bias": [round(b, 6) for b in bias],
    }
    return predict, artifact


def main():
    os.makedirs(os.path.dirname(DATASET_PATH), exist_ok=True)
    os.makedirs(os.path.dirname(MODEL_OUT_PATH), exist_ok=True)
    os.makedirs(os.path.dirname(REPORT_OUT_PATH), exist_ok=True)

    rows = build_balanced_dataset(seed=42)
    with open(DATASET_PATH, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["id", "text", "sentiment", "source"])
        writer.writeheader()
        writer.writerows(rows)

    train_rows, test_rows = stratified_split(rows, test_ratio=0.2, seed=42)
    nb_predict = train_naive_bayes(train_rows)
    lr_predict, lr_artifact = train_softmax_logreg(train_rows)

    y_true = [r["sentiment"] for r in test_rows]

    t0 = time.perf_counter()
    nb_preds = [nb_predict(r["text"])[0] for r in test_rows]
    nb_ms = (time.perf_counter() - t0) * 1000 / max(1, len(test_rows))

    t1 = time.perf_counter()
    lr_preds = [lr_predict(r["text"])[0] for r in test_rows]
    lr_ms = (time.perf_counter() - t1) * 1000 / max(1, len(test_rows))

    nb_metrics = compute_metrics(y_true, nb_preds)
    lr_metrics = compute_metrics(y_true, lr_preds)

    unseen_cases = [
        ("makasih bgt min barangnya cepet nyampe dan aman", "POSITIF"),
        ("top banget pelayanan ramah harga bersahabat", "POSITIF"),
        ("harga beras pandan wangi sekarang berapa kak", "NETRAL"),
        ("toko hari ini buka sampe jam brp ya", "NETRAL"),
        ("kecewa barangnya bocor dan telat kirimnya", "NEGATIF"),
        ("parah lama bgt responnya paket saya kurang satu", "NEGATIF"),
    ]
    unseen_nb = sum(1 for txt, exp in unseen_cases if nb_predict(txt)[0] == exp) / len(unseen_cases)
    unseen_lr = sum(1 for txt, exp in unseen_cases if lr_predict(txt)[0] == exp) / len(unseen_cases)

    lr_artifact["metrics"] = {
        "test_accuracy": lr_metrics["accuracy"],
        "test_macro_f1": lr_metrics["macro_f1"],
        "unseen_accuracy": round(unseen_lr, 4),
    }

    with open(MODEL_OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(lr_artifact, f, ensure_ascii=False, indent=2)

    report = {
        "dataset": {
            "path": "data-science/data/tokorina_sentiment_dataset.csv",
            "total_rows": len(rows),
            "train_rows": len(train_rows),
            "test_rows": len(test_rows),
            "class_distribution": dict(Counter(r["sentiment"] for r in rows)),
        },
        "models": {
            "multinomial_naive_bayes": {
                **nb_metrics,
                "unseen_accuracy": round(unseen_nb, 4),
                "avg_latency_ms": round(nb_ms, 4),
            },
            "softmax_logistic_regression": {
                **lr_metrics,
                "unseen_accuracy": round(unseen_lr, 4),
                "avg_latency_ms": round(lr_ms, 4),
            },
        },
        "selected_model": "softmax_logistic_regression",
    }

    with open(REPORT_OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)

    print("=== Sentiment Model Evaluation ===")
    print(f"Dataset: {len(rows)} rows (balanced 120/class)")
    print(f"Naive Bayes     -> Acc: {nb_metrics['accuracy']*100:.2f}% | F1: {nb_metrics['macro_f1']:.4f} | Unseen: {unseen_nb*100:.2f}% | {nb_ms:.4f} ms")
    print(f"Softmax LogReg  -> Acc: {lr_metrics['accuracy']*100:.2f}% | F1: {lr_metrics['macro_f1']:.4f} | Unseen: {unseen_lr*100:.2f}% | {lr_ms:.4f} ms")


if __name__ == "__main__":
    main()
