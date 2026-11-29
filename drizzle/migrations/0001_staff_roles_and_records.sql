CREATE TYPE public.app_role AS ENUM ('manager','zootechnician','veterinarian','insemination_tech','maternity_operator','lab_specialist','milk_operator');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  full_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid, _roles public.app_role[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = ANY(_roles))
$$;
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.has_any_role(uuid, public.app_role[]) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.is_staff(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_any_role(uuid, public.app_role[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

CREATE POLICY "Own or manager read roles" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'manager')));
CREATE POLICY "Manager add roles" ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'manager')));
CREATE POLICY "Manager remove roles" ON public.user_roles FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'manager')) AND user_id <> (select auth.uid()));

CREATE POLICY "Own or staff read profiles" ON public.profiles FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "Own update profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'))
  ON CONFLICT (id) DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'manager') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'manager');
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.profiles (id, email, full_name)
SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name') FROM auth.users ON CONFLICT DO NOTHING;
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'manager' FROM auth.users ORDER BY created_at LIMIT 1 ON CONFLICT DO NOTHING;

-- provenance on department records
ALTER TABLE public.inseminations ADD COLUMN created_by uuid, ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(), ADD COLUMN source text NOT NULL DEFAULT 'импорт';
ALTER TABLE public.calvings ADD COLUMN created_by uuid, ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(), ADD COLUMN source text NOT NULL DEFAULT 'импорт';
ALTER TABLE public.milk_tests ADD COLUMN created_by uuid, ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(), ADD COLUMN source text NOT NULL DEFAULT 'импорт';
ALTER TABLE public.vet_treatments ADD COLUMN created_by uuid, ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(), ADD COLUMN source text NOT NULL DEFAULT 'импорт';
ALTER TABLE public.disposals ADD COLUMN created_by uuid, ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(), ADD COLUMN source text NOT NULL DEFAULT 'импорт';
CREATE INDEX inseminations_created_by_idx ON public.inseminations (created_by, created_at desc);
CREATE INDEX calvings_created_by_idx ON public.calvings (created_by, created_at desc);
CREATE INDEX milk_tests_created_by_idx ON public.milk_tests (created_by, created_at desc);
CREATE INDEX vet_treatments_created_by_idx ON public.vet_treatments (created_by, created_at desc);

SELECT setval('inseminations_id_seq', (SELECT COALESCE(max(id),1) FROM public.inseminations));
SELECT setval('calvings_id_seq', (SELECT COALESCE(max(id),1) FROM public.calvings));
SELECT setval('milk_tests_id_seq', (SELECT COALESCE(max(id),1) FROM public.milk_tests));
SELECT setval('vet_treatments_id_seq', (SELECT COALESCE(max(id),1) FROM public.vet_treatments));
SELECT setval('disposals_id_seq', (SELECT COALESCE(max(id),1) FROM public.disposals));

GRANT INSERT ON public.inseminations, public.calvings, public.milk_tests, public.vet_treatments TO authenticated;
GRANT USAGE ON SEQUENCE inseminations_id_seq, calvings_id_seq, milk_tests_id_seq, vet_treatments_id_seq TO authenticated;

-- replace open read policies with staff-only
DROP POLICY "Staff read animals" ON public.animals;
DROP POLICY "Staff update animals" ON public.animals;
DROP POLICY "Staff read calv" ON public.calvings;
DROP POLICY "Staff read disp" ON public.disposals;
DROP POLICY "Staff read ins" ON public.inseminations;
DROP POLICY "Staff read milk" ON public.milk_tests;
DROP POLICY "Staff read vet" ON public.vet_treatments;

CREATE POLICY "Staff read animals" ON public.animals FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Zoo or manager update animals" ON public.animals FOR UPDATE TO authenticated
  USING ((select public.has_any_role((select auth.uid()), ARRAY['manager','zootechnician']::public.app_role[])))
  WITH CHECK ((select public.has_any_role((select auth.uid()), ARRAY['manager','zootechnician']::public.app_role[])));
CREATE POLICY "Staff read calv" ON public.calvings FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff read disp" ON public.disposals FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff read ins" ON public.inseminations FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff read milk" ON public.milk_tests FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff read vet" ON public.vet_treatments FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));

CREATE POLICY "Tech add ins" ON public.inseminations FOR INSERT TO authenticated
  WITH CHECK (created_by = (select auth.uid()) AND (select public.has_any_role((select auth.uid()), ARRAY['manager','insemination_tech']::public.app_role[])));
CREATE POLICY "Vet add vet" ON public.vet_treatments FOR INSERT TO authenticated
  WITH CHECK (created_by = (select auth.uid()) AND (select public.has_any_role((select auth.uid()), ARRAY['manager','veterinarian']::public.app_role[])));
CREATE POLICY "Maternity add calv" ON public.calvings FOR INSERT TO authenticated
  WITH CHECK (created_by = (select auth.uid()) AND (select public.has_any_role((select auth.uid()), ARRAY['manager','maternity_operator']::public.app_role[])));
CREATE POLICY "Milk add tests" ON public.milk_tests FOR INSERT TO authenticated
  WITH CHECK (created_by = (select auth.uid()) AND (select public.has_any_role((select auth.uid()), ARRAY['manager','milk_operator','lab_specialist']::public.app_role[])));