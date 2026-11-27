/**
 * ملف حماية بوابة فواتير Infinity Travel على استضافة Vercel
 * يعمل هذا الملف على السيرفر قبل تحميل الصفحة لمنع أي شخص غير مصرح له
 * من فتح مجلد /inv-portal أو رؤية الختم والإمضاء.
 */

// تحديد المسارات المحمية فقط (باقي موقعك سيظل مفتوحاً للعملاء بشكل طبيعي)
export const config = {
    matcher: ['/inv-portal', '/inv-portal/:path*'],
};

export default function middleware(request) {
    // قراءة بيانات الدخول الآمنة من إعدادات Vercel (Environment Variables)
    const expectedUser = process.env.PORTAL_USER;
    const expectedPass = process.env.PORTAL_PASS;

    // التحقق من ضبط بيانات الدخول في لوحة Vercel
    if (!expectedUser || !expectedPass) {
        return new Response(
            'إعدادات الحماية غير مكتملة: يرجى إضافة PORTAL_USER و PORTAL_PASS في إعدادات Vercel.',
            {
                status: 500,
                headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            }
        );
    }

    // قراءة بيانات الدخول المرسلة من المتصفح
    const authHeader = request.headers.get('authorization');

    if (authHeader && authHeader.startsWith('Basic ')) {
        try {
            // فك تشفير اسم المستخدم وكلمة المرور
            const base64Credentials = authHeader.slice(6).trim();
            const decoded = atob(base64Credentials);
            const separatorIndex = decoded.indexOf(':');

            if (separatorIndex !== -1) {
                const user = decoded.slice(0, separatorIndex);
                const pass = decoded.slice(separatorIndex + 1);

                // في حالة تطابق البيانات، اسمح بمرور الطلب وفتح صفحة الفواتير
                if (user === expectedUser && pass === expectedPass) {
                    return new Response(null, {
                        headers: { 'x-middleware-next': '1' },
                    });
                }
            }
        } catch (err) {
            // تجاهل أي ترويسة غير صالحة وإعادة طلب تسجيل الدخول
        }
    }

    // طلب تسجيل الدخول عبر نافذة الحماية الرسمية للمتصفح (HTTP Basic Auth)
    return new Response('الدخول مصرح لموظفي Infinity Travel فقط.', {
        status: 401,
        headers: {
            'WWW-Authenticate': 'Basic realm="Infinity Travel Staff Portal", charset="UTF-8"',
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
        },
    });
}
