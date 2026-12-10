// Bypass testing (book §7.2.2, Offutt et al.). Pure logic.
// A small order form with client-side constraints, and a server handler that (wrongly) trusts
// the browser to have enforced them.

export const FORM = {
  action: 'POST /shop/order',
  fields: [
    { name: 'name', label: 'Name', kind: 'text', html: '<input name="name" required maxlength="20">', value: 'Ada' },
    { name: 'size', label: 'Size', kind: 'select', options: ['S', 'M', 'L'], html: '<select name="size">S | M | L</select>', value: 'M' },
    { name: 'qty', label: 'Quantity', kind: 'text', html: '<input name="qty">  + JavaScript: integer 1..10', value: '2' },
    { name: 'email', label: 'E-mail', kind: 'text', html: '<input name="email">  + JavaScript: must contain @', value: 'ada@example.org' },
    { name: 'price', label: 'Unit price', kind: 'hidden', html: '<input type="hidden" name="price" value="15.00">', value: '15.00' },
  ],
};

export const defaultRequest = () => Object.fromEntries(FORM.fields.map((f) => [f.name, f.value]));

/** What the browser (HTML attributes + JavaScript) would refuse to send. */
export function clientValidate(req) {
  const errs = [];
  if (req.name === undefined || String(req.name).trim() === '') errs.push('Name is required');
  if (req.name !== undefined && String(req.name).length > 20) errs.push('Name longer than maxlength=20 (the browser will not let you type it)');
  if (!['S', 'M', 'L'].includes(req.size)) errs.push('Size must be one of the drop-down values');
  if (!/^\d+$/.test(String(req.qty ?? '')) || +req.qty < 1 || +req.qty > 10) errs.push('Quantity must be a whole number 1..10');
  if (req.email !== undefined && req.email !== '' && !String(req.email).includes('@')) errs.push('E-mail must contain @');
  if (req.price !== '15.00') errs.push('Hidden price field changed (impossible from the page itself)');
  return errs;
}

const PRICES = { S: 15, M: 15, L: 17 };
const STOCK = 10;

/**
 * The server-side handler. Returns { status, kind: 'ok'|'rejected'|'failure', message }.
 * 'rejected' = the server noticed the bad input and refused politely (correct behaviour).
 * 'failure'  = crash (HTTP 500) or bad data accepted silently.
 */
export function serverHandle(req) {
  try {
    // FAULT: name is assumed present (the page marks it required)
    const name = req.name.trim();
    if (name === '') return { status: 200, kind: 'failure', message: 'Order stored with an empty customer name (bad data accepted)' };
    if (name.length > 20) return { status: 500, kind: 'failure', message: 'SQL error: value too long for column customer.name (VARCHAR 20)' };
    // the developer DID validate e-mail on the server: polite rejection
    if (req.email && !/^[^@\s]+@[^@\s]+$/.test(req.email)) return { status: 400, kind: 'rejected', message: 'Please enter a valid e-mail address.' };
    if (req.qty === undefined) return { status: 500, kind: 'failure', message: 'NumberFormatException: null (parameter qty missing)' };
    const qty = parseInt(req.qty, 10);
    // FAULT: trusts the hidden field for the price
    const unit = req.price !== undefined ? parseFloat(req.price) : PRICES[req.size];
    // FAULT: size is assumed to be one of the drop-down values
    const list = PRICES[req.size];
    if (list === undefined) return { status: 200, kind: 'failure', message: `Order stored with size "${req.size}" which the warehouse cannot pick (bad data accepted)` };
    if (Number.isNaN(qty)) return { status: 200, kind: 'failure', message: 'Order stored with total = NaN (bad data accepted)' };
    if (qty < 1) return { status: 200, kind: 'failure', message: `Order accepted: total = ${(qty * unit).toFixed(2)} — the shop now owes the customer money` };
    if (qty > STOCK) return { status: 200, kind: 'failure', message: `Order accepted for ${qty} shirts; only ${STOCK} in stock (inventory now negative)` };
    if (unit !== list) return { status: 200, kind: 'failure', message: `Order accepted at the tampered price ${unit.toFixed(2)} (list price ${list.toFixed(2)})` };
    return { status: 200, kind: 'ok', message: `Order OK: ${qty} × ${req.size} for ${name}, total ${(qty * unit).toFixed(2)}` };
  } catch (e) {
    return { status: 500, kind: 'failure', message: `Server crash: ${e.message}` };
  }
}

/** Systematic bypass tests: violate each client-side constraint once (value- and parameter-level). */
export function bypassTests() {
  const base = defaultRequest();
  const mk = (label, level, patch, drop) => {
    const r = { ...base, ...patch };
    if (drop) delete r[drop];
    return { label, level, req: r };
  };
  return [
    mk('Omit the required name', 'value', { name: '' }),
    mk('Name of 40 characters (violates maxlength)', 'value', { name: 'A'.repeat(40) }),
    mk('Size not in the drop-down: "XXL"', 'value', { size: 'XXL' }),
    mk('Quantity -3', 'value', { qty: '-3' }),
    mk('Quantity "abc"', 'value', { qty: 'abc' }),
    mk('Quantity 500', 'value', { qty: '500' }),
    mk('E-mail without @', 'value', { email: 'ada' }),
    mk('Tamper hidden price = 0.01', 'value', { price: '0.01' }),
    mk('Remove the name parameter entirely', 'parameter', {}, 'name'),
    mk('Remove the qty parameter entirely', 'parameter', {}, 'qty'),
  ].map((t) => ({ ...t, blockedByBrowser: clientValidate(t.req).length > 0, response: serverHandle(t.req) }));
}
