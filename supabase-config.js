// ملف إعداد Supabase
// ⬇⬇⬇ عدّل القيمتين التاليتين حسب مشروعك في Supabase ⬇⬇⬇

const SUPABASE_URL = "https://iuqbkqxyjendpgtlvwem.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1cWJrcXh5amVuZHBndGx2d2VtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ4MjYyOTUsImV4cCI6MjA4MDQwMjI5NX0.puUnNqutG0IuyRwJ3m8d2g4i4RkSn4kJZODCu41aBBw";

// ⚠️ ملاحظة:
// هذه المفاتيح عمومية (public anon key) وتُستخدم عادة في الواجهة الأمامية.
// تأكد من عدم مشاركة مفاتيح الخدمة السرية (service role key) هنا.

// عميل Supabase يُستخدم في app.js
window.supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
