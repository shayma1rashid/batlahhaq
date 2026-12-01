// Images are stored as base64 text in assets-b64/ and decoded into public/ before dev/build.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'

const SRC = 'assets-b64'
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]))
for (const f of walk(SRC)) {
  if (!f.endsWith('.b64')) continue
  const out = join('public', f.slice(SRC.length + 1, -4))
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, Buffer.from(readFileSync(f, 'utf8').replace(/\s+/g, ''), 'base64'))
}
console.log('assets decoded')
