#!/usr/bin/env node
/**
 * Crée / met à jour les profils public.users + services + créneaux
 * à partir de supabase/test-users.csv
 *
 * Usage : node scripts/seed-test-profiles.mjs
 */

import { readFileSync, existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { createClient } from '@supabase/supabase-js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

const SERVICE_IDS = {
  Nattes: '11111111-0000-0000-0000-000000000001',
  Tresses: '11111111-0000-0000-0000-000000000002',
  'Dégradé': '11111111-0000-0000-0000-000000000003',
  Brushing: '11111111-0000-0000-0000-000000000004',
  'Coupe courte': '11111111-0000-0000-0000-000000000005',
  'Coupe longue': '11111111-0000-0000-0000-000000000006',
  Couleur: '11111111-0000-0000-0000-000000000007',
  Balayage: '11111111-0000-0000-0000-000000000008',
  Lissage: '11111111-0000-0000-0000-000000000009',
  Chignon: '11111111-0000-0000-0000-000000000010',
}

function loadEnv() {
  const path = resolve(root, '.env.local')
  if (!existsSync(path)) process.exit(1)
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
  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Catalogue services (si seed.sql pas encore exécuté)
  const services = Object.entries(SERVICE_IDS).map(([name, id], i) => ({
    id,
    name,
    icon: ['🧶', '✨', '✂️', '💨', '✂️', '💇', '🎨', '🌈', '🔥', '👑'][i] ?? '✂️',
    category: 'general',
  }))
  await supabase.from('services').upsert(services, { onConflict: 'name' })

  const rows = parseCsv(readFileSync(resolve(root, 'supabase', 'test-users.csv'), 'utf8'))
  const { data: listData } = await supabase.auth.admin.listUsers()
  const authByEmail = Object.fromEntries((listData?.users ?? []).map((u) => [u.email, u.id]))

  console.log('\n🌱 Seed profils depuis test-users.csv\n')

  for (const row of rows) {
    const userId = authByEmail[row.email]
    if (!userId) {
      console.warn(`⚠️  ${row.email} — pas dans Auth, lance import-test-users.mjs d'abord`)
      continue
    }

    const isHairdresser = row.role === 'hairdresser'
    const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(row.firstname)}`

    const profile = {
      id: userId,
      firstname: row.firstname,
      lastname: row.lastname,
      email: row.email,
      role: row.role,
      avatar_url: avatar,
      bio: row.bio || null,
      latitude: row.latitude ? parseFloat(row.latitude) : null,
      longitude: row.longitude ? parseFloat(row.longitude) : null,
      is_online: row.is_online === 'true',
    }

    const { error: upsertErr } = await supabase.from('users').upsert(profile)
    if (upsertErr) {
      console.error(`❌ profil ${row.email} — ${upsertErr.message}`)
      continue
    }
    console.log(`✅ profil ${row.email} (${row.role})`)

    if (!isHairdresser || !row.services) continue

    const serviceNames = row.services.split('|').map((s) => s.trim())
    for (const name of serviceNames) {
      const serviceId = SERVICE_IDS[name]
      if (!serviceId) continue
      await supabase.from('user_services').upsert({ user_id: userId, service_id: serviceId })
    }

    // Quelques créneaux pour chaque coiffeuse
    const slots = [
      { h: 10, dur: 2, day: 1 },
      { h: 14, dur: 2, day: 1 },
      { h: 9, dur: 2, day: 2 },
      { h: 15, dur: 2, day: 4 },
    ]
    for (const slot of slots) {
      const start = new Date()
      start.setDate(start.getDate() + slot.day)
      start.setHours(slot.h, 0, 0, 0)
      const end = new Date(start)
      end.setHours(start.getHours() + slot.dur)

      await supabase.from('availability').insert({
        hairdresser_id: userId,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        is_booked: false,
      })
    }
    console.log(`   └ créneaux + services pour ${row.firstname}`)
  }

  console.log('\n✨ Terminé. Connecte-toi avec n’importe quel email du CSV / Test1234!\n')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
