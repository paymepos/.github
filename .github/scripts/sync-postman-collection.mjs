// Copies a published OpenAPI file into a Postman spec and syncs the collection generated from it.
import { appendFileSync } from 'node:fs';

const API = 'https://api.postman.com';
const POLL_INTERVAL_MS = 5000;
const POLL_ATTEMPTS = 60;

const { POSTMAN_API_KEY, OPENAPI_URL, SPEC_ID, COLLECTION_UID, LABEL, GITHUB_STEP_SUMMARY } = process.env;

function fail(message) {
  console.error(`::error::${LABEL}: ${message}`);
  process.exit(1);
}

function summary(line) {
  console.log(line);
  if (GITHUB_STEP_SUMMARY) {
    appendFileSync(GITHUB_STEP_SUMMARY, `${line}\n`);
  }
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// Key order differs between the published file and Postman's copy, so compare with sorted keys.
function canonical(value) {
  if (Array.isArray(value)) {
    return value.map(canonical);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])]));
  }
  return value;
}

function sameDocument(left, right) {
  return JSON.stringify(canonical(left)) === JSON.stringify(canonical(right));
}

async function postman(method, path, body) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { 'x-api-key': POSTMAN_API_KEY, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  if (!response.ok) {
    fail(`${method} ${path} answered ${response.status}: ${text.slice(0, 300)}`);
  }
  return parseJson(text) ?? text;
}

async function fetchPublishedSpec() {
  const response = await fetch(OPENAPI_URL);
  if (!response.ok) {
    fail(`${OPENAPI_URL} answered ${response.status}`);
  }
  const text = await response.text();
  const document = parseJson(text);
  if (!document || !String(document.openapi).startsWith('3.') || Object.keys(document.paths ?? {}).length === 0) {
    fail(`${OPENAPI_URL} is not an OpenAPI 3 document with paths`);
  }
  const forPostman = withFreshIdempotencyKeys(document);
  return { text: JSON.stringify(forPostman), document: forPostman };
}

// A fixed example key replays the first answer and trips Postman's secret scanner; {{$guid}} is new per send.
function withFreshIdempotencyKeys(value) {
  if (Array.isArray(value)) {
    return value.map(withFreshIdempotencyKeys);
  }
  if (!value || typeof value !== 'object') {
    return value;
  }
  const copy = Object.fromEntries(Object.entries(value).map(([key, child]) => [key, withFreshIdempotencyKeys(child)]));
  if (copy.in === 'header' && String(copy.name).toLowerCase() === 'idempotency-key') {
    copy.example = '{{$guid}}';
    delete copy.examples;
  }
  return copy;
}

async function currentSpecDocument() {
  const definition = await postman('GET', `/specs/${SPEC_ID}/definitions`);
  if (typeof definition === 'string') {
    return parseJson(definition);
  }
  if (definition && typeof definition.content === 'string') {
    return parseJson(definition.content);
  }
  return definition;
}

async function rootFilePath() {
  const { files = [] } = await postman('GET', `/specs/${SPEC_ID}/files`);
  const root = files.find((file) => file.type === 'ROOT');
  if (!root) {
    fail(`spec ${SPEC_ID} has no root file`);
  }
  return root.path;
}

async function collectionState() {
  let cursor = '';
  do {
    const query = cursor ? `?limit=50&cursor=${encodeURIComponent(cursor)}` : '?limit=50';
    const { collections = [], meta = {} } = await postman('GET', `/specs/${SPEC_ID}/generations/collection${query}`);
    const match = collections.find((collection) => collection.id === COLLECTION_UID);
    if (match) {
      return match.state;
    }
    cursor = meta.nextCursor ?? '';
  } while (cursor);
  fail(`collection ${COLLECTION_UID} was not generated from spec ${SPEC_ID}`);
}

async function syncCollection() {
  const task = await postman('PUT', `/collections/${COLLECTION_UID}/synchronizations?specId=${SPEC_ID}`);
  const taskPath = task.url ?? `/collections/${COLLECTION_UID}/tasks/${task.taskId}`;
  for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    const status = await postman('GET', taskPath);
    if (status.status === 'completed') {
      return;
    }
    if (status.status === 'failed') {
      fail(`collection sync failed: ${JSON.stringify(status.details)}`);
    }
  }
  fail(`collection sync still pending after ${(POLL_INTERVAL_MS * POLL_ATTEMPTS) / 1000} seconds`);
}

if (!POSTMAN_API_KEY) {
  fail('the POSTMAN_API_KEY secret is not set');
}

const published = await fetchPublishedSpec();
const specChanged = !sameDocument(published.document, await currentSpecDocument());

if (specChanged) {
  const path = await rootFilePath();
  await postman('PATCH', `/specs/${SPEC_ID}/files/${encodeURIComponent(path)}`, { content: published.text });
}

const state = await collectionState();
if (!specChanged && state === 'in-sync') {
  summary(`${LABEL}: spec and collection already match ${OPENAPI_URL}.`);
  process.exit(0);
}

await syncCollection();
summary(`${LABEL}: ${specChanged ? 'spec updated from' : 'spec already matched'} ${OPENAPI_URL}; collection synced (was ${state}).`);
