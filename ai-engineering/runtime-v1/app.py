"""Bounded AI runtime: liveness only until real model/provider integration."""
import json
from pathlib import Path
import secrets
import uuid
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException
from jsonschema import Draft202012Validator
import yaml
from config import Settings


def create_app(settings: Settings) -> FastAPI:
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

    @app.get('/health')
    async def health():
        return {'data': {'status': 'ok', 'service': 'ai', 'version': '1.0.0'},
                'request_id': str(uuid.uuid4())}

    contract_path = Path(__file__).resolve().parents[2] / 'contracts/v1/api/ai.openapi.yaml'
    contract = yaml.safe_load(contract_path.read_text(encoding='utf-8'))
    validators = {path: Draft202012Validator({
        '$ref': '#/components/schemas/' + schema, 'components': contract['components']})
        for path, schema in [('/predict-intent', 'IntentRequest'), ('/generate-draft', 'GenerateDraftRequest')]}

    def unique_object(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError('Duplicate key')
            result[key] = value
        return result

    def reject_constant(value):
        raise ValueError('Non-finite JSON constant')

    def failure(status, code, message):
        return JSONResponse({'request_id': str(uuid.uuid4()),
                             'error': {'code': code, 'message': message}},
                            status_code=status,
                            headers={'WWW-Authenticate': 'Bearer'} if status == 401 else {})

    @app.exception_handler(HTTPException)
    async def http_error(request, exc):
        return failure(404 if exc.status_code == 404 else 400,
                       'not_found' if exc.status_code == 404 else 'invalid_request',
                       'Route not found' if exc.status_code == 404 else 'Invalid HTTP request')

    @app.middleware('http')
    async def boundary(request: Request, call_next):
        if request.url.query:
            return failure(400, 'invalid_request', 'Query parameters are not accepted')
        body = bytearray()
        async for chunk in request.stream():
            if len(body) + len(chunk) > 65536:
                return failure(413, 'payload_too_large', 'Request body exceeds 65536 bytes')
            body.extend(chunk)
        request.state.raw_body = bytes(body)
        if request.url.path == '/health' and body:
            return failure(400, 'invalid_request', 'Health does not accept a request body')
        return await call_next(request)

    @app.post('/predict-intent')
    @app.post('/generate-draft')
    async def inference(request: Request):
        if settings.service_token is None:
            return failure(503, 'service_unavailable', 'AI service authentication is not configured')
        supplied = request.headers.get('authorization', '')
        scheme, _, value = supplied.partition(' ')
        if scheme.lower() != 'bearer' or not secrets.compare_digest(value.encode(), settings.service_token.encode()):
            return failure(401, 'unauthorized', 'Valid service bearer required')
        if request.headers.get('content-type', '').split(';')[0].strip().lower() != 'application/json':
            return failure(400, 'invalid_request', 'Expected application/json UTF-8')
        try:
            payload = json.loads(request.state.raw_body.decode('utf-8'),
                                 object_pairs_hook=unique_object, parse_constant=reject_constant)
        except (ValueError, UnicodeError, RecursionError):
            return failure(400, 'invalid_request', 'Malformed JSON UTF-8')
        if not validators[request.url.path].is_valid(payload):
            return failure(422, 'validation_error', 'Request does not match the canonical AI schema')
        if request.url.path == '/predict-intent':
            return failure(503, 'service_unavailable', 'Trained intent model is not available')
        if not settings.provider_enabled:
            return failure(503, 'service_unavailable', 'Generator provider is disabled')
        if not settings.provider_key:
            return failure(503, 'service_unavailable', 'Generator provider credential is not configured')
        if settings.provider_daily_budget == 0:
            return failure(503, 'service_unavailable', 'Generator provider request budget is zero')
        return failure(503, 'service_unavailable', 'Generator adapter is not implemented; no provider request was made')

    return app
