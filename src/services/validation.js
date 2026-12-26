function check(ok, message = "Некорректные данные", status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status, public: true });
}
function found(row) {
  check(row, "Запись не найдена. Обновите страницу.", 404);
}
module.exports = { check, found };
