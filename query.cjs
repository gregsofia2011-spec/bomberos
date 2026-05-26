const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('database.db');
db.all('SELECT * FROM novedades WHERE fecha="2026-05-02"', (err, rows) => {
  console.log(rows);
});
