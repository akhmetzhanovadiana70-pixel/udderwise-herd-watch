CREATE TABLE public.animals (
  id integer PRIMARY KEY,
  inz text, name text, sex text, breed text, birth_date date,
  mother_id integer, father text, origin text, origin_country_no text,
  arrival_date date, group_name text, status text, note text,
  weight_kg numeric, weight_date date,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid
);
CREATE TABLE public.milk_tests (id bigserial PRIMARY KEY, animal_id integer NOT NULL, test_date date NOT NULL, milk_kg numeric, fat numeric, protein numeric, scc numeric, dim integer);
CREATE TABLE public.inseminations (id bigserial PRIMARY KEY, animal_id integer NOT NULL, ins_date date, bull text, technician text, method text, us_date date, us_result text);
CREATE TABLE public.calvings (id bigserial PRIMARY KEY, animal_id integer NOT NULL, calving_date date, lactation_no integer, ease text, calf_sex text, calf_weight numeric, calf_id integer, note text);
CREATE TABLE public.vet_treatments (id bigserial PRIMARY KEY, animal_id integer NOT NULL, treat_date date, diagnosis text, drug text, dose text, route text, course_days integer, milk_withdrawal_days integer, vet text);
CREATE TABLE public.disposals (id bigserial PRIMARY KEY, animal_id integer NOT NULL, disp_date date, kind text, reason text, live_weight numeric, act_no text);
CREATE INDEX ON public.milk_tests (animal_id, test_date);
CREATE INDEX ON public.inseminations (animal_id);
CREATE INDEX ON public.calvings (animal_id);
CREATE INDEX ON public.vet_treatments (animal_id);
CREATE INDEX ON public.disposals (animal_id);
CREATE INDEX ON public.animals (weight_kg);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.animals, public.milk_tests, public.inseminations, public.calvings, public.vet_treatments, public.disposals TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON public.animals, public.milk_tests, public.inseminations, public.calvings, public.vet_treatments, public.disposals TO service_role;
ALTER TABLE public.animals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milk_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inseminations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calvings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vet_treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read animals" ON public.animals FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff update animals" ON public.animals FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Staff read milk" ON public.milk_tests FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff read ins" ON public.inseminations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff read calv" ON public.calvings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff read vet" ON public.vet_treatments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff read disp" ON public.disposals FOR SELECT TO authenticated USING (true);