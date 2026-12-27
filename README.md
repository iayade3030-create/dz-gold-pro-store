# DZ GOLD PRO

واجهة متجر رقمي عربية RTL مبنية بـ React + Vite + Supabase.

## التشغيل
1. انسخ `.env.example` إلى `.env.local`.
2. أضف رابط مشروع Supabase ومفتاح Publishable/anon فقط.
3. `npm install` ثم `npm run dev`.

## البناء
`npm run build`

## الأمان
- لا تضع مفتاح `service_role` في الواجهة أبداً.
- الطلبات تُنشأ عبر RPC `create_store_order` حتى تُحسب الأسعار من قاعدة البيانات.
- إرسال إثبات الدفع يتم عبر `submit_order_payment` مع تخزين خاص.
- مراجعة الدفع والتسليم عبر RPCs إدارية تتحقق من صلاحية المدير داخل قاعدة البيانات.
- لا تعتمد على الإيصال وحده؛ يجب التأكد من وصول التحويل فعلياً.

## النشر
يمكن ربط المستودع بـ Cloudflare Pages أو Vercel باستخدام:
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

الأسعار والمنتجات تظهر من قاعدة البيانات فقط؛ أضف المنتجات الحقيقية وأسعارها من لوحة الإدارة قبل فتح المتجر.