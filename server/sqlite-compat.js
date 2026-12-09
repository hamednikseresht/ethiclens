// Loads better-sqlite3, and falls back to Node's built-in node:sqlite when the
// native module is not available (no prebuilt binary and no compiler, e.g. a
// Windows dev machine). Production images compile better-sqlite3, so this only
// ever matters locally. Covers just the API surface this app uses.
let Impl;
try {
  Impl = (await import('better-sqlite3')).default;
  new Impl(':memory:').close();
} catch {
  const { DatabaseSync } = await import('node:sqlite');
  console.warn('[db] better-sqlite3 unavailable - using node:sqlite (local fallback)');

  Impl = class {
    constructor(file) { this._db = new DatabaseSync(file); this.open = true; }
    exec(sql) { this._db.exec(sql); return this; }
    prepare(sql) { return this._db.prepare(sql); }
    pragma(text) {
      const rows = this._db.prepare(`PRAGMA ${text}`).all();
      return rows;
    }
    transaction(fn) {
      const run = (mode) => (...args) => {
        this._db.exec(mode);
        try { const r = fn(...args); this._db.exec('COMMIT'); return r; }
        catch (e) { try { this._db.exec('ROLLBACK'); } catch {} throw e; }
      };
      const t = run('BEGIN');
      t.deferred = t; t.immediate = run('BEGIN IMMEDIATE'); t.exclusive = run('BEGIN EXCLUSIVE');
      return t;
    }
    close() { this._db.close(); this.open = false; }
  };
}

export default Impl;
