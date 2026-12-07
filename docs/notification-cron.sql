select cron.schedule('digital-saathi-notifications','* * * * *', $$
 select net.http_post(url := (select decrypted_secret from vault.decrypted_secrets where name='notification_function_url'), headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select decrypted_secret from vault.decrypted_secrets where name='notification_cron_secret')), body := '{}'::jsonb, timeout_milliseconds := 120000);
$$);
