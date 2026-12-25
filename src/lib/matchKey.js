// A key that is the same for two names only when they are the same product
// written a little differently: case, punctuation, word order, "34 oz" vs
// "34oz", "lbs" vs "lb", "gr" vs "g", and a few short words BWA's list uses.
// Names that differ in any real word or in size never share a key.
const SHORT_WORDS = {
  ckie: 'cookie', ckies: 'cookie', spagetti: 'spaghetti', 'm.balls': 'meatballs',
  'deter.': 'detergent', 'eff.': 'efficiency', 'asst.': 'assorted', 'ast.': 'assorted',
  'choc.': 'chocolate', chz: 'cheese', clnr: 'cleaner', blch: 'bleach', pwr: 'power',
  'concen.': 'concentrate', frsh: 'fresh', 'rasp.': 'raspberry', 'unsc.': 'unscented',
  'vit.': 'vitamin', 'sens.': 'sensitive', 'reg.': 'regular', 'indv.': 'individual',
}
const UNITS = { lbs: 'lb', grm: 'g', gm: 'g', gr: 'g', ltr: 'l', litre: 'l', count: 'ct', pack: 'pk' }

export function matchKey(name, size = '') {
  let t = `${name} ${size}`.toLowerCase().replace(/&/g, ' and ')
  t = t.split(/\s+/).map(w => SHORT_WORDS[w] || w).join(' ')
  t = t.replace(/fl\.?\s*oz/g, 'floz')
    .replace(/(\d)\s+(floz|oz|lbs?|kg|grm|gm|gr|g|ml|ltr|litre|l|gal|ct|count|pk|pack)\b/g, '$1$2')
    .replace(/(\d)(lbs|grm|gm|gr|ltr|litre|count|pack)\b/g, (_, d, u) => d + UNITS[u])
    .replace(/[^a-z0-9. ]/g, ' ')
    .replace(/\.(?!\d)|(?<!\d)\./g, ' ')
  const words = [...new Set(t.split(/\s+/).filter(Boolean))].sort()
  return words.join(' ')
}

// True when the key names a size (34oz, 2lb, 12ct...). Without one, two
// "Frozen Salmon Fillet" rows could be different packs, so they never match.
export function hasSize(key) {
  return /\d(floz|oz|lb|kg|g|ml|l|gal|ct|pk)\b/.test(key)
}

// "Generic" and store-brand items share a name across stores without being
// the same product, so they never count as a sure match.
function canMatch(key) {
  return hasSize(key) && !/\b(generic|store brand|members? selection)\b/.test(key)
}

// Point each scanned row at the existing item it exactly matches, so a new
// flyer adds prices to items already in the book instead of new copies.
// rows: [[canonical, display, size, price, ...]]; items: [{canonical, display, size}]
export function snapToExisting(rows, items) {
  const byKey = new Map()
  for (const it of items) {
    const k = matchKey(it.display, it.size)
    if (!canMatch(k)) continue
    // two existing items with one key: not sure which, so match neither
    byKey.set(k, byKey.has(k) && byKey.get(k) !== it.canonical ? null : it.canonical)
  }
  const known = new Set(items.map(i => i.canonical))
  return rows.map(r => {
    if (known.has(r[0])) return r
    const k = matchKey(r[1] || r[0], r[2] || '')
    const hit = canMatch(k) && byKey.get(k)
    return hit ? [hit, ...r.slice(1)] : r
  })
}

// The canonicals worth sending with a scan: items that came from sale
// flyers, newest first. Wholesale lists like BWA's are left out of the
// prompt (they are still matched afterwards by snapToExisting), which keeps
// each scan's prompt about a quarter of its old size.
export function promptCanonicals(items, limit = 800) {
  return items
    .filter(it => it.history.some(h => h.endDate))
    .map(it => [it.canonical, it.history.reduce((m, h) => (h.date > m ? h.date : m), '')])
    .sort((a, b) => b[1].localeCompare(a[1]))
    .slice(0, limit)
    .map(([c]) => c)
}
