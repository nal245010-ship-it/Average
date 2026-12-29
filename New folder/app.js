/**
 * ແອັບບັນທຶກລາຍຮັບ-ລາຍຈ່າຍປະຈຳວັນ
 * - ເກັບຂໍ້ມູນໃນ localStorage
 * - ແບ່ງຕາມວັນ ແລະ ປະເພດ
 * - ມີການວິເຄາະ AI ແບບອັດສະລິຍະ
 */

const STORAGE_KEY = "expense_tracker_v1";
const BUDGET_KEY = "expense_tracker_budget_v1";
const CASH_KEY = "expense_tracker_cash_v1";

const CATEGORIES = {
  expense: [
    { id: "food", name: "ອາຫານ", color: "#5fae8a" },
    { id: "drink", name: "ເຄື່ອງດື່ມ/ກາເຟ", color: "#7aa7c7" },
    { id: "transport", name: "ເດີນທາງ/ນໍ້າມັນ", color: "#e3a857" },
    { id: "shopping", name: "ຊື້ເຄື່ອງໃຊ້", color: "#c98fb0" },
    { id: "bills", name: "ຄ່ານໍ້າ/ໄຟ/ອິນເຕີເນັດ", color: "#8a98c9" },
    { id: "rent", name: "ຄ່າຫ້ອງ/ທີ່ພັກ", color: "#a7b07a" },
    { id: "health", name: "ສຸຂະພາບ/ຢາ", color: "#6bb7b0" },
    { id: "education", name: "ການຮຽນ/ໜັງສື", color: "#8fb59a" },
    { id: "entertainment", name: "ບັນເທີງ", color: "#d39a8c" },
    { id: "social", name: "ງານສັງຄົມ/ຂອງຂວັນ", color: "#b59bcf" },
    { id: "other_expense", name: "ອື່ນໆ", color: "#9aa7a2" }
  ],
  income: [
    { id: "salary", name: "ເງິນເດືອນ", color: "#4da97a" },
    { id: "business", name: "ທຸລະກິດ/ຂາຍຂອງ", color: "#5ea9b8" },
    { id: "freelance", name: "ວຽກຟຣີແລນ", color: "#8ab07a" },
    { id: "gift", name: "ຂອງຂວັນ/ໂບນັດ", color: "#d1a86d" },
    { id: "other_income", name: "ອື່ນໆ", color: "#8fa89d" }
  ]
};

const ALL_CATEGORIES = [...CATEGORIES.expense, ...CATEGORIES.income];

const state = {
  transactions: loadTransactions(),
  budget: loadBudget(),
  cashOnHand: loadCashOnHand(),
  activeType: "expense",
  selectedDate: todayISO(),
  filterCategory: "all",
  filterType: "all"
};

// ---------- Utilities ----------
function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function uid() {
  return "tx_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
}

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.transactions));
}

function loadBudget() {
  const raw = localStorage.getItem(BUDGET_KEY);
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function saveBudget() {
  localStorage.setItem(BUDGET_KEY, String(state.budget));
}

function loadCashOnHand() {
  const raw = localStorage.getItem(CASH_KEY);
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function saveCashOnHand() {
  if (state.cashOnHand === null) {
    localStorage.removeItem(CASH_KEY);
  } else {
    localStorage.setItem(CASH_KEY, String(state.cashOnHand));
  }
}

function formatMoney(amount) {
  const n = Number(amount) || 0;
  return n.toLocaleString("en-US") + " ₭";
}

function formatDate(iso) {
  if (!iso) return "-";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function monthKey(iso) {
  return (iso || "").slice(0, 7);
}

function getCategory(type, id) {
  const list = CATEGORIES[type] || [];
  return list.find((c) => c.id === id) || ALL_CATEGORIES.find((c) => c.id === id) || { id, name: "ອື່ນໆ", color: "#9aa7a2" };
}

function escapeHTML(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

// ---------- DOM ----------
const datePicker = document.getElementById("datePicker");
const txForm = document.getElementById("txForm");
const txType = document.getElementById("txType");
const txAmount = document.getElementById("txAmount");
const txCategory = document.getElementById("txCategory");
const txDate = document.getElementById("txDate");
const txNote = document.getElementById("txNote");
const btnExpense = document.getElementById("btnExpense");
const btnIncome = document.getElementById("btnIncome");
const totalIncomeEl = document.getElementById("totalIncome");
const totalExpenseEl = document.getElementById("totalExpense");
const totalBalanceEl = document.getElementById("totalBalance");
const txTableBody = document.getElementById("txTableBody");
const emptyState = document.getElementById("emptyState");
const listSubtitle = document.getElementById("listSubtitle");
const filterCategory = document.getElementById("filterCategory");
const filterType = document.getElementById("filterType");
const budgetInput = document.getElementById("budgetInput");
const saveBudgetBtn = document.getElementById("saveBudgetBtn");
const cashOnHandInput = document.getElementById("cashOnHandInput");
const saveCashBtn = document.getElementById("saveCashBtn");
const aiResult = document.getElementById("aiResult");
const categoryBreakdown = document.getElementById("categoryBreakdown");

// ---------- Init ----------
function init() {
  datePicker.value = state.selectedDate;
  txDate.value = state.selectedDate;
  budgetInput.value = state.budget ? String(state.budget) : "";
  cashOnHandInput.value = state.cashOnHand !== null ? String(state.cashOnHand) : "";

  btnExpense.addEventListener("click", () => setType("expense"));
  btnIncome.addEventListener("click", () => setType("income"));

  datePicker.addEventListener("change", () => {
    state.selectedDate = datePicker.value || todayISO();
    txDate.value = state.selectedDate;
    render();
  });

  filterCategory.addEventListener("change", () => {
    state.filterCategory = filterCategory.value;
    renderList();
  });

  filterType.addEventListener("change", () => {
    state.filterType = filterType.value;
    renderList();
  });

  txForm.addEventListener("submit", onSubmit);

  saveBudgetBtn.addEventListener("click", () => {
    const val = Number(budgetInput.value);
    state.budget = Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
    saveBudget();
    renderAI();
    renderBudgetFeedback();
  });

  saveCashBtn.addEventListener("click", () => {
    const raw = cashOnHandInput.value.trim();
    if (raw === "") {
      state.cashOnHand = null;
    } else {
      const val = Number(raw);
      state.cashOnHand = Number.isFinite(val) && val >= 0 ? Math.floor(val) : null;
    }
    saveCashOnHand();
    renderAI();
  });

  populateCategorySelect();
  populateFilterCategories();
  render();
}

function setType(type) {
  state.activeType = type;
  txType.value = type;
  btnExpense.classList.toggle("active", type === "expense");
  btnIncome.classList.toggle("active", type === "income");
  populateCategorySelect();
}

function populateCategorySelect() {
  const list = CATEGORIES[state.activeType] || [];
  txCategory.innerHTML = list
    .map((c) => `<option value="${c.id}">${c.name}</option>`)
    .join("");
}

function populateFilterCategories() {
  const current = filterCategory.value || "all";
  const options = ['<option value="all">ທຸກປະເພດ</option>'];
  options.push('<optgroup label="ລາຍຈ່າຍ">');
  CATEGORIES.expense.forEach((c) => {
    options.push(`<option value="${c.id}">${c.name}</option>`);
  });
  options.push("</optgroup>");
  options.push('<optgroup label="ລາຍຮັບ">');
  CATEGORIES.income.forEach((c) => {
    options.push(`<option value="${c.id}">${c.name}</option>`);
  });
  options.push("</optgroup>");
  filterCategory.innerHTML = options.join("");
  filterCategory.value = current;
}

function onSubmit(e) {
  e.preventDefault();
  const amount = Number(txAmount.value);
  const date = txDate.value || state.selectedDate;
  const category = txCategory.value;
  const note = txNote.value.trim();
  const type = state.activeType;

  if (!Number.isFinite(amount) || amount <= 0) {
    alert("ກະລຸນາປ້ອນຈຳນວນເງິນໃຫ້ຖືກຕ້ອງ");
    txAmount.focus();
    return;
  }
  if (!date) {
    alert("ກະລຸນາເລືອກວັນທີ");
    return;
  }
  if (!category) {
    alert("ກະລຸນາເລືອກປະເພດ");
    return;
  }

  const tx = {
    id: uid(),
    type,
    amount: Math.round(amount),
    category,
    date,
    note,
    createdAt: new Date().toISOString()
  };

  state.transactions.push(tx);
  saveTransactions();

  // Keep user on the day they added
  state.selectedDate = date;
  datePicker.value = date;

  txAmount.value = "";
  txNote.value = "";
  txAmount.focus();

  render();
}

function getMonthTransactions() {
  const mk = monthKey(state.selectedDate);
  return state.transactions.filter((t) => monthKey(t.date) === mk);
}

function getDayTransactions() {
  return state.transactions.filter((t) => t.date === state.selectedDate);
}

function render() {
  renderSummary();
  renderList();
  renderAI();
  renderBreakdown();
}

function renderSummary() {
  const monthTx = getMonthTransactions();
  const income = monthTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = monthTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  totalIncomeEl.textContent = formatMoney(income);
  totalExpenseEl.textContent = formatMoney(expense);
  totalBalanceEl.textContent = formatMoney(balance);
  totalBalanceEl.style.color = balance < 0 ? "#c84f4f" : "#1f5f6e";
}

function renderList() {
  let items = getDayTransactions();

  if (state.filterType !== "all") {
    items = items.filter((t) => t.type === state.filterType);
  }
  if (state.filterCategory !== "all") {
    items = items.filter((t) => t.category === state.filterCategory);
  }

  items.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });

  listSubtitle.textContent = `ລາຍການຂອງວັນທີ ${formatDate(state.selectedDate)} (${items.length} ລາຍການ)`;

  if (items.length === 0) {
    txTableBody.innerHTML = "";
    emptyState.classList.add("show");
    return;
  }

  emptyState.classList.remove("show");
  txTableBody.innerHTML = items
    .map((t) => {
      const cat = getCategory(t.type, t.category);
      const typeLabel = t.type === "income" ? "ລາຍຮັບ" : "ລາຍຈ່າຍ";
      const badgeClass = t.type === "income" ? "badge-income" : "badge-expense";
      const amountClass = t.type === "income" ? "amount-income" : "amount-expense";
      const sign = t.type === "income" ? "+" : "-";
      const note = t.note ? escapeHTML(t.note) : '<span style="color:#9aaaa3">-</span>';
      return `
        <tr>
          <td>${formatDate(t.date)}</td>
          <td><span class="badge ${badgeClass}">${typeLabel}</span></td>
          <td>
            <span class="cat-pill">
              <span class="cat-dot" style="background:${cat.color}"></span>
              ${escapeHTML(cat.name)}
            </span>
          </td>
          <td>${note}</td>
          <td class="right"><span class="${amountClass}">${sign}${formatMoney(t.amount)}</span></td>
          <td class="right">
            <button class="icon-btn" data-delete="${t.id}" title="ລຶບລາຍການ" aria-label="ລຶບລາຍການ">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 6h18M8 6V4h8v2M7 6l1 14h8l1-14"/>
              </svg>
            </button>
          </td>
        </tr>
      `;
    })
    .join("");

  txTableBody.querySelectorAll("[data-delete]").forEach((btn) => {
    btn.addEventListener("click", () => deleteTx(btn.getAttribute("data-delete")));
  });
}

function deleteTx(id) {
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) return;
  const ok = confirm(`ຕ້ອງການລຶບລາຍການ "${getCategory(tx.type, tx.category).name}" ${formatMoney(tx.amount)} ແທ້ບໍ?`);
  if (!ok) return;
  state.transactions = state.transactions.filter((t) => t.id !== id);
  saveTransactions();
  render();
}

function renderBudgetFeedback() {
  // small visual feedback handled by rerender; keep simple
}

function renderAI() {
  const monthTx = getMonthTransactions();
  const income = monthTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = monthTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  const selected = new Date(state.selectedDate + "T00:00:00");
  const now = new Date();
  const sameMonth = selected.getFullYear() === now.getFullYear() && selected.getMonth() === now.getMonth();
  const year = selected.getFullYear();
  const monthIndex = selected.getMonth();
  const totalDays = daysInMonth(year, monthIndex);

  // Determine elapsed days for averaging
  let elapsedDays;
  if (sameMonth) {
    elapsedDays = Math.max(1, now.getDate());
  } else if (selected < new Date(now.getFullYear(), now.getMonth(), 1)) {
    // past month
    elapsedDays = totalDays;
  } else {
    // future month
    elapsedDays = 1;
  }
  const remainingDays = Math.max(0, totalDays - elapsedDays);

  const expenseDays = new Set(monthTx.filter((t) => t.type === "expense").map((t) => t.date)).size;
  const avgDailyExpense = expense / Math.max(1, elapsedDays);
  const avgByActiveDays = expenseDays > 0 ? expense / expenseDays : 0;
  const projectedMonthExpense = avgDailyExpense * totalDays;
  const projectedEndBalance = income - projectedMonthExpense;

  // Budget context
  const budget = state.budget;
  const budgetRemaining = budget > 0 ? budget - expense : null;
  const budgetDailyLimit = budget > 0 ? (budget / totalDays) : null;
  const budgetRemainingPerDay = (budget > 0 && remainingDays > 0) ? (budgetRemaining / remainingDays) : (budget > 0 ? budgetRemaining : null);

  // Cash on hand context
  const cashOnHand = state.cashOnHand;
  const cashCoverageDays = (cashOnHand !== null && avgDailyExpense > 0)
    ? Math.floor(cashOnHand / avgDailyExpense)
    : null;
  const cashCanCoverRemainingMonth = (cashOnHand !== null)
    ? cashOnHand >= (avgDailyExpense * remainingDays)
    : null;

  // Top spending categories
  const catTotals = {};
  monthTx.filter((t) => t.type === "expense").forEach((t) => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });
  const topCats = Object.entries(catTotals)
    .map(([id, amount]) => ({ ...getCategory("expense", id), amount }))
    .sort((a, b) => b.amount - a.amount);

  // Determine verdict
  let verdict = "good";
  let verdictTitle = "ເງິນພໍໃຊ້";
  let verdictText = "";
  const advice = [];

  if (monthTx.length === 0) {
    verdict = "warn";
    verdictTitle = "ຍັງບໍ່ມີຂໍ້ມູນພຽງພໍ";
    const cashMsg = cashOnHand !== null ? ` ຕອນນີ້ທ່ານປ້ອນເງິນທີ່ມີຢູ່ ${formatMoney(cashOnHand)}.` : "";
    verdictText = "ເລີ່ມບັນທຶກລາຍຮັບ-ລາຍຈ່າຍຂອງທ່ານກ່ອນ ແລ້ວ AI ຈະຊ່ວຍວິເຄາະວ່າເງິນຂອງທ່ານພໍໃຊ້ຫຼືບໍ່." + cashMsg;
    advice.push("ເພີ່ມລາຍຮັບ ແລະ ລາຍຈ່າຍໃນເດືອນນີ້ເພື່ອໃຫ້ການວິເຄາະຖືກຕ້ອງ.");
    advice.push("ບັນທຶກລາຍຈ່າຍທຸກມື້ ເພື່ອໃຫ້ເຫັນພາບລວມທີ່ແທ້ຈິງ.");
    if (cashOnHand === null) {
      advice.push("ປ້ອນຈຳນວນເງິນທີ່ມີຢູ່ປັດຈຸບັນ ເພື່ອໃຫ້ AI ປະເມີນໄດ້ຊັດເຈນຂຶ້ນ.");
    }
    advice.push("ຕັ້ງງົບລາຍຈ່າຍຕໍ່ເດືອນເພື່ອໃຫ້ AI ປະເມີນໄດ້ລະອຽດຂຶ້ນ.");
  } else {
    // Main evaluation logic
    const dangerSignals = [];
    const warnSignals = [];
    const goodSignals = [];

    if (balance < 0) {
      dangerSignals.push("ລາຍຈ່າຍເກີນລາຍຮັບແລ້ວ");
    }

    if (income === 0 && expense > 0) {
      dangerSignals.push("ຍັງບໍ່ມີບັນທຶກລາຍຮັບ");
    }

    if (budget > 0) {
      const usedPct = expense / budget;
      if (budgetRemaining < 0) {
        dangerSignals.push("ໃຊ້ເກີນງົບທີ່ຕັ້ງໄວ້");
      } else if (usedPct >= 0.85 && remainingDays > 7) {
        dangerSignals.push("ງົບໃກ້ໝົດແຕ່ຍັງເຫຼືອຫຼາຍມື້");
      } else if (usedPct >= 0.7) {
        warnSignals.push("ໃຊ້ງົບໄປຫຼາຍແລ້ວ");
      } else {
        goodSignals.push("ການໃຊ້ງົບຍັງຢູ່ໃນເກນ");
      }

      if (budgetRemainingPerDay !== null && remainingDays > 0) {
        if (budgetRemainingPerDay < avgDailyExpense * 0.6 && avgDailyExpense > 0) {
          dangerSignals.push("ເງິນຕໍ່ມື້ທີ່ເຫຼືອນ້ອຍກວ່າທີ່ໃຊ້ປົກກະຕິ");
        } else if (budgetRemainingPerDay < avgDailyExpense && avgDailyExpense > 0) {
          warnSignals.push("ເງິນຕໍ່ມື້ທີ່ເຫຼືອເລີ່ມຕຶບ");
        }
      }
    } else {
      // No budget: use income vs projected expense
      if (income > 0 && projectedMonthExpense > income * 1.1) {
        dangerSignals.push("ຄາດວ່າລາຍຈ່າຍຈະເກີນລາຍຮັບທ້າຍເດືອນ");
      } else if (income > 0 && projectedMonthExpense > income * 0.85) {
        warnSignals.push("ລາຍຈ່າຍກຳລັງໃກ້ລາຍຮັບ");
      } else if (income > 0) {
        goodSignals.push("ລາຍຈ່າຍຍັງໜ້ອຍກວ່າລາຍຮັບ");
      }
    }

    // Cash-on-hand evaluation
    if (cashOnHand !== null) {
      if (cashOnHand <= 0 && (avgDailyExpense > 0 || expense > 0)) {
        dangerSignals.push("ເງິນສົດທີ່ມີຢູ່ໝົດແລ້ວ");
      } else if (avgDailyExpense > 0) {
        if (cashCoverageDays !== null && cashCoverageDays < 7 && remainingDays > 7) {
          dangerSignals.push("ເງິນທີ່ມີຢູ່ອາດພໍໃຊ້ໄດ້ບໍ່ເຖິງ 7 ມື້");
        } else if (cashCoverageDays !== null && cashCoverageDays < 14 && remainingDays > 14) {
          warnSignals.push("ເງິນທີ່ມີຢູ່ອາດພໍໃຊ້ໄດ້ໄມ່ດົນ");
        } else if (cashCanCoverRemainingMonth) {
          goodSignals.push("ເງິນທີ່ມີຢູ່ພໍຮັບການໃຊ້ຈ່າຍຕາມອັດຕາປັດຈຸບັນ");
        }
      } else if (cashOnHand > 0) {
        goodSignals.push("ມີເງິນສົດຢູ່ໃນມື");
      }
    }

    // Savings cushion
    if (income > 0 && balance >= income * 0.2) {
      goodSignals.push("ຍັງມີເງິນເຫຼືອສຳຮອງ");
    }

    if (dangerSignals.length > 0) {
      verdict = "bad";
      verdictTitle = "ຄວາມສ່ຽງສູງ: ເງິນອາດບໍ່ພໍ";
    } else if (warnSignals.length > 0) {
      verdict = "warn";
      verdictTitle = "ຄວນລະວັງ: ເງິນເລີ່ມຕຶບ";
    } else {
      verdict = "good";
      verdictTitle = "ເງິນພໍໃຊ້ (ຕາມຂໍ້ມູນປັດຈຸບັນ)";
    }

    // Build explanation
    const parts = [];
    parts.push(`ເດືອນນີ້ທ່ານມີລາຍຮັບ ${formatMoney(income)} ແລະ ລາຍຈ່າຍ ${formatMoney(expense)} (ຄົງເຫຼືອ ${formatMoney(balance)}).`);
    parts.push(`ສະເລ່ຍໃຊ້ຈ່າຍປະມານ ${formatMoney(Math.round(avgDailyExpense))} ຕໍ່ມື້.`);
    if (cashOnHand !== null) {
      parts.push(`ເງິນທີ່ມີຢູ່ປັດຈຸບັນແມ່ນ ${formatMoney(cashOnHand)}.`);
      if (avgDailyExpense > 0 && cashCoverageDays !== null) {
        parts.push(`ຖ້າໃຊ້ຈ່າຍໃນອັດຕານີ້, ເງິນນີ້ຈະພໍໃຊ້ປະມານ ${cashCoverageDays} ມື້.`);
      }
    } else {
      parts.push("ທ່ານຍັງບໍ່ໄດ້ປ້ອນຈຳນວນເງິນທີ່ມີຢູ່ປັດຈຸບັນ.");
    }

    if (budget > 0) {
      const pct = Math.min(999, Math.round((expense / budget) * 100));
      parts.push(`ທ່ານໃຊ້ງົບໄປແລ້ວ ${pct}% ຂອງງົບ ${formatMoney(budget)}.`);
      if (remainingDays > 0 && budgetRemaining !== null) {
        parts.push(`ຍັງເຫຼືອ ${remainingDays} ມື້ ແລະ ເຫຼືອງົບ ${formatMoney(Math.max(0, budgetRemaining))} (ປະມານ ${formatMoney(Math.max(0, Math.round(budgetRemainingPerDay || 0)))} ຕໍ່ມື້).`);
      }
    } else {
      parts.push(`ຄາດຄະເນວ່າທ້າຍເດືອນຈະໃຊ້ຈ່າຍປະມານ ${formatMoney(Math.round(projectedMonthExpense))}.`);
      parts.push("ທ່ານຍັງບໍ່ໄດ້ຕັ້ງງົບເດືອນ: ການຕັ້ງງົບຈະຊ່ວຍໃຫ້ AI ປະເມີນໄດ້ແມ່ນຍຳຂຶ້ນ.");
    }

    verdictText = parts.join(" ");

    // Advice
    if (balance < 0) {
      advice.push("ຢຸດການໃຊ້ຈ່າຍທີ່ບໍ່ຈຳເປັນທັນທີ ແລະ ທົບທວນລາຍການທີ່ແພງທີ່ສຸດກ່ອນ.");
    }
    if (budget > 0 && budgetRemaining !== null && budgetRemaining < 0) {
      advice.push(`ທ່ານໃຊ້ເກີນງົບ ${formatMoney(Math.abs(budgetRemaining))}. ລອງກຳນົດເພດານລາຍຈ່າຍຕໍ່ມື້ສຳລັບມື້ທີ່ເຫຼືອ.`);
    } else if (budget > 0 && remainingDays > 0 && budgetRemainingPerDay !== null) {
      advice.push(`ເພື່ອໃຫ້ຢູ່ໃນງົບ, ພະຍາຍາມໃຊ້ບໍ່ເກີນ ${formatMoney(Math.max(0, Math.round(budgetRemainingPerDay)))} ຕໍ່ມື້.`);
    }
    if (topCats.length > 0) {
      const top = topCats[0];
      const pct = expense > 0 ? Math.round((top.amount / expense) * 100) : 0;
      advice.push(`ໝວດທີ່ໃຊ້ເງິນຫຼາຍທີ່ສຸດແມ່ນ "${top.name}" (${formatMoney(top.amount)} ຫຼື ${pct}% ຂອງລາຍຈ່າຍ). ລອງກວດສອບໝວດນີ້ກ່ອນ.`);
    }
    if (income === 0 && expense > 0) {
      advice.push("ບັນທຶກລາຍຮັບເພື່ອໃຫ້ລະບົບປະເມີນຄວາມພຽງພໍໄດ້ຖືກຕ້ອງ.");
    }
    if (projectedEndBalance < 0 && income > 0) {
      advice.push(`ຖ້າໃຊ້ຈ່າຍໃນອັດຕານີ້ຕໍ່ໄປ, ທ້າຍເດືອນອາດຂາດເງິນປະມານ ${formatMoney(Math.abs(Math.round(projectedEndBalance)))}.`);
    }
    if (cashOnHand !== null && avgDailyExpense > 0 && cashCoverageDays !== null && cashCoverageDays < 7) {
      advice.push(`ເງິນທີ່ມີຢູ່ອາດພໍໃຊ້ພຽງ ${cashCoverageDays} ມື້. ຄວນຫາລາຍຮັບເພີ່ມ ຫຼື ຫຼຸດລາຍຈ່າຍດ່ວນ.`);
    }
    if (cashOnHand === null) {
      advice.push("ແນະນຳ: ປ້ອນຈຳນວນເງິນທີ່ມີຢູ່ປັດຈຸບັນ ເພື່ອໃຫ້ AI ປະເມີນຄວາມພຽງພໍໄດ້ຕົງກັບສະຖານະຈິງ.");
    }
    if (advice.length === 0) {
      advice.push("ການໃຊ້ຈ່າຍຂອງທ່ານຢູ່ໃນຮູບແບບທີ່ດີ. ສືບຕໍ່ບັນທຶກທຸກມື້ເພື່ອຮັກສາວິໄນນີ້.");
    }
    if (budget <= 0) {
      advice.push("ແນະນຳ: ຕັ້ງງົບລາຍຈ່າຍຕໍ່ເດືອນເພື່ອໃຫ້ AI ແຈ້ງເຕືອນໄດ້ລະອຽດຂຶ້ນ.");
    }
  }

  // Render
  const verdictIcon = verdict === "good" ? "✓" : verdict === "warn" ? "!" : "×";
  const balanceClass = balance >= 0 ? "positive" : "negative";
  const projClass = projectedEndBalance >= 0 ? "positive" : "negative";
  const budgetRemainValue = budget > 0 ? formatMoney(Math.max(0, (budgetRemaining || 0))) : "ຍັງບໍ່ຕັ້ງງົບ";
  const budgetRemainClass = budget > 0 ? ((budgetRemaining || 0) >= 0 ? "positive" : "negative") : "neutral";
  const cashValue = cashOnHand !== null ? formatMoney(cashOnHand) : "ຍັງບໍ່ປ້ອນ";
  const cashClass = cashOnHand === null ? "neutral" : (cashOnHand <= 0 ? "negative" : (cashCoverageDays !== null && cashCoverageDays < 7 && avgDailyExpense > 0 ? "neutral" : "positive"));
  const cashDaysText = (cashOnHand !== null && avgDailyExpense > 0)
    ? ` (ພໍປະມານ ${cashCoverageDays} ມື້)`
    : "";

  aiResult.innerHTML = `
    <div class="ai-verdict ${verdict}">
      <div class="verdict-top">
        <div class="verdict-icon">${verdictIcon}</div>
        <div>
          <p class="verdict-label">ຜົນການວິເຄາະ AI</p>
          <p class="verdict-title">${escapeHTML(verdictTitle)}</p>
        </div>
      </div>
      <p class="verdict-text">${escapeHTML(verdictText)}</p>
    </div>

    <div class="ai-metrics">
      <div class="metric">
        <span class="metric-label">ເງິນທີ່ມີຢູ່ປັດຈຸບັນ</span>
        <span class="metric-value ${cashClass}">${cashValue}</span>
        ${cashDaysText ? `<span class="metric-note">${escapeHTML(cashDaysText)}</span>` : ""}
      </div>
      <div class="metric">
        <span class="metric-label">ຄົງເຫຼືອເດືອນນີ້ (ຮັບ-ຈ່າຍ)</span>
        <span class="metric-value ${balanceClass}">${formatMoney(balance)}</span>
      </div>
      <div class="metric">
        <span class="metric-label">ໃຊ້ຈ່າຍສະເລ່ຍ/ມື້</span>
        <span class="metric-value">${formatMoney(Math.round(avgDailyExpense))}</span>
      </div>
      <div class="metric">
        <span class="metric-label">ຄາດຄະເນເຫຼືອທ້າຍເດືອນ</span>
        <span class="metric-value ${projClass}">${formatMoney(Math.round(projectedEndBalance))}</span>
      </div>
      <div class="metric">
        <span class="metric-label">ງົບທີ່ຍັງເຫຼືອ</span>
        <span class="metric-value ${budgetRemainClass}">${budgetRemainValue}</span>
      </div>
    </div>

    <div class="ai-advice">
      <h3>ຄຳແນະນຳຈາກ AI</h3>
      <ul>
        ${advice.map((a) => `<li>${escapeHTML(a)}</li>`).join("")}
      </ul>
    </div>
  `;
}

function renderBreakdown() {
  const monthTx = getMonthTransactions().filter((t) => t.type === "expense");
  const total = monthTx.reduce((s, t) => s + t.amount, 0);

  if (monthTx.length === 0) {
    categoryBreakdown.innerHTML = `<div class="breakdown-empty">ຍັງບໍ່ມີລາຍຈ່າຍໃນເດືອນນີ້</div>`;
    return;
  }

  const map = {};
  monthTx.forEach((t) => {
    map[t.category] = (map[t.category] || 0) + t.amount;
  });

  const rows = Object.entries(map)
    .map(([id, amount]) => {
      const cat = getCategory("expense", id);
      return { ...cat, amount, pct: total > 0 ? (amount / total) * 100 : 0 };
    })
    .sort((a, b) => b.amount - a.amount);

  categoryBreakdown.innerHTML = rows
    .map((r) => {
      const width = Math.max(r.pct > 0 ? 2 : 0, r.pct);
      return `
        <div class="breakdown-item">
          <div class="breakdown-label">
            <span class="cat-dot" style="background:${r.color}"></span>
            <span class="breakdown-name" title="${escapeHTML(r.name)}">${escapeHTML(r.name)}</span>
          </div>
          <div class="breakdown-bar-track">
            <div class="breakdown-bar" style="width:${width}%; background: linear-gradient(90deg, ${r.color}cc, ${r.color});"></div>
          </div>
          <div class="breakdown-meta">
            ${formatMoney(r.amount)} <span>${r.pct.toFixed(0)}%</span>
          </div>
        </div>
      `;
    })
    .join("");
}

// Start app
init();
