const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const YAML = require('yaml');
const Ajv = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const contract = YAML.parse(fs.readFileSync(path.join(__dirname, '../../../contracts/v1/api/app.openapi.yaml'), 'utf8'), { maxAliasCount: 10000 });
// JSON binary floats such as 1.001 are not exact multiples in division;
// wire validation tolerates representation error only. Server input uses exact decimal parsing.
const ajv = new Ajv({ strict: false, allErrors: true, multipleOfPrecision: 12 });
addFormats(ajv);
ajv.addSchema({ $id: 'urn:tokorina:v1', components: contract.components });
let checked = 0;
function assertResponse(route, method, status, body) {
  let routePath = route.split('?')[0].replace(/^\/orders\/[^/]+/, '/orders/{order_id}');
  let schema;
  if (routePath === '/auth/sessions/current' && method === 'GET' && status === 200) schema = { $ref: '#/components/schemas/UserResponse' };
  else schema = contract.paths[routePath]?.[method.toLowerCase()]?.responses?.[String(status)]?.content?.['application/json']?.schema;
  assert.ok(schema, `Unspecified response: ${method} ${routePath} -> ${status}`);
  const validate = ajv.compile({ ...schema, $id: undefined, $ref: schema.$ref ? `urn:tokorina:v1${schema.$ref}` : undefined, ...(schema.$ref ? {} : { components: contract.components }) });
  assert.ok(validate(body), `Contract response mismatch ${method} ${routePath} ${status}: ${JSON.stringify(validate.errors)}`);
  checked++;
}
module.exports = { assertResponse, checked: () => checked };
