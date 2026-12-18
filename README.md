SMART LAB

نظام إدارة طلبات سحب عينات الدم والخفارات المختبرية

اسم المستودع: Smart-lab1
اسم النظام: SMART LAB
الفرع الرئيسي: main
نوع المشروع: Web Application / Progressive Web App (PWA)
الجهة المستهدفة: المختبرات الطبية والمستشفيات

⸻

القسم الأول: العربية

1. نبذة عن المشروع

SMART LAB هو نظام إلكتروني لإدارة طلبات سحب عينات الدم وتنظيم عمل موظفي المختبر والخفارات داخل المستشفى.

يهدف النظام إلى تسهيل إرسال طلبات سحب العينات من الأقسام والردهات، وتوجيهها إلى موظف المختبر المناوب، ومتابعة حالة الطلبات، وتنظيم الحضور والخفارات.

2. الأهداف الرئيسية

* استقبال طلبات سحب عينات الدم من خلال QR Code.
* تخصيص رمز QR ثابت لكل طابق أو قسم.
* تنظيم عمل موظفي المختبر حسب مجموعات الخفارات A / B / C / D.
* تحديد المواقع المخصصة لكل موظف أثناء الخفارة.
* توجيه الطلبات إلى الموظفين المناوبين حسب الموقع والتكليف.
* متابعة الطلبات وحالات تنفيذها.
* إدارة الموظفين والصلاحيات من خلال لوحة الإدارة.
* دعم واجهات الموظفين والإدارة كتطبيق PWA.

3. مكونات النظام

أ. نموذج طلب سحب العينة

الملف: index.html

يُستخدم لاستقبال طلبات سحب العينات من خلال QR Code.

البيانات المطلوبة:

* اسم المريض.
* رقم الغرفة.
* الجنس.
* نوع الردهة.
* الأولوية.
* الملاحظات.

ب. نموذج الطلب الاحتياطي

الملف: request.html

نموذج بديل لطلب سحب العينة، ويحتفظ به ضمن المشروع لأغراض التوافق والرجوع إليه عند الحاجة.

ج. لوحة الإدارة الرئيسية

الملف: SMART_LAB_admin.html

تُستخدم لإدارة النظام والموظفين والمواقع ومجموعات الخفارات ومراجعة البيانات المتاحة للإدارة.

د. صفحة إدارة الخفارات

الملف: admin.html

تُستخدم لمراجعة جداول الخفارات وربط الموظفين بالسجلات واعتماد مجموعات الخفارات.

هـ. بوابة الموظف

الملف: employee-portal.html

تُستخدم من قبل موظفي المختبر من أجل:

* تسجيل الدخول.
* بدء الخفارة.
* اختيار المواقع المخصصة.
* التحقق من الموقع الجغرافي.
* استلام ومتابعة طلبات سحب العينات.
* تحديث حالة الطلب.
* إنهاء الخفارة.

و. صفحة تحديث كلمة المرور

الملف: update-password.html

تُستخدم لإكمال إجراءات تحديث أو استعادة كلمة مرور حساب الموظف أو المسؤول.

4. التقنيات المستخدمة

التقنية	الاستخدام
HTML	بناء صفحات النظام
CSS	تصميم الواجهات
JavaScript	وظائف النظام والتفاعل
Supabase	قاعدة البيانات والمصادقة والعمليات الخلفية
GitHub	إدارة ملفات المشروع والإصدارات
Netlify	استضافة ونشر الموقع
PWA	إمكانية تثبيت واجهات النظام على الهاتف
Service Worker	التخزين المؤقت لبعض ملفات الواجهات

5. قاعدة البيانات والاتصال

يعتمد النظام على Supabase لإدارة:

* حسابات الموظفين.
* المصادقة وتسجيل الدخول.
* المواقع والأقسام.
* مجموعات الخفارات.
* جلسات العمل.
* طلبات سحب العينات.
* حالات الطلبات والصلاحيات.

ملاحظة: يجب أن يكون الاتصال بالإنترنت متاحاً لتنفيذ عمليات تسجيل الدخول وإرسال الطلبات واسترجاع البيانات والتعامل مع قاعدة البيانات.

6. العمل دون اتصال بالإنترنت

يدعم المشروع التخزين المؤقت لبعض ملفات واجهات الموظفين والإدارة بواسطة Service Worker.

هذا الدعم لا يعني أن النظام يعمل بكامل وظائفه دون إنترنت.

عند انقطاع الاتصال:

* قد تظهر بعض الواجهات التي سبق تخزينها.
* لا يمكن ضمان تسجيل الدخول أو إرسال الطلبات أو تحديث البيانات.
* لا تُخزّن طلبات سحب العينات محلياً لإرسالها لاحقاً.

7. ملفات إعداد التطبيق

الملف	الوظيفة
smart-lab-sw.js	إدارة التخزين المؤقت
manifest.webmanifest	إعداد تطبيق الموظفين
manifest-admin.webmanifest	إعداد تطبيق الإدارة
icons/	أيقونات التطبيقات
README.md	توثيق المشروع

8. متطلبات التشغيل

* اتصال بالإنترنت.
* متصفح حديث يدعم JavaScript.
* حساب Supabase وإعدادات المشروع الصحيحة.
* إعداد متغيرات الاتصال اللازمة في ملفات الواجهة.
* استضافة تدعم HTTPS حتى تعمل خصائص PWA والموقع الجغرافي بصورة مناسبة.

9. خطوات التطوير والنشر

1. إجراء التعديلات على ملفات المشروع.
2. مراجعة التغييرات قبل حفظها.
3. رفع التعديلات إلى مستودع GitHub.
4. ربط المستودع بخدمة الاستضافة.
5. مراجعة إعدادات Supabase.
6. اختبار تسجيل الدخول والطلبات والخفارات والصلاحيات.
7. التأكد من عمل الواجهات على الهاتف والحاسوب.

10. الأمان وحماية البيانات

* عدم نشر كلمات المرور أو مفاتيح الخدمة السرية.
* عدم استخدام بيانات مرضى حقيقية في الاختبارات غير المعتمدة.
* أخذ نسخة احتياطية قبل أي تعديل على قاعدة البيانات.
* تطبيق صلاحيات الوصول من خلال قاعدة البيانات وليس الواجهة فقط.
* اختبار التغييرات قبل اعتمادها في بيئة العمل الفعلية.

11. حالة المشروع

الحالة الحالية: قيد التطوير والمراجعة.

تتم مراجعة ملفات النظام وتحديثها بصورة تدريجية، ملفاً بعد ملف.

لا يُعد وجود الملفات في المستودع دليلاً على اكتمال الاختبار أو نجاح النشر الفعلي.

⸻

القسم الثاني: English

1. Project Overview

SMART LAB is a web-based system designed to manage blood collection requests and laboratory staff shifts within a hospital.

The system aims to simplify blood collection requests, route them to assigned laboratory staff, track request progress, and organize staff attendance and duty sessions.

2. Main Objectives

* Receive blood collection requests through QR codes.
* Assign a fixed QR code to each floor or department.
* Organize laboratory staff into duty groups A / B / C / D.
* Assign specific locations to staff during their shifts.
* Route requests to the appropriate on-duty employees.
* Track request status and progress.
* Manage employees and permissions through administrative interfaces.
* Support employee and administration interfaces as Progressive Web Apps.

3. System Components

File	Description
index.html	Main QR blood collection request form
request.html	Alternative request form
SMART_LAB_admin.html	Main administration dashboard
admin.html	Duty roster review and management
employee-portal.html	Laboratory employee portal
update-password.html	Password update and recovery page
smart-lab-sw.js	Service Worker and caching
manifest.webmanifest	Employee PWA configuration
manifest-admin.webmanifest	Administration PWA configuration
icons/	Application icons
README.md	Project documentation

4. Technology Stack

Technology	Purpose
HTML	Application structure
CSS	User interface design
JavaScript	Application functionality
Supabase	Database, authentication, and backend operations
GitHub	Source code management
Netlify	Website hosting and deployment
PWA	Installable web application
Service Worker	Static asset caching

5. Database and Backend

SMART LAB uses Supabase for:

* Employee accounts and authentication.
* Locations and departments.
* Duty groups and assignments.
* Work sessions.
* Blood collection requests.
* Request status and access permissions.

An active internet connection is required for authentication, database operations, request submission, and data synchronization.

6. Offline Support

The Service Worker provides caching for selected employee and administration interface files.

Offline support is limited to previously cached application interfaces. It does not guarantee offline authentication, request submission, or database operations.

Blood collection requests are not stored locally for later submission.

7. Development and Deployment

1. Update the required project files.
2. Review all code changes.
3. Commit and push changes to GitHub.
4. Connect the repository to the hosting provider.
5. Verify Supabase configuration.
6. Test authentication, requests, shifts, and permissions.
7. Verify the application on mobile and desktop devices.

8. Security Guidelines

* Never expose passwords or secret service keys.
* Do not use real patient information in unauthorized testing.
* Back up the database before making structural changes.
* Enforce access permissions at the database level.
* Test changes before production deployment.

9. Project Status

Current status: Under Development and Review.

The project is being reviewed and updated incrementally, one file at a time.

The presence of a file in the repository does not necessarily indicate that it has been fully tested or deployed successfully.

⸻

SMART LAB — Laboratory Workflow Management System
