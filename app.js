// الكائن الأساسي للتعامل مع Supabase (تم إنشاؤه في supabase-config.js)
const supabaseClient = window.supabaseClient;

// عناصر HTML
const expenseForm = document.getElementById("expense-form");
const statusEl = document.getElementById("form-status");
const expensesBody = document.getElementById("expenses-body");
const filterCategorySelect = document.getElementById("filter-category");
const refreshBtn = document.getElementById("refresh-btn");
const summaryContainer = document.getElementById("summary-container");
const receiptInput = document.getElementById("receipt");

// اسم Bucket للصور في Supabase
const RECEIPTS_BUCKET = "receipts";

// دالة مساعدة لعرض رسائل في أسفل الفورم
function setStatus(message, type = "") {
  statusEl.textContent = message || "";
  statusEl.className = "status-message";
  if (type) {
    statusEl.classList.add(type);
  }
}

// رفع صورة الفاتورة (إن وُجدت) إلى Supabase Storage
async function uploadReceipt(file) {
  if (!file) return null;

  const ext = file.name.split(".").pop();
  const fileName = `receipt_${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

  const { data, error } = await supabaseClient.storage
    .from(RECEIPTS_BUCKET)
    .upload(fileName, file);

  if (error) {
    console.error("خطأ في رفع الصورة:", error);
    throw new Error("تعذر رفع صورة الفاتورة");
  }

  // الحصول على رابط عام للصورة
  const { data: publicData } = supabaseClient.storage
    .from(RECEIPTS_BUCKET)
    .getPublicUrl(data.path);

  return publicData.publicUrl || null;
}

// حفظ مصروف جديد
async function saveExpense(event) {
  event.preventDefault();
  setStatus("جاري حفظ المصروف...", "");

  const date = document.getElementById("date").value;
  const category = document.getElementById("category").value;
  const amount = parseFloat(document.getElementById("amount").value || "0");
  const vendor = document.getElementById("vendor").value.trim();
  const description = document.getElementById("description").value.trim();
  const file = receiptInput.files[0];

  if (!date || !category || !amount) {
    setStatus("الرجاء تعبئة التاريخ، البند، والمبلغ.", "error");
    return;
  }

  try {
    let imageUrl = null;

    if (file) {
      imageUrl = await uploadReceipt(file);
    }

    const { error } = await supabaseClient
      .from("expenses")
      .insert({
        date,
        category,
        amount,
        vendor,
        description,
        image_url: imageUrl,
      });

    if (error) {
      console.error("خطأ في الحفظ:", error);
      throw new Error("تعذر حفظ المصروف");
    }

    setStatus("تم حفظ المصروف بنجاح ✅", "success");
    expenseForm.reset();

    // إعادة تحميل المصاريف
    await fetchExpenses();
  } catch (err) {
    console.error(err);
    setStatus(err.message || "حدث خطأ غير متوقع.", "error");
  }
}

// جلب المصاريف من Supabase
async function fetchExpenses() {
  expensesBody.innerHTML = "<tr><td colspan='6'>جاري تحميل البيانات...</td></tr>";
  summaryContainer.innerHTML = "";

  const filterCategory = filterCategorySelect.value;

  let query = supabaseClient
    .from("expenses")
    .select("*")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (filterCategory) {
    query = query.eq("category", filterCategory);
  }

  const { data, error } = await query;

  if (error) {
    console.error("خطأ في جلب البيانات:", error);
    expensesBody.innerHTML =
      "<tr><td colspan='6'>تعذر تحميل المصاريف. تأكد من إعداد Supabase.</td></tr>";
    return;
  }

  if (!data || data.length === 0) {
    expensesBody.innerHTML = "<tr><td colspan='6'>لا توجد بيانات حتى الآن.</td></tr>";
    summaryContainer.innerHTML = "<p>لا توجد بيانات لعرض التقارير.</p>";
    return;
  }

  // تعبئة الجدول
  expensesBody.innerHTML = "";
  const summaryMap = {}; // category -> total

  data.forEach((row) => {
    const tr = document.createElement("tr");

    const dateTd = document.createElement("td");
    dateTd.textContent = row.date || "";
    tr.appendChild(dateTd);

    const categoryTd = document.createElement("td");
    categoryTd.textContent = row.category || "";
    tr.appendChild(categoryTd);

    const descTd = document.createElement("td");
    descTd.textContent = row.description || "";
    tr.appendChild(descTd);

    const vendorTd = document.createElement("td");
    vendorTd.textContent = row.vendor || "";
    tr.appendChild(vendorTd);

    const amountTd = document.createElement("td");
    amountTd.textContent = Number(row.amount || 0).toLocaleString("ar-SA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    tr.appendChild(amountTd);

    const receiptTd = document.createElement("td");
    if (row.image_url) {
      const link = document.createElement("a");
      link.href = row.image_url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "عرض";
      link.className = "receipt-link";
      receiptTd.appendChild(link);
    } else {
      receiptTd.textContent = "-";
    }
    tr.appendChild(receiptTd);

    expensesBody.appendChild(tr);

    // تحديث ملخص البند
    const cat = row.category || "غير محدد";
    const val = Number(row.amount || 0);
    summaryMap[cat] = (summaryMap[cat] || 0) + val;
  });

  // بناء بطاقات الملخص
  buildSummary(summaryMap);
}

// بناء بطاقات التلخيص
function buildSummary(summaryMap) {
  summaryContainer.innerHTML = "";

  let grandTotal = 0;

  Object.entries(summaryMap).forEach(([category, total]) => {
    grandTotal += total;
    const card = document.createElement("div");
    card.className = "summary-card";

    const h3 = document.createElement("h3");
    h3.textContent = category;
    card.appendChild(h3);

    const p = document.createElement("p");
    p.textContent = total.toLocaleString("ar-SA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " ريال";
    card.appendChild(p);

    const span = document.createElement("span");
    span.textContent = "إجمالي هذا البند";
    card.appendChild(span);

    summaryContainer.appendChild(card);
  });

  // بطاقة الإجمالي العام
  const totalCard = document.createElement("div");
  totalCard.className = "summary-card";

  const h3 = document.createElement("h3");
  h3.textContent = "الإجمالي الكلي";
  totalCard.appendChild(h3);

  const p = document.createElement("p");
  p.textContent = grandTotal.toLocaleString("ar-SA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " ريال";
  totalCard.appendChild(p);

  const span = document.createElement("span");
  span.textContent = "مجموع جميع البنود";
  totalCard.appendChild(span);

  summaryContainer.appendChild(totalCard);
}

// ربط الأحداث
expenseForm.addEventListener("submit", saveExpense);
refreshBtn.addEventListener("click", fetchExpenses);
filterCategorySelect.addEventListener("change", fetchExpenses);

// تحميل مبدئي عند فتح الصفحة
document.addEventListener("DOMContentLoaded", () => {
  // افتراضياً استخدم تاريخ اليوم في حقل التاريخ
  const dateInput = document.getElementById("date");
  const today = new Date().toISOString().slice(0, 10);
  dateInput.value = today;

  fetchExpenses();
});
