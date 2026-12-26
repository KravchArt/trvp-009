import { api } from "./api.js";
import { $, esc, day } from "./ui.js";
import { order, card } from "./orders.js";
import { line } from "./items.js";
function context() {
  return { state, expanded, openForm };
}
const modal = $("dialog"),
  form = $("form");
let state,
  inventory = false,
  timer;
const expanded = new Set();
function notify(message) {
  $("#toast").textContent = message;
  $("#toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").hidden = true), 4500);
}
async function refresh() {
  try {
    state = await api("state");
    render();
  } catch (e) {
    $("#content").textContent =
      "Не удалось загрузить данные. Обновите страницу.";
    notify(e.message);
  }
}
function render() {
  const { today, orders, products } = state;
  $("#date").textContent = day(today);
  $("#orders").classList.toggle("active", !inventory);
  $("#stock").classList.toggle("active", inventory);
  $("#title").textContent = inventory
    ? "Остатки товаров"
    : "Заказы · " + orders.length;
  $("#create").hidden = inventory;
  $("#content").innerHTML = inventory
    ? `<article><table><thead><tr><th>Товар</th><th>Всего</th><th>В резерве</th><th>Доступно</th></tr></thead>
  <tbody>${products.map((p) => `<tr><td>${esc(p.name)}, ${esc(p.unit)}</td><td>${p.stock}</td><td>${p.reserved}</td><td><b>${p.stock - p.reserved}</b></td></tr>`).join("")}</tbody></table></article>`
    : orders.map((o) => card(o, state, expanded)).join("") ||
      `<article class="empty"><svg width="114" viewBox="0 0 120 100" fill="#dbeaff" stroke="#3774db" stroke-width="2.5" stroke-linejoin="round"><ellipse cx="60" cy="88" rx="55" ry="6" stroke="none"/><path d="M25 35l35 13 35-13v41L60 90 25 76z"/><path fill="#accfff" d="M60 48v42l35-14V35z"/><path fill="white" d="M25 35l35-13 35 13-35 13z"/><path d="M25 35 12 20 47 7l13 15L73 7l35 13-13 15 13 14-35 14-13-15-13 15-35-14zM25 35l35 13 35-13M25 35l35-13 35 13"/></svg><h2>Заказов пока нет</h2>Создайте первый заказ, чтобы зарезервировать товары.</article>`;
}
function openForm(title, html, submit, label = "Сохранить") {
  $("dialog h2").textContent = title;
  $("#fields").innerHTML = html;
  $("[role=alert]").textContent = "";
  $("#save").textContent = label;
  form.onsubmit = async (e) => {
    e.preventDefault();
    $("#save").disabled = true;
    try {
      const message = await submit(Object.fromEntries(new FormData(form)));
      modal.close();
      await refresh();
      if (message) notify(message);
    } catch (err) {
      $("[role=alert]").textContent = err.message;
    } finally {
      $("#save").disabled = false;
    }
  };
  modal.showModal();
}
$("#content").addEventListener(
  "toggle",
  (e) => {
    if (e.target.matches("details"))
      expanded[e.target.open ? "add" : "delete"](e.target.dataset.id);
  },
  true,
);
$("#content").onclick = (e) => {
  const { action, id } = e.target.dataset;
  if (!action) return;
  if (action === "edit")
    return order(
      context(),
      state.orders.find((o) => o.id === id),
    );
  if (action === "add") return line(context(), id);
  if (action === "line") {
    const i = state.items.find((i) => i.id === id);
    return line(context(), i.orderId, i);
  }
  const whole = action === "remove";
  openForm(
    whole ? "Удалить заказ со всеми позициями?" : "Удалить позицию?",
    "Резерв будет освобождён.",
    async () => {
      await api((whole ? "orders/" : "items/") + id, "DELETE");
    },
    "Удалить",
  );
};
$("#advance").onclick = () => {
  const today = state.today;
  openForm(
    "Завершить день?",
    `Заказов к отгрузке за ${day(today)} — ${state.orders.filter((o) => o.due === today).length}. Они будут списаны и удалены. Затем склад получит новую партию товаров.`,
    async () => {
      const r = await api("advance", "POST", { today });
      return "Отгружено заказов — " + r.shipped + ". Склад пополнен.";
    },
    "Следующий день",
  );
};
$("#orders").onclick = () => {
  inventory = false;
  refresh();
};
$("#stock").onclick = () => {
  inventory = true;
  refresh();
};
$("#create").onclick = () => order(context());
$("#close").onclick = $("#cancel").onclick = () => modal.close();
refresh();
