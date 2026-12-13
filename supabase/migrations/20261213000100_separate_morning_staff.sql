-- SMART LAB 2.0: Separate fixed morning staff from A/B/C/D duty groups.
-- Draft migration only. Review and test in a non-production Supabase branch before applying.

begin;

create table if not exists public.smart_lab_morning_staff (
  employee_id uuid primary key references public."الموظفون"("المعرف") on delete restrict,
  active boolean not null default true,
  assigned_at timestamptz not null default now(),
  assigned_by uuid null references auth.users(id) on delete set null,
  notes text null
);

alter table public.smart_lab_morning_staff enable row level security;
revoke all on table public.smart_lab_morning_staff from anon, authenticated;

create or replace function public.smart_lab_admin_list_morning_staff()
returns table (
  employee_id uuid,
  full_name text,
  employee_number text,
  employee_status text,
  morning_active boolean,
  notes text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.smart_lab_is_admin() then
    raise exception 'غير مصرح: هذه البيانات لمسؤول النظام فقط';
  end if;
  return query
  select e."المعرف", e."الاسم الكامل", e."رقم الموظف", e."الحالة",
         coalesce(ms.active,false), ms.notes
  from public."الموظفون" e
  left join public.smart_lab_morning_staff ms on ms.employee_id=e."المعرف"
  where e."الحالة"='فعال'
  order by e."الاسم الكامل";
end;
$$;

create or replace function public.smart_lab_admin_set_morning_staff(
  p_employee_id uuid,
  p_active boolean,
  p_notes text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.smart_lab_is_admin() then
    raise exception 'غير مصرح: هذه العملية لمسؤول النظام فقط';
  end if;
  if p_employee_id is null or p_active is null then
    raise exception 'بيانات الموظف وحالة التكليف مطلوبة';
  end if;
  if not exists (
    select 1 from public."الموظفون" e
    where e."المعرف"=p_employee_id and e."الحالة"='فعال'
  ) then
    raise exception 'الموظف غير موجود أو غير فعال';
  end if;
  insert into public.smart_lab_morning_staff(employee_id,active,assigned_at,assigned_by,notes)
  values (p_employee_id,p_active,now(),auth.uid(),nullif(trim(coalesce(p_notes,'')),''))
  on conflict (employee_id) do update
    set active=excluded.active, assigned_at=now(), assigned_by=auth.uid(), notes=excluded.notes;
  return true;
end;
$$;

revoke all on function public.smart_lab_admin_list_morning_staff() from public, anon;
revoke all on function public.smart_lab_admin_set_morning_staff(uuid,boolean,text) from public, anon;
grant execute on function public.smart_lab_admin_list_morning_staff() to authenticated;
grant execute on function public.smart_lab_admin_set_morning_staff(uuid,boolean,text) to authenticated;

CREATE OR REPLACE FUNCTION public.smart_lab_start_work_session(p_location_ids uuid[], p_shift_kind text, p_latitude double precision, p_longitude double precision, p_accuracy_m double precision)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_employee uuid;
  v_group text;
  v_expected_group text;
  v_today date := (now() at time zone 'Asia/Baghdad')::date;
  v_clock time := (now() at time zone 'Asia/Baghdad')::time;
  v_dow integer := extract(dow from (now() at time zone 'Asia/Baghdad'))::integer;
  v_duty_date date;
  v_start timestamptz;
  v_end timestamptz;
  v_lat constant double precision := 33.3450769;
  v_lon constant double precision := 44.3785194;
  v_distance double precision;
  v_session uuid;
  v_schedule uuid;
begin
  if v_uid is null then raise exception 'يجب تسجيل الدخول'; end if;

  select e."المعرف" into v_employee
  from public."الموظفون" e
  where e."معرف حساب الدخول"=v_uid and e."الحالة"='فعال'
    and coalesce(auth.jwt()->'app_metadata'->>'must_change_password','false') <> 'true'
  limit 1;
  if v_employee is null then raise exception 'حساب الموظف غير فعال أو غير مرتبط'; end if;

  if p_location_ids is null or cardinality(p_location_ids)<1 or cardinality(p_location_ids)>2
     or (select count(distinct x) from unnest(p_location_ids) x)<>cardinality(p_location_ids) then
    raise exception 'اختر موقعاً واحداً أو موقعين فقط دون تكرار';
  end if;

  if exists (
    select 1 from unnest(p_location_ids) x
    where not exists (
      select 1 from public.smart_lab_employee_locations el
      join public."الطوابق والأقسام" l on l."المعرف"=el.location_id
      where el.employee_id=v_employee and el.location_id=x
        and el.active=true and l."فعال"=true
    )
  ) then raise exception 'يمكنك اختيار المواقع الثابتة الفعالة المكلف بها فقط'; end if;

  if p_shift_kind not in ('morning','night','friday_24h') then
    raise exception 'نوع الخفارة غير صالح';
  end if;

  if p_shift_kind='morning' then
    if not exists (
      select 1 from public.smart_lab_morning_staff ms
      where ms.employee_id=v_employee and ms.active=true
    ) then
      raise exception 'هذا الحساب غير معتمد ضمن الكادر الصباحي';
    end if;
  else
    select m.group_code into v_group
    from public.smart_lab_duty_group_members m
    where m.employee_id=v_employee and m.active=true;
    if v_group is null then raise exception 'لا توجد مجموعة خفارة فعالة لحسابك'; end if;
  end if;

  if p_latitude is null or p_longitude is null or p_accuracy_m is null
     or p_latitude not between -90 and 90 or p_longitude not between -180 and 180
     or p_accuracy_m<0 or p_accuracy_m>75 then
    raise exception 'دقة GPS غير كافية؛ فعّل الموقع الدقيق وحاول مجدداً';
  end if;

  v_distance := 6371000 * 2 * asin(sqrt(
    power(sin(radians(p_latitude-v_lat)/2),2) +
    cos(radians(v_lat))*cos(radians(p_latitude))*
    power(sin(radians(p_longitude-v_lon)/2),2)
  ));
  if v_distance>500 then raise exception 'أنت خارج نطاق المستشفى (500 متر)'; end if;

  if p_shift_kind='morning' then
    if v_dow=5 or v_clock<time '07:00' or v_clock>=time '13:00' then
      raise exception 'دوام الصباح متاح من 07:00 إلى 13:00 من السبت إلى الخميس فقط';
    end if;
    v_duty_date:=v_today;
    v_start:=((v_today::timestamp + time '07:00') at time zone 'Asia/Baghdad');
    v_end:=((v_today::timestamp + time '13:00') at time zone 'Asia/Baghdad');
  elsif p_shift_kind='night' then
    if v_dow=5 then raise exception 'يوم الجمعة له خفارة خاصة لمدة 24 ساعة'; end if;
    if v_clock>=time '07:00' and v_clock<time '14:00' then
      raise exception 'الخفارة الاعتيادية تبدأ 14:00 وتنتهي 07:00';
    end if;
    v_duty_date:=case when v_clock<time '07:00' then v_today-1 else v_today end;
    v_start:=((v_duty_date::timestamp + time '14:00') at time zone 'Asia/Baghdad');
    v_end:=(((v_duty_date+1)::timestamp + time '07:00') at time zone 'Asia/Baghdad');
  else
    if not ((v_dow=5 and v_clock>=time '07:00') or (v_dow=6 and v_clock<time '07:00')) then
      raise exception 'خفارة الجمعة متاحة من الجمعة 07:00 إلى السبت 07:00';
    end if;
    v_duty_date:=case when v_dow=6 then v_today-1 else v_today end;
    v_start:=((v_duty_date::timestamp + time '07:00') at time zone 'Asia/Baghdad');
    v_end:=(((v_duty_date+1)::timestamp + time '07:00') at time zone 'Asia/Baghdad');
  end if;

  if now()<v_start or now()>=v_end then raise exception 'خارج وقت الخفارة'; end if;

  if p_shift_kind<>'morning' then
    v_expected_group:=public.smart_lab_expected_duty_group(v_duty_date);
    if v_group<>v_expected_group then
      raise exception 'مجموعتك ليست مناوبة في هذا التاريخ؛ المجموعة المناوبة: %',v_expected_group;
    end if;
  end if;

  select s."المعرف" into v_schedule
  from public."جداول الخفارات" s
  where s."الحالة"='معتمد'
    and v_duty_date between s."تاريخ البداية" and s."تاريخ النهاية"
  order by s."تاريخ البداية" desc
  limit 1;

  update public.smart_lab_work_sessions
  set status='expired',ended_at=coalesce(ended_at,now())
  where employee_id=v_employee and status='active' and scheduled_end_at<=now();

  insert into public.smart_lab_work_sessions
    (employee_id,auth_user_id,schedule_id,shift_kind,started_at,scheduled_end_at,
     gps_latitude,gps_longitude,gps_accuracy_m,gps_distance_m)
  values
    (v_employee,v_uid,v_schedule,p_shift_kind,now(),v_end,
     p_latitude,p_longitude,p_accuracy_m,v_distance)
  returning id into v_session;

  insert into public.smart_lab_work_session_locations(session_id,location_id)
  select v_session,x from unnest(p_location_ids) x;

  return v_session;
exception when unique_violation then
  raise exception 'لديك جلسة عمل فعالة بالفعل؛ أغلقها أولاً';
end;
$function$


commit;
