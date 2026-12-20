import asyncio
import json
import time
import hashlib
from datetime import datetime, timedelta, timezone

import httpx
from openai import AsyncOpenAI, APIConnectionError, APIStatusError, APITimeoutError

from .config import SafeError, require_secret
from .evidence import GOVERNMENT_DOMAINS
from .privacy import protect_provider_logs
from .diagnostics import assistant_wire, classify_exception, completion_metadata
from .retry import retry_delay
from .provider_timeouts import nvidia_timeout
from .model_profiles import request_parameters


def http_error(status, provider):
    suffix = "AUTH" if status in (401, 403) else "RATE_LIMIT" if status == 429 else "UNAVAILABLE" if status >= 500 else "REQUEST_REJECTED"
    return SafeError(provider + "_" + suffix)


async def bounded_json(response, max_bytes=500_000):
    data = bytearray()
    async for chunk in response.aiter_bytes():
        data.extend(chunk)
        if len(data) > max_bytes:
            raise SafeError("PROVIDER_RESPONSE_TOO_LARGE")
    try:
        result = json.loads(data)
        if not isinstance(result, dict):
            raise ValueError
        return result
    except Exception:
        raise SafeError("PROVIDER_INVALID_JSON") from None


class NvidiaClient:
    def __init__(self, cfg, sdk=None):
        protect_provider_logs(cfg)
        self.cfg = cfg
        self.model = cfg.nvidia_model
        self.parameters = request_parameters(cfg)
        self.sdk = sdk
        self.mode = "json" if cfg.nvidia_mode == "json" else "native"
        self.native_json = True
        self.usage = {"total_tokens": 0, "requests": 0, "latency_ms": 0, "mode": self.mode, "model": self.model, "provider_mode": "live_nvidia"}
        self.budget = None

    async def close(self):
        if self.sdk:
            await self.sdk.close()

    async def step(self, messages, tools, response_format=None):
        if self.cfg.nvidia_model != self.model or request_parameters(self.cfg) != self.parameters:
            raise SafeError("NVIDIA_MODEL_CHANGED_DURING_CONVERSATION")
        if self.sdk is None:
            self.sdk = AsyncOpenAI(api_key=require_secret(self.cfg.nvidia_api_key, "NVIDIA_API_KEY"),
                base_url=self.cfg.nvidia_base_url, timeout=nvidia_timeout(self.cfg), max_retries=0,
                http_client=httpx.AsyncClient(timeout=nvidia_timeout(self.cfg), trust_env=False))
        remaining = self.cfg.agent_max_tokens - self.usage["total_tokens"]
        if remaining < 100:
            raise SafeError("TOKEN_BUDGET_EXHAUSTED")
        kwargs = dict(model=self.model, messages=messages,
            max_tokens=min(self.cfg.agent_max_output_tokens, remaining), stream=False, **self.parameters)
        if self.mode == "native" and tools:
            kwargs["tools"] = tools
            kwargs["tool_choice"] = "auto"
        elif self.mode == "json":
            messages = [dict(m) for m in messages]
            messages[0] = {"role": "system", "content": messages[0]["content"] + "\nReturn JSON only: {\"actions\":[{\"name\":tool_name,\"arguments\":{...}}]}. Available tools: " + json.dumps(tools)}
            kwargs["messages"] = messages
            if self.native_json:
                kwargs["response_format"] = {"type": "json_object"}
        if response_format:
            kwargs["response_format"] = response_format
        started = time.monotonic()
        for attempt in range(self.cfg.provider_retry_attempts):
            request_started = time.monotonic()
            try:
                if self.usage['requests'] >= self.cfg.agent_max_model_calls:
                    raise SafeError('MODEL_CALL_BUDGET_EXHAUSTED')
                if self.budget:
                    kwargs['max_tokens'] = self.budget.before_model_request(kwargs['messages'],kwargs['max_tokens'])
                self.usage["requests"] += 1
                response = await self.sdk.chat.completions.create(**kwargs)
                metadata = completion_metadata(response, time.monotonic() - request_started)
                self.usage["latency_ms"] += round(metadata["latency_seconds"] * 1000)
                self.usage.setdefault("request_diagnostics", []).append(metadata)
                # Conservative estimate when a provider omits usage; bounded context
                # and output limits still apply even when token accounting is absent.
                tokens = response.usage.total_tokens if response.usage else sum(len(str(m)) for m in kwargs["messages"]) + self.cfg.agent_max_output_tokens
                self.usage["total_tokens"] += tokens
                if self.budget:
                    self.budget.model_succeeded(response.usage.total_tokens if response.usage else None)
                if self.usage["total_tokens"] > self.cfg.agent_max_tokens:
                    raise SafeError("TOKEN_BUDGET_EXHAUSTED")
                message = response.choices[0].message
                if metadata["finish_reason"] == "length":
                    raise SafeError("NVIDIA_OUTPUT_TRUNCATED", metadata)
                if self.mode == "json":
                    try:
                        actions = json.loads(message.content or "")["actions"]
                        if not isinstance(actions, list) or len(actions) > 8:
                            raise ValueError
                        calls = [{"id": f"json-{i}", "name": a["name"], "arguments": a["arguments"]} for i, a in enumerate(actions)]
                    except (ValueError, TypeError, KeyError):
                        raise SafeError("INVALID_STRUCTURED_ACTION") from None
                    return {"calls": calls, "wire": None}
                calls = [{"id": c.id, "name": c.function.name, "arguments": c.function.arguments} for c in (message.tool_calls or [])]
                # No private reasoning or generated narrative persisted to the log.
                wire = assistant_wire(message)
                if len(calls) > 32:
                    raise SafeError("TOOL_BATCH_TOO_LARGE")
                return {"calls": calls, "wire": wire}
            except APIStatusError as exc:
                diagnostics = classify_exception(exc) | {"latency_seconds": round(time.monotonic()-request_started, 3)}
                diagnostics['retry_count'] = attempt
                transient = exc.status_code in (429,500,502,503,504)
                if self.budget:
                    self.budget.model_failed(transient)
                self.usage.setdefault("request_diagnostics", []).append(diagnostics)
                body = exc.body if isinstance(exc.body, dict) else {}
                # SDK versions may unwrap the outer provider error envelope.
                error = body.get("error", body)
                error = error if isinstance(error, dict) else {}
                code = str(error.get("param", "")) + " " + str(error.get("code", ""))
                if exc.status_code in (400, 422) and self.mode == "json" and self.native_json and "response_format" in code.lower():
                    self.native_json = False
                    kwargs.pop("response_format", None)
                    continue
                if exc.status_code in (400, 422) and self.cfg.nvidia_mode == "auto" and self.mode == "native" and tools:
                    # Never disguise invalid model/auth errors as unsupported tools.
                    if "tool" in code.lower() or "response_format" in code.lower():
                        self.mode = "json"
                        self.usage["mode"] = "json_fallback"
                        return await self.step(messages, tools)
                if transient and attempt < self.cfg.provider_retry_attempts - 1:
                    delay = retry_delay(attempt,exc.response.headers.get('retry-after'),self.cfg.provider_retry_max_delay)
                    if delay is not None:
                        if self.budget and delay >= self.budget.remaining():
                            raise SafeError('RUN_TIMEOUT') from None
                        await asyncio.sleep(delay)
                        continue
                error = http_error(exc.status_code, "NVIDIA")
                error.diagnostics = diagnostics
                raise error from None
            except (APITimeoutError, APIConnectionError) as exc:
                diagnostics = classify_exception(exc) | {"latency_seconds": round(time.monotonic()-request_started, 3)}
                diagnostics['retry_count'] = attempt
                if self.budget:
                    self.budget.model_failed(True)
                self.usage.setdefault("request_diagnostics", []).append(diagnostics)
                if attempt < self.cfg.provider_retry_attempts - 1:
                    delay = retry_delay(attempt,None,self.cfg.provider_retry_max_delay)
                    if self.budget and delay >= self.budget.remaining():
                        raise SafeError('RUN_TIMEOUT') from None
                    await asyncio.sleep(delay)
                    continue
                raise SafeError("NVIDIA_TIMEOUT_OR_CONNECTION", diagnostics) from None
            except (IndexError, AttributeError, TypeError):
                raise SafeError("NVIDIA_INVALID_RESPONSE") from None


class TavilyClient:
    def __init__(self, cfg, http=None, cache_store=None):
        protect_provider_logs(cfg)
        self.cfg = cfg
        self.http = http or httpx.AsyncClient(timeout=cfg.request_timeout_seconds, follow_redirects=False, trust_env=False)
        self.cache = {}
        self.calls = 0
        self.cache_store = cache_store
        self.budget = None

    def cached(self, key):
        value = self.cache.get(key)
        if value is None and self.cache_store:
            value = self.cache_store.cache_get(hashlib.sha256(repr(key).encode()).hexdigest())
        if not isinstance(value,dict) or value.get('cache_schema') != 'tavily-cache-2':
            return None
        from .recovery import digest
        try:
            retrieved = datetime.fromisoformat(value['cached_at'])
            if not datetime.now(timezone.utc)-timedelta(hours=1) <= retrieved <= datetime.now(timezone.utc):
                return None
            if digest(value['value']) != value['digest']:
                return None
            return value['value']
        except (KeyError,ValueError,TypeError):
            return None

    def remember(self, key, value):
        from .recovery import digest
        value = {'cache_schema':'tavily-cache-2','value':value,'digest':digest(value),
                 'cached_at':datetime.now(timezone.utc).isoformat()}
        self.cache[key] = value
        if self.cache_store:
            self.cache_store.cache_put(hashlib.sha256(repr(key).encode()).hexdigest(), value)

    async def close(self):
        await self.http.aclose()

    async def _post(self, endpoint, body):
        token = require_secret(self.cfg.tavily_api_key, "TAVILY_API_KEY")
        for attempt in range(self.cfg.provider_retry_attempts):
            try:
                if self.budget:
                    self.budget.before_web_request()
                async with self.http.stream("POST", "https://api.tavily.com/" + endpoint,
                    headers={"Authorization": "Bearer " + token}, json=body) as response:
                    if response.status_code in (429, 500, 502, 503, 504) and attempt < self.cfg.provider_retry_attempts - 1:
                        delay=retry_delay(attempt,response.headers.get('retry-after'),self.cfg.provider_retry_max_delay)
                        if delay is not None:
                            if self.budget and delay>=self.budget.remaining():
                                raise SafeError('RUN_TIMEOUT')
                            await asyncio.sleep(delay)
                            continue
                    if response.status_code != 200:
                        raise http_error(response.status_code, "TAVILY")
                    return await bounded_json(response)
            except (httpx.TimeoutException, httpx.NetworkError):
                if attempt == self.cfg.provider_retry_attempts - 1:
                    raise SafeError("TAVILY_TIMEOUT_OR_CONNECTION") from None
                await asyncio.sleep(retry_delay(attempt,None,self.cfg.provider_retry_max_delay))
            finally:
                if self.budget:
                    self.budget.web_request_finished()

    async def search(self, query, kind="news"):
        key = ('tavily-v2',query.casefold().strip(),kind,self.cfg.news_lookback_days,datetime.now(timezone.utc).date().isoformat(),self.cfg.agent_max_search_results)
        cached = self.cached(key)
        if cached is not None:
            return cached
        if self.calls >= self.cfg.agent_max_search_calls:
            raise SafeError("SEARCH_BUDGET_EXHAUSTED")
        self.calls += 1
        if self.budget:
            self.budget.before_web_operation()
        body = {"query": query, "topic": "news" if kind == "news" else "general",
            "start_date": (datetime.now(timezone.utc) - timedelta(days=self.cfg.news_lookback_days)).date().isoformat(),
            "max_results": self.cfg.agent_max_search_results, "include_answer": False, "include_raw_content": False,
            "include_published_date": True}
        if kind == "government":
            body["include_domains"] = list(GOVERNMENT_DOMAINS)
        data = await self._post("search", body)
        if not isinstance(data.get("results"), list):
            raise SafeError("TAVILY_INVALID_RESULTS")
        rows = data["results"][:self.cfg.agent_max_search_results]
        for row in rows:
            if not isinstance(row, dict):
                raise SafeError("TAVILY_INVALID_RESULTS")
            row["_retrieved_at"] = datetime.now(timezone.utc).isoformat()
        self.remember(key, rows)
        return rows

    async def extract(self, source, evidence):
        # Only registered sources, public DNS at search time AND extraction time.
        # Never fetch article hosts locally; no redirect following in this process.
        await evidence.url_validator(source.url)
        key = ('tavily-v2',source.url,source.content_digest,source.retrieved_at.date().isoformat(),
               'extract',self.cfg.article_max_chars,'basic','text')
        cached = self.cached(key)
        if cached is None:
            if self.calls >= self.cfg.agent_max_search_calls:
                raise SafeError("SEARCH_BUDGET_EXHAUSTED")
            self.calls += 1
            if self.budget:
                self.budget.before_web_operation()
            data = await self._post("extract", {"urls": [source.url], "extract_depth": "basic", "format": "text"})
            rows = data.get("results", [])
            if not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows):
                raise SafeError("EXTRACTION_INVALID_RESPONSE")
            if not rows:
                raise SafeError("EXTRACTION_UNAVAILABLE" if data.get("failed_results") else "EXTRACTION_EMPTY_CONTENT")
            from urllib.parse import urlsplit
            from .evidence import canonical_url
            matched = None
            for row in rows:
                try:
                    candidate = canonical_url(row.get("url", ""))
                    a, b = urlsplit(source.url), urlsplit(candidate)
                    if a.hostname.removeprefix("www.") != b.hostname.removeprefix("www.") or a.path.rstrip("/") != b.path.rstrip("/"):
                        continue
                    await evidence.url_validator(candidate)
                    matched = row
                    break
                except SafeError:
                    continue
            if matched is None:
                raise SafeError("EXTRACTION_FAILED_OR_REDIRECTED")
            if not isinstance(matched.get("raw_content"), str) or not matched["raw_content"].strip():
                raise SafeError("EXTRACTION_EMPTY_CONTENT")
            cached = matched["raw_content"][:self.cfg.article_max_chars]
            self.remember(key, cached)
        return await evidence.replace_extract(source.id, cached)
