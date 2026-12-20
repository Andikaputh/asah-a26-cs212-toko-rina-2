"""Live capability probes; return only status/latency/counts, never reasoning."""
import asyncio
import json
import time
import socket
import ssl

import httpx
from openai import AsyncOpenAI, APIStatusError, APITimeoutError, APIConnectionError

from .config import require_secret
from .privacy import protect_provider_logs


def assistant_wire(message):
    wire = {"role": "assistant", "content": message.content}
    if message.tool_calls:
        wire["tool_calls"] = [c.model_dump(exclude_none=True) for c in message.tool_calls]
    reasoning = getattr(message, "reasoning_content", None)
    if isinstance(reasoning, str) and reasoning:
        wire["reasoning_content"] = reasoning  # Ephemeral protocol state only.
    return wire


def classify_exception(exc):
    if isinstance(exc, (APITimeoutError, APIConnectionError)):
        details = {"category": "request_timeout" if isinstance(exc, APITimeoutError) else "connection_failure", "exception_class": type(exc).__name__}
        current, seen = exc, set()
        phases = ((httpx.ConnectTimeout, 'connect'), (httpx.ReadTimeout, 'read'), (httpx.WriteTimeout, 'write'), (httpx.PoolTimeout, 'pool'))
        for _ in range(10):
            if current is None or id(current) in seen: break
            seen.add(id(current))
            for kind, phase in phases:
                if isinstance(current, kind): details['timeout_phase'] = phase
            if isinstance(current, socket.gaierror): details['connection_stage'] = 'dns'
            # WantRead/WantWrite are normal nonblocking TLS I/O states, often
            # present underneath a read timeout; they do not prove TLS failure.
            if isinstance(current, ssl.SSLError) and not isinstance(current, (ssl.SSLWantReadError, ssl.SSLWantWriteError)):
                details['connection_stage'] = 'tls'
            current = current.__cause__ or current.__context__
        return details
    if isinstance(exc, APIStatusError):
        status = exc.status_code
        body = exc.body if isinstance(exc.body, dict) else {}
        error = body.get("error", body)
        param = error.get("param") if isinstance(error, dict) else None
        param = param if param in ("tools", "tool_choice", "response_format", "model", "reasoning_effort", "max_tokens", "messages") else None
        category = "authentication" if status in (401,403) else "rate_limit" if status == 429 else "provider_unavailable" if status >= 500 else "invalid_model" if param == "model" or status == 404 else "invalid_request"
        return {"category": category, "http_status": status, "parameter": param}
    return {"category": "response_parsing_or_sdk_failure", "exception_class": type(exc).__name__}


def completion_metadata(response, elapsed):
    choice = response.choices[0]
    message = choice.message
    finish = choice.finish_reason
    content_chars = len(message.content or "")
    reason_chars = len(getattr(message, "reasoning_content", "") or "")
    calls = message.tool_calls or []
    category = "reasoning_token_exhaustion" if finish == "length" and reason_chars and not content_chars and not calls else "output_truncated" if finish == "length" else "completed"
    usage = response.usage
    return {"http_status": 200, "latency_seconds": round(elapsed, 3), "finish_reason": finish,
        "category": category, "content_chars": content_chars, "reasoning_chars": reason_chars,
        "tool_call_count": len(calls), "total_tokens": usage.total_tokens if usage else None}


async def probe_nvidia(cfg, progress=None, cases_to_run=None):
    protect_provider_logs(cfg)
    timeout = max(90, cfg.request_timeout_seconds)
    sdk = AsyncOpenAI(api_key=require_secret(cfg.nvidia_api_key, "NVIDIA_API_KEY"), base_url=cfg.nvidia_base_url,
        timeout=timeout, max_retries=0, http_client=httpx.AsyncClient(timeout=timeout, trust_env=False))
    tool = {"type":"function","function":{"name":"echo","description":"Echo a safe test value",
        "parameters":{"type":"object","properties":{"value":{"type":"string"}},"required":["value"],"additionalProperties":False}}}
    results, responses = {}, {}
    async def one(name, options):
        started = time.monotonic()
        try:
            payload = {"model":cfg.nvidia_model,"max_tokens":2048,"stream":False,
                "reasoning_effort":cfg.nvidia_reasoning_effort} | options
            attempts = []
            for attempt in range(3):
                attempt_started = time.monotonic()
                try:
                    response = await sdk.chat.completions.create(**payload)
                    attempts.append(completion_metadata(response,time.monotonic()-attempt_started))
                    break
                except (APIStatusError, APITimeoutError, APIConnectionError) as exc:
                    item = classify_exception(exc) | {"latency_seconds":round(time.monotonic()-attempt_started,3)}
                    attempts.append(item)
                    retryable = isinstance(exc, (APITimeoutError, APIConnectionError)) or isinstance(exc, APIStatusError) and exc.status_code in (429,500,502,503,504)
                    if not retryable or attempt == 2:
                        raise
                    await asyncio.sleep(min(2 ** attempt, 4))
            record = completion_metadata(response,time.monotonic()-started)
            m=response.choices[0].message
            observed = False
            if name == "structured_json":
                try: observed = json.loads(m.content or "").get("ready") is True
                except (ValueError,AttributeError): pass
            elif name in ("single_tool","multiple_tools"):
                try:
                    values=[json.loads(c.function.arguments).get("value") for c in (m.tool_calls or []) if c.function.name=="echo"]
                    observed = "satu" in values and (name != "multiple_tools" or "dua" in values)
                except (ValueError,TypeError): pass
            elif name == "indonesian": observed = "siap membantu" in (m.content or "").casefold()
            elif name == "multi_step": observed = bool(m.content or m.tool_calls)
            elif name != "invalid_model": observed = bool(m.content)
            record["status"] = "unexpectedly_accepted" if name == "invalid_model" else "observed" if observed and record["category"] == "completed" else "not_observed"
            record["attempts"] = attempts
            responses[name]=(payload["messages"],m)
        except Exception as exc:
            record=classify_exception(exc) | {"latency_seconds":round(time.monotonic()-started,3),"status":"failed"}
            record["attempts"] = attempts
            if name == "invalid_model" and record.get("http_status") in (400,404,422): record["status"]="expected_rejection"
        results[name]=record
        if progress: progress(name,record)
    try:
        # Independent requests, max two in flight, bounded retryable failures only.
        cases=[("text",{"messages":[{"role":"user","content":"Reply exactly READY."}]}),
            ("indonesian",{"messages":[{"role":"user","content":"Balas persis: Siap membantu."}]}),
            ("reasoning_low",{"messages":[{"role":"user","content":"What is 1 + 1? Reply with the number only."}]}),
            ("structured_json",{"messages":[{"role":"user","content":'Return JSON {"ready":true}.'}],"response_format":{"type":"json_object"}}),
            ("single_tool",{"messages":[{"role":"user","content":"Call echo with value satu."}],"tools":[tool],"tool_choice":"required"}),
            ("multiple_tools",{"messages":[{"role":"user","content":"Call echo twice in this response, values satu and dua."}],"tools":[tool],"tool_choice":"required"}),
            ("invalid_model",{"model":"rinainsight-deliberately-invalid-model","messages":[{"role":"user","content":"Connectivity test."}]})]
        semaphore=asyncio.Semaphore(2)
        async def bounded(name,options):
            async with semaphore: await one(name,options)
        await asyncio.gather(*(bounded(n,o) for n,o in cases if cases_to_run is None or n in cases_to_run))
        if results.get("single_tool",{}).get("status")=="observed":
            messages,m=responses["single_tool"]
            messages=messages+[assistant_wire(m)]+[{"role":"tool","tool_call_id":c.id,"content":'{"value":"aman"}'} for c in m.tool_calls]
            # Keep function definitions on continuation, as the runtime does.
            await one("multi_step",{"messages":messages,"tools":[tool],"tool_choice":"auto"})
        else: results["multi_step"]={"status":"blocked_by_single_tool"}
        return {"model":cfg.nvidia_model,"timeout_seconds":timeout,"reasoning_effort":cfg.nvidia_reasoning_effort,"capabilities":results,"substitution":False}
    finally: await sdk.close()


async def probe_tavily(cfg):
    from .clients import TavilyClient
    from .evidence import EvidenceStore
    from .catalog import Catalog
    from .config import SafeError
    materials = sorted({m for p in Catalog(cfg, fixture=True).products.values() for m in p.materials})
    client, evidence = TavilyClient(cfg), EvidenceStore(cfg)
    report = {"searches": [], "extractions": [], "extract_observed": False}
    try:
        for kind, prefix in (("news", "perkembangan harga"), ("government", "kebijakan industri")):
            started=time.monotonic()
            try:
                rows=await client.search(prefix + " " + " ".join(materials[:4]) + " Indonesia terbaru", kind)
            except SafeError as exc:
                report["searches"].append({"kind":kind,"status":"failed","code":exc.code})
                continue
            report["searches"].append({"kind":kind,"status":"observed","latency_seconds":round(time.monotonic()-started,3),"result_count":len(rows)})
            # At most three candidates per search, sharing the normal web budget.
            for row in rows[:3]:
                started=time.monotonic()
                try:
                    source=await evidence.add(row)
                    if source is None: continue
                    await client.extract(source,evidence)
                    report["extractions"].append({"url":source.url,"status":"observed","content_chars":len(source.supporting_evidence),
                        "date_warnings":source.warnings,"latency_seconds":round(time.monotonic()-started,3)})
                    report["extract_observed"]=True
                except SafeError as exc:
                    report["extractions"].append({"status":"failed","code":exc.code,"latency_seconds":round(time.monotonic()-started,3)})
        report["web_operations"]=client.calls
        return report
    finally: await client.close()
