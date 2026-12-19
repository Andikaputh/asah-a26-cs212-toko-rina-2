"""
vector_store.py [PERAN: GEN AI]
Vector Database ringan untuk RAG Toko Rina 2:
- Mendukung FAISS (`faiss-cpu`) dan ChromaDB (`chromadb`) jika terpasang.
- Fallback otomatis ke L2-normalized 128-dim character-trigram vector store (pure Python)
  sehingga tetap aman & anti-OOM di Render Free Tier (512 MB RAM).
"""

import json
import math
import os
import re
from typing import Any, Dict, List

KB_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "telegram-rag", "storeKnowledgeBase.json")
)


def _embed_128(text: str) -> List[float]:
    norm = re.sub(r"[^a-z0-9\s]", " ", str(text or "").lower())
    norm = f" {' '.join(norm.split())} "
    vec = [0.0] * 128
    for i in range(max(0, len(norm) - 2)):
        tri = norm[i : i + 3]
        h = sum((idx + 1) * ord(ch) for idx, ch in enumerate(tri)) % 128
        vec[h] += 1.0
    mag = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [v / mag for v in vec]


def _cosine(a: List[float], b: List[float]) -> float:
    return sum(x * y for x, y in zip(a, b))


class RinaFlowVectorStore:
    def __init__(self, kb_path: str = KB_PATH):
        self.kb_path = kb_path
        self.docs: List[Dict[str, Any]] = []
        self.vectors: List[List[float]] = []
        self.backend = "lightweight_cosine_128d"
        self._faiss_index = None
        self._chroma_col = None
        self._load_kb()

    def _load_kb(self):
        if os.path.exists(self.kb_path):
            try:
                with open(self.kb_path, "r", encoding="utf-8") as f:
                    raw = json.load(f)
                if isinstance(raw, list):
                    self.docs = raw
                elif isinstance(raw, dict):
                    self.docs = raw.get("documents", []) or raw.get("faq", []) or []
            except Exception:
                self.docs = []

        if not self.docs:
            self.docs = [
                {
                    "id": "kb-store-hours",
                    "title": "Jam Buka Toko Rina 2",
                    "content": "Toko Rina 2 buka setiap hari Senin-Minggu pukul 07.00 - 21.00 WIB.",
                },
                {
                    "id": "kb-payment",
                    "title": "Metode Pembayaran",
                    "content": "Pembayaran tersedia Tunai, QRIS, dan Transfer Bank BCA/BRI.",
                },
            ]

        texts = [f"{d.get('title', '')} {d.get('content', '')}" for d in self.docs]
        self.vectors = [_embed_128(t) for t in texts]

        # Coba aktifkan FAISS jika tersedia (opsional untuk RAM besar)
        try:
            import faiss  # type: ignore
            import numpy as np  # type: ignore

            mat = np.array(self.vectors, dtype="float32")
            idx = faiss.IndexFlatIP(128)
            idx.add(mat)
            self._faiss_index = idx
            self.backend = "faiss_index_flat_ip"
            return
        except Exception:
            pass

        # Coba aktifkan ChromaDB ephemeral jika tersedia
        try:
            import chromadb  # type: ignore

            client = chromadb.Client()
            col = client.get_or_create_collection("tokorina2_kb")
            col.upsert(
                ids=[str(d.get("id", i)) for i, d in enumerate(self.docs)],
                documents=texts,
                embeddings=self.vectors,
            )
            self._chroma_col = col
            self.backend = "chromadb_ephemeral"
        except Exception:
            self.backend = "lightweight_cosine_128d"

    def search(self, query: str, top_k: int = 4) -> List[Dict[str, Any]]:
        q_vec = _embed_128(query)
        if self._faiss_index is not None:
            import numpy as np  # type: ignore

            scores, idxs = self._faiss_index.search(np.array([q_vec], dtype="float32"), min(top_k, len(self.docs)))
            out = []
            for score, idx in zip(scores[0], idxs[0]):
                if idx >= 0:
                    doc = dict(self.docs[idx])
                    doc["score"] = round(float(score), 4)
                    out.append(doc)
            return out

        if self._chroma_col is not None:
            res = self._chroma_col.query(query_embeddings=[q_vec], n_results=min(top_k, len(self.docs)))
            docs_txt = (res.get("documents") or [[]])[0]
            return [{"title": "KB", "content": txt, "score": 0.9} for txt in docs_txt]

        scored = []
        for doc, vec in zip(self.docs, self.vectors):
            s = _cosine(q_vec, vec)
            scored.append((s, doc))
        scored.sort(key=lambda x: x[0], reverse=True)
        out = []
        for s, doc in scored[:top_k]:
            item = dict(doc)
            item["score"] = round(float(s), 4)
            out.append(item)
        return out
