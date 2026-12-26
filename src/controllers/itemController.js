const { withWarehouse } = require("../config/database");
const service = require("../services/itemService");
exports.save = async (req, res) => {
  const result = await withWarehouse((q) =>
    service.save(q, req.body || {}, req.params.id),
  );
  res.json(result);
};
exports.remove = async (req, res) => {
  await withWarehouse((q) => service.remove(q, req.params.id));
  res.json({ ok: true });
};
