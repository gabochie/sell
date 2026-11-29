import { appendFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createApiServer } from './server.mjs';
import { JsonStore } from './store.mjs';

const env = process.env.ZOF_ENV || 'dev';
let fileConfig = {};

try {
  fileConfig = JSON.parse(
    await readFile(new URL(`../config/${env}.json`, import.meta.url), 'utf8')
  );
} catch {
  fileConfig = {};
}

const config = {
  env,
  port: Number(process.env.PORT || fileConfig.port || 8787),
  demoPassword: process.env.DEMO_PASSWORD || fileConfig.demo_password || 'zof-demo',
  tenantId: process.env.ZOF_TENANT || fileConfig.tenant_id || 'demo',
  dataFile: process.env.DATA_FILE || fileConfig.data_file || 'data/store.json',
  logFile: process.env.LOG_FILE || fileConfig.log_file || 'data/events.log',
  rateLimit: {
    max: Number(process.env.RATE_LIMIT_MAX || fileConfig.rate_limit?.max || 5),
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || fileConfig.rate_limit?.window_ms || 900000)
  }
};

let helpArticles = [];
try {
  helpArticles = JSON.parse(await readFile(resolve(process.cwd(), 'web/help.json'), 'utf8'));
} catch {
  helpArticles = [];
}

config.llmProvider = process.env.ZOF_LLM_PROVIDER || 'fixture';
config.llmApiKey = process.env.ZOF_LLM_API_KEY || '';
config.helpArticles = helpArticles;

const store = await new JsonStore(resolve(process.cwd(), config.dataFile)).init();

const server = createApiServer({
  store,
  config,
  emit: (entry) =>
    appendFile(resolve(process.cwd(), config.logFile), JSON.stringify(entry) + '\n').catch(() => {})
});

server.listen(config.port, () => {
  console.log(`zof-api ${config.env} listening on ${config.port}`);
});
