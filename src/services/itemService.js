const { randomUUID } = require("node:crypto");
const { check, found } = require("./validation");
async function save(q, { orderId, product, qty }, id) {
  check(
    typeof orderId === "string" &&
      Number.isSafeInteger(product) &&
      Number.isInteger(qty) &&
      qty > 0 &&
      qty <= 2147483647,
    "Выберите товар и укажите положительное целое количество",
  );
  found((await q("SELECT id FROM trvp_orders WHERE id=?", [orderId]))[0]);
  if (id) found((await q("SELECT id FROM trvp_items WHERE id=?", [id]))[0]);
  const [p] = await q(
    `SELECT stock-(SELECT COALESCE(SUM(qty),0) FROM trvp_items
    WHERE product=p.id AND id<>?) available FROM trvp_products p WHERE id=?`,
    [id || "", product],
  );
  found(p);
  check(
    qty <= Number(p.available),
    "Недостаточно товара на складе. Доступно " + p.available + ".",
    409,
  );
  const key = id || randomUUID();
  await q(
    id
      ? "UPDATE trvp_items SET orderId=?,product=?,qty=? WHERE id=?"
      : "INSERT INTO trvp_items(orderId,product,qty,id) VALUES(?,?,?,?)",
    [orderId, product, qty, key],
  );
  return { id: key };
}

async function remove(q, id) {
  found((await q("DELETE FROM trvp_items WHERE id=?", [id])).affectedRows);
}
module.exports = { save, remove };
