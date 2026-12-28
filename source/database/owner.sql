-- The owner's login, made without the dashboard, and nobody else able to sign up. Run once, after hosts.sql, as one transaction.
-- Fill in, and never commit: {{email}}, {{name}} (first name) and {{code}} (24 random letters and numbers, used once as the password).
-- The owner then opens  <app address>#owner={{code}}&email={{email}}  and chooses their own password, which replaces the code.
-- If the code goes astray before it is used: update auth.users set encrypted_password = extensions.crypt('new code', extensions.gen_salt('bf'));
do $$
declare v_id uuid := gen_random_uuid(); v_email text := lower('{{email}}');
begin
  if exists (select 1 from auth.users) then raise exception 'there is already a login'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, reauthentication_token, phone_change, phone_change_token)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email, extensions.crypt('{{code}}', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '', '', '', '', '');
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false), 'email', now(), now(), now());
  insert into keep.admins values (v_id);
  update keep.settings set owner = '{{name}}';
end $$;

-- does the job of turning off new sign-ups. To add a login later: drop trigger keep_no_signups on auth.users;
create function keep.no_signups() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'Sign-ups are closed'; end $$;
create trigger keep_no_signups before insert on auth.users for each row execute function keep.no_signups();
