CREATE OR REPLACE FUNCTION public.herd_monthly()
RETURNS TABLE (month text, milk numeric, fat numeric, protein numeric, scc numeric, tests bigint, calvings bigint, inseminations bigint, treatments bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH m AS (
    SELECT to_char(test_date,'YYYY-MM') mo, round(avg(milk_kg),1) milk, round(avg(fat),2) fat, round(avg(protein),2) protein, round(avg(scc)) scc, count(*) n
    FROM milk_tests GROUP BY 1
  ), c AS (SELECT to_char(calving_date,'YYYY-MM') mo, count(*) n FROM calvings WHERE calving_date IS NOT NULL GROUP BY 1),
  i AS (SELECT to_char(ins_date,'YYYY-MM') mo, count(*) n FROM inseminations WHERE ins_date IS NOT NULL GROUP BY 1),
  v AS (SELECT to_char(treat_date,'YYYY-MM') mo, count(*) n FROM vet_treatments WHERE treat_date IS NOT NULL GROUP BY 1),
  allm AS (SELECT mo FROM m UNION SELECT mo FROM c UNION SELECT mo FROM i UNION SELECT mo FROM v)
  SELECT a.mo, m.milk, m.fat, m.protein, m.scc, COALESCE(m.n,0), COALESCE(c.n,0), COALESCE(i.n,0), COALESCE(v.n,0)
  FROM allm a LEFT JOIN m USING (mo) LEFT JOIN c USING (mo) LEFT JOIN i USING (mo) LEFT JOIN v USING (mo)
  ORDER BY a.mo
$$;
REVOKE EXECUTE ON FUNCTION public.herd_monthly() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.herd_monthly() TO authenticated, service_role;