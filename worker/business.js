import { DurableObject } from 'cloudflare:workers';
import { applyCommand } from '../commands.js';
import { clock } from '../model.js';

export class Business extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    ctx.blockConcurrencyWhile(async () => {
      this.sql.exec(
        'CREATE TABLE IF NOT EXISTS doc(id INTEGER PRIMARY KEY CHECK(id=1), rev INTEGER NOT NULL, data TEXT NOT NULL)',
      );
      this.sql.exec(
        'CREATE TABLE IF NOT EXISTS audit(rev INTEGER PRIMARY KEY, email TEXT, op TEXT, created TEXT DEFAULT CURRENT_TIMESTAMP)',
      );
    });
  }

  init(data) {
    this.sql.exec(
      'INSERT OR IGNORE INTO doc(id, rev, data) VALUES(1, 1, ?)',
      JSON.stringify(data),
    );
    return {};
  }

  snapshot() {
    const row = this.sql
      .exec('SELECT rev, data FROM doc WHERE id = 1')
      .toArray()[0];
    if (!row) return { status: 404, error: 'Usaha tidak ditemukan.' };
    return { rev: row.rev, data: JSON.parse(row.data) };
  }

  command({ email, owner, body }) {
    clock.zone = this.env.TZ;
    return this.ctx.storage.transactionSync(() => {
      const row = this.sql
        .exec('SELECT rev, data FROM doc WHERE id = 1')
        .toArray()[0];
      if (!row) return { status: 404, error: 'Usaha tidak ditemukan.' };
      if (body.rev !== row.rev) {
        return {
          status: 409,
          error:
            'Data berubah di perangkat lain. Muat ulang sebelum melanjutkan.',
        };
      }
      let data;
      try {
        data = applyCommand(JSON.parse(row.data), body, owner, email);
      } catch {
        return {
          status: 422,
          error: 'Periksa nominal, stok, dan kelengkapan data.',
        };
      }
      const nextRev = row.rev + 1;
      this.sql.exec(
        'UPDATE doc SET data = ?, rev = ? WHERE id = 1',
        JSON.stringify(data),
        nextRev,
      );
      this.sql.exec(
        'INSERT INTO audit(rev, email, op) VALUES(?, ?, ?)',
        nextRev,
        email,
        body.op,
      );
      return { data, rev: nextRev };
    });
  }
}
