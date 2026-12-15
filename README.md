# 🔧 Taller Motor Max — Sistema Integral de Gestión Operativa

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)

> **Plataforma web diseñada para optimizar la administración del capital humano, el control de asistencia y el seguimiento de productividad en talleres automotrices.**

---

## 📋 Descripción del Proyecto

**Taller Motor Max** es una solución de software desarrollada para digitalizar y centralizar los procesos operativos internos de un taller mecánico. El sistema permite a los supervisores y administradores gestionar el rendimiento de los técnicos en tiempo real, llevar un registro preciso de asistencias y administrar programas de capacitación interna para elevar la calidad del servicio.

Este proyecto demuestra la capacidad de construir aplicaciones web orientadas a métricas operativas (KPIs), con una interfaz intuitiva y una arquitectura modular fácil de escalar.

---

## ✨ Características Principales

* 🔐 **Autenticación y Control de Acceso:** Sistema de inicio de sesión seguro (`login.js`) para proteger la información operativa y restringir el acceso según el rol del usuario.
* 📊 **Dashboard Ejecutivo:** Panel centralizado con visualización rápida de indicadores clave de rendimiento, estado del personal y resumen de órdenes.
* ⏱️ **Control de Asistencia:** Módulos dedicados para el pase de lista diario (`take_attendance`) y consulta de historiales de puntualidad y asistencia (`show_attendance`).
* 📈 **Gestión de Productividad:** Seguimiento detallado del desempeño técnico y eficiencia operativa mediante vistas analíticas (`productivity`).
* 🎓 **Control de Capacitaciones:** Registro y monitoreo de entrenamientos técnicos (`take_training` / `show_training`) para asegurar la actualización continua del personal.

---

## 🛠️ Stack Tecnológico

* **Backend / Entorno de Ejecución:** Node.js (`src/index.js`)
* **Frontend:** HTML5, CSS3 personalizado (`style.css`), JavaScript Vanilla (ES6+)
* **Gestión de Dependencias:** NPM (`package.json`)

---

## 📂 Estructura del Proyecto

```text
Proyecto-Taller-Motor-Max/
├── src/
│   ├── views/                  # Vistas HTML, hojas de estilo y lógica del cliente
│   │   ├── img/                # Recursos gráficos e iconografía
│   │   ├── app.js              # Lógica principal del frontend y manipulación del DOM
│   │   ├── dashboard.html      # Panel principal de métricas
│   │   ├── attendance.html     # Módulo de gestión de asistencias
│   │   ├── productivity.html   # Módulo de análisis de productividad
│   │   └── style.css           # Estilos globales y diseño responsivo
│   ├── index.js                # Punto de entrada y configuración del servidor
│   └── login.js                # Lógica de autenticación de usuarios
├── package.json                # Dependencias y scripts del proyecto
└── .gitignore                  # Archivos excluidos del control de versiones
```

---

## 🚀 Instalación y Despliegue Local

Sigue estos pasos para ejecutar el proyecto en tu entorno local:

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/tu-usuario/Proyecto-Taller-Motor-Max.git
   cd Proyecto-Taller-Motor-Max
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Iniciar la aplicación:**
   ```bash
   node src/index.js
   ```
   *(O utiliza `npm start` si está configurado en tu `package.json`)*.

4. **Acceder al sistema:**
   Abre tu navegador web y dirígete a `http://localhost:3000` (o el puerto configurado en `index.js`).

---

## 💡 Habilidades Demostradas en este Proyecto

* Desarrollo de arquitectura cliente-servidor con **Node.js**.
* Diseño de interfaces orientadas a la experiencia de usuario (UX) para entornos administrativos.
* Implementación de lógica de negocio para el seguimiento de **KPIs de productividad y recursos humanos**.
* Organización de código modular y mantenimiento de flujos de trabajo limpios.

---
Desarrollado con 💼 por **[Tu Nombre]** — [Enlace a tu LinkedIn] | [Enlace a tu Portafolio]