-- Run as postgres in Supabase SQL Editor. See README for the two Vault entries.
create extension if not exists pg_cron with schema pg_catalog;
create schema if not exists medicare_health;
create extension if not exists http with schema medicare_health;

-- Reusing this job name updates the existing schedule.
select cron.schedule(
  'medicare-database-health',
  '48 2,8,14,20 * * *',
  $job$
    do $check$
    declare
      project_url text;
      api_key text;
      response_status integer;
      response_body text;
    begin
      select decrypted_secret into strict project_url
        from vault.decrypted_secrets where name = 'medicare_health_url';
      select decrypted_secret into strict api_key
        from vault.decrypted_secrets where name = 'medicare_health_anon_key';

      -- Check the Data API and table access without returning any records.
      select status, content into response_status, response_body
        from medicare_health.http((
          'GET',
          project_url || '/rest/v1/Doctor?select=id&limit=0',
          array[('apikey', api_key)::medicare_health.http_header],
          null, null
        )::medicare_health.http_request);

      if response_status is distinct from 200 or response_body::jsonb is distinct from '[]'::jsonb then
        raise exception 'MediCare Data API health check failed (HTTP %)', response_status;
      end if;
    end
    $check$;
  $job$
);
