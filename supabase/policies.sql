-- ============================================================
-- COIFLIB — Row Level Security Policies
-- Exécuter APRÈS schema.sql
-- ============================================================

-- Activer RLS sur toutes les tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- POLICIES: users
-- ============================================================

-- Tout le monde peut voir les profils publics
CREATE POLICY "users_select_all" ON public.users
  FOR SELECT USING (TRUE);

-- Un user ne peut modifier que son propre profil
CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- Insert géré par le trigger handle_new_user (SECURITY DEFINER)
-- Pas de policy INSERT nécessaire pour les users

-- ============================================================
-- POLICIES: services
-- ============================================================

-- Services lisibles par tous
CREATE POLICY "services_select_all" ON public.services
  FOR SELECT USING (TRUE);

-- Seuls les admins peuvent créer des services (via service role)
CREATE POLICY "services_insert_admin" ON public.services
  FOR INSERT WITH CHECK (FALSE); -- bloqué côté client, géré via service role

-- ============================================================
-- POLICIES: user_services
-- ============================================================

-- Lisible par tous
CREATE POLICY "user_services_select_all" ON public.user_services
  FOR SELECT USING (TRUE);

-- Modification par le propriétaire uniquement
CREATE POLICY "user_services_insert_own" ON public.user_services
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_services_delete_own" ON public.user_services
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- POLICIES: availability
-- ============================================================

-- Lisible par tous (pour la carte)
CREATE POLICY "availability_select_all" ON public.availability
  FOR SELECT USING (TRUE);

-- Seul le coiffeur propriétaire peut gérer ses créneaux
CREATE POLICY "availability_insert_own" ON public.availability
  FOR INSERT WITH CHECK (auth.uid() = hairdresser_id);

CREATE POLICY "availability_update_own" ON public.availability
  FOR UPDATE USING (auth.uid() = hairdresser_id);

CREATE POLICY "availability_delete_own" ON public.availability
  FOR DELETE USING (auth.uid() = hairdresser_id);

-- ============================================================
-- POLICIES: bookings
-- ============================================================

-- Un client voit ses propres bookings; un coiffeur voit les bookings qui le concernent
CREATE POLICY "bookings_select_involved" ON public.bookings
  FOR SELECT USING (
    auth.uid() = client_id OR auth.uid() = hairdresser_id
  );

-- Un client peut créer un booking
CREATE POLICY "bookings_insert_client" ON public.bookings
  FOR INSERT WITH CHECK (auth.uid() = client_id);

-- Mise à jour du statut :
--   - Le coiffeur peut accepter/refuser (pending → accepted/declined)
--   - Le client peut annuler (pending/accepted → cancelled)
CREATE POLICY "bookings_update_involved" ON public.bookings
  FOR UPDATE USING (
    auth.uid() = client_id OR auth.uid() = hairdresser_id
  );

-- ============================================================
-- POLICIES: messages
-- ============================================================

-- Seules les parties d'un booking accepté peuvent lire les messages
CREATE POLICY "messages_select_booking_parties" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id
        AND b.status = 'accepted'
        AND (b.client_id = auth.uid() OR b.hairdresser_id = auth.uid())
    )
  );

-- Envoyer un message = booking accepté + être une des parties
CREATE POLICY "messages_insert_booking_parties" ON public.messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id
        AND b.status = 'accepted'
        AND (b.client_id = auth.uid() OR b.hairdresser_id = auth.uid())
    )
  );

-- ============================================================
-- POLICIES: notifications
-- ============================================================

-- Chacun voit ses propres notifications
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

-- Marquer comme lu
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- Insert géré par triggers SECURITY DEFINER
