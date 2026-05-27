-- ============================================================
-- COIFLIB — Données de test (seed)
-- Exécuter APRÈS schema.sql et policies.sql
--
-- ORDRE RECOMMANDÉ :
--   1. Exécuter ce fichier (section SERVICES)
--   2. Créer les 3 comptes dans Authentication > Users
--   3. Exécuter la section PROFILS (ci-dessous) — utilise auth.users par email
-- ============================================================

-- ============================================================
-- SECTION 1 — SERVICES (catalogue global)
-- Peut être exécutée dès le début
-- ============================================================
INSERT INTO public.services (id, name, icon, category) VALUES
  ('11111111-0000-0000-0000-000000000001', 'Nattes', '🧶', 'afro'),
  ('11111111-0000-0000-0000-000000000002', 'Tresses', '✨', 'afro'),
  ('11111111-0000-0000-0000-000000000003', 'Dégradé', '✂️', 'coupe'),
  ('11111111-0000-0000-0000-000000000004', 'Brushing', '💨', 'coiffage'),
  ('11111111-0000-0000-0000-000000000005', 'Coupe courte', '✂️', 'coupe'),
  ('11111111-0000-0000-0000-000000000006', 'Coupe longue', '💇', 'coupe'),
  ('11111111-0000-0000-0000-000000000007', 'Couleur', '🎨', 'coloration'),
  ('11111111-0000-0000-0000-000000000008', 'Balayage', '🌈', 'coloration'),
  ('11111111-0000-0000-0000-000000000009', 'Lissage', '🔥', 'traitement'),
  ('11111111-0000-0000-0000-000000000010', 'Chignon', '👑', 'coiffage')
ON CONFLICT (name) DO NOTHING;

-- ============================================================
-- SECTION 2 — PROFILS + DONNÉES LIÉES
-- À exécuter APRÈS avoir créé ces comptes (Authentication > Users) :
--   amina@test.com   / Test1234!
--   sarah@test.com   / Test1234!
--   client@test.com  / Test1234!
-- Les IDs sont lus depuis auth.users — pas besoin de copier les UUIDs.
-- ============================================================

-- Coiffeuse 1 : Amina Diallo
INSERT INTO public.users (
  id, firstname, lastname, email, role,
  avatar_url, bio, latitude, longitude, is_online
)
SELECT
  u.id,
  'Amina',
  'Diallo',
  'amina@test.com',
  'hairdresser',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=amina&backgroundColor=b6e3f4',
  'Coiffeuse passionnée spécialisée en tresses africaines. 5 ans d''expérience. Basée à Paris 18ème.',
  48.8900,
  2.3470,
  TRUE
FROM auth.users u
WHERE u.email = 'amina@test.com'
ON CONFLICT (id) DO UPDATE SET
  firstname = EXCLUDED.firstname,
  is_online = EXCLUDED.is_online;

-- Coiffeuse 2 : Sarah Moreau
INSERT INTO public.users (
  id, firstname, lastname, email, role,
  avatar_url, bio, latitude, longitude, is_online
)
SELECT
  u.id,
  'Sarah',
  'Moreau',
  'sarah@test.com',
  'hairdresser',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=sarah&backgroundColor=ffdfbf',
  'Coiffeuse diplômée, passionnée par les coupes tendance et les dégradés. Paris 11ème.',
  48.8600,
  2.3800,
  TRUE
FROM auth.users u
WHERE u.email = 'sarah@test.com'
ON CONFLICT (id) DO UPDATE SET
  firstname = EXCLUDED.firstname,
  is_online = EXCLUDED.is_online;

-- Client test
INSERT INTO public.users (
  id, firstname, lastname, email, role, avatar_url
)
SELECT
  u.id,
  'Thomas',
  'Bernard',
  'client@test.com',
  'client',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=thomas&backgroundColor=d1f4cc'
FROM auth.users u
WHERE u.email = 'client@test.com'
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- SERVICES DES COIFFEUSES
-- ============================================================

INSERT INTO public.user_services (user_id, service_id)
SELECT u.id, s.id
FROM auth.users u
CROSS JOIN (VALUES
  ('11111111-0000-0000-0000-000000000001'::uuid),
  ('11111111-0000-0000-0000-000000000002'::uuid),
  ('11111111-0000-0000-0000-000000000004'::uuid),
  ('11111111-0000-0000-0000-000000000010'::uuid)
) AS s(id)
WHERE u.email = 'amina@test.com'
ON CONFLICT DO NOTHING;

INSERT INTO public.user_services (user_id, service_id)
SELECT u.id, s.id
FROM auth.users u
CROSS JOIN (VALUES
  ('11111111-0000-0000-0000-000000000003'::uuid),
  ('11111111-0000-0000-0000-000000000005'::uuid),
  ('11111111-0000-0000-0000-000000000006'::uuid),
  ('11111111-0000-0000-0000-000000000007'::uuid)
) AS s(id)
WHERE u.email = 'sarah@test.com'
ON CONFLICT DO NOTHING;

-- ============================================================
-- DISPONIBILITÉS (prochains jours)
-- ============================================================

INSERT INTO public.availability (hairdresser_id, start_time, end_time, is_booked)
SELECT u.id, t.start_time, t.end_time, FALSE
FROM auth.users u
CROSS JOIN (VALUES
  (NOW() + INTERVAL '1 day' + INTERVAL '10 hours', NOW() + INTERVAL '1 day' + INTERVAL '12 hours'),
  (NOW() + INTERVAL '1 day' + INTERVAL '14 hours', NOW() + INTERVAL '1 day' + INTERVAL '16 hours'),
  (NOW() + INTERVAL '2 days' + INTERVAL '9 hours', NOW() + INTERVAL '2 days' + INTERVAL '11 hours'),
  (NOW() + INTERVAL '3 days' + INTERVAL '15 hours', NOW() + INTERVAL '3 days' + INTERVAL '17 hours'),
  (NOW() + INTERVAL '5 days' + INTERVAL '10 hours', NOW() + INTERVAL '5 days' + INTERVAL '12 hours')
) AS t(start_time, end_time)
WHERE u.email = 'amina@test.com';

INSERT INTO public.availability (hairdresser_id, start_time, end_time, is_booked)
SELECT u.id, t.start_time, t.end_time, FALSE
FROM auth.users u
CROSS JOIN (VALUES
  (NOW() + INTERVAL '1 day' + INTERVAL '11 hours', NOW() + INTERVAL '1 day' + INTERVAL '13 hours'),
  (NOW() + INTERVAL '2 days' + INTERVAL '14 hours', NOW() + INTERVAL '2 days' + INTERVAL '16 hours'),
  (NOW() + INTERVAL '4 days' + INTERVAL '9 hours', NOW() + INTERVAL '4 days' + INTERVAL '11 hours'),
  (NOW() + INTERVAL '6 days' + INTERVAL '16 hours', NOW() + INTERVAL '6 days' + INTERVAL '18 hours')
) AS t(start_time, end_time)
WHERE u.email = 'sarah@test.com';

-- Vérification (optionnel) : doit retourner 3 lignes
-- SELECT id, email FROM auth.users
-- WHERE email IN ('amina@test.com', 'sarah@test.com', 'client@test.com');
