const { randomUUID } = require("node:crypto");
const { check, found } = require("./validation");
async function save(q, today, { customer, due }, id) {
  check(
    typeof customer === "string" && customer.trim() && customer.length <= 150,
    "Укажите ФИО заказчика",
  );
  const date = new Date(due + "T00:00:00Z");
  check(
    typeof due === "string" &&
      /^\d{4}-\d\d-\d\d$/.test(due) &&
      !isNaN(date) &&
      date.toISOString().slice(0, 10) === due &&
      due >= today,
    "Укажите корректную дату не раньше текущей",
  );
  if (id) found((await q("SELECT id FROM trvp_orders WHERE id=?", [id]))[0]);
  const key = id || randomUUID();
  await q(
    id
      ? "UPDATE trvp_orders SET customer=?,due=? WHERE id=?"
      : "INSERT INTO trvp_orders(customer,due,id) VALUES(?,?,?)",
    [customer.trim(), due, key],
  );
  return { id: key };
}

async function remove(q, id) {
  found((await q("DELETE FROM trvp_orders WHERE id=?", [id])).affectedRows);
}
module.exports = { save, remove };
