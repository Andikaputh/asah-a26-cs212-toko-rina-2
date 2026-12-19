import os
import re
from typing import Any, Dict, List, Optional

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(
    title="RinaFlow AI Service (A26-CS212)",
    description="REST API serving Intent Classification (NLP), Out-of-Context Guardrail, dan Ringkasan Pasar/Penjualan berbasis LLM.",
    version="1.0.0",
    docs_url="/docs",
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

TYPO_MAP = {
    "msaih": "masih",
    "msh": "masih",
    "nmoor": "nomor",
    "nomer": "nomor",
    "rek": "rekening",
    "psn": "pesan",
    "psen": "pesan",
    "pesen": "pesan",
    "ordr": "order",
    "krm": "kirim",
    "mnyak": "minyak",
    "minyk": "minyak",
    "grg": "goreng",
    "kpi": "kopi",
    "kpal": "kapal",
    "gday": "goodday",
    "sriwangi": "sariwangi",
    "duss": "dus",
    "dos": "dus",
    "box": "dus",
    "puch": "pouch",
    "poch": "pouch",
    "rtg": "renceng",
    "rncng": "renceng",
    "bks": "pcs",
    "sct": "pcs",
    "krtn": "karton",
    "btl": "botol",
}

UOM_ALIASES = {
    "dus": "DUS",
    "box": "DUS",
    "kardus": "DUS",
    "renceng": "RENCENG",
    "pcs": "PCS",
    "pouch": "POUCH",
    "karton": "KARTON",
    "pack": "PACK",
    "kg": "KG",
    "gram": "GRAM",
    "bal": "BAL",
    "botol": "BOTOL",
}

OUT_OF_CONTEXT_PATTERN = re.compile(
    r"\b(presiden|politik|pemilu|cuaca|hujan|prakiraan|matematika|kalkulus|integral|"
    r"coding|python|javascript|html|obat|penyakit|dokter|bola|skor|liga|artis|"
    r"gosip|bitcoin|kripto|crypto|saham|jokes|lelucon|puisi|pacar|jodoh|zodiac)\b",
    re.IGNORECASE,
)


class IntentRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Pesan chat pelanggan dari Telegram atau Web")
    sender_name: Optional[str] = Field(default="Pelanggan", description="Nama pengirim chat")


class IntentResponse(BaseModel):
    intent: str
    confidence: float
    normalized_text: str
    qty_preview: Optional[float] = None
    uom_preview: Optional[str] = None
    out_of_context: bool = False
    reply_suggestion: str


class MarketSummaryRequest(BaseModel):
    period: str = Field(default="Hari Ini", description="Periode ringkasan")
    total_omzet: float = Field(default=0, description="Total omzet transaksi riil dari backend")
    total_transactions: int = Field(default=0, description="Jumlah transaksi riil")
    top_items: List[str] = Field(default_factory=list, description="Daftar item terlaris")
    news_headlines: List[str] = Field(default_factory=list, description="Headline berita pasar")


def normalize_text(raw: str) -> str:
    s = re.sub(r"(\d)([a-zA-Z]+)", r"\1 \2", raw.lower())
    s = re.sub(r"([a-zA-Z]+)(\d)", r"\1 \2", s)
    tokens = []
    for w in s.split():
        clean = re.sub(r"^[.,!?;:]+|[.,!?;:]+$", "", w)
        if clean:
            tokens.append(TYPO_MAP.get(clean, clean))
    return " ".join(tokens)


@app.get("/health")
def health() -> Dict[str, Any]:
    has_llm = bool(os.getenv("GEMINI_API_KEY") or os.getenv("OPENAI_API_KEY"))
    return {
        "status": "ok",
        "service": "rinaflow-ai-fastapi",
        "version": "1.0.0",
        "llm_configured": has_llm,
    }


@app.post("/api/v1/predict-intent", response_model=IntentResponse)
def predict_intent(payload: IntentRequest) -> IntentResponse:
    norm = normalize_text(payload.text)

    if OUT_OF_CONTEXT_PATTERN.search(norm):
        return IntentResponse(
            intent="out_of_context",
            confidence=0.96,
            normalized_text=norm,
            out_of_context=True,
            reply_suggestion=(
                "Maaf Kak, asisten ini khusus melayani pemesanan barang, cek stok/harga, "
                "dan status pesanan di Toko Rina 2. Silakan ketik nama barang & jumlah yang ingin dipesan ya."
            ),
        )

    qty_match = re.search(r"\b(\d+(?:[.,]\d+)?)\b", norm)
    qty_preview = float(qty_match.group(1).replace(",", ".")) if qty_match else None
    uom_preview = None
    for tok in norm.split():
        if tok in UOM_ALIASES:
            uom_preview = UOM_ALIASES[tok]
            break

    if re.search(r"\b(pesan|order|kirim|antar|beli|ambil)\b", norm):
        return IntentResponse(
            intent="pesan",
            confidence=0.92,
            normalized_text=norm,
            qty_preview=qty_preview,
            uom_preview=uom_preview,
            reply_suggestion="Intent pemesanan terdeteksi. Lanjutkan ekstraksi item dan konfirmasi slot Tab 2.",
        )

    if re.search(r"\b(masih|ada|stok|ready|tersedia|harga|berapa|jual)\b", norm):
        return IntentResponse(
            intent="tanya_barang",
            confidence=0.89,
            normalized_text=norm,
            reply_suggestion="Intent tanya stok/harga terdeteksi. Ambil stok & harga real-time dari database toko.",
        )

    if re.search(r"\b(status|sampai mana|sudah dikirim|resi|antrean|nota saya)\b", norm):
        return IntentResponse(
            intent="cek_status",
            confidence=0.88,
            normalized_text=norm,
            reply_suggestion="Intent cek status terdeteksi. Periksa status antrean pesanan pelanggan.",
        )

    return IntentResponse(
        intent="lainnya",
        confidence=0.75,
        normalized_text=norm,
        reply_suggestion="Halo Kak! Ketik nama barang, jumlah, dan satuannya bila ingin memesan di Toko Rina 2.",
    )


@app.post("/api/v1/market-summary")
async def market_summary(payload: MarketSummaryRequest) -> Dict[str, Any]:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    grounded_fallback = (
        f"Ringkasan {payload.period}: Total omzet tercatat Rp {int(payload.total_omzet):,} "
        f"dari {payload.total_transactions} transaksi."
    ).replace(",", ".")

    if not api_key:
        return {
            "success": True,
            "source": "grounded_fallback",
            "summary": grounded_fallback,
            "note": "GEMINI_API_KEY belum dikonfigurasi; menampilkan ringkasan tervalidasi backend.",
        }

    prompt = (
        "Anda adalah asisten analis bisnis UMKM Toko Rina 2. Jawab singkat (maks 3 kalimat) dalam Bahasa Indonesia "
        "HANYA berdasarkan angka berikut tanpa mengarang angka baru:\n"
        f"- Periode: {payload.period}\n"
        f"- Total Omzet: Rp {int(payload.total_omzet):,}\n"
        f"- Total Transaksi: {payload.total_transactions}\n"
        f"- Produk Terlaris: {', '.join(payload.top_items) if payload.top_items else '-'}\n"
        f"- Berita Pasar: {'; '.join(payload.news_headlines[:3]) if payload.news_headlines else '-'}"
    )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, json={"contents": [{"parts": [{"text": prompt}]}]})
            if resp.status_code != 200:
                return {
                    "success": True,
                    "source": "grounded_fallback",
                    "summary": grounded_fallback,
                    "note": f"LLM API status {resp.status_code}; fallback angka backend digunakan.",
                }
            data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
            return {"success": True, "source": "gemini-2.0-flash", "summary": text}
    except Exception as exc:
        return {
            "success": True,
            "source": "grounded_fallback",
            "summary": grounded_fallback,
            "note": f"Koneksi LLM gagal ({exc}); fallback angka backend digunakan.",
        }
