import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const TABLES = [
  'accounts',
  'contacts',
  'deals',
  'evidence',
  'briefs',
  'tasks',
  'agent_runs',
  'suppressions',
  'audit_log'
];

export class JsonStore {
  constructor(file) {
    this.file = file;
    this.data = {};
  }

  async init() {
    try {
      this.data = JSON.parse(await readFile(this.file, 'utf8'));
    } catch {
      this.data = {};
    }
    for (const table of TABLES) {
      if (!Array.isArray(this.data[table])) this.data[table] = [];
    }
    await this.save();
    return this;
  }

  async save() {
    await mkdir(dirname(this.file), { recursive: true });
    await writeFile(this.file, JSON.stringify(this.data, null, 2));
  }

  list(table, tenantId) {
    return this.data[table].filter((row) => row.tenant_id === tenantId);
  }

  find(table, tenantId, id) {
    return this.data[table].find((row) => row.tenant_id === tenantId && row.id === id);
  }

  insert(table, row) {
    this.data[table].push(row);
    return row;
  }

  update(table, tenantId, id, patch) {
    const row = this.find(table, tenantId, id);
    if (!row) return null;
    Object.assign(row, patch);
    return row;
  }

  isSuppressed(tenantId, email) {
    const value = String(email || '').toLowerCase();
    return this.data.suppressions.some(
      (row) => row.tenant_id === tenantId && String(row.email).toLowerCase() === value
    );
  }

  async audit(entry) {
    this.insert('audit_log', {
      id: randomUUID(),
      created_at: new Date().toISOString(),
      ...entry
    });
    await this.save();
  }
}
