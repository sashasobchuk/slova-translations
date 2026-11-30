// Сувора перевірка повноти: КОЖНА мова має мати рівно ті ключі й типи значень, що й uk.
// Відсутній/зайвий ключ або інший тип (рядок замість функції) → exit 1.
// Запуск: node tools/check-complete.mjs   (перед кожним підняттям версії застосунку)
import {readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseTranslationFile} from './parseTranslationFile.js'
import {listLocaleFiles} from './locales.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const files = listLocaleFiles(root)

const collect = (obj, prefix = '', out = new Map()) => {
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object') collect(v, path, out)
    else out.set(path, typeof v === 'string' && v.length === 0 ? 'empty' : typeof v)
  }
  return out
}

const parsed = {}
for (const [locale, rel] of Object.entries(files)) parsed[locale] = collect(parseTranslationFile(readFileSync(join(root, rel), 'utf8')).value)

const ref = parsed.uk
let bad = 0
for (const [locale, keys] of Object.entries(parsed)) {
  if (locale === 'uk') continue
  const missing = [...ref.keys()].filter(k => !keys.has(k))
  const extra = [...keys.keys()].filter(k => !ref.has(k))
  const type = [...ref].filter(([k, t]) => keys.has(k) && keys.get(k) !== t && t !== 'empty').map(([k]) => k)
  const empty = [...keys].filter(([, t]) => t === 'empty').map(([k]) => k)
  if (missing.length || type.length || empty.length) {
    bad++
    console.error(`✗ ${locale}: missing ${missing.length}, extra ${extra.length}, wrong type ${type.length}, empty ${empty.length}`)
    for (const [name, list] of [['missing', missing], ['extra', extra], ['type', type], ['empty', empty]])
      if (list.length) console.error(`    ${name}: ${list.slice(0, 5).join(', ')}${list.length > 5 ? ', …' : ''}`)
  }
}
console.log(bad ? `${bad} з ${Object.keys(parsed).length - 1} мов неповні` : `Усі ${Object.keys(parsed).length - 1} мов повні (ключі й типи = uk)`)
process.exit(bad ? 1 : 0)
