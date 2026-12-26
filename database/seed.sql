INSERT INTO trvp_products (id, name, unit, stock)
SELECT p.p_id, p.name, p.measure_unit,
       COALESCE(SUM(GREATEST(CAST(s.stored_count AS SIGNED) - CAST(s.locked_count AS SIGNED), 0)), 0)
FROM product p
LEFT JOIN stored_products s ON p.p_id = s.p_id
GROUP BY p.p_id, p.name, p.measure_unit;
