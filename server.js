import express from 'express';
import sqlite3 from 'sqlite3';
import cors from 'cors';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import { Server } from 'socket.io';
import { createServer } from 'http';


const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());

// Base de Datos
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, 'database.db');

// Multer Config
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    if (req.originalUrl.includes('faltas')) {
      cb(null, join(__dirname, 'uploads/sanciones/'))
    } else {
      cb(null, join(__dirname, 'uploads/expedientes/'))
    }
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, (req.body.cedula || 'doc') + '-' + uniqueSuffix + '-' + file.originalname)
  }
});
const upload = multer({ storage: storage });

// Servir archivos estáticos
app.use('/uploads', express.static(join(__dirname, 'uploads')));

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error al conectar con SQLite:', err.message);
  } else {
    console.log('Conectado a la base de datos SQLite.');
    
    db.serialize(() => {
      // Tablas existentes
      db.run(`CREATE TABLE IF NOT EXISTS servicios (id INTEGER PRIMARY KEY AUTOINCREMENT, num_servicio TEXT UNIQUE NOT NULL, fecha TEXT NOT NULL, tipo_servicio TEXT NOT NULL, ubicacion TEXT NOT NULL, descripcion TEXT, detalles TEXT, seccion TEXT, latitud REAL, longitud REAL, firma_jefe_seccion TEXT)`);
      db.run(`CREATE TABLE IF NOT EXISTS funcionarios (id INTEGER PRIMARY KEY AUTOINCREMENT, cedula TEXT UNIQUE NOT NULL, nombre TEXT NOT NULL, apellido TEXT NOT NULL, rango TEXT NOT NULL, estacion_id INTEGER, estatus TEXT DEFAULT 'Activo', contrasena TEXT NOT NULL, clave_especial TEXT, codigo_funcionario TEXT, direccion TEXT, telefono_emergencia TEXT, unidad TEXT)`);
      
      // Actualizaciones de tablas por si ya existen
      db.run(`ALTER TABLE funcionarios ADD COLUMN clave_especial TEXT`, (err) => { /* ignorar si ya existe */ });
      db.run(`ALTER TABLE funcionarios ADD COLUMN codigo_funcionario TEXT`, (err) => { /* ignorar si ya existe */ });
      db.run(`ALTER TABLE funcionarios ADD COLUMN direccion TEXT`, (err) => { /* ignorar si ya existe */ });
      db.run(`ALTER TABLE funcionarios ADD COLUMN telefono_emergencia TEXT`, (err) => { /* ignorar si ya existe */ });
      db.run(`ALTER TABLE funcionarios ADD COLUMN unidad TEXT`, (err) => { /* ignorar si ya existe */ });
      db.run(`ALTER TABLE funcionarios ADD COLUMN fecha_ingreso TEXT`, (err) => { /* ignorar si ya existe */ });
      db.run(`ALTER TABLE funcionarios ADD COLUMN permisos TEXT`, (err) => { /* ignorar si ya existe */ });
      db.run(`ALTER TABLE funcionarios ADD COLUMN seccion TEXT`, (err) => { /* ignorar si ya existe */ });

      db.run(`CREATE TABLE IF NOT EXISTS mando_control (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        seccion_activa TEXT NOT NULL, 
        estatus_mando TEXT DEFAULT 'Abierto', 
        fecha_apertura TEXT NOT NULL, 
        id_guardia TEXT UNIQUE NOT NULL
      )`);
      db.run(`ALTER TABLE unidades ADD COLUMN comandante_cedula TEXT`, (err) => { /* ignorar si ya existe */ });
      db.run(`ALTER TABLE unidades ADD COLUMN conductor_cedula TEXT`, (err) => { /* ignorar si ya existe */ });
      db.run(`ALTER TABLE unidades ADD COLUMN tripulacion_ids TEXT`, (err) => { /* ignorar si ya existe */ });
      db.run(`ALTER TABLE unidades ADD COLUMN voluntarios TEXT`, (err) => { /* ignorar si ya existe */ });
      db.run(`CREATE TABLE IF NOT EXISTS estaciones (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, ubicacion TEXT NOT NULL)`);
      db.run(`CREATE TABLE IF NOT EXISTS organismos (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, tipo TEXT NOT NULL, contacto TEXT, estatus TEXT DEFAULT 'Activo')`);
      db.run(`CREATE TABLE IF NOT EXISTS escuadrones (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, servicio_id INTEGER, funcionarios_ids TEXT)`);
      db.run(`CREATE TABLE IF NOT EXISTS historial_unidades (id INTEGER PRIMARY KEY AUTOINCREMENT, fecha_guardia TEXT NOT NULL UNIQUE, distribucion_json TEXT NOT NULL)`);

      // Tablas de Auditoría y Logs
      db.run(`CREATE TABLE IF NOT EXISTS auditoria (id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT NOT NULL, usuario_cedula TEXT NOT NULL, modulo TEXT NOT NULL, accion TEXT NOT NULL, detalles TEXT)`);
      db.run(`CREATE TABLE IF NOT EXISTS system_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT NOT NULL, tipo_error TEXT NOT NULL, detalle TEXT NOT NULL, solucion TEXT)`);

      // Gestión de Inventario
      db.run(`CREATE TABLE IF NOT EXISTS inventario (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        nombre TEXT UNIQUE NOT NULL, 
        tipo TEXT NOT NULL, 
        stock REAL DEFAULT 0, 
        unidad_medida TEXT NOT NULL,
        stock_minimo REAL DEFAULT 0
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS movimientos_inventario (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        insumo_id INTEGER NOT NULL, 
        tipo_movimiento TEXT NOT NULL, 
        cantidad REAL NOT NULL, 
        fecha TEXT NOT NULL, 
        usuario_cedula TEXT, 
        servicio_id INTEGER,
        FOREIGN KEY(insumo_id) REFERENCES inventario(id)
      )`);

      // Asignación Dinámica de Roles Operativos
      db.run(`CREATE TABLE IF NOT EXISTS roles_diarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        fecha_guardia TEXT NOT NULL UNIQUE, 
        jefe_servicios_cedula TEXT, 
        cuartelero_cedula TEXT, 
        recorrida_cedula TEXT,
        partero_cedula TEXT,
        cocina_json TEXT,
        asignado_por_cedula TEXT, 
        created_at TEXT
      )`);
      db.run(`ALTER TABLE roles_diarios ADD COLUMN recorrida_cedula TEXT`, (err) => {});
      db.run(`ALTER TABLE roles_diarios ADD COLUMN partero_cedula TEXT`, (err) => {});
      db.run(`ALTER TABLE roles_diarios ADD COLUMN cocina_json TEXT`, (err) => {});
      db.run(`ALTER TABLE servicios ADD COLUMN supervisor_cedula TEXT`, (err) => {});
      db.run(`ALTER TABLE servicios ADD COLUMN seccion TEXT`, (err) => {});
      db.run(`ALTER TABLE servicios ADD COLUMN unidad TEXT`, (err) => {});
      db.run(`ALTER TABLE servicios ADD COLUMN latitud REAL`, (err) => {});
      db.run(`ALTER TABLE servicios ADD COLUMN longitud REAL`, (err) => {});
      db.run(`ALTER TABLE servicios ADD COLUMN firma_jefe_seccion TEXT`, (err) => {});
      db.run(`ALTER TABLE novedades ADD COLUMN supervisor_cedula TEXT`, (err) => {});

      // Nuevas Tablas de Expedientes
      db.run(`
        CREATE TABLE IF NOT EXISTS expedientes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          cedula TEXT NOT NULL,
          tipo_documento TEXT NOT NULL,
          ruta_archivo TEXT NOT NULL,
          fecha_subida TEXT NOT NULL
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS faltas (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          cedula TEXT NOT NULL,
          motivo TEXT NOT NULL,
          fecha_falta TEXT NOT NULL,
          ruta_acta TEXT,
          fecha_registro TEXT NOT NULL
        )
      `);

      // Libro de Novedades Digital
      db.run(`
        CREATE TABLE IF NOT EXISTS novedades (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          fecha TEXT NOT NULL,
          hora TEXT NOT NULL,
          clasificacion TEXT NOT NULL,
          descripcion TEXT NOT NULL,
          estatus TEXT DEFAULT 'Pendiente',
          correlativo TEXT,
          num_servicio TEXT,
          usuario_cedula TEXT NOT NULL
        )
      `);
      db.run(`ALTER TABLE novedades ADD COLUMN num_servicio TEXT`, (err) => {});

      db.run(`
        CREATE TABLE IF NOT EXISTS guardias_nocturnas (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          fecha TEXT UNIQUE NOT NULL,
          cuadro_json TEXT NOT NULL
        )
      `);

      // Crear administrador por defecto si no existe
      db.get("SELECT * FROM funcionarios WHERE cedula = '123456'", (err, row) => {
        if (!row) {
          db.run(`INSERT INTO funcionarios (cedula, nombre, apellido, rango, estatus, contrasena, codigo_funcionario, permisos) VALUES ('123456', 'Administrador', 'Sistema', 'SuperUsuario', 'Activo', 'admin123', 'BF-ADMIN-01', '*')`);
        } else {
          // Asegurar que tenga permisos totales si ya existe
          db.run(`UPDATE funcionarios SET permisos = '*' WHERE cedula = '123456' AND (permisos IS NULL OR permisos = '')`);
        }
      });

      // Nuevas Tablas de Infraestructura
      db.run(`CREATE TABLE IF NOT EXISTS roles_permisos (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT UNIQUE NOT NULL, permisos_json TEXT NOT NULL)`);
      db.run(`ALTER TABLE funcionarios ADD COLUMN role_id INTEGER`, (err) => {});
      
      // Inicializar Roles por Defecto
      const defaultRoles = [
        { nombre: 'Root', permisos: '*' },
        { nombre: 'Admin', permisos: JSON.stringify({ dashboard:['ver'], servicios:['ver','crear','editar'], novedades:['ver','crear','editar'], personal:['ver','crear','editar'], infraestructura:['ver','crear','editar'], auditoria:['ver'] }) },
        { nombre: 'Supervisor', permisos: JSON.stringify({ dashboard:['ver'], servicios:['ver','crear','editar'], novedades:['ver','crear','editar'] }) },
        { nombre: 'Usuario', permisos: JSON.stringify({ dashboard:['ver'], servicios:['ver'], novedades:['ver'] }) }
      ];

      defaultRoles.forEach(r => {
        db.run(`INSERT OR IGNORE INTO roles_permisos (nombre, permisos_json) VALUES (?, ?)`, [r.nombre, r.permisos]);
      });
      
      console.log('Tablas inicializadas y roles por defecto creados.');

    });
  }
});

// --- FUNCIONES INTERNAS ---
const registrarAuditoria = (usuario_cedula, modulo, accion, detalles = '') => {
  if (!usuario_cedula) usuario_cedula = 'Sistema';
  const fecha = new Date().toISOString();
  db.run(`INSERT INTO auditoria (fecha, usuario_cedula, modulo, accion, detalles) VALUES (?, ?, ?, ?, ?)`, 
    [fecha, usuario_cedula, modulo, accion, detalles]);
};

const registrarLog = (tipo_error, detalle, solucion = 'Contactar a soporte') => {
  const fecha = new Date().toISOString();
  db.run(`INSERT INTO system_logs (fecha, tipo_error, detalle, solucion) VALUES (?, ?, ?, ?)`, 
    [fecha, tipo_error, detalle, solucion]);
};

const generarNumServicio = () => {
  return new Promise((resolve, reject) => {
    const year = new Date().getFullYear();
    const sql = `SELECT num_servicio FROM servicios WHERE num_servicio LIKE ? ORDER BY id DESC LIMIT 1`;
    db.get(sql, [`${year}-%`], (err, row) => {
      if (err) return reject(err);
      let nextNumber = 1;
      if (row && row.num_servicio) {
        const parts = row.num_servicio.split('-');
        nextNumber = parseInt(parts[1], 10) + 1;
      }
      resolve(`${year}-${nextNumber.toString().padStart(3, '0')}`);
    });
  });
};

const generarCodigoFuncionario = () => {
  return new Promise((resolve, reject) => {
    const year = new Date().getFullYear();
    const sql = `SELECT codigo_funcionario FROM funcionarios WHERE codigo_funcionario LIKE ? ORDER BY id DESC LIMIT 1`;
    db.get(sql, [`BF-${year}-%`], (err, row) => {
      if (err) return reject(err);
      let nextNumber = 1;
      if (row && row.codigo_funcionario) {
        const parts = row.codigo_funcionario.split('-');
        nextNumber = parseInt(parts[2], 10) + 1;
      }
      resolve(`BF-${year}-${nextNumber.toString().padStart(3, '0')}`);
    });
  });
};

const generarCorrelativoNovedad = () => {
  return new Promise((resolve, reject) => {
    const year = new Date().getFullYear();
    const sql = `SELECT correlativo FROM novedades WHERE correlativo LIKE ? ORDER BY id DESC LIMIT 1`;
    db.get(sql, [`%-${year}`], (err, row) => {
      if (err) return reject(err);
      let nextNumber = 1;
      if (row && row.correlativo) {
        const parts = row.correlativo.split('-');
        nextNumber = parseInt(parts[0], 10) + 1;
      }
      resolve(`${nextNumber.toString().padStart(3, '0')}-${year}`);
    });
  });
};

// --- ENDPOINTS LOGIN ---
app.post('/api/login', (req, res) => {
  const { cedula, contrasena } = req.body;
  db.get(`SELECT id, cedula, nombre, apellido, rango, permisos, seccion FROM funcionarios WHERE cedula = ? AND contrasena = ? AND estatus = 'Activo'`, [cedula, contrasena], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(401).json({ error: 'Credenciales inválidas' });

    // Obtener estado actual del mando
    db.get(`SELECT seccion_activa, estatus_mando FROM mando_control ORDER BY id DESC LIMIT 1`, (err, mando) => {
      const currentMando = mando || { seccion_activa: 'NINGUNA', estatus_mando: 'Cerrado' };
      
      // Validar control de mando si es Jefe de Sección
      if (row.rango === 'Jefe de Sección') {
        if (currentMando.estatus_mando === 'Abierto' && currentMando.seccion_activa !== row.seccion) {
          return res.status(403).json({ 
            error: `La Sección ${currentMando.seccion_activa} aún no ha entregado la guardia. Por favor, espere el cierre del sistema.` 
          });
        }
      }

      // Verificar si es Jefe de Servicio de la guardia actual
      const fechaGuardia = obtenerFechaGuardia();
      db.get(`SELECT jefe_servicios_cedula FROM roles_diarios WHERE fecha_guardia = ?`, [fechaGuardia], (err, role) => {
        const esJefeServicio = role && role.jefe_servicios_cedula === row.cedula && currentMando.estatus_mando === 'Abierto';
        res.json({ 
          message: 'Login exitoso', 
          usuario: { ...row, esJefeServicio },
          mando: currentMando
        });
      });
    });
  });
});

// --- CONTROL DE MANDO ENDPOINTS ---
app.get('/api/mando/estado', (req, res) => {
  db.get(`SELECT * FROM mando_control ORDER BY id DESC LIMIT 1`, (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(row || { estatus_mando: 'Cerrado' });
  });
});

app.post('/api/mando/apertura', (req, res) => {
  const { seccion, usuario_cedula } = req.body;
  const fecha = new Date().toISOString();
  const id_guardia = `G-${seccion}-${Date.now()}`;
  
  db.run(`INSERT INTO mando_control (seccion_activa, estatus_mando, fecha_apertura, id_guardia) VALUES (?, 'Abierto', ?, ?)`,
    [seccion, fecha, id_guardia], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      registrarAuditoria(usuario_cedula, 'Control Mando', 'Apertura de Guardia', `Sección: ${seccion}`);
      res.json({ message: 'Guardia abierta', id_guardia });
    });
});

app.post('/api/mando/entrega', async (req, res) => {
  const { seccion, usuario_cedula } = req.body;
  const fechaGuardia = new Date().toISOString().split('T')[0];
  const timestamp = Date.now();

  try {
    // 1. Snapshot histórico (historico_guardias)
    const snapshotRows = await new Promise((resolve, reject) => {
      db.all(`SELECT * FROM unidades`, (err, rows) => err ? reject(err) : resolve(rows));
    });
    
    // Guardar en historial_unidades (que actúa como historico_guardias)
    const snapshot = JSON.stringify(snapshotRows);
    db.run(`INSERT INTO historial_unidades (fecha_guardia, distribucion_json) VALUES (?, ?)`, 
      [`${fechaGuardia}-${seccion}-${timestamp}`, snapshot]);

    // 2. Reset operativo total
    // Resetear unidades
    db.run(`UPDATE unidades SET comandante_cedula = NULL, conductor_cedula = NULL, tripulacion_ids = NULL, voluntarios = NULL`);
    
    // 3. Cierre de mando
    db.run(`UPDATE mando_control SET estatus_mando = 'Cerrado' WHERE seccion_activa = ? AND estatus_mando = 'Abierto'`, [seccion]);
    
    registrarAuditoria(usuario_cedula, 'Control Mando', 'Entrega de Guardia', `Sección: ${seccion} - Sistema Reseteado`);
    res.json({ message: 'Guardia entregada, historial archivado y sistema reseteado' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- GESTIÓN DE USUARIOS (NUEVOS) ---
app.get('/api/usuarios', (req, res) => {
  const sql = `
    SELECT f.id, f.cedula, f.nombre, f.apellido, f.rango, f.estatus, f.codigo_funcionario, f.unidad, f.permisos, f.role_id, r.nombre as rol_nombre
    FROM funcionarios f
    LEFT JOIN roles_permisos r ON f.role_id = r.id
    ORDER BY f.apellido ASC
  `;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/usuarios', (req, res) => {
  const { cedula, nombre, apellido, rango, contrasena, usuario_cedula, seccion } = req.body;
  db.run(`INSERT INTO funcionarios (cedula, nombre, apellido, rango, contrasena, estatus, seccion) VALUES (?, ?, ?, ?, ?, 'Activo', ?)`,
    [cedula, nombre, apellido, rango, contrasena || '123456', seccion || null], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      registrarAuditoria(usuario_cedula, 'Usuarios', 'Creación de Usuario', `Cédula: ${cedula} - Sección: ${seccion || 'N/A'}`);
      res.json({ id: this.lastID, message: 'Usuario creado' });
    });
});

app.put('/api/usuarios/:id', (req, res) => {
  const { nombre, apellido, rango, contrasena, estatus, role_id, usuario_cedula, seccion } = req.body;
  let sql = `UPDATE funcionarios SET nombre = ?, apellido = ?, rango = ?, estatus = ?, role_id = ?, seccion = ?`;
  let params = [nombre, apellido, rango, estatus, role_id || null, seccion || null];
  if (contrasena) { sql += `, contrasena = ?`; params.push(contrasena); }
  sql += ` WHERE id = ?`;
  params.push(req.params.id);
  db.run(sql, params, function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Usuarios', 'Edición de Usuario', `ID: ${req.params.id} - Sección: ${seccion || 'N/A'}`);
    res.json({ message: 'Usuario actualizado' });
  });
});

app.delete('/api/usuarios/:id', (req, res) => {
  const { usuario_cedula } = req.query;
  const targetId = parseInt(req.params.id);
  
  if (isNaN(targetId)) return res.status(400).json({ error: "ID inválido" });

  console.log(`[BACKEND] Intentando eliminar usuario ID: ${targetId} solicitado por: ${usuario_cedula}`);

  db.run(`DELETE FROM funcionarios WHERE id = ?`, [targetId], function(err) {
    if (err) {
      console.error("[BACKEND] Error SQL:", err.message);
      return res.status(500).json({ error: `Error DB: ${err.message}` });
    }
    if (this.changes === 0) {
      console.warn(`[BACKEND] No se encontró usuario con ID: ${targetId}`);
      return res.status(404).json({ error: "Usuario no encontrado en la base de datos" });
    }
    console.log(`[BACKEND] Usuario ID ${targetId} eliminado con éxito`);
    registrarAuditoria(usuario_cedula, 'Usuarios', 'Eliminación', `ID: ${targetId}`);
    res.json({ message: 'Usuario eliminado correctamente' });
  });
});

// Endpoint de respaldo (Fallback) usando POST para evitar bloqueos de método DELETE
app.post('/api/usuarios/:id/delete', (req, res) => {
  const { usuario_cedula } = req.body;
  const targetId = parseInt(req.params.id);
  
  db.run(`DELETE FROM funcionarios WHERE id = ?`, [targetId], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: "Usuario no encontrado" });
    registrarAuditoria(usuario_cedula, 'Usuarios', 'Eliminación (POST)', `ID: ${targetId}`);
    res.json({ message: 'Usuario eliminado correctamente' });
  });
});


app.put('/api/usuarios/:id/permisos', (req, res) => {
  const { permisos, usuario_cedula } = req.body;
  db.run(`UPDATE funcionarios SET permisos = ? WHERE id = ?`, [permisos, req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Seguridad', 'Cambio de Permisos', `ID: ${req.params.id}`);
    res.json({ message: 'Permisos actualizados' });
  });
});


// --- ROLES DIARIOS (EXTENDIDOS) ---
app.get('/api/roles-diarios/actual', (req, res) => {
  const hoy = new Date().toISOString().split('T')[0];
  db.get(`SELECT * FROM roles_diarios WHERE fecha_guardia = ?`, [hoy], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row && row.cocina_json) {
      try { row.cocina_json = JSON.parse(row.cocina_json); } catch(e) { row.cocina_json = []; }
    }
    res.json(row || {});
  });
});

app.post('/api/roles-diarios', (req, res) => {
  const { jefe_servicios_cedula, cuartelero_cedula, recorrida_cedula, partero_cedula, cocina_json, asignado_por_cedula } = req.body;
  const hoy = new Date().toISOString().split('T')[0];
  const cocinaStr = JSON.stringify(cocina_json || []);

  db.run(`INSERT INTO roles_diarios (fecha_guardia, jefe_servicios_cedula, cuartelero_cedula, recorrida_cedula, partero_cedula, cocina_json, asignado_por_cedula, created_at) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(fecha_guardia) DO UPDATE SET 
          jefe_servicios_cedula=excluded.jefe_servicios_cedula, 
          cuartelero_cedula=excluded.cuartelero_cedula,
          recorrida_cedula=excluded.recorrida_cedula,
          partero_cedula=excluded.partero_cedula,
          cocina_json=excluded.cocina_json,
          asignado_por_cedula=excluded.asignado_por_cedula`,
    [hoy, jefe_servicios_cedula, cuartelero_cedula, recorrida_cedula, partero_cedula, cocinaStr, asignado_por_cedula, new Date().toISOString()],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      registrarAuditoria(asignado_por_cedula, 'Mando', 'Nombramientos Diarios', `Actualizados para ${hoy}`);
      res.json({ message: 'Roles actualizados' });
    }
  );
});

// --- GESTIÓN DE JEFES DE SECCIÓN ---
app.get('/api/jefes-seccion', (req, res) => {
  db.all(`SELECT id, cedula, nombre, apellido, seccion FROM funcionarios WHERE rango = 'Jefe de Sección'`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/jefes-seccion', (req, res) => {
  const { cedula, seccion, usuario_cedula } = req.body;
  db.run(`UPDATE funcionarios SET rango = 'Jefe de Sección', seccion = ? WHERE cedula = ?`, [seccion, cedula], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Admin', 'Asignación Jefe Sección', `Cédula: ${cedula} -> Sección ${seccion}`);
    res.json({ message: 'Jefe de sección asignado correctamente' });
  });
});

app.delete('/api/jefes-seccion/:cedula', (req, res) => {
  const { usuario_cedula } = req.body;
  db.run(`UPDATE funcionarios SET rango = 'Bombero', seccion = NULL WHERE cedula = ?`, [req.params.cedula], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Admin', 'Remoción Jefe Sección', `Cédula: ${req.params.cedula}`);
    res.json({ message: 'Cargo removido' });
  });
});

// --- ENDPOINTS SERVICIOS ---
const insertarServicio = async (req, res, tipoServicio) => {
  const { fecha, hora_salida, hora_regreso, ubicacion, descripcion, detalles, supervisor_cedula, latitud, longitud, firma_jefe_seccion } = req.body;
  const usuario_cedula = req.body.usuario_cedula || 'Sistema';

  // Validación básica general
  if (!fecha || !ubicacion) return res.status(400).json({ error: 'La fecha y ubicación son obligatorias' });

  // Validación específica por tipo
  if (tipoServicio === 'Prehospitalaria') {
    if (!detalles?.paciente_nombre || !detalles?.paciente_cedula) {
      return res.status(400).json({ error: 'El nombre y cédula del paciente son obligatorios' });
    }
  } else {
    // Para Incendios y otros, seguimos pidiendo horas
    if (!hora_salida || !hora_regreso) {
      return res.status(400).json({ error: 'Las horas de salida y regreso son obligatorias para este tipo de servicio' });
    }
  }

  try {
    const { nro_servicio } = req.body;
    let num_servicio = nro_servicio;

    // Verificar si el número de servicio ya existe si fue proporcionado
    if (num_servicio) {
      const exists = await new Promise((resolve) => {
        db.get(`SELECT id FROM servicios WHERE num_servicio = ?`, [num_servicio], (err, row) => resolve(!!row));
      });
      if (exists) return res.status(400).json({ error: `El número de servicio ${num_servicio} ya existe en el sistema` });
    } else {
      num_servicio = await generarNumServicio();
    }

    const detallesJSON = JSON.stringify(detalles || {});

    // Obtener la sección activa del mando de control
    db.get(`SELECT seccion_activa FROM mando_control WHERE estatus_mando = 'Abierto' ORDER BY id DESC LIMIT 1`, async (err, mando) => {
      const seccion_actual = mando ? mando.seccion_activa : null;
      const unidad_actual = req.body.vehiculo_seleccionado || (detalles ? detalles.unidad_id : null) || null;

      const sql = `INSERT INTO servicios (num_servicio, fecha, tipo_servicio, ubicacion, descripcion, detalles, supervisor_cedula, seccion, unidad, latitud, longitud, firma_jefe_seccion) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      db.run(sql, [num_servicio, fecha, tipoServicio, ubicacion, descripcion, detallesJSON, supervisor_cedula || null, seccion_actual, unidad_actual, latitud || null, longitud || null, firma_jefe_seccion || null], async function(err) {
        if (err) {
          console.error("[ERROR INSERTAR SERVICIO]", err);
          registrarError(new Date().toISOString(), 'SQL_INSERT', err.message, 'Verificar esquema de tabla servicios');
          return res.status(500).json({ error: err.message });
        }
        const lastId = this.lastID;

        // --- AUTO-GENERACIÓN DE NOVEDADES (Libro de Novedades) ---
        let categoria = 'OTROS';
        let descSalida = '';
        let descRegreso = '';
        
        const now = new Date();
        const currentHHmm = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
        const hSalida = hora_salida || currentHHmm;
        const hRegreso = hora_regreso || currentHHmm;

        // Lógica de Lenguaje Bomberil por Tipo de Servicio
        switch (tipoServicio) {
          case 'Incendio Forestal':
            categoria = 'INCENDIO';
            descSalida = `Comisión sale hacia ${ubicacion} para atender reporte de Incendio Forestal. Unidad: ${unidad_actual || 'S/A'}. Reporte inicial: ${descripcion || 'S/D'}.`;
            descRegreso = `Comisión retorna luego de combatir Incendio Forestal en ${ubicacion} (Servicio #${num_servicio}). Área afectada: ${detalles.hectareas || 'S/D'} Ha. Veg: ${detalles.tipo_vegetacion || 'S/D'}.`;
            break;
          case 'Prehospitalaria':
            categoria = 'PREHOSPITALARIA';
            descSalida = `Comisión sale hacia ${ubicacion} para atención prehospitalaria (APH). Unidad: ${unidad_actual || 'S/A'}.`;
            descRegreso = `Comisión retorna luego de atender a paciente ${detalles.paciente_nombre || 'Desconocido'} (C.I: ${detalles.paciente_cedula || 'N/A'}) en ${ubicacion}. Trasladado a ${detalles.recibido_por || 'Centro Asistencial'} en condición ${detalles.estado_entrega || 'Estable'}. Servicio #${num_servicio}.`;
            break;
          case 'Rescate y Otros':
            categoria = 'RESCATE';
            descSalida = `Comisión sale hacia ${ubicacion} para labores de Rescate/Salvamento. Unidad: ${unidad_actual || 'S/A'}.`;
            descRegreso = `Comisión retorna de labores de Rescate en ${ubicacion}. Procedimiento finalizado sin novedades adicionales. Servicio #${num_servicio}.`;
            break;
          case 'Servicios Varios':
            categoria = 'SERVICIOS_VARIOS';
            descSalida = `Comisión sale hacia ${ubicacion} para apoyo en Servicios Varios. Unidad: ${unidad_actual || 'S/A'}.`;
            descRegreso = `Comisión retorna de prestar Servicio Vario en ${ubicacion}. Detalles: ${descripcion || 'Servicio Completado'}. Servicio #${num_servicio}.`;
            break;
          default:
            descSalida = `Comisión sale hacia ${ubicacion} para atender ${tipoServicio}.`;
            descRegreso = `Comisión retorna de atender ${tipoServicio} en ${ubicacion}. Servicio #${num_servicio}.`;
        }

        try {
          // 1. Registro de Salida (Con Correlativo)
          const correlativoSalida = await generarCorrelativoNovedad();
          db.run(`INSERT INTO novedades (fecha, hora, correlativo, num_servicio, clasificacion, descripcion, estatus, usuario_cedula, supervisor_cedula) VALUES (?, ?, ?, ?, ?, ?, 'Confirmado', ?, ?)`,
            [fecha, hSalida, correlativoSalida, num_servicio, categoria, descSalida, usuario_cedula, supervisor_cedula || null]);

          // 2. Registro de Retorno (Sin Correlativo independiente, vinculado al anterior)
          db.run(`INSERT INTO novedades (fecha, hora, correlativo, num_servicio, clasificacion, descripcion, estatus, usuario_cedula, supervisor_cedula) VALUES (?, ?, NULL, ?, ?, ?, 'Confirmado', ?, ?)`,
            [fecha, hRegreso, num_servicio, 'Retorno', descRegreso, usuario_cedula, supervisor_cedula || null]);
        } catch (errNovedad) {
          console.error("Error creando novedades automáticas: ", errNovedad);
        }

        registrarAuditoria(usuario_cedula, 'Operaciones', `Registró Servicio: ${tipoServicio}`, `ID: ${num_servicio} - Unidad: ${unidad_actual || 'S/A'}`);
        
        // NOTIFICACIÓN EN TIEMPO REAL
        io.emit('nueva_emergencia', {
          tipo: tipoServicio,
          ubicacion,
          num_servicio,
          fecha,
          unidad: unidad_actual
        });

        res.status(201).json({ message: 'Servicio registrado y novedades generadas', num_servicio, id: lastId });
      });
    });
  } catch (error) {
    console.error("[ERROR INTERNO INSERTAR]", error);
    registrarError(new Date().toISOString(), 'INTERNAL_SERVER', error.message, 'Verificar lógica de insertarServicio');
    res.status(500).json({ error: 'Error interno: ' + error.message });
  }
};

app.post('/api/incendios', (req, res) => insertarServicio(req, res, 'Incendio Forestal'));
app.post('/api/prehospitalaria', (req, res) => insertarServicio(req, res, 'Prehospitalaria'));
app.post('/api/rescate', (req, res) => insertarServicio(req, res, 'Rescate y Otros'));
app.post('/api/servicios-varios', (req, res) => insertarServicio(req, res, 'Servicios Varios'));

app.get('/api/servicios', (req, res) => {
  db.all(`SELECT * FROM servicios ORDER BY id DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows.map(row => ({ ...row, detalles: row.detalles ? JSON.parse(row.detalles) : {} })));
  });
});

// --- ENDPOINTS FUNCIONARIOS ---
app.get('/api/funcionarios', (req, res) => {
  db.all(`SELECT id, cedula, nombre, apellido, rango, estacion_id, estatus, codigo_funcionario, direccion, telefono_emergencia, unidad, fecha_ingreso FROM funcionarios ORDER BY id DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.get('/api/funcionarios/:id', (req, res) => {
  db.get(`SELECT id, cedula, nombre, apellido, rango, estacion_id, estatus, codigo_funcionario, direccion, telefono_emergencia, unidad, fecha_ingreso FROM funcionarios WHERE id = ?`, [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Funcionario no encontrado' });
    res.json(row);
  });
});

app.get('/api/funcionarios/cedula/:cedula', (req, res) => {
  db.get(`SELECT id, cedula, nombre, apellido, rango, estacion_id, estatus, codigo_funcionario, direccion, telefono_emergencia, unidad, fecha_ingreso FROM funcionarios WHERE cedula = ?`, [req.params.cedula], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Funcionario no encontrado' });
    res.json(row);
  });
});

app.post('/api/funcionarios', (req, res) => {
  const { cedula, nombre, apellido, rango, contrasena, clave_especial, usuario_cedula, direccion, telefono_emergencia, unidad, fecha_ingreso } = req.body;
  
  db.get(`SELECT id FROM funcionarios WHERE cedula = ?`, [cedula], async (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row) return res.status(400).json({ error: `ERROR: La cédula V-${cedula} ya existe en el sistema` });

    try {
      const codigo_funcionario = await generarCodigoFuncionario();
      db.run(`INSERT INTO funcionarios (cedula, nombre, apellido, rango, contrasena, clave_especial, codigo_funcionario, direccion, telefono_emergencia, unidad, fecha_ingreso) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, 
        [cedula, nombre, apellido, rango, contrasena || '123456', clave_especial || null, codigo_funcionario, direccion || '', telefono_emergencia || '', unidad || '', fecha_ingreso || ''], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        registrarAuditoria(usuario_cedula, 'Funcionarios', 'Creación de Usuario', `Nueva Cédula: ${cedula}, Código: ${codigo_funcionario}`);
        res.json({ id: this.lastID, message: 'Funcionario creado', codigo_funcionario });
      });
    } catch (error) {
      res.status(500).json({ error: 'Error generando código' });
    }
  });
});

app.put('/api/funcionarios/:id', (req, res) => {
  const { nombre, apellido, rango, contrasena, clave_especial, usuario_cedula, direccion, telefono_emergencia, unidad, fecha_ingreso } = req.body;
  let sql = `UPDATE funcionarios SET nombre = ?, apellido = ?, rango = ?, clave_especial = ?, direccion = ?, telefono_emergencia = ?, unidad = ?, fecha_ingreso = ?`;
  let params = [nombre, apellido, rango, clave_especial || null, direccion || '', telefono_emergencia || '', unidad || '', fecha_ingreso || ''];

  if (contrasena) {
    sql += `, contrasena = ?`;
    params.push(contrasena);
  }
  sql += ` WHERE id = ?`;
  params.push(req.params.id);

  db.run(sql, params, function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Funcionarios', 'Edición de Usuario', `ID Editado: ${req.params.id}`);
    res.json({ message: 'Funcionario actualizado' });
  });
});

app.put('/api/funcionarios/:id/estatus', (req, res) => {
  const { estatus, usuario_cedula } = req.body;
  db.run(`UPDATE funcionarios SET estatus = ? WHERE id = ?`, [estatus, req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Funcionarios', 'Cambio de Estatus', `ID: ${req.params.id} -> ${estatus}`);
    res.json({ message: 'Estatus actualizado' });
  });
});

app.delete('/api/funcionarios/:id', (req, res) => {
  const { clave_especial_input, usuario_cedula } = req.body;
  const targetId = req.params.id;

  db.get(`SELECT clave_especial FROM funcionarios WHERE cedula = ?`, [usuario_cedula], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row || !row.clave_especial || row.clave_especial !== clave_especial_input) {
      registrarAuditoria(usuario_cedula, 'Funcionarios', 'Intento de Borrado No Autorizado', `Clave especial incorrecta. ID: ${targetId}`);
      return res.status(403).json({ error: 'No está autorizado para esa maniobra. Contacte al administrador' });
    }
    db.get(`SELECT cedula FROM funcionarios WHERE id = ?`, [targetId], (err, targetRow) => {
      if (err) return res.status(500).json({ error: err.message });
      const targetCedula = targetRow ? targetRow.cedula : targetId;
      db.run(`DELETE FROM funcionarios WHERE id = ?`, [targetId], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        registrarAuditoria(usuario_cedula, 'Funcionarios', 'Eliminación Exitosa', `Usuario ${usuario_cedula} eliminó a ${targetCedula}`);
        res.json({ message: 'Funcionario eliminado correctamente' });
      });
    });
  });
});

// --- ENDPOINTS EXPEDIENTES Y FALTAS ---
app.post('/api/expedientes', upload.array('archivos', 10), (req, res) => {
  const { cedula, tipos_documentos, usuario_cedula } = req.body;
  if (!req.files || req.files.length === 0) return res.status(400).json({ error: 'No se subieron archivos' });
  
  let tipos = [];
  try {
    tipos = JSON.parse(tipos_documentos);
  } catch(e) {
    tipos = Array(req.files.length).fill('Otro');
  }

  const fecha = new Date().toISOString();
  let insertados = 0;
  
  req.files.forEach((file, index) => {
    const ruta_archivo = `/uploads/expedientes/${file.filename}`;
    const tipo_documento = tipos[index] || 'Otro';

    db.run(`INSERT INTO expedientes (cedula, tipo_documento, ruta_archivo, fecha_subida) VALUES (?, ?, ?, ?)`, 
      [cedula, tipo_documento, ruta_archivo, fecha], (err) => {
      insertados++;
      if (insertados === req.files.length) {
        registrarAuditoria(usuario_cedula, 'Expedientes', 'Documentos Subidos Múltiples', `${req.files.length} archivos para C.I: ${cedula}`);
        res.json({ message: 'Documentos guardados exitosamente' });
      }
    });
  });
});

app.get('/api/expedientes/:cedula', (req, res) => {
  db.all(`SELECT * FROM expedientes WHERE cedula = ? ORDER BY id DESC`, [req.params.cedula], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/faltas', upload.single('acta'), (req, res) => {
  const { cedula, motivo, fecha_falta, usuario_cedula } = req.body;
  const ruta_acta = req.file ? `/uploads/sanciones/${req.file.filename}` : null;
  const fecha_registro = new Date().toISOString();

  db.run(`INSERT INTO faltas (cedula, motivo, fecha_falta, ruta_acta, fecha_registro) VALUES (?, ?, ?, ?, ?)`, 
    [cedula, motivo, fecha_falta, ruta_acta, fecha_registro], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Faltas', 'Acta Registrada', `Falta a CI: ${cedula}`);
    res.json({ id: this.lastID, message: 'Falta registrada' });
  });
});

app.get('/api/faltas/:cedula', (req, res) => {
  db.all(`SELECT * FROM faltas WHERE cedula = ? ORDER BY fecha_falta DESC`, [req.params.cedula], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.get('/api/reporte-disciplinario', (req, res) => {
  const { fechaInicio, fechaFin } = req.query;
  let sql = `
    SELECT 
      f.cedula, 
      f.nombre, 
      f.apellido, 
      f.rango, 
      COUNT(b.id) as total_boletas, 
      MAX(b.fecha_falta) as ultima_falta 
    FROM funcionarios f 
    JOIN faltas b ON f.cedula = b.cedula 
  `;
  let params = [];

  if (fechaInicio && fechaFin) {
    sql += ` WHERE b.fecha_falta BETWEEN ? AND ? `;
    params.push(fechaInicio, fechaFin);
  }

  sql += ` GROUP BY f.cedula ORDER BY total_boletas DESC `;

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// --- ENDPOINT REPORTE DIARIO ---
app.get('/api/reporte-diario', (req, res) => {
  const { fecha } = req.query;
  if (!fecha) return res.status(400).json({ error: 'Faltan parámetro fecha' });

  // Buscaremos todas las secciones que tuvieron actividad (servicios o entrega de guardia)
  const querySecciones = `
    SELECT DISTINCT seccion FROM servicios WHERE fecha = ?
    UNION
    SELECT DISTINCT SUBSTR(fecha_guardia, 12, 1) as seccion FROM historial_unidades WHERE fecha_guardia LIKE ?
  `;

  db.all(querySecciones, [fecha, `${fecha}-%`], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    
    const seccionesEncontradas = rows.map(r => r.seccion).filter(s => s !== null);
    
    if (seccionesEncontradas.length === 0) {
      return res.json({ secciones: {} });
    }

    const finalResult = { secciones: {} };
    let processed = 0;

    seccionesEncontradas.forEach(seccion => {
      const sectionData = { servicios: [], distribucion: [], roles: {} };
      
      // 1. Servicios
      db.all(`SELECT * FROM servicios WHERE fecha = ? AND seccion = ?`, [fecha, seccion], (err, servicios) => {
        sectionData.servicios = (servicios || []).map(s => ({ ...s, detalles: s.detalles ? JSON.parse(s.detalles) : {} }));

        // 2. Distribución
        db.get(`SELECT distribucion_json FROM historial_unidades WHERE fecha_guardia LIKE ?`, [`${fecha}-${seccion}-%`], (err, hist) => {
          if (hist) {
            try { sectionData.distribucion = JSON.parse(hist.distribucion_json); } catch(e) { sectionData.distribucion = []; }
          }

          // 3. Roles
          db.get(`SELECT * FROM roles_diarios WHERE fecha_guardia = ?`, [fecha], (err, roles) => {
            if (roles) {
              if (roles.cocina_json) {
                try { roles.cocina_json = JSON.parse(roles.cocina_json); } catch(e) { roles.cocina_json = []; }
              }
              sectionData.roles = roles;
            }
            
            finalResult.secciones[seccion] = sectionData;
            processed++;
            if (processed === seccionesEncontradas.length) {
              res.json(finalResult);
            }
          });
        });
      });
    });
  });
});

// --- GESTIÓN DE INVENTARIO ---
app.get('/api/inventario', (req, res) => {
  db.all(`SELECT * FROM inventario ORDER BY nombre ASC`, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/inventario', (req, res) => {
  const { nombre, tipo, stock, unidad_medida, stock_minimo, usuario_cedula } = req.body;
  db.run(`INSERT INTO inventario (nombre, tipo, stock, unidad_medida, stock_minimo) VALUES (?, ?, ?, ?, ?)`,
    [nombre, tipo, stock || 0, unidad_medida, stock_minimo || 0], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      registrarAuditoria(usuario_cedula, 'Inventario', 'Creación de Insumo', `Nombre: ${nombre}`);
      res.json({ id: this.lastID, message: 'Insumo creado' });
    });
});

app.put('/api/inventario/:id/ajuste', (req, res) => {
  const { cantidad, tipo_movimiento, usuario_cedula, servicio_id } = req.body;
  const insumo_id = req.params.id;
  const fecha = new Date().toISOString();

  db.serialize(() => {
    // 1. Registrar movimiento
    db.run(`INSERT INTO movimientos_inventario (insumo_id, tipo_movimiento, cantidad, fecha, usuario_cedula, servicio_id) VALUES (?, ?, ?, ?, ?, ?)`,
      [insumo_id, tipo_movimiento, cantidad, fecha, usuario_cedula, servicio_id || null]);
    
    // 2. Actualizar stock
    const factor = tipo_movimiento === 'Entrada' ? 1 : -1;
    db.run(`UPDATE inventario SET stock = stock + (?) WHERE id = ?`, [cantidad * factor, insumo_id], (err) => {
      if (err) return res.status(500).json({ error: err.message });
      
      // Notificar stock bajo si aplica
      db.get(`SELECT nombre, stock, stock_minimo FROM inventario WHERE id = ?`, [insumo_id], (err, row) => {
        if (row && row.stock <= row.stock_minimo) {
          io.emit('alerta_stock', { nombre: row.nombre, stock: row.stock });
        }
      });

      res.json({ message: 'Stock actualizado' });
    });
  });
});

// --- ENDPOINTS LIBRO DE NOVEDADES ---
app.get('/api/novedades/:fecha', (req, res) => {
  db.all(`SELECT * FROM novedades WHERE fecha = ? ORDER BY hora ASC, id ASC`, [req.params.fecha], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

const obtenerFechaGuardia = () => {
  const now = new Date();
  const hour = now.getHours();
  const minute = now.getMinutes();

  if (hour < 8 || (hour === 8 && minute < 55)) {
    now.setDate(now.getDate() - 1);
  }
  
  const year = now.getFullYear();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const day = now.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

app.get('/api/roles-diarios/actual', (req, res) => {
  const fechaGuardia = obtenerFechaGuardia();
  db.get(`SELECT * FROM roles_diarios WHERE fecha_guardia = ?`, [fechaGuardia], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(row || { fecha_guardia: fechaGuardia, jefe_servicios_cedula: null, cuartelero_cedula: null, asignado_por_cedula: null });
  });
});

app.post('/api/roles-diarios', (req, res) => {
  const { jefe_servicios_cedula, cuartelero_cedula, asignado_por_cedula } = req.body;
  const fechaGuardia = obtenerFechaGuardia();
  const timestamp = new Date().toISOString();

  // Upsert logic
  db.get(`SELECT id FROM roles_diarios WHERE fecha_guardia = ?`, [fechaGuardia], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row) {
      db.run(`UPDATE roles_diarios SET jefe_servicios_cedula = ?, cuartelero_cedula = ?, asignado_por_cedula = ? WHERE id = ?`,
        [jefe_servicios_cedula, cuartelero_cedula, asignado_por_cedula, row.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Roles actualizados' });
      });
    } else {
      db.run(`INSERT INTO roles_diarios (fecha_guardia, jefe_servicios_cedula, cuartelero_cedula, asignado_por_cedula, created_at) VALUES (?, ?, ?, ?, ?)`,
        [fechaGuardia, jefe_servicios_cedula, cuartelero_cedula, asignado_por_cedula, timestamp], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Roles asignados' });
      });
    }
  });
});

app.post('/api/novedades', async (req, res) => {
  const { fecha, hora, clasificacion, descripcion, supervisor_cedula } = req.body;
  const usuario_cedula = req.body.usuario_cedula || 'Sistema';
  try {
    let correlativo = null;
    if (clasificacion !== 'Rutina' && clasificacion !== 'Retorno') {
      correlativo = await generarCorrelativoNovedad();
    }
    db.run(`INSERT INTO novedades (fecha, hora, correlativo, clasificacion, descripcion, usuario_cedula, estatus, supervisor_cedula) VALUES (?, ?, ?, ?, ?, ?, 'Confirmado', ?)`, 
      [fecha, hora, correlativo, clasificacion, descripcion, usuario_cedula, supervisor_cedula || null], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, message: 'Novedad registrada y confirmada', correlativo });
    });
  } catch (error) {
    res.status(500).json({ error: 'Error generando correlativo' });
  }
});

app.get('/api/guardias/:fecha', (req, res) => {
  db.get(`SELECT * FROM guardias_nocturnas WHERE fecha = ?`, [req.params.fecha], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.json(null);
    res.json({ ...row, cuadro: JSON.parse(row.cuadro_json) });
  });
});

app.post('/api/guardias', (req, res) => {
  const { fecha, cuadro, usuario_cedula } = req.body;
  const cuadro_json = JSON.stringify(cuadro);
  
  db.run(`INSERT INTO guardias_nocturnas (fecha, cuadro_json) VALUES (?, ?) ON CONFLICT(fecha) DO UPDATE SET cuadro_json = excluded.cuadro_json`, 
    [fecha, cuadro_json], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Libro Novedades', 'Registro Cuadro de Guardias', `Fecha: ${fecha}`);
    res.json({ message: 'Cuadro guardado exitosamente' });
  });
});

// --- OTROS ENDPOINTS (Unidades, Organismos, Estadísticas, Auditoría) ---
app.get('/api/unidades', (req, res) => {
  const sql = `
    SELECT u.*, 
           f.nombre AS cmdte_nombre, f.apellido AS cmdte_apellido, f.rango AS cmdte_rango,
           d.nombre AS cond_nombre, d.apellido AS cond_apellido, d.rango AS cond_rango
    FROM unidades u
    LEFT JOIN funcionarios f ON u.comandante_cedula = f.cedula
    LEFT JOIN funcionarios d ON u.conductor_cedula = d.cedula
    ORDER BY u.id DESC
  `;
  db.all(sql, [], (err, rows) => res.json(rows));
});
app.post('/api/unidades', (req, res) => {
  const { placa, tipo, usuario_cedula } = req.body;
  db.run(`INSERT INTO unidades (placa, tipo) VALUES (?, ?)`, [placa, tipo], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, message: 'Unidad creada' });
  });
});
app.put('/api/unidades/:id/estatus', (req, res) => {
  db.run(`UPDATE unidades SET estatus = ? WHERE id = ?`, [req.body.estatus, req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Estatus actualizado' });
  });
});

app.put('/api/unidades/:id/tripulacion', (req, res) => {
  const { comandante_cedula, conductor_cedula, tripulacion_ids, voluntarios } = req.body;
  const trip_json = JSON.stringify(tripulacion_ids || []);
  db.run(`UPDATE unidades SET comandante_cedula = ?, conductor_cedula = ?, tripulacion_ids = ?, voluntarios = ? WHERE id = ?`, 
    [comandante_cedula || null, conductor_cedula || null, trip_json, voluntarios || '', req.params.id], 
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'Tripulación asignada' });
    }
  );
});

// -- HISTORIAL DE UNIDADES Y CIERRE AUTOMÁTICO --
app.get('/api/unidades/historial/:fecha', (req, res) => {
  db.get(`SELECT distribucion_json FROM historial_unidades WHERE fecha_guardia = ?`, [req.params.fecha], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.json([]);
    try {
      res.json(JSON.parse(row.distribucion_json));
    } catch (e) {
      res.json([]);
    }
  });
});

const ejecutarCierreGuardiaUnidades = (fechaGuardia) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT u.*, f.nombre AS cmdte_nombre, f.apellido AS cmdte_apellido, f.rango AS cmdte_rango 
      FROM unidades u
      LEFT JOIN funcionarios f ON u.comandante_cedula = f.cedula
    `;
    db.all(sql, [], (err, rows) => {
      if (err) return reject(err);
      
      const snapshot = JSON.stringify(rows);
      db.run(`INSERT INTO historial_unidades (fecha_guardia, distribucion_json) VALUES (?, ?)`, [fechaGuardia, snapshot], (err) => {
        if (err && !err.message.includes('UNIQUE constraint')) return reject(err);
        
        db.run(`UPDATE unidades SET comandante_cedula = NULL, tripulacion_ids = NULL, voluntarios = NULL`, (err) => {
          if (err) return reject(err);
          console.log(`[Cierre Inteligente] Guardia de unidades cerrada para la fecha: ${fechaGuardia}`);
          resolve();
        });
      });
    });
  });
};

const checkAndRunCierreGuardia = () => {
  const now = new Date();
  const hour = now.getHours();
  const minute = now.getMinutes();
  
  // Calculate yesterday's date
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yYear = yesterday.getFullYear();
  const yMonth = (yesterday.getMonth() + 1).toString().padStart(2, '0');
  const yDay = yesterday.getDate().toString().padStart(2, '0');
  const fechaAyer = `${yYear}-${yMonth}-${yDay}`;

  // If it's past 08:55, yesterday should be closed.
  if (hour > 8 || (hour === 8 && minute >= 55)) {
    db.get(`SELECT id FROM historial_unidades WHERE fecha_guardia = ?`, [fechaAyer], async (err, row) => {
      if (!row && !err) {
        try {
          await ejecutarCierreGuardiaUnidades(fechaAyer);
        } catch (e) {
          console.error('Error en cierre inteligente de unidades:', e);
        }
      }
    });
  }
};

setInterval(checkAndRunCierreGuardia, 60000);
setTimeout(checkAndRunCierreGuardia, 3000);

app.get('/api/organismos', (req, res) => {
  db.all(`SELECT * FROM organismos ORDER BY id DESC`, [], (err, rows) => res.json(rows));
});
app.post('/api/organismos', (req, res) => {
  const { nombre, tipo, contacto } = req.body;
  db.run(`INSERT INTO organismos (nombre, tipo, contacto) VALUES (?, ?, ?)`, [nombre, tipo, contacto], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, message: 'Organismo creado' });
  });
});

app.get('/api/estadisticas', (req, res) => {
  const stats = {};
  db.get(`SELECT COUNT(*) as count FROM servicios`, (err, row) => {
    stats.totalServicios = row ? row.count : 0;
    db.get(`SELECT COUNT(*) as count FROM funcionarios WHERE estatus = 'Activo'`, (err, row) => {
      stats.funcionariosActivos = row ? row.count : 0;
      db.get(`SELECT COUNT(*) as count FROM unidades WHERE estatus = 'Operativa'`, (err, row) => {
        stats.unidadesOperativas = row ? row.count : 0;
        res.json(stats);
      });
    });
  });
});

app.get('/api/auditoria', (req, res) => {
  db.all(`SELECT * FROM auditoria ORDER BY id DESC`, [], (err, rows) => res.json(rows));
});
app.get('/api/system_logs', (req, res) => {
  db.all(`SELECT * FROM system_logs ORDER BY id DESC`, [], (err, rows) => res.json(rows));
});


// --- ENDPOINTS INFRAESTRUCTURA ---
app.get('/api/parques', (req, res) => {
  db.all(`SELECT * FROM parques_nacionales ORDER BY nombre ASC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/parques', (req, res) => {
  const { nombre, estado, ubicacion, usuario_cedula } = req.body;
  db.run(`INSERT INTO parques_nacionales (nombre, estado, ubicacion) VALUES (?, ?, ?)`, [nombre, estado, ubicacion], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Infraestructura', 'Creación de Parque', `Parque: ${nombre}, Estado: ${estado}`);
    res.json({ id: this.lastID, message: 'Parque nacional creado' });
  });
});

app.delete('/api/parques/:id', (req, res) => {
  const { usuario_cedula } = req.body;
  db.run(`DELETE FROM parques_nacionales WHERE id = ?`, [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Infraestructura', 'Eliminación de Parque', `ID: ${req.params.id}`);
    res.json({ message: 'Parque eliminado' });
  });
});

app.get('/api/puestos', (req, res) => {
  const sql = `
    SELECT p.*, pn.nombre AS parque_nombre 
    FROM puestos_control p 
    LEFT JOIN parques_nacionales pn ON p.parque_id = pn.id 
    ORDER BY p.nombre ASC
  `;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/puestos', (req, res) => {
  const { nombre, estado, parque_id, ubicacion, usuario_cedula } = req.body;
  db.run(`INSERT INTO puestos_control (nombre, estado, parque_id, ubicacion) VALUES (?, ?, ?, ?)`, 
    [nombre, estado, parque_id || null, ubicacion], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Infraestructura', 'Creación de Puesto', `Puesto: ${nombre}, Estado: ${estado}`);
    res.json({ id: this.lastID, message: 'Puesto de control creado' });
  });
});

app.delete('/api/puestos/:id', (req, res) => {
  const { usuario_cedula } = req.body;
  db.run(`DELETE FROM puestos_control WHERE id = ?`, [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Infraestructura', 'Eliminación de Puesto', `ID: ${req.params.id}`);
    res.json({ message: 'Puesto eliminado' });
  });
});

// --- ENDPOINTS MANTENIMIENTO ---
app.get('/api/mantenimiento/stats-db', (req, res) => {
  const stats = {
    fileSize: 0,
    counts: {}
  };

  try {
    const fileStats = fs.statSync(dbPath);
    stats.fileSize = fileStats.size;
  } catch (e) {
    console.error('Error getting DB file size:', e);
  }

  const tables = ['servicios', 'novedades', 'auditoria', 'system_logs', 'funcionarios'];
  let processed = 0;

  tables.forEach(table => {
    db.get(`SELECT COUNT(*) as count FROM ${table}`, (err, row) => {
      stats.counts[table] = row ? row.count : 0;
      processed++;
      if (processed === tables.length) {
        res.json(stats);
      }
    });
  });
});

app.post('/api/mantenimiento/vaciar-logs', (req, res) => {
  const { tipo, usuario_cedula } = req.body;
  let table = '';
  if (tipo === 'auditoria') table = 'auditoria';
  else if (tipo === 'logs') table = 'system_logs';
  else return res.status(400).json({ error: 'Tipo de log no válido' });

  db.run(`DELETE FROM ${table}`, function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Mantenimiento', `Vaciado de tabla: ${table}`);
    res.json({ message: `Tabla ${table} vaciada correctamente` });
  });
});

app.post('/api/mantenimiento/optimizar', (req, res) => {
  const { usuario_cedula } = req.body;
  db.run(`VACUUM`, function(err) {
    if (err) return res.status(500).json({ error: err.message });
    registrarAuditoria(usuario_cedula, 'Mantenimiento', 'Optimización de Base de Datos (VACUUM)');
    res.json({ message: 'Base de datos optimizada correctamente' });
  });
});

app.get('/api/mantenimiento/respaldo', (req, res) => {
  if (!fs.existsSync(dbPath)) {
    console.error('El archivo de base de datos no existe en:', dbPath);
    return res.status(404).send('Archivo de base de datos no encontrado');
  }

  const tempPath = join(__dirname, 'temp_backup.db');
  
  try {
    fs.copyFileSync(dbPath, tempPath);
    res.download(tempPath, 'respaldo_bomberos.db', (err) => {
      if (err) console.error('Error al descargar:', err);
      try {
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
      } catch (e) { /* ignore */ }
    });
  } catch (copyErr) {
    console.error('Error al copiar BD para respaldo:', copyErr);
    res.status(500).send('Error al procesar el respaldo');
  }
});

app.post('/api/mantenimiento/respaldo-completo', async (req, res) => {
  const fecha = new Date();
  const timestamp = Date.now();
  const fechaStr = `${fecha.getFullYear()}-${(fecha.getMonth()+1).toString().padStart(2,'0')}-${fecha.getDate().toString().padStart(2,'0')}`;
  const backupDir = join(__dirname, `temp_backup_${timestamp}`);
  const zipName = `respaldo_completo_${fechaStr}.zip`;
  const zipPath = join(__dirname, zipName);
  let cleanup = false;

  try {
    fs.mkdirSync(backupDir, { recursive: true });
    fs.mkdirSync(join(backupDir, 'database'), { recursive: true });
    fs.mkdirSync(join(backupDir, 'uploads'), { recursive: true });

    if (fs.existsSync(dbPath)) {
      fs.copyFileSync(dbPath, join(backupDir, 'database', 'database.db'));
    }

    const uploadsPath = join(__dirname, 'uploads');
    if (fs.existsSync(uploadsPath)) {
      const copyRecursive = (src, dest) => {
        for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
          const s = join(src, entry.name);
          const d = join(dest, entry.name);
          if (entry.isDirectory()) { fs.mkdirSync(d, { recursive: true }); copyRecursive(s, d); }
          else { fs.copyFileSync(s, d); }
        }
      };
      copyRecursive(uploadsPath, join(backupDir, 'uploads'));
    }

    const { execFileSync } = await import('child_process');
    execFileSync('powershell', [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path '${backupDir}\\*' -DestinationPath '${zipPath}' -Force`
    ], { timeout: 60000, shell: false });

    if (!fs.existsSync(zipPath)) throw new Error('ZIP no fue creado');

    cleanup = true;
    const stats = fs.statSync(zipPath);
    res.json({
      success: true,
      message: 'Respaldo completo generado exitosamente',
      filename: zipName,
      size: stats.size,
      fecha: fechaStr,
      url: `http://localhost:${PORT}/api/mantenimiento/descargar-respaldo?file=${zipName}`
    });

    setTimeout(() => {
      try { if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath); } catch (e) { /* ignore */ }
      try { if (fs.existsSync(backupDir)) fs.rmSync(backupDir, { recursive: true, force: true }); } catch (e) { /* ignore */ }
    }, 10000);
  } catch (e) {
    console.error('Error generando respaldo completo:', e);
    if (!cleanup) {
      try { if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath); } catch (ex) { /* ignore */ }
      try { if (fs.existsSync(backupDir)) fs.rmSync(backupDir, { recursive: true, force: true }); } catch (ex) { /* ignore */ }
    }
    res.status(500).json({ success: false, error: 'Error al generar respaldo: ' + e.message });
  }
});

app.get('/api/mantenimiento/descargar-respaldo', (req, res) => {
  const file = req.query.file;
  if (!file) return res.status(400).send('Parámetro file requerido');
  const filePath = join(__dirname, file);
  if (!fs.existsSync(filePath)) return res.status(404).send('Archivo no encontrado');
  res.download(filePath, file, (err) => {
    if (err) console.error('Error al descargar respaldo:', err);
    try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch (e) { /* ignore */ }
  });
});





httpServer.listen(PORT, () => {
  console.log(`Servidor HTTP y Socket.io corriendo en puerto ${PORT}`);
});

// --- SOCKET.IO HANDLING ---
// --- ENDPOINTS SALA DE RADIO ---
app.get('/api/sala-radio', (req, res) => {
  const hoy = new Date().toISOString().split('T')[0];

  db.all(`SELECT * FROM servicios WHERE fecha = ? ORDER BY id DESC LIMIT 20`, [hoy], (err, servicios) => {
    if (err) return res.status(500).json({ error: err.message });
    const serviciosConDetalles = (servicios || []).map(s => ({
      ...s, detalles: s.detalles ? JSON.parse(s.detalles) : {}
    }));

    db.all(`SELECT * FROM unidades ORDER BY id ASC`, (err, unidades) => {
      if (err) return res.status(500).json({ error: err.message });

      db.get(`SELECT seccion_activa, estatus_mando FROM mando_control ORDER BY id DESC LIMIT 1`, (err, mando) => {
        if (err) return res.status(500).json({ error: err.message });

        db.get(`SELECT * FROM roles_diarios WHERE fecha_guardia = ?`, [hoy], (err, roles) => {
          if (err) return res.status(500).json({ error: err.message });
          if (roles && roles.cocina_json) {
            try { roles.cocina_json = JSON.parse(roles.cocina_json); } catch(e) { roles.cocina_json = []; }
          }

          db.all(`SELECT id, cedula, nombre, apellido, rango FROM funcionarios WHERE estatus = 'Activo' ORDER BY apellido ASC`, (err, funcionarios) => {
            if (err) return res.status(500).json({ error: err.message });

            const fechaGuardia = obtenerFechaGuardia();
            db.get(`SELECT jefe_servicios_cedula FROM roles_diarios WHERE fecha_guardia = ?`, [fechaGuardia], (err, role) => {
              res.json({
                servicios: serviciosConDetalles,
                unidades: unidades || [],
                mando: mando || { seccion_activa: 'NINGUNA', estatus_mando: 'Cerrado' },
                roles: roles || {},
                funcionarios: funcionarios || []
              });
            });
          });
        });
      });
    });
  });
});

app.post('/api/sala-radio/incidente', async (req, res) => {
  const { tipo, ubicacion, descripcion, unidad_placa, reportado_por, efectivos, latitud, longitud } = req.body;
  const usuario_cedula = req.body.usuario_cedula || 'Radio';

  if (!tipo || !ubicacion) return res.status(400).json({ error: 'Tipo y ubicación son obligatorios' });

  try {
    const fecha = new Date().toISOString().split('T')[0];
    const hora = `${new Date().getHours().toString().padStart(2,'0')}:${new Date().getMinutes().toString().padStart(2,'0')}`;
    const num_servicio = await generarNumServicio();
    const tipoServicioMap = {
      'Incendio': 'Incendio Forestal',
      'Prehospitalaria': 'Prehospitalaria',
      'Rescate': 'Rescate y Otros',
      'Servicios Varios': 'Servicios Varios'
    };
    const tipoServicio = tipoServicioMap[tipo] || tipo;

    db.get(`SELECT seccion_activa FROM mando_control WHERE estatus_mando = 'Abierto' ORDER BY id DESC LIMIT 1`, (err, mando) => {
      const seccion = mando ? mando.seccion_activa : null;
      const detallesJSON = JSON.stringify({
        reportado_por: reportado_por || 'Radio',
        hora_reporte: hora,
        origen: 'Sala de Radio',
        efectivos: efectivos || []
      });

      db.run(`INSERT INTO servicios (num_servicio, fecha, tipo_servicio, ubicacion, descripcion, detalles, seccion, unidad, latitud, longitud)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [num_servicio, fecha, tipoServicio, ubicacion, descripcion || '', detallesJSON, seccion, unidad_placa || null, latitud || null, longitud || null],
        function(err) {
          if (err) return res.status(500).json({ error: err.message });

          const correlativoPromesa = generarCorrelativoNovedad();
          correlativoPromesa.then(correlativo => {
            db.run(`INSERT INTO novedades (fecha, hora, correlativo, num_servicio, clasificacion, descripcion, estatus, usuario_cedula)
                    VALUES (?, ?, ?, ?, ?, 'Incidente registrado vía Sala de Radio.', 'Confirmado', ?)`,
              [fecha, hora, correlativo, num_servicio, tipo.toUpperCase(), usuario_cedula]);
          }).catch(() => {});

          registrarAuditoria(usuario_cedula, 'Sala Radio', `Incidente Registrado: ${tipo}`, `Nro: ${num_servicio} - ${ubicacion}`);

          io.emit('nueva_emergencia', { tipo: tipoServicio, ubicacion, num_servicio, fecha, unidad: unidad_placa });

          res.status(201).json({ message: 'Incidente registrado desde Sala de Radio', num_servicio, id: this.lastID });
        });
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

io.on('connection', (socket) => {
  console.log('Cliente conectado:', socket.id);
  socket.on('disconnect', () => console.log('Cliente desconectado'));
});
