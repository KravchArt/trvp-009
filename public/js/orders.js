import { api } from "./api.js";
import { esc, day } from "./ui.js";
const button = (action, id, label) =>
  `<button data-action="${action}" data-id="${id}">${label}</button>`;
const code = (id) => `<code title="${id}">#${id.slice(0, 8)}</code>`;
export function card(o, state, expanded) {
  const lines = state.items.filter((i) => i.orderId === o.id);
  return `<details data-id="${o.id}" ${expanded.has(o.id) ? "open" : ""}>
    <summary><span>${esc(o.customer)} ${code(o.id)}</span><span class="${o.due === state.today ? "today" : ""}">${day(o.due)}</span><span>Позиций · ${lines.length}</span></summary>
    <div class="inner"><div class="row"><small>ID заказа · ${o.id}</small><div>${button("edit", o.id, "Изменить")}${button("remove", o.id, "Удалить")}</div></div>
    ${lines
      .map((i) => {
        const p = state.products.find((p) => p.id === i.product);
        return `<div class="row line"><span>${esc(p.name)} ${code(i.id)}</span><b>${i.qty} ${esc(p.unit)}</b><div>${button("line", i.id, "Изменить / перенести")}${button("drop", i.id, "Удалить")}</div></div>`;
      })
      .join("")}
    ${button("add", o.id, "＋ Добавить позицию")}</div></details>`;
}
export function order({ state, expanded, openForm }, o) {
  openForm(
    o ? "Изменить заказ" : "Новый заказ",
    `
    <label>ФИО заказчика<input name="customer" required autofocus maxlength="150" value="${esc(o?.customer)}"></label>
    <label>Дата заказа<input name="due" required type="date" min="${state.today}" value="${o?.due || state.today}"></label>`,
    async (data) => {
      const { id } = await api(
        o ? "orders/" + o.id : "orders",
        o ? "PUT" : "POST",
        data,
      );
      expanded.add(id);
    },
  );
}
