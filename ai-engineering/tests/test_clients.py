import json

import httpx
import pytest
from openai import AsyncOpenAI

from tokorina_ai.market_intelligence.agent import tool_schemas
from tokorina_ai.market_intelligence.clients import NvidiaClient, TavilyClient
from tokorina_ai.market_intelligence.config import SafeError


def nvidia(cfg, handler):
    sdk = AsyncOpenAI(api_key="mock-not-secret", base_url=cfg.nvidia_base_url, max_retries=0,
        http_client=httpx.AsyncClient(transport=httpx.MockTransport(handler)))
    return NvidiaClient(cfg, sdk)


def completion(message=None):
    return {"id": "test", "object": "chat.completion", "created": 1, "model": "mock",
        "choices": [{"index": 0, "message": message or {"role": "assistant", "tool_calls": [{"id": "t", "type": "function", "function": {"name": "get_product_catalog", "arguments": "{}"}}]}, "finish_reason": "stop"}],
        "usage": {"prompt_tokens": 10, "completion_tokens": 10, "total_tokens": 20}}


async def test_native_tool_and_usage(cfg):
    def handler(request):
        body = json.loads(request.content)
        assert body["model"] == "moonshotai/kimi-k3.1-pro"
        return httpx.Response(200, json=completion())
    client = nvidia(cfg, handler)
    try:
        result = await client.step([{"role": "system", "content": "test"}], tool_schemas())
        assert result["calls"][0]["name"] == "get_product_catalog" and client.usage["total_tokens"] == 20
    finally:
        await client.close()


async def test_json_action_fallback(cfg):
    calls = []
    def handler(request):
        body = json.loads(request.content)
        calls.append(body)
        if "tools" in body:
            return httpx.Response(400, json={"error": {"param": "tools", "code": "unsupported_parameter"}})
        return httpx.Response(200, json=completion({"role": "assistant", "content": '{"actions":[{"name":"get_product_catalog","arguments":{}}]}'}))
    client = nvidia(cfg, handler)
    try:
        result = await client.step([{"role": "system", "content": "test"}], tool_schemas())
        assert len(calls) == 2 and result["calls"][0]["name"] == "get_product_catalog"
        assert client.usage["mode"] == "json_fallback"
    finally:
        await client.close()


@pytest.mark.parametrize("status,code", [(401, "AUTH"), (404, "REQUEST_REJECTED"), (429, "RATE_LIMIT"), (503, "UNAVAILABLE")])
async def test_nvidia_errors_no_model_substitution(cfg, status, code):
    requests = []
    def handler(request):
        requests.append(json.loads(request.content))
        return httpx.Response(status, json={"error": {"message": "mock secret must never escape", "param": "model"}})
    client = nvidia(cfg, handler)
    try:
        with pytest.raises(SafeError, match=code) as exc:
            await client.step([{"role": "system", "content": "test"}], tool_schemas())
        assert "secret" not in str(exc.value)
        assert all(r["model"] == cfg.nvidia_model for r in requests)
        assert len(requests) == (3 if status in (429, 503) else 1)
    finally:
        await client.close()


async def test_nvidia_malformed_actions(cfg):
    cfg = cfg.model_copy(update={"nvidia_mode": "json"})
    client = nvidia(cfg, lambda r: httpx.Response(200, json=completion({"role": "assistant", "content": "not JSON"})))
    try:
        with pytest.raises(SafeError, match="INVALID_STRUCTURED_ACTION"):
            await client.step([{"role": "system", "content": "test"}], [])
    finally:
        await client.close()


async def test_nvidia_timeout_bounded(cfg):
    requests = []
    def handler(request):
        requests.append(request)
        raise httpx.ReadTimeout("mock secret", request=request)
    client = nvidia(cfg, handler)
    try:
        with pytest.raises(SafeError, match="TIMEOUT_OR_CONNECTION"):
            await client.step([{"role": "system", "content": "test"}], [])
        assert len(requests) == 3
    finally:
        await client.close()


async def test_tavily_cache_and_budget(cfg):
    cfg = cfg.model_copy(update={"agent_max_search_calls": 1})
    requests = []
    def handler(request):
        requests.append(request)
        assert request.headers["authorization"].startswith("Bearer ")
        body = json.loads(request.content)
        assert "bps.go.id" in body["include_domains"]
        return httpx.Response(200, json={"results": []})
    client = TavilyClient(cfg, httpx.AsyncClient(transport=httpx.MockTransport(handler)))
    try:
        await client.search("semen Indonesia", "government")
        await client.search("semen Indonesia", "government")
        with pytest.raises(SafeError, match="SEARCH_BUDGET"):
            await client.search("baja Indonesia")
        assert len(requests) == 1
    finally:
        await client.close()


@pytest.mark.parametrize("response,code", [(httpx.Response(401, json={}), "AUTH"), (httpx.Response(200, text="not json"), "INVALID_JSON"), (httpx.Response(302, headers={"Location": "http://127.0.0.1"}), "REQUEST_REJECTED"), (httpx.Response(200, json={"results": "wrong"}), "INVALID_RESULTS")])
async def test_tavily_errors(cfg, response, code):
    client = TavilyClient(cfg, httpx.AsyncClient(transport=httpx.MockTransport(lambda r: response)))
    try:
        with pytest.raises(SafeError, match=code):
            await client.search("test news")
    finally:
        await client.close()


async def test_tavily_extract_redirect_rejected(cfg, evidence):
    source = next(iter(evidence.sources.values()))
    client = TavilyClient(cfg, httpx.AsyncClient(transport=httpx.MockTransport(lambda r:
        httpx.Response(200, json={"results": [{"url": "http://127.0.0.1/", "raw_content": "private"}]}))))
    try:
        with pytest.raises(SafeError, match="REDIRECTED"):
            await client.extract(source, evidence)
    finally:
        await client.close()


async def test_persistent_cache_across_restart(cfg):
    from tokorina_ai.market_intelligence.storage import Storage
    requests = []
    def handler(request):
        requests.append(request)
        return httpx.Response(200, json={"results": []})
    for _ in range(2):
        client = TavilyClient(cfg, httpx.AsyncClient(transport=httpx.MockTransport(handler)), cache_store=Storage(cfg.market_db_path))
        await client.search("energi semen Indonesia")
        await client.close()
    assert len(requests) == 1


@pytest.mark.parametrize("client_name,secret_name,missing_code", [("nvidia", "nvidia_api_key", "NVIDIA_API_KEY"), ("tavily", "tavily_api_key", "TAVILY_API_KEY")])
async def test_missing_credentials(cfg, client_name, secret_name, missing_code):
    from pydantic import SecretStr
    cfg = cfg.model_copy(update={secret_name: SecretStr("")})
    client = NvidiaClient(cfg) if client_name == "nvidia" else TavilyClient(cfg)
    try:
        with pytest.raises(SafeError, match="MISSING_" + missing_code):
            if client_name == "nvidia":
                await client.step([{"role": "system", "content": "test"}], [])
            else:
                await client.search("news test")
    finally:
        await client.close()


async def test_json_without_native_response_format(cfg):
    cfg = cfg.model_copy(update={"nvidia_mode": "json"})
    requests = []
    def handler(request):
        body = json.loads(request.content)
        requests.append(body)
        if "response_format" in body:
            return httpx.Response(422, json={"error": {"param": "response_format", "code": "unsupported_parameter"}})
        return httpx.Response(200, json=completion({"role": "assistant", "content": '{"actions":[{"name":"get_product_catalog","arguments":{}}]}'}))
    client = nvidia(cfg, handler)
    try:
        result = await client.step([{"role": "system", "content": "test"}], tool_schemas())
        assert len(requests) == 2 and result["calls"][0]["name"] == "get_product_catalog"
    finally:
        await client.close()
