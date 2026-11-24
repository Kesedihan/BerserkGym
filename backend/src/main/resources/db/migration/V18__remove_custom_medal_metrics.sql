UPDATE medal_definitions AS medal
SET metric = metric_definition.source_metric
FROM medal_metric_definitions AS metric_definition
WHERE medal.metric_definition_id = metric_definition.id;

ALTER TABLE medal_definitions
    DROP COLUMN metric_definition_id;

DROP TABLE medal_metric_definitions;
