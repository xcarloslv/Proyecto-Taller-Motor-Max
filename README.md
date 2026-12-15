# 🔧 Taller MotorMax — Sistema de Gestión Operativa, Asistencia y Productividad

![Electron](https://img.shields.io/badge/Electron-191970?style=for-the-badge&logo=Electron&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![SQL Server](https://img.shields.io/badge/Microsoft%20SQL%20Server-CC2927?style=for-the-badge&logo=microsoft%20sql%20server&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript%20(ES6+)-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)

> **Aplicación de escritorio multiplataforma desarrollada con Electron, Node.js y Microsoft SQL Server para digitalizar y automatizar el control de asistencia, cálculo de retardos, capacitación técnica y métricas de productividad de Órdenes de Trabajo en talleres automotrices.**

---

## 📋 Descripción del Proyecto

**Taller MotorMax** es una solución integral de escritorio diseñada para optimizar la administración del personal técnico y el seguimiento operativo en talleres mecánicos. Construida bajo una arquitectura de procesos separados de **Electron (`Main Process` y `Renderer Process`)**, la aplicación se comunica de forma asíncrona mediante eventos IPC (`ipcMain` / `ipcRenderer`) con una base de datos relacional en **SQL Server**.

El sistema funciona como una **Single Page Application (SPA)** de escritorio que adapta dinámicamente su interfaz y permisos según el rol del usuario autenticado (`Admin` / RH o `Tecnico`), aplicando reglas estrictas de horario en tiempo real, respaldo documental de certificados y exportación nativa de reportes analíticos en formato PDF.

---

## ✨ Módulos, Funcionalidades y Reglas de Negocio

### 1. 🔐 Autenticación y Control de Acceso Basado en Roles (RBAC)
* **Gestión de Ventanas Independientes:** Inicia en una ventana dedicada (`450x600`) sin barra de menú nativa y, tras validar credenciales contra la tabla `Permisos` en SQL Server, transiciona al entorno principal (`1200x800`).
* **Permisos Dinámicos en Frontend (`applyPermissions`):**
  * **Rol `Tecnico`:** Interfaz bloqueada en modo terminal de checado; oculta el Dashboard, reportes y consultas históricas, permitiendo únicamente el registro de entrada/salida.
  * **Rol `Admin` (Recursos Humanos):** Acceso completo al panel ejecutivo, auditoría de asistencias, gestión de capacitaciones y generación de reportes.

### 2. ⏱️ Terminal de Asistencia Inteligente y Cálculo de Retardos
* **Validación en Tiempo Real:** Reloj sincronizado segundo a segundo y validación estricta de ID de técnico (exactamente 5 caracteres alfanuméricos en mayúsculas).
* **Motor de Reglas de Horario (UTC-6 / CST):**
  * **Entradas:** Bloqueadas antes de las **08:00 AM**. Si el registro ocurre después de las 08:00 AM, calcula automáticamente los **minutos exactos de retardo** (`minutosRetardo`).
  * **Salidas:** Bloqueadas antes de las **05:00 PM (17:00 hrs)**.
  * **Integridad de Datos:** Verifica la existencia del técnico en `RegistrarTecnico` y previene registros duplicados de entrada o salida en el mismo día (`CAST(fechaHora AS DATE) = CAST(GETDATE() AS DATE)`).

### 3. 📊 Dashboard Ejecutivo con KPIs Dinámicos
* **Monitoreo de Plantilla Activa:** Muestra en tiempo real el conteo de técnicos que registraron entrada en el día frente al total de la plantilla activa.
* **Gráfico Circular de Capacitación (`conic-gradient`):** Calcula dinámicamente el cumplimiento de la **Meta Mensual de Capacitación** (1 curso terminado por técnico al mes) filtrando por mes y año en curso, con indicador visual tipo semáforo:
  * 🔴 `< 40%` (Bajo) | 🟠 `40% - 79%` (En progreso) | 🟢 `>= 80%` (Meta cumplida)

### 4. 🎓 Gestión de Capacitaciones y Respaldo Documental
* **Registro de Cursos Técnicos:** Permite asignar cursos (*Mecánica General, Electricidad y Electrónica Básica, Mantenimiento Preventivo, Interpretación de Manuales*) y registrar su estatus (`Terminado`, `A medias`, `No termino`).
* **Gestión de Archivos Locales (`fs`):** Copia automáticamente los certificados subidos (`.pdf`, `.jpg`, `.png`) hacia un directorio local gestionado (`src/uploads/`) con nomenclatura única (`{idTecnico}_{timestamp}_{nombreArchivo}`) y almacena la ruta en SQL Server.
* **Consulta Consolidada:** Utiliza `STRING_AGG` y agregación condicional en SQL para listar en una sola vista el total de cursos aprobados y los títulos obtenidos por cada técnico.

### 5. 📈 Reportes Analíticos y Exportación Nativa a PDF
* **Reporte de Asistencia (Últimos 20 días):** Consulta SQL optimizada mediante *Common Table Expressions (CTEs)* que cruza los días asistidos por técnico contra los días laborables totales del taller para calcular el porcentaje exacto de asistencia.
* **Reporte de Productividad (Órdenes de Trabajo):** Seguimiento de órdenes (`OrdenesTrabajo`) vinculadas al técnico asignado, fechas promesa de entrega y resaltado visual por estatus (`Terminado`, `En Proceso`).
* **Exportación a PDF (`printToPDF`):** Genera documentos **PDF tamaño A4** mediante diálogo nativo de guardado (`dialog.showSaveDialog`), aplicando reglas CSS `@media print` para ocultar barras de navegación y formatear las tablas limpiamente para impresión.

---

## 🛠️ Stack Tecnológico

| Capa | Tecnologías y Herramientas |
| :--- | :--- |
| **Desktop & Core** | Electron (`BrowserWindow`, `ipcMain`, `ipcRenderer`, `dialog`, `webContents.printToPDF`) |
| **Backend / Runtime** | Node.js (`fs`, `path`, `url`) |
| **Base de Datos** | Microsoft SQL Server (`mssql` con consultas parametrizadas, CTEs y `STRING_AGG`) |
| **Frontend** | HTML5, CSS3 (CSS Grid, Flexbox, `conic-gradient`, `@media print`), JavaScript Vanilla (ES6+) |

---

## 📂 Arquitectura Completa del Proyecto

```text
Proyecto-Taller-Motor-Max/
├── src/
│   ├── views/                          # Capa de Interfaz de Usuario (Renderer Process)
│   │   ├── img/                        # Recursos gráficos e iconografía de módulos
│   │   │   ├── attendance.png          # Icono del módulo de asistencia
│   │   │   ├── book.png                # Icono del módulo de capacitaciones
│   │   │   ├── orders.png              # Icono de órdenes de trabajo
│   │   │   └── productivity.png        # Icono de métricas de productividad
│   │   ├── app.js                      # Controlador SPA, permisos RBAC, validación de formularios e IPC
│   │   ├── attendance.html             # Sub-menú de navegación de Asistencia y Capacitación
│   │   ├── dashboard.html              # Panel principal con tarjetas de asistencia diaria y KPI circular
│   │   ├── dashboard2.html             # Vista auxiliar de panel
│   │   ├── index.html                  # Contenedor maestro (Sidebar, Userbar y contenedores dinámicos)
│   │   ├── login.html                  # Interfaz de autenticación de usuarios
│   │   ├── productivity.html           # Sub-menú de navegación de Reportes
│   │   ├── productivity2.html          # Vista de reporte de Órdenes de Trabajo (OT)
│   │   ├── productivity_content.html   # Vista de reporte porcentual de asistencia (20 días)
│   │   ├── reports.html                # Vista auxiliar de reportes
│   │   ├── show_attendance.html        # Auditoría de registros de asistencia con filtro por fecha
│   │   ├── show_training.html          # Resumen histórico de cursos aprobados por técnico
│   │   ├── style.css                   # Hoja de estilos global, diseño responsivo y reglas @media print
│   │   ├── take_attendance.html        # Terminal de checado de entrada y salida en tiempo real
│   │   ├── take_training.html          # Formulario de registro de capacitaciones y carga de certificados
│   │   └── technical_management.html   # Vista auxiliar de gestión técnica
│   ├── uploads/                        # Directorio autogenerado para respaldo de certificados (PDF/IMG)
│   ├── index.js                        # Main Process: ciclo de ventanas, canales IPC y consultas SQL Server
│   └── login.js                        # Controlador de eventos de inicio de sesión y almacenamiento de sesión
├── .gitignore                          # Exclusión de node_modules y archivos temporales
├── package-lock.json                   # Árbol de dependencias bloqueado
└── package.json                        # Manifiesto del proyecto, dependencias y scripts de Electron
```

---

## 🗄️ Modelo de Datos (SQL Server)

El backend interactúa mediante consultas parametrizadas con las siguientes entidades principales en la base de datos `Taller`:

* **`Permisos`:** Control de usuarios, contraseñas y asignación de roles (`Admin`, `Tecnico`).
* **`RegistrarTecnico`:** Catálogo maestro de técnicos (`idTecnico`, nombre completo y `puesto`).
* **`RegistrosAsistencias`:** Bitácora de entradas/salidas, método de registro, marcas de tiempo y `minutosRetardo`.
* **`Capacitaciones`:** Historial de cursos por técnico, fecha de realización, `estatus` y `rutaCertificado`.
* **`OrdenesTrabajo`:** Registro de órdenes de servicio (`idOT`), `tecnicoAsignadoId`, `estatus` y `promesaEntrega`.

---

## 🚀 Instalación y Ejecución Local

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/tu-usuario/Proyecto-Taller-Motor-Max.git
   cd Proyecto-Taller-Motor-Max
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar la conexión a SQL Server:**
   * Asegúrate de tener activa tu instancia de SQL Server (ej. `SQLEXPRESS`) con la base de datos `Taller`.
   * Edita el objeto `dbConfig` dentro de `src/index.js` con tus credenciales locales:
     ```javascript
     const dbConfig = {
         user: 'tu_usuario',
         password: 'tu_password',
         server: 'TU_SERVIDOR',
         database: 'Taller',
         port: 53032,
         instanceName: 'SQLEXPRESS',
         options: { encrypt: true, trustServerCertificate: true }
     };
     ```

4. **Iniciar la aplicación:**
   ```bash
   npm start
   ```

---

## 💡 Competencias Técnicas Demostradas

* **Arquitectura Electron & IPC:** Comunicación desacoplada y segura entre la interfaz web y el sistema operativo mediante canales de eventos (`ipcMain` / `ipcRenderer`).
* **Ingeniería SQL Avanzada:** Uso de *Common Table Expressions (`WITH`)*, `STRING_AGG`, `CONCAT_WS` y consultas parametrizadas (`sql.VarChar`, `sql.Date`, `sql.Int`) para prevenir inyección SQL.
* **Lógica de Negocio y Control de Acceso:** Implementación de reglas horarias con cálculo de retardos y restricción dinámica de vistas por rol de usuario.
* **Manejo del Sistema de Archivos y PDF:** Automatización de copias de seguridad de documentos locales con `fs` y generación nativa de reportes imprimibles.

---
Desarrollado con 💼 por **[Tu Nombre]** — [Enlace a tu LinkedIn] | [Enlace a tu Portafolio]