-- ریاضی‌یار سوم | راه‌اندازی امن پروفایل هنگام ثبت‌نام
-- این فایل را می‌توان در Supabase SQL Editor اجرا کرد.
-- تابع با دسترسی مالک اجرا می‌شود تا بتواند رکوردها را با وجود RLS بسازد.
-- نقش هر ثبت‌نام عمومی همیشه student است و از metadata کاربر نقش گرفته نمی‌شود.

create or replace function public.handle_new_student()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), 'دانش‌آموز'),
    'student'
  )
  on conflict (id) do nothing;

  insert into public.student_progress (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_riazi on auth.users;

create trigger on_auth_user_created_riazi
after insert on auth.users
for each row
execute function public.handle_new_student();
