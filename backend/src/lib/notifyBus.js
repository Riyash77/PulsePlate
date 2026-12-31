const pool = require('../db/pool');

const notifyBus = (busId, type, title, message) => pool.query(
  `INSERT INTO notifications (type, title, message, target_type, target_bus_id)
   VALUES ($1, $2, $3, 'BUS', $4)`,
  [type, title, message, busId]
);

module.exports = notifyBus;