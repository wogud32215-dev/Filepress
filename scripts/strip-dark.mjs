import fs from 'node:fs'
import path from 'node:path'

function walk(dir) {
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, name.name)
    if (name.isDirectory()) walk(p)
    else if (/\.tsx$/.test(name.name)) {
      const s = fs.readFileSync(p, 'utf8')
      const n = s.replace(/\s+dark:[^\s"]+/g, '')
      if (n !== s) fs.writeFileSync(p, n)
    }
  }
}

walk(path.resolve('src'))