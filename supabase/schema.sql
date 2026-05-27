-- ============================================================
-- COIFLIB — Schéma PostgreSQL complet
-- Exécuter dans Supabase SQL Editor
-- ============================================================

-- Extensions requises
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ============================================================
-- TABLE: users (profils étendus)
-- ============================================================
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  firstname TEXT NOT NULL,
  lastname TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('client', 'hairdresser')),
  avatar_url TEXT,
  bio TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  is_online BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TABLE: services (catalogue global)
-- ============================================================
CREATE TABLE public.services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  icon TEXT, -- emoji ou nom d'icône
  category TEXT NOT NULL DEFAULT 'general'
);

-- ============================================================
-- TABLE: user_services (liaison many-to-many)
-- ============================================================
CREATE TABLE public.user_services (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, service_id)
);

-- ============================================================
-- TABLE: availability (créneaux des coiffeurs)
-- ============================================================
CREATE TABLE public.availability (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hairdresser_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  is_booked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT no_overlap EXCLUDE USING gist (
    hairdresser_id WITH =,
    tstzrange(start_time, end_time) WITH &&
  )
);

-- ============================================================
-- TABLE: bookings (réservations)
-- ============================================================
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  hairdresser_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  availability_id UUID NOT NULL REFERENCES public.availability(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled', 'completed')),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (availability_id) -- un seul booking par créneau
);

-- ============================================================
-- TABLE: messages (chat temps réel)
-- ============================================================
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TABLE: notifications
-- ============================================================
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- 'booking_request', 'booking_accepted', 'booking_declined', 'new_message'
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  reference_id UUID, -- booking_id ou message_id
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEX pour performances
-- ============================================================
CREATE INDEX idx_users_role ON public.users(role);
CREATE INDEX idx_users_is_online ON public.users(is_online);
CREATE INDEX idx_users_location ON public.users(latitude, longitude)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
CREATE INDEX idx_availability_hairdresser ON public.availability(hairdresser_id);
CREATE INDEX idx_availability_start_time ON public.availability(start_time);
CREATE INDEX idx_bookings_client ON public.bookings(client_id);
CREATE INDEX idx_bookings_hairdresser ON public.bookings(hairdresser_id);
CREATE INDEX idx_bookings_status ON public.bookings(status);
CREATE INDEX idx_messages_booking ON public.messages(booking_id);
CREATE INDEX idx_messages_created ON public.messages(created_at);
CREATE INDEX idx_notifications_user ON public.notifications(user_id, is_read);

-- ============================================================
-- TRIGGERS: updated_at automatique
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- TRIGGER: marquer créneau comme réservé lors d'un booking
-- ============================================================
CREATE OR REPLACE FUNCTION mark_availability_booked()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'accepted' THEN
    UPDATE public.availability
    SET is_booked = TRUE
    WHERE id = NEW.availability_id;
  ELSIF OLD.status = 'accepted' AND NEW.status IN ('declined', 'cancelled') THEN
    UPDATE public.availability
    SET is_booked = FALSE
    WHERE id = NEW.availability_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER booking_status_change
  AFTER UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION mark_availability_booked();

-- ============================================================
-- TRIGGER: créer profil user à l'inscription
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, firstname, lastname, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'firstname', ''),
    COALESCE(NEW.raw_user_meta_data->>'lastname', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'client')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- TRIGGER: créer notification à l'acceptation d'un booking
-- ============================================================
CREATE OR REPLACE FUNCTION notify_booking_status()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'accepted' AND OLD.status = 'pending' THEN
    INSERT INTO public.notifications (user_id, type, title, body, reference_id)
    VALUES (
      NEW.client_id,
      'booking_accepted',
      'Réservation acceptée ! 🎉',
      'Votre coiffeur a accepté votre demande. Vous pouvez maintenant discuter.',
      NEW.id
    );
  ELSIF NEW.status = 'declined' AND OLD.status = 'pending' THEN
    INSERT INTO public.notifications (user_id, type, title, body, reference_id)
    VALUES (
      NEW.client_id,
      'booking_declined',
      'Réservation refusée',
      'Votre coiffeur n''a pas pu accepter votre demande.',
      NEW.id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER booking_notification
  AFTER UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION notify_booking_status();

-- ============================================================
-- TRIGGER: notifier sur nouveau message
-- ============================================================
CREATE OR REPLACE FUNCTION notify_new_message()
RETURNS TRIGGER AS $$
DECLARE
  booking_rec RECORD;
  recipient_id UUID;
BEGIN
  SELECT * INTO booking_rec FROM public.bookings WHERE id = NEW.booking_id;
  
  -- Le destinataire est l'autre partie
  IF NEW.sender_id = booking_rec.client_id THEN
    recipient_id := booking_rec.hairdresser_id;
  ELSE
    recipient_id := booking_rec.client_id;
  END IF;

  INSERT INTO public.notifications (user_id, type, title, body, reference_id)
  VALUES (
    recipient_id,
    'new_message',
    'Nouveau message',
    LEFT(NEW.content, 60),
    NEW.booking_id
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER message_notification
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION notify_new_message();
