import {
  uid,
  order,
  fulfill,
  pay,
  post,
  reconcile,
  validate,
  log,
} from './model.js';

export function applyCommand(d, cmd, owner, actor) {
  const { op, id, v = {}, buy, lines, account } = cmd;
  const assert = (ok) => {
    if (!ok) throw Error('Perintah atau data tidak valid');
  };
  const text = (s) => typeof s === 'string' && s.trim() && s.length <= 200;
  const find = (rows) => {
    const row = rows.find((x) => x.id === id);
    assert(row);
    return row;
  };
  switch (op) {
    case 'restore':
      assert(owner);
      validate(v);
      return v;
    case 'rename':
      assert(owner && text(v.name));
      d.name = v.name;
      break;
    case 'contact':
    case 'product': {
      const product = op === 'product',
        rows = product ? d.products : d.people;
      const old = id ? find(rows) : null;
      const row = product
        ? {
            name: v.name,
            min: v.min,
            stock: v.stock,
            cost: v.cost,
            price: v.price,
            vendor: v.vendor,
          }
        : { name: v.name, city: v.city, contact: v.contact, buy, lead: v.lead };
      if (old && !product) assert(old.buy === buy);
      row.id = old?.id || uid();
      const before = old?.stock || 0;
      if (old) Object.assign(old, row);
      else rows.unshift(row);
      log(
        d,
        product ? 'Data produk' : 'Data kontak',
        row.name,
        product ? { product: row.id, before, after: row.stock } : {},
      );
      break;
    }
    case 'adjust': {
      const p = find(d.products);
      log(d, 'Penyesuaian stok', p.name, {
        before: p.stock,
        after: v.stock,
        product: id,
      });
      p.stock = v.stock;
      break;
    }
    case 'advance': {
      const o = find(d.orders);
      assert(!o.buy && !o.done && !(o.stage >= 2));
      o.stage = (o.stage || 0) + 1;
      log(d, o.stage === 1 ? 'Diproses' : 'Siap kirim', id, { order: id });
      break;
    }
    case 'order':
      order(d, buy, v.party, lines, v.due);
      break;
    case 'deliver':
      fulfill(d, id);
      break;
    case 'payment':
      pay(d, id, v.sum, v.account);
      break;
    case 'account':
      assert(text(v.name) && !d.accounts.includes(v.name));
      d.accounts.push(v.name);
      break;
    case 'cash':
    case 'transfer': {
      assert(v.sum > 0 && text(v.title));
      const transfer = op === 'transfer';
      if (transfer) {
        assert(v.type !== account);
        post(d, v.type, v.sum, v.title, 'Transfer');
      } else
        assert(
          ['Beban', 'Penjualan', 'Modal', 'Penarikan', 'Pembelian'].includes(
            v.type,
          ),
        );
      post(
        d,
        account,
        !transfer && ['Penjualan', 'Modal'].includes(v.type) ? v.sum : -v.sum,
        v.title,
        transfer ? 'Transfer' : v.type,
      );
      log(d, transfer ? 'Transfer' : v.type, v.title, { value: v.sum });
      break;
    }
    case 'bank':
      assert(v.sum > 0 && ['in', 'out'].includes(v.direction));
      d.bank.unshift({
        id: uid(),
        date: v.date,
        title: v.title,
        value: v.sum * (v.direction === 'in' ? 1 : -1),
        account: v.account,
        match: '',
      });
      log(d, 'Mutasi bank', v.title);
      break;
    case 'match':
      reconcile(d, id, v.entry);
      break;
    case 'unmatch':
      find(d.bank).match = '';
      log(d, 'Pencocokan dibatalkan', id);
      break;
    case 'appointment':
      d.appointments.push({
        id: uid(),
        title: v.title,
        time: v.time,
        date: v.date,
      });
      log(d, 'Agenda dibuat', v.title);
      break;
    case 'task':
      assert(
        [...d.orders, ...d.products, ...d.bank].some(
          (x) => x.id === id || 'work' + x.id === id,
        ),
      );
      d.tasks[id] ??= {};
      if (v.until !== undefined) d.tasks[id].until = v.until;
      if (typeof v.mine === 'boolean')
        d.tasks[id].assigned = v.mine ? actor : '';
      break;
    case 'remind':
      find(d.orders);
      log(d, 'Pengingat disalin', id, { order: id });
      break;
    default:
      throw Error('Perintah tidak tersedia');
  }
  validate(d);
  return d;
}
