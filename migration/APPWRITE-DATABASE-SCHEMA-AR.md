# مخطط قاعدة بيانات Appwrite الكامل — SMART LAB 2.0
**الحالة:** مسودة تصميم بعد فحص مباشر لمخطط Supabase، وليست تنفيذًا أو ترحيلًا للبيانات.  
**المصدر:** Supabase project `gwjwsebptagbahslesec`، مخطط `public`، والفرع البرمجي `work/smart-lab-audit-fixes`.  
**قاعدة Appwrite المستهدفة:** `Production TablesDB` داخل مشروع `SMART LAB 2.0`.  
**مبدأ السلامة:** لا تغيير على Supabase، ولا نقل بيانات مرضى أو حسابات حقيقية في هذه المرحلة.

## 1. نتيجة المراجعة الفعلية

أعاد فحص Supabase عدد **25 جدولًا** في `public`. جميعها مفعّل عليها RLS. الأعداد أدناه لقطة وقت الفحص وليست أعدادًا مستهدفة في Appwrite:

| الجدول المصدر | السجلات | الدور |
|---|---:|---|
| smart_lab_test | 1 | علامة/إعداد نظام قديم؛ يحتاج قرار إبقاء أو أرشفة |
| الموظفون | 4 | ملفات الموظفين |
| الرموز التعريفية | 31 | بصمات QR؛ 10 فعالة حسب تقرير التدقيق |
| الأدوار | 4 | تعريف الأدوار |
| الصلاحيات | 8 | تعريف الصلاحيات |
| صلاحيات الأدوار | 8 | ربط الأدوار بالصلاحيات |
| أدوار الموظفين | 5 | ربط الموظفين بالأدوار |
| الطوابق والأقسام | 11 | مواقع الخدمة والمواقع الإدارية |
| جداول الخفارات | 1 | دورة/جدول الخفارات |
| تكليفات الموظفين | 6 | موظف + موقع + يوم + جدول |
| الحضور والانصراف | 1 | حضور وانصراف مع GPS |
| سجل التدقيق | 0 | سجل عمليات إداري |
| طلبات سحب الدم | 18 | طلبات المرضى |
| أحداث طلبات السحب | 51 | سجل حالة الطلب |
| تبديلات الخفارات | 0 | طلبات التبديل والموافقة |
| الإجازات والأوفات | 0 | الغياب والإجازات |
| تسليم واستلام الخفارات | 0 | التسليم بين الموظفين |
| صلاحيات الموظفين | 0 | صلاحيات مباشرة مؤقتة |
| تاريخ تغييرات التكليفات | 0 | سجل تاريخ التكليف |
| smart_lab_work_sessions | 1 | جلسات العمل |
| smart_lab_work_session_locations | 2 | مواقع الجلسة |
| smart_lab_duty_group_members | 1 | عضوية A/B/C/D |
| smart_lab_shift_exceptions | 0 | الاستثناءات |
| smart_lab_roster_import_draft | 26 | مسودة استيراد أسماء المجموعات |
| smart_lab_employee_locations | 3 | المواقع الثابتة للموظف |

> ملاحظة: أسماء الجداول العربية أعلاه هي الأسماء الفعلية في Supabase. أسماء Appwrite المقترحة أدناه إنجليزية snake_case لتوحيد البرمجة. لا تُعد أعداد السجلات بيانات منقولة.

## 2. مبادئ التحويل إلى Appwrite TablesDB

1. نعتمد `$id` كمعرّف وثيقة Appwrite، ونضيف `legacy_supabase_id` (نص) لكل سجل سيُرحّل حتى نحافظ على الربط مع UUID القديم.
2. كل مرجع بين جدولين يُخزّن كمعرّف وثيقة نصي في عمود واضح مثل `employee_id` أو `location_id`. يجب التحقق من وجود السجل المرتبط في Function قبل الكتابة؛ لا نفترض أن المرجعية وحدها تفرض سلامة العلاقة.
3. الجداول الوسيطة ذات المفتاح المركب في PostgreSQL تتحول إلى صفوف مستقلة ذات `$id`، مع فهرس مركب فريد يمنع التكرار.
4. أوقات Supabase `timestamptz` تحفظ كـ DateTime موحد UTC، وتُعرض حسب توقيت بغداد. التاريخ فقط يحفظ Date أو نص ISO `YYYY-MM-DD` وفق دعم العمود في TablesDB.
5. `jsonb` يتحول إلى JSON عند الحاجة، مع تقييد الحجم والتحقق بالخادم. لا نستخدم JSON لتجميع علاقات كثيرة يمكن تمثيلها بجداول ربط.
6. لا تُنقل كلمات مرور Supabase أو Auth session tokens. نعيد إنشاء حسابات الموظفين في Appwrite Auth ثم نربط `auth_user_id` الجديد بملف الموظف.
7. واجهة المتصفح لا تحتوي API Key. عمليات الإدارة الحساسة تتم عبر Appwrite Functions بصلاحية خادمية.
8. صلاحيات كل جدول تكون مغلقة افتراضيًا. لا نمنح قراءة عامة لجداول الموظفين أو الطلبات أو GPS أو بصمات QR.
9. لا ننسخ بيانات الإنتاج إلى بيئة اختبار. الاختبارات تستخدم بيانات وهمية.
10. اسم جدول Appwrite الموجود حاليًا `employees` وأعمدته التي أُضيفت: `full_name`, `employee_number`, `phone`, `status`, `supabase_employee_id`, `auth_user_id`. يجب فحص خصائصه وفهارسه وصلاحياته قبل أي تغيير إضافي.

## 3. تعريف الجداول والأعمدة المقترحة

الأنواع أدناه أنواع منطقية مقترحة؛ عند التنفيذ تُطابق مع أنواع Appwrite المتاحة وحدودها. الحقول القياسية `$id`, `$createdAt`, `$updatedAt` يوفرها Appwrite ولا نكررها.

### A. الجداول المرجعية والهوية

#### 1) employees — الموظفون (الجدول الموجود)
- `full_name` string required
- `employee_number` string required, unique
- `phone` string optional
- `status` enum/string: active, suspended, deleted
- `supabase_employee_id` string optional, unique عند وجوده
- `auth_user_id` string optional, unique عند وجوده؛ مرجع Appwrite Auth user
- **مراجعة مطلوبة:** مقارنة هذه الأعمدة مع أعمدة Supabase: المعرف UUID، الاسم الكامل، رقم الموظف (unique)، رقم الهاتف، الحالة (فعال/موقوف/محذوف)، تاريخ الإنشاء، معرف حساب الدخول (unique). حقل الإنشاء القياسي في Appwrite قد يغطي تاريخ الإنشاء؛ لا نحذف حقل المصدر قبل خطة تحويل موثقة.

#### 2) roles — الأدوار
- `name` string required unique
- `description` string optional
- `legacy_supabase_id` string optional unique

#### 3) permissions — الصلاحيات
- `name` string required unique
- `description` string optional
- `legacy_supabase_id` string optional unique

#### 4) role_permissions — صلاحيات الأدوار
- `role_id` string required -> roles
- `permission_id` string required -> permissions
- `legacy_role_id`, `legacy_permission_id` strings optional
- Unique compound: (`role_id`, `permission_id`)

#### 5) employee_roles — أدوار الموظفين
- `employee_id` string required -> employees
- `role_id` string required -> roles
- Unique compound: (`employee_id`, `role_id`)

#### 6) locations — الطوابق والأقسام
- `name` string required unique
- `location_type` string required
- `notes` string optional
- `is_active` boolean default true
- `legacy_supabase_id` string optional unique
- **تنبيه:** المصدر يحوي 11 موقعًا. مواصفة الخدمة تتحدث عن الطوابق 2–10 وCCU، مع الطابق الأول إداري. لا نحذف أو نعيد ترقيم أي موقع قبل مطابقة الأسماء الـ11 فعليًا مع مسؤول المختبر.

### B. رموز QR والجدولة والتكليف

#### 7) qr_tokens — الرموز التعريفية
- `employee_id` string optional -> employees (قد يكون فارغًا للـQR الثابت للموقع)
- `token_hash` string required unique (لا نخزن الرمز الخام)
- `status` enum: active, revoked
- `location_id` string optional -> locations
- `legacy_supabase_id` string optional unique
- يجب أن يدعم تصميمنا QR ثابتًا للموقع لا يرتبط بموظف، وفق قرار المشروع. راجع سجلات المصدر القديمة قبل التحويل؛ لا تستنتج أن كل الرموز الحالية تمثل QR مواقع.

#### 8) duty_schedules — جداول الخفارات
- `name` string required
- `start_date` date required
- `end_date` date required
- `status` enum: draft, approved, completed
- `shift_start_time` time optional
- `legacy_supabase_id` string optional unique

#### 9) employee_assignments — تكليفات الموظفين
- `schedule_id` string required -> duty_schedules
- `employee_id` string required -> employees
- `location_id` string required -> locations
- `assignment_date` date required
- `status` enum: assigned, cancelled, replaced
- `notes` string optional
- `legacy_supabase_id` string optional unique
- فهارس: schedule_id + assignment_date؛ employee_id + assignment_date؛ location_id + assignment_date.

#### 10) employee_duty_groups — عضوية مجموعات A/B/C/D
- `employee_id` string required -> employees (unique؛ يقابل PK المصدر)
- `group_code` enum A/B/C/D required
- `active` boolean default true
- `assigned_at` datetime required
- `assigned_by` string optional -> employees
- `notes` string optional
- لا نعتمد مرساة التناوب الزمنية قبل اعتماد مثال تقويمي حقيقي من الإدارة.

#### 11) employee_locations — المواقع الثابتة للموظف
- `employee_id` string required -> employees
- `location_id` string required -> locations
- `active` boolean default true
- `assigned_at` datetime required
- `assigned_by` string optional -> employees
- `notes` string optional
- Unique compound: employee_id + location_id.

#### 12) roster_import_drafts — مسودات استيراد جدول الخفارات
- `group_code` enum A/B/C/D required
- `display_name` string required
- `source_label` string required
- `verification_status` enum: needs_review, verified, rejected, activated
- `linked_employee_id` string optional -> employees
- `notes` string optional
- مسودة فقط؛ لا تتحول تلقائيًا إلى عضوية فعالة.

### C. الحضور والجلسات والاستثناءات

#### 13) attendance — الحضور والانصراف
- `employee_id` string required -> employees
- `schedule_id` string required -> duty_schedules
- `check_in_at`, `check_out_at` datetime optional
- `status` enum: not_present, present, checked_out
- `notes` string optional
- `work_date` date required (تاريخ بغداد)
- `check_in_latitude`, `check_in_longitude`, `check_in_accuracy_m` number optional
- `check_out_latitude`, `check_out_longitude`, `check_out_accuracy_m` number optional
- **حساسية عالية:** GPS لا يظهر إلا للموظف المخول ومسؤول النظام حسب الحاجة التشغيلية.

#### 14) work_sessions — جلسات العمل
- `employee_id` string required -> employees
- `auth_user_id` string required -> Appwrite Auth user
- `schedule_id` string optional -> duty_schedules
- `shift_kind` enum: morning, night, friday_24h, exception
- `started_at` datetime required
- `scheduled_end_at` datetime required
- `ended_at` datetime optional
- `status` enum: active, closed, expired
- `gps_latitude`, `gps_longitude`, `gps_accuracy_m`, `gps_distance_m` numbers required
- فهارس: employee_id + status؛ auth_user_id؛ started_at؛ schedule_id.
- قيد جلسة نشطة واحدة للموظف يجب فرضه عبر Function/عملية خادمية ذرية؛ لا نعتمد على فحص واجهة المستخدم.

#### 15) work_session_locations — مواقع جلسة العمل
- `session_id` string required -> work_sessions
- `location_id` string required -> locations
- `created_at` datetime
- Unique compound: session_id + location_id.
- يجب التحقق خادميًا من اختيار موقع واحد أو موقعين فقط ومن انتمائهما إلى تكليفات الموظف.

#### 16) shift_exceptions — استثناءات الخفارة
- `employee_id` string required -> employees
- `location_id` string optional -> locations
- `starts_at`, `ends_at` datetime required
- `reason` string required
- `status` enum: pending, approved, rejected, cancelled
- `approved_by` string optional -> employees
- `approved_at` datetime optional
- فهارس: employee_id + starts_at؛ status؛ location_id.

### D. طلبات سحب الدم وسجل الأحداث

#### 17) blood_requests — طلبات سحب الدم
- `request_number` string required unique
- `medical_record_number` **لا يُعرض ولا يُستخدم في نموذج المريض وفق القرار الحالي**؛ حقل المصدر موجود nullable ويجب اتخاذ قرار أرشفته/عدم ترحيله بعد مراجعة المتطلبات القانونية.
- `room_number` string required
- `location_id` string required -> locations
- `requester_name` **مستبعد من واجهة الطلب**؛ المصدر يحتويه nullable. لا ننقله إلى النموذج الجديد.
- `assigned_employee_id` string optional -> employees
- `priority` enum موحد: normal, urgent, emergency (تحويل القيم القديمة اعتيادي/عادية، مستعجل/عاجلة، فوري/طارئة)
- `status` enum: new, received, in_progress, sample_collected, completed, cancelled
- `requested_at` datetime required
- `received_at`, `started_at`, `completed_at` datetime optional
- `notes` string optional max 500
- `patient_name` string required في واجهة الطلب
- `gender` enum: male, female (تحويل رجال/نساء)
- `ward_type` enum: general, private (تحويل عام/خاص)
- فهارس: status + priority + requested_at؛ location_id + status؛ assigned_employee_id + status؛ request_number unique.
- لا تضع بيانات المرضى في سجلات عامة أو تحليلات خارجية. احتفظ بالحد الأدنى المطلوب فقط.

#### 18) blood_request_events — أحداث طلبات السحب
- `request_id` string required -> blood_requests
- `employee_id` string optional -> employees
- `event_type` string required
- `event_details` JSON optional
- `event_at` datetime required
- فهارس: request_id + event_at؛ employee_id + event_at.

### E. الإدارة والحوكمة

#### 19) audit_logs — سجل التدقيق
- `employee_id` string optional -> employees
- `action_type` string required
- `table_name` string optional
- `action_details` JSON optional
- `action_at` datetime required
- لا يسمح للمستخدم العادي بتعديل/حذف سجل التدقيق. الإضافة من Function موثوقة فقط.

#### 20) employee_permissions — صلاحيات الموظفين المباشرة
- `employee_id` string required -> employees
- `permission_id` string required -> permissions
- `granted_by_employee_id` string required -> employees
- `active` boolean default true
- `granted_at` datetime required
- `expires_at` datetime optional
- Unique/validation: employee + permission + active validity; يراجع قبل فرض قيد يمنع منح تاريخي.

#### 21) assignment_change_history — تاريخ تغييرات التكليفات
- `assignment_id` string required -> employee_assignments
- `previous_employee_id` string optional -> employees
- `new_employee_id` string optional -> employees
- `location_id` string optional -> locations
- `assignment_date` date required
- `change_type` string required
- `reason` string optional
- `changed_by_employee_id` string optional -> employees
- `changed_at` datetime required
- فهارس: assignment_id + changed_at؛ location_id + assignment_date.

#### 22) duty_swaps — تبديلات الخفارات
- `assignment_id` string required -> employee_assignments
- `original_employee_id`, `replacement_employee_id` strings required -> employees
- `swap_date` date required
- `reason` string optional
- `approval_status` enum: pending, approved, rejected, cancelled
- `approved_by_employee_id` string optional -> employees
- `approved_at` datetime optional
- `created_at` datetime required
- فهارس: assignment_id؛ approval_status + swap_date؛ original_employee_id + swap_date؛ replacement_employee_id + swap_date.

#### 23) leave_days — الإجازات والأوفات
- `employee_id` string required -> employees
- `leave_type` enum: off, annual, sick, other
- `start_date`, `end_date` date required
- `status` enum: pending, approved, rejected, cancelled
- `reason` string optional
- `approved_by_employee_id` string optional -> employees
- `created_at` datetime required
- فهارس: employee_id + start_date؛ status؛ start_date + end_date.

#### 24) shift_handovers — تسليم واستلام الخفارات
- `schedule_id` string required -> duty_schedules
- `handing_employee_id`, `receiving_employee_id` strings required -> employees
- `handed_over_at` datetime required
- `status` enum: pending, accepted, rejected
- `remaining_requests` JSON optional (يفضل أن تبقى الطلبات الفعلية مرتبطة بـ blood_requests لا مجرد JSON)
- `notes` string optional
- فهارس: schedule_id + handed_over_at؛ receiving_employee_id + status.

#### 25) smart_lab_test — إعداد/علامة النظام
- المصدر: `id` bigint identity، `system_name` text، `created_at` timestamptz.
- **قرار معلّق:** لا نعتبره جدول عمل أساسيًا. نحتفظ به كـ `system_metadata` أو نستبعده بعد التأكد من عدم وجود اعتماد برمجي عليه.

## 4. خريطة العلاقات

- employees 1—N attendance, work_sessions, employee_assignments, blood_requests (assigned), audit_logs, duty_swaps (طرفان), leave_days, shift_exceptions.
- employees N—N roles عبر employee_roles.
- roles N—N permissions عبر role_permissions.
- employees N—N permissions عبر employee_permissions (مع مانح الصلاحية).
- locations 1—N qr_tokens, employee_assignments, blood_requests, shift_exceptions.
- employees N—N locations عبر employee_locations.
- duty_schedules 1—N employee_assignments, attendance, work_sessions, shift_handovers.
- employees 1—N duty_group_members (عضوية حالية/سجل تغييرات يحتاج قرار تصميمي).
- work_sessions N—N locations عبر work_session_locations.
- blood_requests 1—N blood_request_events.
- employee_assignments 1—N duty_swaps, assignment_change_history.
- employees 1—N roster_import_drafts عبر linked_employee_id.

**قاعدة تصميم:** تخزن العلاقات كمعرفات Appwrite، وتنفذ Functions التحقق من وجود المرجع، تطابق الصلاحيات، ومنع الحذف الذي يكسر السجل التاريخي.

## 5. الفهارس المطلوبة

الفهارس الفريدة:
- employees.employee_number
- employees.supabase_employee_id (اختياري وفريد عند عدم null)
- employees.auth_user_id (اختياري وفريد عند عدم null)
- roles.name
- permissions.name
- locations.name
- qr_tokens.token_hash
- blood_requests.request_number
- role_permissions(role_id, permission_id)
- employee_roles(employee_id, role_id)
- employee_locations(employee_id, location_id)
- work_session_locations(session_id, location_id)

فهارس استعلام/فرز:
- blood_requests(status, priority, requested_at)
- blood_requests(location_id, status)
- blood_requests(assigned_employee_id, status)
- blood_request_events(request_id, event_at)
- employee_assignments(employee_id, assignment_date)
- employee_assignments(location_id, assignment_date)
- attendance(employee_id, work_date)
- work_sessions(employee_id, status)
- work_sessions(started_at)
- shift_exceptions(employee_id, starts_at, status)
- duty_swaps(approval_status, swap_date)
- leave_days(employee_id, start_date, end_date)
- audit_logs(action_at)
- roster_import_drafts(group_code, verification_status)

لا تُنشأ فهارس مكررة قبل فحص فهارس الجدول الحالي في Appwrite.

## 6. نموذج الصلاحيات المقترح

| المجموعة | القراءة | الإنشاء/التعديل | الحذف |
|---|---|---|---|
| طلب QR العام | لا قراءة عامة؛ Function تتحقق من QR | Function فقط | لا |
| الموظف | ملفه وطلبات مواقع جلسته فقط | جلساته وأحداث الطلب المسموح بها عبر Function | لا |
| مسؤول المختبر | بيانات التشغيل الضرورية | إدارة الطلبات والتكليفات وفق صلاحياته | تعطيل/أرشفة لا حذف فعلي |
| مدير النظام | إدارة الحسابات والأدوار والمواقع والرموز والإعدادات | Functions إدارية موثوقة | تعطيل/أرشفة مع سجل |
| سجل التدقيق | مدير النظام/المراجع المخول | Function فقط | لا |
| بيانات GPS | الموظف المعني والمسؤول المخول عند الحاجة | جلسة موثقة فقط | لا حذف اعتيادي |

الأدوار الفعلية الموجودة في المصدر تحتاج قراءة أسماءها وصلاحياتها وقواعدها قبل تثبيت النموذج النهائي. تقرير التدقيق أشار إلى فجوة بين «مسؤول المختبر» و«مدير النظام»؛ لا ندمجهما افتراضيًا.

## 7. قرارات المصدر التي لا يجوز حسمها بالتخمين

1. **الطابق الأول:** يوجد 11 موقعًا في Supabase، بينما مواصفة الخدمة تحدد الطوابق 2–10 وCCU. نحتاج قائمة أسماء المواقع الـ11 قبل أي تعطيل.
2. **QR:** يوجد 31 سجلًا و10 فعالة وفق التدقيق. نحتاج تصنيف كل رمز: ثابت لموقع، قديم، ملغى، أو رمز مرتبط بموظف؛ لا ننقل الرمز الخام.
3. **الطلبات القديمة:** يوجد 18 طلبًا، وحقل رقم الملف الطبي وحقل اسم طالب الطلب موجودان في المصدر، لكنهما مستبعدان من نموذج المريض الحالي. يلزم قرار صريح بشأن أرشفة هذه الحقول وعدم عرضها.
4. **الدور الإداري:** يلزم تعريف صلاحيات مسؤول المختبر منفصلًا عن مدير النظام.
5. **التناوب:** مرساة الدالة الحالية 2026-12-01 = C، لكن لا تعتمد قبل مثال تقويمي رسمي يثبت التناوب وخفارة الجمعة وتسليم السبت 07:00.
6. **الكادر الصباحي:** مستقل عن A/B/C/D، السبت–الخميس 07:00–13:00؛ لا نربطه بعضوية المجموعة الليلية.
7. **الجلسات والمواقع:** GPS بدقة لا تتجاوز 75 مترًا، نطاق المستشفى 500 متر، وموقع واحد أو موقعان من المواقع المكلف بها الموظف. تُفرض في Function لا في الواجهة فقط.
8. **الموظفون:** جدول Appwrite employees موجود مسبقًا؛ يجب مقارنة إعداداته الحالية قبل تعديله.

## 8. خطة البناء المرحلية

### المرحلة 0 — اكتملت المراجعة الأولية
- جرد 25 جدولًا وحقولها ومفاتيحها الخارجية.
- توثيق العلاقات والأعداد وحالة RLS.
- لم تُنفذ أي كتابة على Supabase.

### المرحلة 1 — تحقق Appwrite الحالي
- تسجيل Project ID وDatabase ID من لوحة Appwrite.
- فحص جدول employees الحالي: أنواع الأعمدة، required، unique، indexes، permissions.
- لا نكرر الأعمدة التي أُنشئت بالفعل.

### المرحلة 2 — إنشاء الجداول المرجعية
- locations, roles, permissions, role_permissions, employee_roles.
- مراجعة كل جدول وفهرس وصلاحية بعد إنشائه.

### المرحلة 3 — الموظفون والجدولة
- استكمال employees ثم qr_tokens, duty_schedules, employee_assignments, employee_duty_groups, employee_locations, roster_import_drafts.

### المرحلة 4 — التشغيل
- attendance, work_sessions, work_session_locations, shift_exceptions.

### المرحلة 5 — الطلبات والتدقيق
- blood_requests, blood_request_events, audit_logs.
- لا بيانات حقيقية حتى اعتماد صلاحيات القراءة والكتابة والاحتفاظ.

### المرحلة 6 — الإدارة
- employee_permissions, assignment_change_history, duty_swaps, leave_days, shift_handovers, system_metadata عند الحاجة.

### المرحلة 7 — Functions والاختبارات
- إعادة بناء RPCs كـ Appwrite Functions: استقبال QR، قائمة الموظف، بدء/إغلاق الجلسة، توزيع الطلبات، المطالبة الذرية، إدارة الموظفين والأدوار، التبديل والإجازات والتسليم.
- اختبارات ببيانات وهمية تشمل الصلاحيات والتزامن ووقت بغداد وGPS.
- لا تحويل للواجهة أو الاستضافة قبل نجاح الاختبارات.

### المرحلة 8 — ترحيل تجريبي ثم فعلي
- تصدير احتياطي موثق من Supabase.
- ترحيل تجريبي دون بيانات مرضى حقيقية.
- مطابقة عدد السجلات والعلاقات والحقول.
- ترحيل فعلي بموافقة صريحة وخطة رجوع.
- إبقاء Supabase كما هو حتى تأكيد نجاح التشغيل.

## 9. ما أُنجز وما لم يُنجز

**أُنجز:** مراجعة مباشرة لهيكل Supabase وجداولها وحقولها ومفاتيحها الخارجية، وتوثيق تصميم Appwrite المقترح في هذا الملف.  
**لم يُنجز:** إنشاء الجداول الـ25 في Appwrite، أو إنشاء الفهارس والصلاحيات، أو نقل أي بيانات، أو بناء Functions، أو تعديل Supabase.  
**الخطوة العملية التالية:** فحص إعدادات جدول employees وقاعدة Production TablesDB في Appwrite، ثم إكمال المرجعيات دون تغيير بيانات الإنتاج.
