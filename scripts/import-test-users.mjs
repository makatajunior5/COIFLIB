#!/usr/bin/env node
/**
 * Importe les utilisateurs depuis supabase/test-users.csv
 * via l'API Admin Supabase (service_role).
 *
 * Usage (depuis le dossier coiflib/) :
 *   node scripts/import-test-users.mjs
 *
 * Prérequis : schema.sql + policies.sql déjà exécutés.
 * Après import : node scripts/seed-test-profiles.mjs
 */

import { readFileSync, existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { createClient } from '@supabase/supabase-js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

function loadEnv() {
  const path = resolve(root, '.env.local')
  if (!existsSync(path)) {
    console.error('❌ Fichier .env.local introuvable.')
    process.exit(1)
  }
  const env = {}
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i === -1) continue
    env[t.slice(0, i).trim()] = t.slice(i + 1).trim()
  }
  return env
}

function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/)
  const headers = lines[0].split(',').map((h) => h.trim())
  return lines.slice(1).filter(Boolean).map((line) => {
    const values = []
    let cur = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (c === '"') {
        inQuotes = !inQuotes
        continue
      }
      if (c === ',' && !inQuotes) {
        values.push(cur.trim())
        cur = ''
        continue
      }
      cur += c
    }
    values.push(cur.trim())
    const row = {}
    headers.forEach((h, i) => {
      row[h] = values[i] ?? ''
    })
    return row
  })
}

async function main() {
  const env = loadEnv()
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY

  if (!url?.includes('supabase.co') || !serviceKey?.startsWith('eyJ')) {
    console.error('❌ Configure NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local')
    process.exit(1)
  }

  const csvPath = resolve(root, 'supabase', 'test-users.csv')
  const rows = parseCsv(readFileSync(csvPath, 'utf8'))
  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: listData } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  const existingEmails = new Set((listData?.users ?? []).map((u) => u.email))

  console.log(`\n📋 Import de ${rows.length} utilisateurs depuis test-users.csv\n`)

  for (const row of rows) {
    const { email, password, firstname, lastname, role } = row
    if (!email || !password) continue

    if (existingEmails.has(email)) {
      const found = listData.users.find((u) => u.email === email)
      console.log(`⏭️  ${email} — existe déjà (${found.id})`)
      continue
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { firstname, lastname, role },
    })

    if (error) {
      console.error(`❌ ${email} — ${error.message}`)
    } else {
      console.log(`✅ ${email} — ${role} (${data.user.id})`)
    }
  }

  console.log('\n▶ Prochaine étape : node scripts/seed-test-profiles.mjs\n')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
