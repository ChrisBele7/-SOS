-- ============================================
-- RPC: mark_job_paid — client marks a completed job as paid (MVP, no gateway)
-- Mirrors the function exactly as it exists in the live project (added there
-- manually, 2026-06); captured here so fresh environments match production.
-- ============================================
CREATE OR REPLACE FUNCTION public.mark_job_paid(p_job_id uuid)
 RETURNS jobs
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_job public.jobs;
begin
  update public.jobs
  set is_paid = true
  where id = p_job_id
    and client_id = auth.uid()
    and status = 'completed'
  returning * into v_job;

  if v_job.id is null then
    raise exception 'Job cannot be marked as paid';
  end if;

  return v_job;
end;
$function$;
