# بتلحّق · Batlahhaq

منظّم مواعيدك الدراسية، يوم بيوم. بدل الركض آخر يوم، خطوة كل يوم.

A study planner for school and university students (Arabic, RTL, iPad first). The student adds exams and projects; the app splits them into small daily tasks that fit their available time, shows what to do today, and re-plans automatically when they fall behind.

**Live:** https://shayma1rashid.github.io/batlahhaq/

## Features
- Add an exam (study method: فهم / حفظ / مسائل → stages per lesson) or a project (ordered tasks, template بحث · كتابة · مراجعة · تسليم).
- Difficulty per lesson/task (سهل ×1، نص نص ×1.5، يحتاج شغل ×2) changes durations; work over 90 minutes is split across days.
- Daily study limits for school days and days off, plus no-study days.
- Today: status (متقدّم بيوم / ماشي صح / متأخر شوي), today's tasks, خلصت with undo, crunch alerts.
- Subjects with progress and forecast ("بتخلّص قبل الاختبار بيومين"), subject detail with a stage grid.
- Plan: week and month views.
- Automatic rebalancing: missed tasks move forward; nothing stays in the past.
- Demo mode (Settings → وضع التجربة): sample data and "جرّب يوم فات" to show rebalancing.

## Stack
React + TypeScript + Vite + Tailwind. Data is stored on the device (localStorage) in this version.
Planning logic lives in `src/lib/planner.ts` (pure functions).

## Run locally
```bash
npm install
npm run dev
```

## Next (after the hackathon)
Accounts and sync (Supabase / Lovable Cloud), real push notifications, Apple Watch.
