const SIGNATURE = "Maik Douglas\nLOJAS NOSSO LAR PARAÍSO";
const HISTORY_KEY = "posVendaHistory";
const LEGACY_TEMPLATE_KEY = "posVendaDefaultMessage";
const TEMPLATES_KEY = "posVendaTemplates";
const CLIENTS_KEY = "posVendaClientMeta";
const HISTORY_PAGE_SIZE = 10;

const TEMPLATE_META = {
  thanks: "Pós-venda / Agradecimento",
  reoffer: "Reoferta",
  finish: "Crediário terminando",
  old: "Cliente antigo 1 ano+",
};

const DEFAULT_TEMPLATES = {
  thanks:
    "Olá, {nome}!\n\nPassando para agradecer pela sua compra! 🎉\nFoi um prazer atender você.\n\nEstou sempre à disposição! 🤝\n\nMaik Douglas\nLOJAS NOSSO LAR PARAÍSO\n\nSalve meu contato 📲 para receber nossas promoções!",
  reoffer:
    "Olá, {nome}!\n\nLembrei de você! 😊\nVocê comprou {produto} com a gente e queria te avisar que temos novidades e condições especiais.\n\nSe quiser, posso te mostrar as opções.\n\nMaik Douglas\nLOJAS NOSSO LAR PARAÍSO\n\nSalve meu contato 📲 para receber nossas promoções!",
  finish:
    "Olá, {nome}!\n\nSua compra do {produto} está quase quitando! 🙌\nQuando terminar, posso te mostrar novidades com condição especial.\n\nMaik Douglas\nLOJAS NOSSO LAR PARAÍSO\n\nSalve meu contato 📲 para receber nossas promoções!",
  old:
    "Olá, {nome}!\n\nFaz um tempo que te atendi e lembrei de você! 😊\nTemos novidades e posso separar uma condição especial.\n\nMaik Douglas\nLOJAS NOSSO LAR PARAÍSO\n\nSalve meu contato 📲 para receber nossas promoções!",
};

const STATUS_OPTIONS = [
  { id: "enviado", label: "Enviado" },
  { id: "respondeu", label: "Respondeu" },
  { id: "comprou", label: "Comprou de novo" },
  { id: "sem_retorno", label: "Sem retorno" },
];

const VIEW_TITLES = {
  hoje: "Para hoje",
  enviar: "Enviar",
  clientes: "Clientes",
  ajustes: "Ajustes",
};

const form = document.querySelector("#messageForm");
const nameInput = document.querySelector("#name");
const phoneInput = document.querySelector("#phone");
const productInput = document.querySelector("#product");
const productSuggestions = document.querySelector("#productSuggestions");
const creditToggle = document.querySelector("#creditToggle");
const installmentsField = document.querySelector("#installmentsField");
const installmentsInput = document.querySelector("#installments");
const installmentsError = document.querySelector("#installmentsError");
const templateSelect = document.querySelector("#templateSelect");
const messageInput = document.querySelector("#message");
const nameError = document.querySelector("#nameError");
const phoneError = document.querySelector("#phoneError");
const copyBtn = document.querySelector("#copyBtn");
const historyList = document.querySelector("#historyList");
const historySearchInput = document.querySelector("#historySearch");
const historyDateInput = document.querySelector("#historyDate");
const historyPagination = document.querySelector("#historyPagination");
const insightFilters = document.querySelector("#insightFilters");
const toggleMessage = document.querySelector("#toggleMessage");
const messageField = document.querySelector("#messageWrap");
const toast = document.querySelector("#toast");
const toastText = document.querySelector("#toastText");
const toastAction = document.querySelector("#toastAction");
const todayList = document.querySelector("#todayList");
const todayCount = document.querySelector("#todayCount");
const topbarSubtitle = document.querySelector("#topbarSubtitle");
const confirmDialog = document.querySelector("#confirmDialog");
const confirmTitle = document.querySelector("#confirmTitle");
const confirmText = document.querySelector("#confirmText");
const editDialog = document.querySelector("#editDialog");
const editForm = document.querySelector("#editForm");
const editTitle = document.querySelector("#editTitle");
const editFields = document.querySelector("#editFields");
const editCancelBtn = document.querySelector("#editCancelBtn");
const templateEditor = document.querySelector("#templateEditor");

let userEditedMessage = false;
let currentHistoryPage = 1;
let currentHistoryView = "clients";
let currentInsight = "";
let currentView = "hoje";
let toastTimeout;
let toastActionHandler = null;
let lastLoggedSendId = "";
let expandedClient = "";
let editContext = null;

function pad(value) {
  return String(value).padStart(2, "0");
}

function localDateKey(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseLocalDateKey(key) {
  const match = String(key || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function addDaysKey(key, days) {
  const date = parseLocalDateKey(key) || new Date();
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

function addMonthsKey(key, months) {
  const date = parseLocalDateKey(key);
  if (!date) return "";
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return localDateKey(date);
}

function yesterdayKey() {
  return addDaysKey(localDateKey(), -1);
}

function currentMonthKey() {
  return localDateKey().slice(0, 7);
}

function itemLocalDate(item) {
  if (item?.dateLocal) return item.dateLocal;
  if (item?.dateISO) return localDateKey(item.dateISO);
  return "";
}

function formatDisplayDate(item) {
  if (item?.date) return item.date;
  if (item?.dateISO) return new Date(item.dateISO).toLocaleString("pt-BR");
  return "";
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function readJson(key, fallback) {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function normalizePhoneDigits(value) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("55") && digits.length >= 12) digits = digits.slice(2);
  if (digits.length > 11) digits = digits.slice(-11);
  return digits;
}

function formatPhone(value) {
  const digits = normalizePhoneDigits(value);
  if (!digits) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

function isValidPhone(digits) {
  return digits.length === 10 || digits.length === 11;
}

function normalizeHistoryItem(item) {
  const phoneDigits = normalizePhoneDigits(item.phoneDigits || item.phone || "");
  const installments = Number(item.installments) || 0;
  const dateISO = item.dateISO || "";
  return {
    id: item.id || createId(),
    name: item.name || "",
    phone: item.phone ? formatPhone(item.phone) : formatPhone(phoneDigits),
    phoneDigits,
    product: item.product || "",
    message: item.message || "",
    date: item.date || (dateISO ? new Date(dateISO).toLocaleString("pt-BR") : ""),
    dateISO,
    dateLocal: item.dateLocal || (dateISO ? localDateKey(dateISO) : ""),
    credit: Boolean(item.credit) || installments > 1,
    installments,
    kind: item.kind || "thanks",
  };
}

function loadHistory() {
  const parsed = readJson(HISTORY_KEY, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.map(normalizeHistoryItem);
}

function persistHistory(history) {
  writeJson(HISTORY_KEY, history);
}

function loadClientMeta() {
  const parsed = readJson(CLIENTS_KEY, {});
  return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
}

function persistClientMeta(meta) {
  writeJson(CLIENTS_KEY, meta);
}

function getClientMeta(phoneDigits) {
  const all = loadClientMeta();
  const current = all[phoneDigits] || {};
  return {
    status: current.status || "enviado",
    notes: current.notes || "",
    nextContact: current.nextContact || "",
    statusUpdatedAt: current.statusUpdatedAt || "",
    name: current.name || "",
  };
}

function saveClientMeta(phoneDigits, patch) {
  if (!phoneDigits) return;
  const all = loadClientMeta();
  all[phoneDigits] = { ...getClientMeta(phoneDigits), ...patch };
  persistClientMeta(all);
}

function migrateLegacyTemplate(text) {
  let next = String(text || "").trim();
  if (!next) return DEFAULT_TEMPLATES.thanks;
  next = next
    .replaceAll("[NOME_DO_CLIENTE]", "{nome}")
    .replaceAll("[NOME]", "{nome}")
    .replaceAll("{{NOME}}", "{nome}")
    .replaceAll("[PRODUTO]", "{produto}")
    .replaceAll("{{PRODUTO}}", "{produto}");
  next = next.replace(/^(Olá,\s*)([^!\n]+)(!)/i, (full, start, name, end) => {
    if (name.includes("{nome}")) return full;
    return `${start}{nome}${end}`;
  });
  if (!next.includes(SIGNATURE)) {
    next = `${next.trim()}\n\n${SIGNATURE}`;
  }
  return next;
}

function loadTemplates() {
  const stored = readJson(TEMPLATES_KEY, null);
  const templates = { ...DEFAULT_TEMPLATES };
  if (stored && typeof stored === "object") {
    Object.keys(DEFAULT_TEMPLATES).forEach((key) => {
      if (typeof stored[key] === "string" && stored[key].trim()) {
        templates[key] = stored[key];
      }
    });
  } else {
    const legacy = localStorage.getItem(LEGACY_TEMPLATE_KEY);
    if (legacy) templates.thanks = migrateLegacyTemplate(legacy);
  }
  return templates;
}

function persistTemplates(templates) {
  writeJson(TEMPLATES_KEY, templates);
}

function applyTemplate(template, name, product) {
  const safeName = String(name || "").trim() || "cliente";
  const safeProduct = String(product || "").trim() || "seu produto";
  return String(template || "")
    .replaceAll("{nome}", safeName)
    .replaceAll("{Nome}", safeName)
    .replaceAll("{NOME}", safeName)
    .replaceAll("[NOME_DO_CLIENTE]", safeName)
    .replaceAll("[NOME]", safeName)
    .replaceAll("{{NOME}}", safeName)
    .replaceAll("{produto}", safeProduct)
    .replaceAll("{Produto}", safeProduct)
    .replaceAll("{PRODUTO}", safeProduct)
    .replaceAll("[PRODUTO]", safeProduct)
    .replaceAll("{{PRODUTO}}", safeProduct);
}

function unbakeTemplate(text, name, product) {
  let next = String(text || "");
  const safeName = String(name || "").trim();
  const safeProduct = String(product || "").trim();
  if (safeName) {
    const escaped = safeName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    next = next.replace(new RegExp(`(Olá,\\s*)${escaped}`, "ig"), "$1{nome}");
    next = next.replace(new RegExp(`(Ola,\\s*)${escaped}`, "ig"), "$1{nome}");
  }
  if (safeProduct) next = next.replaceAll(safeProduct, "{produto}");
  return next;
}

function currentTemplateKey() {
  return templateSelect.value || "thanks";
}

function buildMessage(name = nameInput.value, product = productInput.value, key = currentTemplateKey()) {
  const templates = loadTemplates();
  return applyTemplate(templates[key] || DEFAULT_TEMPLATES.thanks, name, product);
}

function setMessageIfNotEdited() {
  if (!userEditedMessage) messageInput.value = buildMessage();
}

function setFieldError(input, errorElement, message) {
  input.closest(".field")?.classList.add("has-error");
  errorElement.textContent = message;
}

function clearFieldError(input, errorElement) {
  input.closest(".field")?.classList.remove("has-error");
  errorElement.textContent = "";
}

function validateName() {
  const value = nameInput.value.trim();
  if (!value) {
    setFieldError(nameInput, nameError, "Informe o nome do cliente.");
    return false;
  }
  if (value.length < 2) {
    setFieldError(nameInput, nameError, "Nome muito curto.");
    return false;
  }
  clearFieldError(nameInput, nameError);
  return true;
}

function validatePhone() {
  const digits = normalizePhoneDigits(phoneInput.value);
  if (!isValidPhone(digits)) {
    setFieldError(phoneInput, phoneError, "Informe um telefone válido com DDD.");
    return false;
  }
  clearFieldError(phoneInput, phoneError);
  return true;
}

function validateInstallments() {
  if (!creditToggle.checked) {
    installmentsError.textContent = "";
    return true;
  }
  const value = Number(installmentsInput.value);
  if (!value || value < 2) {
    setFieldError(installmentsInput, installmentsError, "Informe as parcelas (mínimo 2).");
    return false;
  }
  clearFieldError(installmentsInput, installmentsError);
  return true;
}

function validateForm() {
  const okName = validateName();
  const okPhone = validatePhone();
  const okInstallments = validateInstallments();
  if (!okName) nameInput.focus();
  else if (!okPhone) phoneInput.focus();
  else if (!okInstallments) installmentsInput.focus();
  return okName && okPhone && okInstallments;
}

function showToast(message, variant = "success", actionLabel = "", onAction = null) {
  toastText.textContent = message;
  toast.classList.remove("success", "error", "show");
  toast.classList.add(variant, "show");
  toastActionHandler = onAction;
  if (actionLabel && onAction) {
    toastAction.textContent = actionLabel;
    toastAction.classList.remove("hidden");
  } else {
    toastAction.classList.add("hidden");
  }
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
    toastActionHandler = null;
  }, actionLabel ? 6000 : 2600);
}

function finishDateKey(item) {
  if (!item.credit || item.installments < 2) return "";
  const start = itemLocalDate(item) || item.lastDateLocal || "";
  if (!start) return "";
  return addMonthsKey(start, item.installments - 1);
}

function isFinishingSoon(item) {
  const end = finishDateKey(item);
  if (!end) return false;
  const today = localDateKey();
  return end >= addDaysKey(today, -7) && end <= addDaysKey(today, 45);
}

function isOldClient(item) {
  const first = item.firstDateLocal || itemLocalDate(item);
  if (!first) return false;
  const firstDate = parseLocalDateKey(first);
  const limit = parseLocalDateKey(localDateKey());
  if (!firstDate || !limit) return false;
  limit.setFullYear(limit.getFullYear() - 1);
  return firstDate <= limit;
}

function matchesSearch(item, query) {
  if (!query) return true;
  const meta = getClientMeta(item.phoneDigits || normalizePhoneDigits(item.phone));
  const haystack = [
    item.name,
    item.phone,
    item.phoneDigits,
    item.product,
    item.message,
    meta.notes,
    statusLabel(meta.status),
    item.credit ? "crediario crediário" : "a vista",
    item.installments ? `${item.installments}x` : "",
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function statusLabel(status) {
  return STATUS_OPTIONS.find((item) => item.id === status)?.label || "Enviado";
}

function getClients(history = loadHistory()) {
  const clients = new Map();
  history.forEach((item) => {
    const digits = item.phoneDigits || normalizePhoneDigits(item.phone);
    if (!digits) return;
    const existing = clients.get(digits);
    const local = itemLocalDate(item);
    if (!existing) {
      clients.set(digits, {
        ...item,
        phoneDigits: digits,
        count: 1,
        firstDateISO: item.dateISO,
        lastDateISO: item.dateISO,
        firstDateLocal: local,
        lastDateLocal: local,
      });
      return;
    }
    existing.count += 1;
    if (local && local < (existing.firstDateLocal || local)) {
      existing.firstDateLocal = local;
      existing.firstDateISO = item.dateISO;
    }
    if ((item.dateISO || "") >= (existing.lastDateISO || "")) {
      existing.lastDateISO = item.dateISO;
      existing.lastDateLocal = local;
      existing.date = item.date;
      existing.dateISO = item.dateISO;
      existing.dateLocal = local;
      existing.product = item.product || existing.product;
      existing.credit = item.credit;
      existing.installments = item.installments;
      existing.message = item.message;
      existing.name = item.name || existing.name;
      existing.phone = item.phone || existing.phone;
    }
    if (!existing.product && item.product) existing.product = item.product;
  });
  const meta = loadClientMeta();
  return Array.from(clients.values()).map((client) => ({
    ...client,
    name: meta[client.phoneDigits]?.name || client.name,
  }));
}

function getFilteredHistory() {
  const selectedDate = historyDateInput.value;
  const query = historySearchInput.value.trim().toLowerCase();
  return loadHistory().filter((item) => {
    if (selectedDate && itemLocalDate(item) !== selectedDate) return false;
    if (!matchesSearch(item, query)) return false;
    if (currentInsight === "yesterday") return itemLocalDate(item) === yesterdayKey();
    if (currentInsight === "credit") return item.credit;
    if (currentInsight === "finishing") return isFinishingSoon(item);
    return true;
  });
}

function preferredTemplate(client, reasons = []) {
  if (reasons.some((reason) => reason.id === "yesterday")) return "thanks";
  if (reasons.some((reason) => reason.id === "finishing") || isFinishingSoon(client)) return "finish";
  if (reasons.some((reason) => reason.id === "old") || isOldClient(client)) return "old";
  return "reoffer";
}

function getTodayQueue() {
  const today = localDateKey();
  const yesterday = yesterdayKey();
  return getClients()
    .map((client) => {
      const meta = getClientMeta(client.phoneDigits);
      const reasons = [];
      if (client.lastDateLocal === yesterday) {
        reasons.push({ id: "yesterday", label: "Venda de ontem" });
      }
      if (isFinishingSoon(client)) {
        reasons.push({ id: "finishing", label: "Crediário terminando" });
      }
      if (meta.nextContact && meta.nextContact <= today) {
        reasons.push({
          id: "scheduled",
          label: meta.nextContact < today ? "Contato atrasado" : "Contato hoje",
        });
      }
      if (isOldClient(client)) {
        reasons.push({ id: "old", label: "Cliente 1 ano+" });
      }
      return { client, meta, reasons };
    })
    .filter((item) => item.reasons.length > 0)
    .sort((a, b) => reasonWeight(a.reasons) - reasonWeight(b.reasons));
}

function reasonWeight(reasons) {
  const order = ["scheduled", "yesterday", "finishing", "old"];
  return Math.min(...reasons.map((reason) => order.indexOf(reason.id)));
}

function monthSummary() {
  const month = currentMonthKey();
  const history = loadHistory();
  const sends = history.filter((item) => itemLocalDate(item).startsWith(month)).length;
  const reoffers = history.filter((item) => itemLocalDate(item).startsWith(month) && item.kind && item.kind !== "thanks").length;
  const bought = Object.values(loadClientMeta()).filter((meta) => {
    if (meta.status !== "comprou") return false;
    if (!meta.statusUpdatedAt) return true;
    return localDateKey(meta.statusUpdatedAt).startsWith(month);
  }).length;
  return { sends, reoffers, bought };
}

function renderToday() {
  const summary = monthSummary();
  document.querySelector("#statSends").textContent = String(summary.sends);
  document.querySelector("#statReoffers").textContent = String(summary.reoffers);
  document.querySelector("#statBought").textContent = String(summary.bought);

  const queue = getTodayQueue();
  todayCount.textContent = `${queue.length} ${queue.length === 1 ? "cliente" : "clientes"}`;
  todayList.innerHTML = "";
  if (queue.length === 0) {
    todayList.appendChild(emptyCard("Nada pendente para hoje. Quando houver venda de ontem, retorno marcado ou crediário acabando, aparece aqui."));
    return;
  }
  queue.forEach((item) => todayList.appendChild(createTodayCard(item)));
}

function emptyCard(text) {
  const li = document.createElement("li");
  li.className = "empty-card";
  li.textContent = text;
  return li;
}

function createTodayCard({ client, meta, reasons }) {
  const li = document.createElement("li");
  li.className = "person-card";
  li.innerHTML = `
    <div class="person-top">
      <span class="avatar">${escapeHtml(getInitial(client.name))}</span>
      <div>
        <strong>${escapeHtml(client.name)}</strong>
        <div class="history-meta">${escapeHtml(client.phone)}</div>
        <div class="chip-row"></div>
      </div>
    </div>
    <div class="person-actions"></div>
  `;
  const chips = li.querySelector(".chip-row");
  reasons.forEach((reason) => {
    const chip = document.createElement("span");
    chip.className = reason.id === "finishing" || reason.id === "scheduled" ? "chip chip-warn" : "chip";
    chip.textContent = reason.label;
    chips.appendChild(chip);
  });
  const status = document.createElement("span");
  status.className = "chip chip-muted";
  status.textContent = statusLabel(meta.status);
  chips.appendChild(status);

  const actions = li.querySelector(".person-actions");
  const templateKey = preferredTemplate(client, reasons);
  actions.append(
    actionButton("WhatsApp", "primary wide", () => sendToClient(client, templateKey)),
    actionButton("Abrir ficha", "ghost", () => openClient(client.phoneDigits))
  );
  return li;
}

function renderHistory() {
  const filtered = getFilteredHistory();
  let items = currentHistoryView === "clients" ? getClients(filtered) : filtered;
  if (currentInsight === "old") {
    const oldDigits = new Set(getClients().filter(isOldClient).map((client) => client.phoneDigits));
    items = items.filter((item) => oldDigits.has(item.phoneDigits || normalizePhoneDigits(item.phone)));
  }

  historyList.innerHTML = "";
  const totalPages = Math.max(1, Math.ceil(items.length / HISTORY_PAGE_SIZE));
  if (currentHistoryPage > totalPages) currentHistoryPage = totalPages;
  const startIndex = (currentHistoryPage - 1) * HISTORY_PAGE_SIZE;
  const pageItems = items.slice(startIndex, startIndex + HISTORY_PAGE_SIZE);

  if (pageItems.length === 0) {
    historyList.appendChild(emptyCard(emptyHistoryMessage(filtered.length === 0)));
    renderPagination(0);
    return;
  }

  pageItems.forEach((item) => {
    historyList.appendChild(currentHistoryView === "clients" ? createClientCard(item) : createMessageCard(item));
  });
  renderPagination(totalPages);
}

function emptyHistoryMessage(noRecords) {
  if (currentInsight === "yesterday") return "Nenhum pós-venda de ontem.";
  if (currentInsight === "credit") return "Nenhuma venda no crediário ainda.";
  if (currentInsight === "finishing") return "Nenhum cliente terminando de pagar agora.";
  if (currentInsight === "old") return "Nenhum cliente com mais de 1 ano.";
  if (noRecords && !historySearchInput.value && !historyDateInput.value) {
    return currentHistoryView === "clients"
      ? "Nenhum cliente salvo ainda. Envie um pós-venda para começar."
      : "Sem atendimentos registrados ainda.";
  }
  return "Nenhum resultado para essa busca.";
}

function createClientCard(item) {
  const meta = getClientMeta(item.phoneDigits);
  const li = document.createElement("li");
  li.className = "person-card";
  const expanded = expandedClient === item.phoneDigits;
  li.innerHTML = `
    <div class="person-top">
      <span class="avatar">${escapeHtml(getInitial(item.name))}</span>
      <div>
        <strong>${escapeHtml(item.name)}</strong>
        <div class="history-meta">${escapeHtml(item.phone)}</div>
        <div class="chip-row"></div>
        <div class="history-meta">${item.count} ${item.count === 1 ? "atendimento" : "atendimentos"} · ${escapeHtml(formatDisplayDate(item))}</div>
      </div>
    </div>
    <div class="person-actions"></div>
  `;
  const chips = li.querySelector(".chip-row");
  chips.append(
    chip(item.product || "Produto não informado"),
    chip(item.credit && item.installments ? `Crediário ${item.installments}x` : "À vista", item.credit ? "chip-credit" : "chip-muted"),
    chip(statusLabel(meta.status), "chip-muted")
  );
  if (isFinishingSoon(item)) chips.append(chip("Terminando", "chip-warn"));
  if (isOldClient(item)) chips.append(chip("1 ano+"));
  if (meta.nextContact) chips.append(chip(`Retorno ${formatDateBr(meta.nextContact)}`, meta.nextContact <= localDateKey() ? "chip-warn" : "chip-muted"));

  const actions = li.querySelector(".person-actions");
  actions.append(
    actionButton("WhatsApp", "primary", () => sendToClient(item, preferredTemplate(item))),
    actionButton(expanded ? "Fechar" : "Ficha", "ghost", () => {
      expandedClient = expanded ? "" : item.phoneDigits;
      renderHistory();
    }),
    actionButton("Editar", "ghost", () => openEditClient(item)),
    actionButton("Excluir", "ghost", () => deleteClient(item))
  );

  if (expanded) li.appendChild(createClientDetails(item, meta));
  return li;
}

function createClientDetails(item, meta) {
  const box = document.createElement("div");
  box.className = "details-box";

  const statusField = document.createElement("label");
  statusField.className = "field";
  statusField.innerHTML = `<span>Status do acompanhamento</span>`;
  const statusSelect = document.createElement("select");
  STATUS_OPTIONS.forEach((option) => {
    const el = document.createElement("option");
    el.value = option.id;
    el.textContent = option.label;
    if (option.id === meta.status) el.selected = true;
    statusSelect.appendChild(el);
  });
  statusSelect.addEventListener("change", () => {
    saveClientMeta(item.phoneDigits, {
      status: statusSelect.value,
      statusUpdatedAt: new Date().toISOString(),
    });
    refreshAll();
    showToast("Status atualizado.");
  });
  statusField.appendChild(statusSelect);

  const notesField = document.createElement("label");
  notesField.className = "field";
  notesField.innerHTML = `<span>Anotações</span>`;
  const notes = document.createElement("textarea");
  notes.rows = 3;
  notes.value = meta.notes;
  notes.placeholder = "O que o cliente falou, combinados, preferências...";
  notes.addEventListener("change", () => {
    saveClientMeta(item.phoneDigits, { notes: notes.value.trim() });
    showToast("Anotação salva.");
  });
  notesField.appendChild(notes);

  const nextField = document.createElement("label");
  nextField.className = "field";
  nextField.innerHTML = `<span>Próximo contato</span>`;
  const nextContact = document.createElement("input");
  nextContact.type = "date";
  nextContact.value = meta.nextContact;
  nextContact.addEventListener("change", () => {
    saveClientMeta(item.phoneDigits, { nextContact: nextContact.value });
    refreshAll();
    showToast(nextContact.value ? "Próximo contato salvo." : "Próximo contato removido.");
  });
  nextField.appendChild(nextContact);

  const historyTitle = document.createElement("strong");
  historyTitle.textContent = "Envios deste cliente";
  const list = document.createElement("ul");
  list.className = "card-list";
  loadHistory()
    .filter((entry) => entry.phoneDigits === item.phoneDigits)
    .forEach((entry) => list.appendChild(createMessageCard(entry, true)));

  box.append(statusField, notesField, nextField, historyTitle, list);
  return box;
}

function createMessageCard(item, compact = false) {
  const li = document.createElement("li");
  li.className = "person-card";
  li.innerHTML = `
    <strong>${escapeHtml(item.name)} · ${escapeHtml(item.phone)}</strong>
    <div class="history-meta">${escapeHtml(formatDisplayDate(item))}</div>
    <div class="chip-row"></div>
    <p class="history-meta">${escapeHtml(item.message)}</p>
    <div class="person-actions"></div>
  `;
  const chips = li.querySelector(".chip-row");
  if (item.product) chips.append(chip(item.product));
  chips.append(chip(item.credit && item.installments ? `Crediário ${item.installments}x` : "À vista", item.credit ? "chip-credit" : "chip-muted"));
  chips.append(chip(TEMPLATE_META[item.kind] || "Pós-venda", "chip-muted"));
  const actions = li.querySelector(".person-actions");
  if (!compact) {
    actions.append(actionButton("Reofertar", "primary", () => fillFormForClient(item)));
  }
  actions.append(
    actionButton("Editar", "ghost", () => openEditSend(item)),
    actionButton("Excluir", "ghost", () => deleteSend(item))
  );
  return li;
}

function chip(text, extra = "") {
  const span = document.createElement("span");
  span.className = `chip ${extra}`.trim();
  span.textContent = text;
  return span;
}

function actionButton(label, variant, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `btn compact ${variant}`;
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function getInitial(name) {
  const safe = String(name || "").trim();
  return safe ? safe.charAt(0).toUpperCase() : "?";
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatDateBr(key) {
  const date = parseLocalDateKey(key);
  return date ? date.toLocaleDateString("pt-BR") : key;
}

function renderPagination(totalPages) {
  historyPagination.innerHTML = "";
  if (totalPages <= 1) return;
  for (let page = 1; page <= totalPages; page += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "page-btn";
    if (page === currentHistoryPage) button.classList.add("active");
    button.textContent = String(page);
    button.addEventListener("click", () => {
      currentHistoryPage = page;
      renderHistory();
    });
    historyPagination.appendChild(button);
  }
}

function refreshProductSuggestions() {
  const products = [...new Set(loadHistory().map((item) => item.product.trim()).filter(Boolean))].slice(0, 30);
  productSuggestions.innerHTML = "";
  products.forEach((product) => {
    const option = document.createElement("option");
    option.value = product;
    productSuggestions.appendChild(option);
  });
}

function renderTemplateEditor() {
  const templates = loadTemplates();
  templateEditor.innerHTML = "";
  Object.keys(TEMPLATE_META).forEach((key) => {
    const card = document.createElement("article");
    card.className = "template-card";
    card.innerHTML = `<h3>${TEMPLATE_META[key]}</h3>`;
    const textarea = document.createElement("textarea");
    textarea.dataset.template = key;
    textarea.rows = 8;
    textarea.value = templates[key];
    card.appendChild(textarea);
    templateEditor.appendChild(card);
  });
}

function saveTemplatesFromEditor() {
  const next = { ...loadTemplates() };
  templateEditor.querySelectorAll("textarea[data-template]").forEach((textarea) => {
    const value = textarea.value.trim();
    next[textarea.dataset.template] = value || DEFAULT_TEMPLATES[textarea.dataset.template];
  });
  persistTemplates(next);
  localStorage.setItem(LEGACY_TEMPLATE_KEY, next.thanks);
  setMessageIfNotEdited();
  showToast("Modelos salvos. Os nomes dos clientes continuam só no envio.");
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportJson() {
  const payload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    history: loadHistory(),
    clients: loadClientMeta(),
    templates: loadTemplates(),
  };
  downloadFile(`pos-venda-backup-${localDateKey()}.json`, JSON.stringify(payload, null, 2), "application/json");
  showToast("Backup JSON baixado.");
}

function csvEscape(value) {
  const text = String(value ?? "");
  if (/[;"\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

function exportCsv() {
  const clients = getClients();
  if (clients.length === 0 && loadHistory().length === 0) {
    showToast("Não há dados para exportar.", "error");
    return;
  }
  const header = [
    "Nome",
    "WhatsApp",
    "Produto",
    "Status",
    "Anotacoes",
    "Proximo contato",
    "Crediario",
    "Parcelas",
    "Primeira compra",
    "Ultimo atendimento",
    "Envios",
  ];
  const rows = clients.map((client) => {
    const meta = getClientMeta(client.phoneDigits);
    return [
      client.name,
      client.phone,
      client.product,
      statusLabel(meta.status),
      meta.notes,
      meta.nextContact,
      client.credit ? "Sim" : "Nao",
      client.installments || "",
      client.firstDateLocal,
      client.lastDateLocal,
      client.count,
    ].map(csvEscape).join(";");
  });
  const csv = `\uFEFF${[header.join(";"), ...rows].join("\n")}`;
  downloadFile(`pos-venda-clientes-${localDateKey()}.csv`, csv, "text/csv;charset=utf-8");
  showToast("Planilha CSV baixada.");
}

function historyKey(item) {
  return item.id || [item.dateISO, item.phoneDigits, item.message].join("|");
}

function importJson(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ""));
      const importedHistory = Array.isArray(parsed) ? parsed : parsed.history;
      if (!Array.isArray(importedHistory)) {
        showToast("Arquivo sem clientes para importar.", "error");
        return;
      }
      const current = loadHistory();
      const seen = new Set(current.map(historyKey));
      const merged = [...current];
      importedHistory.forEach((item) => {
        const normalized = normalizeHistoryItem(item);
        const key = historyKey(normalized);
        if (seen.has(key)) return;
        seen.add(key);
        merged.push(normalized);
      });
      merged.sort((a, b) => String(b.dateISO).localeCompare(String(a.dateISO)));
      persistHistory(merged);

      if (parsed.clients && typeof parsed.clients === "object") {
        persistClientMeta({ ...loadClientMeta(), ...parsed.clients });
      }
      if (parsed.templates && typeof parsed.templates === "object") {
        persistTemplates({ ...loadTemplates(), ...parsed.templates });
        renderTemplateEditor();
      }
      refreshAll();
      showToast("Backup importado com sucesso.");
    } catch (error) {
      showToast("Não foi possível ler esse arquivo.", "error");
    }
  };
  reader.readAsText(file);
}

function whatsappUrl(phoneDigits, message) {
  return `https://api.whatsapp.com/send?phone=55${phoneDigits}&text=${encodeURIComponent(message.normalize("NFC"))}`;
}

function logSend(entry) {
  const history = loadHistory();
  history.unshift(entry);
  persistHistory(history);
  lastLoggedSendId = entry.id;
  saveClientMeta(entry.phoneDigits, {
    name: entry.name,
    status: "enviado",
    statusUpdatedAt: new Date().toISOString(),
  });
  refreshAll();
}

function undoLastSend() {
  if (!lastLoggedSendId) return;
  persistHistory(loadHistory().filter((item) => item.id !== lastLoggedSendId));
  lastLoggedSendId = "";
  refreshAll();
  showToast("Envio removido. A contagem voltou ao normal.");
}

function recordAndOpenWhatsApp({ name, phoneDigits, phone, product, message, credit, installments, kind }) {
  const now = new Date();
  logSend({
    id: createId(),
    name,
    phone,
    phoneDigits,
    product,
    message,
    date: now.toLocaleString("pt-BR"),
    dateISO: now.toISOString(),
    dateLocal: localDateKey(now),
    credit,
    installments,
    kind,
  });
  window.open(whatsappUrl(phoneDigits, message), "_blank", "noopener,noreferrer");
  showToast("Envio registrado. Se foi sem querer, dá para desfazer.", "success", "Desfazer", undoLastSend);
}

async function handleCopy() {
  if (!validateForm()) {
    showToast("Corrija os campos destacados.", "error");
    return;
  }
  try {
    await navigator.clipboard.writeText(messageInput.value.trim());
    showToast("Mensagem copiada.");
  } catch (error) {
    showToast("Não foi possível copiar a mensagem.", "error");
  }
}

function handleSubmit(event) {
  event.preventDefault();
  if (!validateForm()) {
    showToast("Corrija os campos destacados.", "error");
    return;
  }
  const credit = creditToggle.checked;
  recordAndOpenWhatsApp({
    name: nameInput.value.trim(),
    phoneDigits: normalizePhoneDigits(phoneInput.value),
    phone: formatPhone(phoneInput.value),
    product: productInput.value.trim(),
    message: messageInput.value.trim(),
    credit,
    installments: credit ? Number(installmentsInput.value) || 0 : 0,
    kind: currentTemplateKey(),
  });
  resetFormAfterSubmit();
}

function sendToClient(client, templateKey) {
  const meta = getClientMeta(client.phoneDigits);
  const name = meta.name || client.name;
  const message = buildMessage(name, client.product, templateKey);
  recordAndOpenWhatsApp({
    name,
    phoneDigits: client.phoneDigits,
    phone: formatPhone(client.phoneDigits),
    product: client.product || "",
    message,
    credit: Boolean(client.credit),
    installments: client.installments || 0,
    kind: templateKey,
  });
}

function resetFormAfterSubmit() {
  form.reset();
  setCreditSale(false, "");
  clearFieldError(nameInput, nameError);
  clearFieldError(phoneInput, phoneError);
  installmentsError.textContent = "";
  userEditedMessage = false;
  templateSelect.value = "thanks";
  toggleMessage.checked = false;
  messageField.classList.add("hidden");
  setMessageIfNotEdited();
}

function setCreditSale(enabled, installments = "") {
  creditToggle.checked = Boolean(enabled);
  installmentsField.classList.toggle("hidden", !enabled);
  installmentsInput.value = enabled && installments ? String(installments) : "";
}

function fillFormForClient(item, templateKey) {
  templateSelect.value = templateKey || preferredTemplate(item);
  userEditedMessage = false;
  nameInput.value = item.name || "";
  phoneInput.value = formatPhone(item.phone || item.phoneDigits || "");
  productInput.value = item.product || "";
  setCreditSale(Boolean(item.credit), item.installments || "");
  clearFieldError(nameInput, nameError);
  clearFieldError(phoneInput, phoneError);
  toggleMessage.checked = true;
  messageField.classList.remove("hidden");
  setMessageIfNotEdited();
  setView("enviar");
  nameInput.focus();
  showToast("Cliente carregado. Revise a mensagem e envie.");
}

function openClient(phoneDigits) {
  expandedClient = phoneDigits;
  currentHistoryView = "clients";
  document.querySelectorAll("[data-history-view]").forEach((button) => {
    button.classList.toggle("active", button.dataset.historyView === "clients");
  });
  setView("clientes");
  renderHistory();
}

function setView(view) {
  currentView = view;
  document.querySelectorAll(".view").forEach((section) => {
    const active = section.dataset.view === view;
    section.classList.toggle("active", active);
    section.hidden = !active;
  });
  document.querySelectorAll(".nav-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === view);
  });
  if (topbarSubtitle) topbarSubtitle.textContent = VIEW_TITLES[view] || "";
  if (view === "hoje") renderToday();
  if (view === "clientes") renderHistory();
  if (view === "ajustes") renderTemplateEditor();
}

function setInsight(nextInsight) {
  currentInsight = currentInsight === nextInsight ? "" : nextInsight;
  insightFilters.querySelectorAll(".chip-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.insight === currentInsight);
  });
  if (currentInsight === "yesterday") historyDateInput.value = yesterdayKey();
  else if (historyDateInput.value === yesterdayKey()) historyDateInput.value = "";
  currentHistoryPage = 1;
  renderHistory();
}

function askConfirm(title, text) {
  confirmTitle.textContent = title;
  confirmText.textContent = text;
  confirmDialog.showModal();
  return new Promise((resolve) => {
    const onClose = () => {
      confirmDialog.removeEventListener("close", onClose);
      resolve(confirmDialog.returnValue === "ok");
    };
    confirmDialog.addEventListener("close", onClose);
  });
}

async function deleteSend(item) {
  const ok = await askConfirm("Excluir envio", `Excluir o envio de ${item.name}? Essa ação não pode ser desfeita.`);
  if (!ok) return;
  persistHistory(loadHistory().filter((entry) => entry.id !== item.id));
  if (lastLoggedSendId === item.id) lastLoggedSendId = "";
  refreshAll();
  showToast("Envio excluído.");
}

async function deleteClient(item) {
  const ok = await askConfirm(
    "Excluir cliente",
    `Excluir ${item.name} e todos os envios desse WhatsApp? Essa ação não pode ser desfeita.`
  );
  if (!ok) return;
  persistHistory(loadHistory().filter((entry) => entry.phoneDigits !== item.phoneDigits));
  const meta = loadClientMeta();
  delete meta[item.phoneDigits];
  persistClientMeta(meta);
  if (expandedClient === item.phoneDigits) expandedClient = "";
  refreshAll();
  showToast("Cliente excluído.");
}

function openEditClient(item) {
  const meta = getClientMeta(item.phoneDigits);
  editContext = { type: "client", phoneDigits: item.phoneDigits };
  editTitle.textContent = "Editar cliente";
  editFields.innerHTML = `
    <label class="field"><span>Nome</span><input name="name" value="${escapeHtml(item.name)}" /></label>
    <label class="field"><span>WhatsApp</span><input name="phone" value="${escapeHtml(item.phone)}" /></label>
    <label class="field"><span>Produto</span><input name="product" value="${escapeHtml(item.product || "")}" /></label>
    <label class="field"><span>Status</span><select name="status">${STATUS_OPTIONS.map((option) => `<option value="${option.id}" ${option.id === meta.status ? "selected" : ""}>${option.label}</option>`).join("")}</select></label>
    <label class="field"><span>Anotações</span><textarea name="notes">${escapeHtml(meta.notes)}</textarea></label>
    <label class="field"><span>Próximo contato</span><input name="nextContact" type="date" value="${escapeHtml(meta.nextContact)}" /></label>
  `;
  editDialog.showModal();
}

function openEditSend(item) {
  editContext = { type: "send", id: item.id };
  editTitle.textContent = "Editar envio";
  editFields.innerHTML = `
    <label class="field"><span>Nome</span><input name="name" value="${escapeHtml(item.name)}" /></label>
    <label class="field"><span>WhatsApp</span><input name="phone" value="${escapeHtml(item.phone)}" /></label>
    <label class="field"><span>Produto</span><input name="product" value="${escapeHtml(item.product || "")}" /></label>
    <label class="field"><span>Mensagem</span><textarea name="message">${escapeHtml(item.message)}</textarea></label>
    <label class="field"><span>Data</span><input name="dateLocal" type="date" value="${escapeHtml(itemLocalDate(item))}" /></label>
    <label class="switch-row"><span>Venda no crediário</span><input name="credit" type="checkbox" ${item.credit ? "checked" : ""} /></label>
    <label class="field"><span>Parcelas</span><input name="installments" type="number" min="2" max="48" value="${item.installments || ""}" /></label>
  `;
  editDialog.showModal();
}

function handleEditSubmit(event) {
  event.preventDefault();
  if (!editContext) return;
  const data = new FormData(editForm);
  if (editContext.type === "client") {
    const name = String(data.get("name") || "").trim();
    const phoneDigits = normalizePhoneDigits(data.get("phone"));
    if (!name || !isValidPhone(phoneDigits)) {
      showToast("Revise nome e WhatsApp.", "error");
      return;
    }
    const oldDigits = editContext.phoneDigits;
    persistHistory(
      loadHistory().map((item) => {
        if (item.phoneDigits !== oldDigits) return item;
        return {
          ...item,
          name,
          phone: formatPhone(phoneDigits),
          phoneDigits,
          product: String(data.get("product") || "").trim() || item.product,
        };
      })
    );
    const meta = loadClientMeta();
    const previous = meta[oldDigits] || getClientMeta(oldDigits);
    delete meta[oldDigits];
    meta[phoneDigits] = {
      ...previous,
      name,
      status: String(data.get("status") || "enviado"),
      notes: String(data.get("notes") || "").trim(),
      nextContact: String(data.get("nextContact") || ""),
      statusUpdatedAt: new Date().toISOString(),
    };
    persistClientMeta(meta);
    if (expandedClient === oldDigits) expandedClient = phoneDigits;
    showToast("Cliente atualizado.");
  } else {
    const name = String(data.get("name") || "").trim();
    const phoneDigits = normalizePhoneDigits(data.get("phone"));
    if (!name || !isValidPhone(phoneDigits)) {
      showToast("Revise nome e WhatsApp.", "error");
      return;
    }
    const dateLocal = String(data.get("dateLocal") || "") || itemLocalDate(loadHistory().find((entry) => entry.id === editContext.id) || {});
    persistHistory(
      loadHistory().map((item) => {
        if (item.id !== editContext.id) return item;
        const credit = data.get("credit") === "on";
        const nextDate = parseLocalDateKey(dateLocal);
        if (nextDate) nextDate.setHours(12, 0, 0, 0);
        return {
          ...item,
          name,
          phone: formatPhone(phoneDigits),
          phoneDigits,
          product: String(data.get("product") || "").trim(),
          message: String(data.get("message") || "").trim(),
          dateLocal: dateLocal || item.dateLocal,
          dateISO: nextDate ? nextDate.toISOString() : item.dateISO,
          date: nextDate ? nextDate.toLocaleString("pt-BR") : item.date,
          credit,
          installments: credit ? Number(data.get("installments")) || 0 : 0,
        };
      })
    );
    showToast("Envio atualizado.");
  }
  editDialog.close();
  editContext = null;
  refreshAll();
}

function refreshAll() {
  refreshProductSuggestions();
  renderToday();
  renderHistory();
}

function handlePhoneMask() {
  const formatted = formatPhone(phoneInput.value);
  phoneInput.value = formatted;
  validatePhone();
}

nameInput.addEventListener("input", () => {
  validateName();
  setMessageIfNotEdited();
});
phoneInput.addEventListener("input", handlePhoneMask);
phoneInput.addEventListener("paste", () => {
  setTimeout(handlePhoneMask, 0);
});
productInput.addEventListener("input", setMessageIfNotEdited);
templateSelect.addEventListener("change", () => {
  userEditedMessage = false;
  setMessageIfNotEdited();
});
messageInput.addEventListener("input", () => {
  userEditedMessage = true;
});
toggleMessage.addEventListener("change", () => {
  messageField.classList.toggle("hidden", !toggleMessage.checked);
  if (!toggleMessage.checked) {
    userEditedMessage = false;
    setMessageIfNotEdited();
  }
});
creditToggle.addEventListener("change", () => setCreditSale(creditToggle.checked, installmentsInput.value));
copyBtn.addEventListener("click", handleCopy);
form.addEventListener("submit", handleSubmit);
historySearchInput.addEventListener("input", () => {
  currentHistoryPage = 1;
  renderHistory();
});
historyDateInput.addEventListener("change", () => {
  if (currentInsight === "yesterday" && historyDateInput.value !== yesterdayKey()) {
    currentInsight = "";
    insightFilters.querySelectorAll(".chip-btn").forEach((button) => button.classList.remove("active"));
  }
  currentHistoryPage = 1;
  renderHistory();
});
insightFilters.addEventListener("click", (event) => {
  const button = event.target.closest(".chip-btn");
  if (button) setInsight(button.dataset.insight || "");
});
document.querySelector("#historySegment").addEventListener("click", (event) => {
  const button = event.target.closest("[data-history-view]");
  if (!button) return;
  currentHistoryView = button.dataset.historyView;
  currentHistoryPage = 1;
  document.querySelectorAll("[data-history-view]").forEach((item) => {
    item.classList.toggle("active", item === button);
  });
  renderHistory();
});
document.querySelectorAll(".nav-btn").forEach((button) => {
  button.addEventListener("click", () => setView(button.dataset.view));
});
document.querySelector("#exportJsonBtn").addEventListener("click", exportJson);
document.querySelector("#exportCsvBtn").addEventListener("click", exportCsv);
document.querySelector("#importJsonInput").addEventListener("change", (event) => {
  importJson(event.target.files && event.target.files[0]);
  event.target.value = "";
});
document.querySelector("#saveTemplatesBtn").addEventListener("click", saveTemplatesFromEditor);
document.querySelector("#resetTemplatesBtn").addEventListener("click", () => {
  persistTemplates({ ...DEFAULT_TEMPLATES });
  renderTemplateEditor();
  setMessageIfNotEdited();
  showToast("Modelos padrão restaurados.");
});
toastAction.addEventListener("click", () => {
  if (toastActionHandler) toastActionHandler();
});
editCancelBtn.addEventListener("click", () => {
  editDialog.close();
  editContext = null;
});
editForm.addEventListener("submit", handleEditSubmit);

persistTemplates(loadTemplates());
persistHistory(loadHistory());
messageField.classList.add("hidden");
setMessageIfNotEdited();
refreshAll();
setView("hoje");
