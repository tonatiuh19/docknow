-- Replace El Coral Ensenada Slip Studio layout with a U-harbor finger-pier map
-- (distinct from El Cid Mazatlán side-by-side muelle basins). Safe to re-run.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @coral_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-coral-ensenada' LIMIT 1
);

SET @layout := '{"schemaVersion":3,"viewport":{"x":0,"y":0,"scale":1},"nodes":[{"slipId":8028,"x":242,"y":92,"width":48,"height":100,"rotation":0},{"slipId":8039,"x":300,"y":92,"width":48,"height":100,"rotation":0},{"slipId":8045,"x":358,"y":92,"width":48,"height":100,"rotation":0},{"slipId":8046,"x":416,"y":92,"width":48,"height":100,"rotation":0},{"slipId":8047,"x":474,"y":92,"width":48,"height":100,"rotation":0},{"slipId":8048,"x":532,"y":92,"width":48,"height":100,"rotation":0},{"slipId":8049,"x":590,"y":92,"width":48,"height":100,"rotation":0},{"slipId":8050,"x":242,"y":202,"width":48,"height":100,"rotation":0},{"slipId":8051,"x":300,"y":202,"width":48,"height":100,"rotation":0},{"slipId":8029,"x":358,"y":202,"width":48,"height":100,"rotation":0},{"slipId":8030,"x":416,"y":202,"width":48,"height":100,"rotation":0},{"slipId":8031,"x":474,"y":202,"width":48,"height":100,"rotation":0},{"slipId":8032,"x":532,"y":202,"width":48,"height":100,"rotation":0},{"slipId":8033,"x":590,"y":202,"width":48,"height":100,"rotation":0},{"slipId":8034,"x":242,"y":312,"width":48,"height":100,"rotation":0},{"slipId":8035,"x":300,"y":312,"width":48,"height":100,"rotation":0},{"slipId":8036,"x":358,"y":312,"width":48,"height":100,"rotation":0},{"slipId":8037,"x":416,"y":312,"width":48,"height":100,"rotation":0},{"slipId":8038,"x":474,"y":312,"width":48,"height":100,"rotation":0},{"slipId":8040,"x":532,"y":312,"width":48,"height":100,"rotation":0},{"slipId":8041,"x":590,"y":312,"width":48,"height":100,"rotation":0},{"slipId":8042,"x":242,"y":422,"width":48,"height":100,"rotation":0},{"slipId":8043,"x":300,"y":422,"width":48,"height":100,"rotation":0},{"slipId":8044,"x":358,"y":422,"width":48,"height":100,"rotation":0},{"slipId":8052,"x":80,"y":554,"width":110,"height":42,"rotation":0},{"slipId":8063,"x":230,"y":554,"width":110,"height":42,"rotation":0},{"slipId":8070,"x":80,"y":606,"width":110,"height":42,"rotation":0},{"slipId":8071,"x":230,"y":606,"width":110,"height":42,"rotation":0},{"slipId":8072,"x":80,"y":658,"width":110,"height":42,"rotation":0},{"slipId":8073,"x":230,"y":658,"width":110,"height":42,"rotation":0},{"slipId":8074,"x":80,"y":710,"width":110,"height":42,"rotation":0},{"slipId":8075,"x":230,"y":710,"width":110,"height":42,"rotation":0},{"slipId":8076,"x":80,"y":762,"width":110,"height":42,"rotation":0},{"slipId":8053,"x":230,"y":762,"width":110,"height":42,"rotation":0},{"slipId":8054,"x":80,"y":814,"width":110,"height":42,"rotation":0},{"slipId":8055,"x":230,"y":814,"width":110,"height":42,"rotation":0},{"slipId":8056,"x":80,"y":866,"width":110,"height":42,"rotation":0},{"slipId":8057,"x":230,"y":866,"width":110,"height":42,"rotation":0},{"slipId":8058,"x":80,"y":918,"width":110,"height":42,"rotation":0},{"slipId":8059,"x":230,"y":918,"width":110,"height":42,"rotation":0},{"slipId":8060,"x":80,"y":970,"width":110,"height":42,"rotation":0},{"slipId":8061,"x":230,"y":970,"width":110,"height":42,"rotation":0},{"slipId":8062,"x":80,"y":1022,"width":110,"height":42,"rotation":0},{"slipId":8064,"x":230,"y":1022,"width":110,"height":42,"rotation":0},{"slipId":8065,"x":80,"y":1074,"width":110,"height":42,"rotation":0},{"slipId":8066,"x":230,"y":1074,"width":110,"height":42,"rotation":0},{"slipId":8067,"x":80,"y":1126,"width":110,"height":42,"rotation":0},{"slipId":8068,"x":230,"y":1126,"width":110,"height":42,"rotation":0},{"slipId":8069,"x":80,"y":1178,"width":110,"height":42,"rotation":0},{"slipId":8077,"x":540,"y":554,"width":110,"height":42,"rotation":0},{"slipId":8084,"x":690,"y":554,"width":110,"height":42,"rotation":0},{"slipId":8085,"x":540,"y":606,"width":110,"height":42,"rotation":0},{"slipId":8086,"x":690,"y":606,"width":110,"height":42,"rotation":0},{"slipId":8087,"x":540,"y":658,"width":110,"height":42,"rotation":0},{"slipId":8088,"x":690,"y":658,"width":110,"height":42,"rotation":0},{"slipId":8089,"x":540,"y":710,"width":110,"height":42,"rotation":0},{"slipId":8090,"x":690,"y":710,"width":110,"height":42,"rotation":0},{"slipId":8091,"x":540,"y":762,"width":110,"height":42,"rotation":0},{"slipId":8078,"x":690,"y":762,"width":110,"height":42,"rotation":0},{"slipId":8079,"x":540,"y":814,"width":110,"height":42,"rotation":0},{"slipId":8080,"x":690,"y":814,"width":110,"height":42,"rotation":0},{"slipId":8081,"x":540,"y":866,"width":110,"height":42,"rotation":0},{"slipId":8082,"x":690,"y":866,"width":110,"height":42,"rotation":0},{"slipId":8083,"x":540,"y":918,"width":110,"height":42,"rotation":0}],"lanes":[{"id":"ensenada-harbor-1789600000000","name":"","x":40,"y":36,"width":800,"height":1264,"color":"#0c4a6e","figureType":"rect"},{"id":"ensenada-shore-1789600000000","name":"Muelle 1","x":60,"y":56,"width":760,"height":24,"color":"#1d4ed8","figureType":"pier"},{"id":"ensenada-finger-2-1789600000000","name":"Muelle 2","x":198,"y":544,"width":24,"height":696,"color":"#0f766e","figureType":"pier"},{"id":"ensenada-finger-3-1789600000000","name":"Muelle 3","x":658,"y":544,"width":24,"height":696,"color":"#0369a1","figureType":"pier"}]}';

INSERT INTO `marina_slip_layouts`
  (`marina_id`, `layout_json`, `version`, `updated_by_host_id`, `created_at`, `updated_at`)
SELECT @coral_id, CAST(@layout AS JSON), 1, NULL, NOW(), NOW()
WHERE @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_slip_layouts` x WHERE x.`marina_id` = @coral_id
  );

UPDATE `marina_slip_layouts`
SET
  `layout_json` = CAST(@layout AS JSON),
  `version` = `version` + 1,
  `updated_at` = NOW()
WHERE `marina_id` = @coral_id;

SELECT marina_id, version,
  JSON_LENGTH(layout_json, '$.nodes') AS node_count,
  JSON_LENGTH(layout_json, '$.lanes') AS lane_count,
  JSON_UNQUOTE(JSON_EXTRACT(layout_json, '$.lanes[0].id')) AS first_lane
FROM marina_slip_layouts
WHERE marina_id = @coral_id;
