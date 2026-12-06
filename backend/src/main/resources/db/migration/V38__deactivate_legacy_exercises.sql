UPDATE exercises
SET active = FALSE
WHERE id BETWEEN 1 AND 38
  AND source_id IS NULL;
