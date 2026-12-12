-- ریاضی‌یار سوم | Supabase schema
-- این فایل را در Supabase > SQL Editor اجرا کنید.
-- سیاست‌ها عمداً حداقلی هستند؛ نقش‌های ممتاز را از سمت کلاینت قابل انتخاب نکنید.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'دانش‌آموز',
  role text not null default 'student' check (role in ('student','teacher','school_admin','system_admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.student_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  points integer not null default 0 check (points >= 0),
  lessons integer not null default 0 check (lessons >= 0),
  badges text[] not null default '{}',
  completed_topics text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.class_students (
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  primary key (class_id, student_id)
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null,
  topic text not null check (topic in ('fractions','multiply')),
  questions jsonb not null default '[]'::jsonb,
  due_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.assignment_attempts (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  score integer not null default 0 check (score between 0 and 100),
  answers jsonb not null default '[]'::jsonb,
  completed_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

alter table public.profiles enable row level security;
alter table public.student_progress enable row level security;
alter table public.classes enable row level security;
alter table public.class_students enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_attempts enable row level security;

-- کاربر فقط پروفایل خودش را می‌بیند و ویرایش می‌کند.
create policy "profile_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profile_insert_own_student" on public.profiles for insert with check (auth.uid() = id and role = 'student');
create policy "profile_update_own_name" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id and role = 'student');

-- هر دانش‌آموز فقط رکورد پیشرفت خودش را می‌بیند/می‌نویسد.
create policy "progress_select_own" on public.student_progress for select using (auth.uid() = user_id);
create policy "progress_insert_own" on public.student_progress for insert with check (auth.uid() = user_id);
create policy "progress_update_own" on public.student_progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- دسترسی‌های کلاس/تکلیف در نسخه بعد با عضویت و نقش‌های تأییدشده تکمیل می‌شود.
-- تا آن زمان جدول‌های مدیریتی از سمت مرورگر قابل خواندن/نوشتن نیستند.
