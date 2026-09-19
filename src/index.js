//Crear Ventana e importacion de modulos
const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const fs =require('fs');
const url = require('url');
const path = require('path');
const sql = require('mssql');

const dbConfig = {
    user: 'sa',
    password: '1234',
    server: 'DESKTOP-U10C3AB',
    database: 'Taller',
    port: 53032,
    instanceName: 'SQLEXPRESS', 
    options: {
        encrypt: true, // Usa true si te conectas a Azure SQL
        trustServerCertificate: true 
    }
};

if (process.env.NODE_ENV !== 'production') {
    try {
        require('electron-reload')(__dirname, {
            electron: path.join(__dirname, '../node_modules', '.bin', 'electron')
        });
    } catch (err) {
        console.log('electron-reload no disponible');
    }
}

let loginWindow;
let mainWindow;

function createLoginWindow() {
    loginWindow = new BrowserWindow({
        width: 450, // <-- Ancho deseado para el login
        height: 600, // <-- Alto deseado para el login
        resizable: false,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    loginWindow.loadURL(url.format({
        pathname: path.join(__dirname, 'views/login.html'), 
        protocol: 'file',
        slashes: true
    }));
    Menu.setApplicationMenu(null);
    loginWindow.on('closed', () => {
        loginWindow = null;
    });
}

function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    mainWindow.loadURL(url.format({
        pathname: path.join(__dirname, 'views/index.html'), 
        protocol: 'file',
        slashes: true
    }));
    
    Menu.setApplicationMenu(null); 

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.on('ready', createLoginWindow);


ipcMain.on('login-attempt', async (event, credenciales) => {
    console.log("Intento de login recibido para:", credenciales.username);
    let pool;
    try {
        pool = await sql.connect(dbConfig);
        const query = `
            SELECT Username, Rol 
            FROM Permisos 
            WHERE Username = @username AND contraseña = @password
        `;
        const request = pool.request();
        request.input('username', sql.VarChar(20), credenciales.username); 
        request.input('password', sql.VarChar(20), credenciales.password);
        const result = await request.query(query);

        if (result.recordset.length > 0) {
            console.log("Login exitoso. Rol:", result.recordset[0].Rol);
            event.reply('login-result', {
                success: true,
                user: result.recordset[0] 
            });
        } else {
            console.log("Login fallido: credenciales incorrectas.");
            event.reply('login-result', {
                success: false,
                message: 'Usuario o contraseña incorrectos.'
            });
        }
    } catch (err) {
        console.error("Error en login:", err);
        event.reply('login-result', { success: false, message: 'Error de conexión.' });
    } finally {
        if (pool) await pool.close();
    }
});


ipcMain.on('login-successful-load-main-page', () => {
    createMainWindow();
    
    if (loginWindow) {
        loginWindow.close();
    }
});


ipcMain.on('load-page', (event, page, targetId) => { 
    const filePath = path.join(__dirname, 'views', `${page}.html`); 
    console.log('Intentando cargar el archivo en la ruta:', filePath);
    try {
        const data = fs.readFileSync(filePath, 'utf8');
        event.reply('page-loaded', data, targetId); 
    } catch (err) {
        console.error('Error al leer el archivo:', err);
        event.reply('page-loaded', '<h1>Error al cargar la página.</h1>', targetId);
    }
});

ipcMain.on('submit-attendance', async (event, data) => {
    console.log('Datos recibidos del frontend:', data);
    let pool; 
    try {
        const now = new Date(); 
        const utcHour = now.getUTCHours(); 
        const utcMinute = now.getUTCMinutes();
        let cstHour = utcHour - 6;
        if (cstHour < 0) { cstHour += 24; }
        const cstMinute = utcMinute; 
        let minutosDeRetardo = null;
        if (data.type === 'Entrada') {
            if (cstHour < 8) {
                return event.reply('attendance-reply', { success: false, message: 'Solo se puede registrar la ENTRADA después de las 8:00 AM.' });
            }
            const horaLimiteMinutos = 8 * 60;
            const horaActualMinutos = (cstHour * 60) + cstMinute;
            minutosDeRetardo = (horaActualMinutos > horaLimiteMinutos) ? (horaActualMinutos - horaLimiteMinutos) : 0;
        }
        if (data.type === 'Salida' && cstHour < 17) { 
            return event.reply('attendance-reply', { success: false, message: 'Solo se puede registrar la SALIDA a partir de las 5:00 PM (17:00).' });
        }
        pool = await sql.connect(dbConfig);
        const existQuery = `SELECT COUNT(*) AS count FROM RegistrarTecnico WHERE idTecnico = @id`;
        const existRequest = pool.request();
        existRequest.input('id', sql.VarChar(20), data.id); 
        const existResult = await existRequest.query(existQuery);
        if (existResult.recordset[0].count === 0) {
            return event.reply('attendance-reply', { success: false, message: `El ID de técnico '${data.id}' no existe.` });
        }
        const checkQuery = `SELECT COUNT(*) AS count FROM RegistrosAsistencias WHERE idTecnico = @id AND tipoRegistro = @type AND CAST(fechaHora AS DATE) = CAST(GETDATE() AS DATE)`; 
        const checkRequest = pool.request();
        checkRequest.input('id', sql.VarChar(20), data.id); 
        checkRequest.input('type', sql.VarChar, data.type);
        const checkResult = await checkRequest.query(checkQuery);
        if (checkResult.recordset[0].count > 0) {
            return event.reply('attendance-reply', { success: false, message: `Este ID ya tiene un registro de ${data.type} para el día de hoy.` });
        }
        const insertQuery = `INSERT INTO RegistrosAsistencias (idTecnico, tipoRegistro, fechaHora, metodoRegistro, minutosRetardo) VALUES (@id, @type, GETDATE(), 'Manual', @minutosRetardo)`;
        const insertRequest = pool.request(); 
        insertRequest.input('id', sql.VarChar(20), data.id); 
        insertRequest.input('type', sql.VarChar, data.type);
        insertRequest.input('minutosRetardo', sql.Int, minutosDeRetardo); 
        await insertRequest.query(insertQuery);
        event.reply('attendance-reply', { success: true, message: `Registro de ${data.type} guardado.` });
    } catch (err) {
        console.error('Error durante el proceso de registro:', err);
        event.reply('attendance-reply', { success: false, message: `Error al guardar: ${err.message}` });
    } finally {
        if (pool) { await pool.close(); }
    }
});

ipcMain.on('fetch-attendance-data', async (event, filterDate) => {
    console.log(`Recibida solicitud de datos para la fecha: ${filterDate}`);
    let pool; 
    try {
        pool = await sql.connect(dbConfig);
        const query = `
            SELECT 
                ra.idRegistro, ra.idTecnico, 
                CONCAT_WS(' ', rt.nombre, rt.apellidoPaterno, rt.apellidoMaterno) AS nombreTecnico,
                ra.tipoRegistro, 
                CONVERT(VARCHAR, ra.fechaHora, 120) AS Fecha_Hora_Formateada,
                ra.metodoRegistro, ra.idUsuarioRH, ra.minutosRetardo
            FROM RegistrosAsistencias AS ra
            INNER JOIN RegistrarTecnico AS rt ON ra.idTecnico = rt.idTecnico
            WHERE CAST(ra.fechaHora AS DATE) = @selectedDate
            ORDER BY idTecnico ASC
        `;
        const request = pool.request();
        request.input('selectedDate', sql.Date, filterDate);
        const result = await request.query(query);
        console.log(`Enviando ${result.recordset.length} registros al frontend.`);
        event.reply('attendance-data-loaded', { success: true, data: result.recordset });
    } catch (err) {
        console.error('Error al consultar la BD:', err);
        event.reply('attendance-data-loaded', { success: false, message: `Error al consultar: ${err.message}` });
    } finally {
         if (pool) { await pool.close(); }
    }
});
ipcMain.on('fetch-productivity-data', async (event) => {
    console.log(`Recibida solicitud de datos de productividad (asistencia de 20 días)...`);
    let pool;
    try {
        pool = await sql.connect(dbConfig);
        
        const query = `
            ;WITH AsistenciasTecnico AS (
                SELECT
                    idTecnico,
                    COUNT(DISTINCT CAST(fechaHora AS DATE)) AS DiasAsistidos
                FROM
                    RegistrosAsistencias
                WHERE
                    tipoRegistro = 'Entrada'
                    AND fechaHora >= CAST(GETDATE() - 20 AS DATE)
                GROUP BY
                    idTecnico
            ),
            DiasLaborales AS (
                SELECT
                    COUNT(DISTINCT CAST(fechaHora AS DATE)) AS TotalDiasLaborales
                FROM
                    RegistrosAsistencias
                WHERE
                    tipoRegistro = 'Entrada'
                    AND fechaHora >= CAST(GETDATE() - 20 AS DATE)
            )
            SELECT
                T.idTecnico,
                T.nombre + ' ' + T.apellidoPaterno AS NombreCompleto,
                T.puesto,
                ISNULL(AT.DiasAsistidos, 0) AS DiasAsistidos,
                DL.TotalDiasLaborales,
                CASE
                    WHEN DL.TotalDiasLaborales = 0 THEN 0.00
                    ELSE CAST( (ISNULL(AT.DiasAsistidos, 0) * 100.0 / DL.TotalDiasLaborales) AS DECIMAL(5, 2) )
                END AS PorcentajeAsistencia
            FROM
                RegistrarTecnico AS T
            CROSS JOIN
                DiasLaborales AS DL
            LEFT JOIN
                AsistenciasTecnico AS AT ON T.idTecnico = AT.idTecnico
            ORDER BY
                idTecnico;
        `;

        const request = pool.request();
        const result = await request.query(query);

        console.log(`Enviando ${result.recordset.length} registros de productividad al frontend.`);
        event.reply('productivity-data-loaded', { success: true, data: result.recordset });

    } catch (err) {
        console.error('Error al consultar productividad:', err);
        event.reply('productivity-data-loaded', { success: false, message: `Error al consultar: ${err.message}` });
    } finally {
         if (pool) { await pool.close(); }
    }
});
ipcMain.on('fetch-ot-data', async (event) => {
    console.log(`Recibida solicitud de datos de ÓRDENES DE TRABAJO...`);
    let pool;
    try {
        pool = await sql.connect(dbConfig);
        const query = `
            SELECT 
                OT.idOT,
                ISNULL(OT.tecnicoAsignadoId, 'N/A') AS idTecnico,
                ISNULL(T.nombre + ' ' + T.apellidoPaterno, 'Sin Asignar') AS NombreTecnico,
                OT.estatus,
                ISNULL(OT.promesaEntrega, 'Sin Fecha') AS fechaEntrega
            FROM OrdenesTrabajo AS OT
            LEFT JOIN RegistrarTecnico AS T ON OT.tecnicoAsignadoId = T.idTecnico
            ORDER BY OT.created_at DESC
        `;
        const result = await pool.request().query(query);
        event.reply('ot-data-loaded', { success: true, data: result.recordset });

    } catch (err) {
        console.error('Error OT:', err);
        event.reply('ot-data-loaded', { success: false, message: err.message });
    } finally {
         if (pool) await pool.close();
    }
});
ipcMain.on('fetch-training-summary-data', async (event) => {
    console.log(`Recibida solicitud de datos de resumen de capacitaciones...`);
    let pool;
    try {
        pool = await sql.connect(dbConfig);
        
        const query = `
            SELECT
                T.idTecnico,
                T.nombre + ' ' + T.apellidoPaterno + ' ' + T.apellidoMaterno AS NombreCompleto,
                T.puesto,
                
                -- 1. SOLO CONTAMOS SI EL ESTATUS ES 'Terminado'
                SUM(CASE WHEN C.estatus = 'Terminado' THEN 1 ELSE 0 END) AS TotalCapacitaciones,
                
                -- 2. SOLO MOSTRAMOS EL NOMBRE SI EL ESTATUS ES 'Terminado'
                ISNULL(STRING_AGG(
                    CASE WHEN C.estatus = 'Terminado' THEN C.nombreCurso ELSE NULL END, 
                    ', '
                ), 'Ninguna') AS CursosRealizados

            FROM
                RegistrarTecnico AS T
            LEFT JOIN
                Capacitaciones AS C ON T.idTecnico = C.idTecnico
            GROUP BY
                T.idTecnico, 
                T.nombre, 
                T.apellidoPaterno, 
                T.apellidoMaterno, 
                T.puesto
            ORDER BY
                T.idTecnico;
        `;

        const request = pool.request();
        const result = await request.query(query);

        console.log(`Enviando ${result.recordset.length} registros de resumen de capacitación.`);
        event.reply('training-summary-data-loaded', { success: true, data: result.recordset });

    } catch (err) {
        console.error('Error al consultar resumen de capacitación:', err);
        event.reply('training-summary-data-loaded', { success: false, message: `Error al consultar: ${err.message}` });
    } finally {
         if (pool) { await pool.close(); }
    }
});
ipcMain.on('submit-training', async (event, data) => {
    console.log('Datos de capacitación recibidos:', data);
    let pool;
    try {
        pool = await sql.connect(dbConfig);

        const existQuery = `SELECT COUNT(*) AS count FROM RegistrarTecnico WHERE idTecnico = @id`;
        const existRequest = pool.request();
        existRequest.input('id', sql.VarChar(20), data.idTecnico);
        const existResult = await existRequest.query(existQuery);
        
        if (existResult.recordset[0].count === 0) {
            return event.reply('training-reply', { success: false, message: `El ID '${data.idTecnico}' no existe.` });
        }

        let rutaFinalGuardada = 'Sin Certificado';

        if (data.rutaArchivo) {
            const fileName = path.basename(data.rutaArchivo); 
            const uniqueName = `${data.idTecnico}_${Date.now()}_${fileName}`; 
            
            const uploadDir = path.join(__dirname, 'uploads');
            if (!fs.existsSync(uploadDir)) {
                fs.mkdirSync(uploadDir);
            }

            const destinoPath = path.join(uploadDir, uniqueName);
            
            fs.copyFileSync(data.rutaArchivo, destinoPath);
            
            rutaFinalGuardada = destinoPath;
        }

        const insertQuery = `
            INSERT INTO Capacitaciones (idTecnico, nombreCurso, fechaRealizacion, estatus, rutaCertificado)
            VALUES (@idTecnico, @nombreCurso, @fechaRealizacion, @estatus, @rutaCertificado)
        `;
        const insertRequest = pool.request();
        insertRequest.input('idTecnico', sql.VarChar(20), data.idTecnico);
        insertRequest.input('nombreCurso', sql.VarChar(50), data.nombreCurso);
        insertRequest.input('fechaRealizacion', sql.Date, data.fechaRealizacion);
        insertRequest.input('estatus', sql.VarChar(20), data.estatus);
        insertRequest.input('rutaCertificado', sql.VarChar(500), rutaFinalGuardada); // <--- Nueva columna
        
        await insertRequest.query(insertQuery);
        
        event.reply('training-reply', { success: true, message: 'Capacitación y documento guardados.' });

    } catch (err) {
        console.error('Error al registrar:', err);
        event.reply('training-reply', { success: false, message: `Error: ${err.message}` });
    } finally {
         if (pool) await pool.close();
    }
});

ipcMain.on('fetch-dashboard-data', async (event) => {
    console.log('Recibida solicitud de datos para el Dashboard (KPI Capacitación)...');
    let pool;
    try {
        pool = await sql.connect(dbConfig);
        
        const asistenciaQuery = `
            SELECT COUNT(DISTINCT idTecnico) AS tecnicosPresentes 
            FROM RegistrosAsistencias 
            WHERE tipoRegistro = 'Entrada' 
              AND CAST(fechaHora AS DATE) = CAST(GETDATE() AS DATE)
        `;
        const resultAsistencia = await pool.request().query(asistenciaQuery);
        const tecnicosPresentes = resultAsistencia.recordset[0].tecnicosPresentes;

        const totalTecnicosQuery = `SELECT COUNT(*) AS total FROM RegistrarTecnico`;
        const resultTotalTecnicos = await pool.request().query(totalTecnicosQuery);
        const totalTecnicos = resultTotalTecnicos.recordset[0].total;

        const kpiQuery = `
            -- 1. Contamos los técnicos (Nuestra meta es 1 curso por cada uno)
            DECLARE @TotalTecnicos INT = (SELECT COUNT(*) FROM RegistrarTecnico);
            
            -- La Meta es simplemente el número de técnicos (1 curso * N técnicos)
            DECLARE @MetaCursosMes INT = @TotalTecnicos; 

            -- 2. Contamos cuántos cursos se han TERMINADO en el MES ACTUAL
            DECLARE @CursosRealesMes INT = (
                SELECT COUNT(*)
                FROM Capacitaciones
                WHERE estatus = 'Terminado'
                -- Filtro Mágico: Solo mes y año actual
                AND MONTH(fechaRealizacion) = MONTH(GETDATE())
                AND YEAR(fechaRealizacion) = YEAR(GETDATE())
            );

            SELECT 
                @MetaCursosMes AS MetaTotal, -- Antes era MetaHorasTotal
                @CursosRealesMes AS RealTotal -- Antes era HorasReales
        `;
        const resultKPI = await pool.request().query(kpiQuery);
        const kpiData = resultKPI.recordset[0];

        let porcentajeKPI = 0;
        if (kpiData.MetaTotal > 0) {
            porcentajeKPI = Math.round((kpiData.RealTotal / kpiData.MetaTotal) * 100);
        }

        event.reply('dashboard-data-loaded', { 
            success: true, 
            data: { 
                presentes: tecnicosPresentes, 
                total: totalTecnicos,
                kpi: {
                    porcentaje: porcentajeKPI,
                    horasReales: kpiData.RealTotal,
                    horasMeta: kpiData.MetaTotal
                }
            } 
        });

    } catch (err) {
        console.error('Error dashboard:', err);
        event.reply('dashboard-data-loaded', { success: false, message: err.message });
    } finally {
         if (pool) await pool.close();
    }
});

ipcMain.on('generate-pdf-productivity', async (event) => {
    console.log('Recibida solicitud para generar PDF...');

    const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
        title: 'Guardar PDF de Productividad',
        defaultPath: `Reporte_Productividad_${new Date().toISOString().split('T')[0]}.pdf`,
        filters: [
            { name: 'Documentos PDF', extensions: ['pdf'] }
        ]
    });

    if (canceled || !filePath) {
        console.log('Generación de PDF cancelada por el usuario.');
        return event.reply('pdf-generation-complete', { success: false, message: 'Cancelado.' });
    }

    try {
        const pdfOptions = {
            marginsType: 0, // 0=default, 1=none, 2=min
            pageSize: 'A4',
            printBackground: false,
            printSelectionOnly: false,
            landscape: false
        };

        const pdfData = await mainWindow.webContents.printToPDF(pdfOptions);

        fs.writeFileSync(filePath, pdfData);
        
        console.log('PDF guardado exitosamente en:', filePath);
        event.reply('pdf-generation-complete', { success: true, message: '¡PDF guardado!' });

    } catch (err) {
        console.error('Error al generar el PDF:', err);
        event.reply('pdf-generation-complete', { success: false, message: 'Error al guardar.' });
    }
});
ipcMain.on('app-exit-to-login', () => {
    console.log('Recibida señal de salida. Abriendo login y cerrando app principal...');
    
    createLoginWindow(); 
    
    if (mainWindow) {
        mainWindow.close();
    }
});

