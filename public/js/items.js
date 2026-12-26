import { api } from "./api.js";
import { esc, day } from "./ui.js";
export function line({ state, expanded, openForm }, orderId, i) {
  openForm(
    i ? "Изменить позицию" : "Новая позиция",
    `
    ${i ? "<small>ID · " + i.id + "</small>" : ""}
    <label>Заказ<select name="orderId">${state.orders.map((o) => `<option value="${o.id}" ${o.id === orderId ? "selected" : ""}>${esc(o.customer)} · ${day(o.due)} · #${o.id.slice(0, 8)}</option>`).join("")}</select></label>
    <label>Товар<select name="product" required>${state.products
      .map((p) => {
        const same = p.id === i?.product;
        return `<option value="${p.id}" ${same ? "selected" : ""}>${esc(p.name)} · доступно ${p.stock - p.reserved + (same ? i.qty : 0)} ${esc(p.unit)}</option>`;
      })
      .join("")}</select></label>
    <label>Количество<input required name="qty" type="number" min="1" step="1" value="${i?.qty || 1}"></label>`,
    async (data) => {
      await api(i ? "items/" + i.id : "items", i ? "PUT" : "POST", {
        ...data,
        product: +data.product,
        qty: +data.qty,
      });
      expanded.add(data.orderId);
    },
  );
}
