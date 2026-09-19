const { ipcRenderer } = require('electron');

let clockInterval = null;

function actualizarReloj() {
    const elementosReloj = document.querySelectorAll('.reloj');
    if (elementosReloj.length === 0) {
        if (clockInterval) { clearInterval(clockInterval); clockInterval = null; }
        return; 
    }
    const ahora = new Date();
    const horas = String(ahora.getHours()).padStart(2, '0');
    const minutos = String(ahora.getMinutes()).padStart(2, '0');
    const segundos = String(ahora.getSeconds()).padStart(2, '0');
    const horaFormateada = `${horas}:${minutos}:${segundos}`;
    elementosReloj.forEach(elemento => {
        elemento.textContent = horaFormateada;
    });
}

let idInputIn, submitButtonIn, idInputOut, submitButtonOut;
let alertaEntradaSpan, alertaSalidaSpan;
let lastSubmittedInputId = null;

const checkInput = (event, button, alertSpan) => { 
    const input = event.target;
    const originalValue = input.value;
    const cleanedValue = originalValue.toUpperCase().replace(/[^A-Z0-9]/g, ''); 
    
    if (originalValue !== cleanedValue) {
        input.value = cleanedValue;
    }
    
    if (alertSpan) {
        alertSpan.textContent = '';
        alertSpan.className = 'alerta-mensaje'; 
    }

    if (input.value.length === 5) {
        button.disabled = false;
    } else {
        button.disabled = true;
    }
};

function applyPermissions() {
    const userRole = localStorage.getItem('userRole'); 
    const userName = localStorage.getItem('userName') || 'Usuario';

    const userBar = document.querySelector('.userbar h3');
    if (userBar) {
        userBar.textContent = `${userName} (Rol: ${userRole})`;
    }

    if (userRole === 'Tecnico') {
        console.log("Aplicando permisos de 'Tecnico' (Usuario)");
        
        const dashboardLink = document.querySelector('.nav_link[data-page="dashboard"]');
        const techMgmtLink = document.querySelector('.nav_link[data-page="technical_management"]');
        const reportsLink = document.querySelector('.nav_link[data-page="reports"]');
        const productivityLink = document.querySelector('.nav_link[data-page="productivity"]');


        if (dashboardLink) dashboardLink.style.display = 'none';
        if (techMgmtLink) techMgmtLink.style.display = 'none';
        if (reportsLink) reportsLink.style.display = 'none';
        if (productivityLink) productivityLink.style.display = 'none';

        console.log("Rol Tecnico: Cargando 'attendance' (sub-menú) y 'take_attendance' (registro)...");
        ipcRenderer.send('load-page', 'attendance', 'main_content'); 
        ipcRenderer.send('load-page', 'take_attendance', 'main_content_attendace'); 
        

    } else if (userRole === 'Admin') {
        // El rol 'Admin' (de 'RH') ve todo
        console.log("Aplicando permisos de 'Admin' (RH). (Todo visible)");
        // (No necesita cargar nada automáticamente, el Admin puede elegir)
    } else {
        console.log("Sin rol, ocultando todo.");
        const navLinks = document.querySelector('.nav_links');
        if (navLinks) navLinks.style.display = 'none';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    
    applyPermissions(); 
    
    const mainContentArea = document.getElementById('main_content');
    const attendanceContentArea = document.getElementById('main_content_attendace');

    document.addEventListener('click', (event) => {
         if (clockInterval) {
            clearInterval(clockInterval);
            clockInterval = null;
        }

        const sidebarLink = event.target.closest('.nav_link');
        if (sidebarLink) {
            event.preventDefault(); 
            const page = sidebarLink.getAttribute('data-page');
            
 
            if (page === 'exit') {
                console.log('Botón Salir presionado. Limpiando sesión...');
                localStorage.removeItem('userRole');
                localStorage.removeItem('userName');
                
                ipcRenderer.send('app-exit-to-login');
                return; 
            }
            const userRole = localStorage.getItem('userRole');

            if (page === 'attendance') {
                if (userRole === 'Tecnico') {
                    // ROL TÉCNICO
                    console.log("Rol Tecnico: Clic en Asistencia...");
                    ipcRenderer.send('load-page', 'attendance', 'main_content');
                    ipcRenderer.send('load-page', 'take_attendance', 'main_content_attendace');
                } else {
                    // ROL ADMIN
                    console.log("Rol Admin: Clic en Asistencia...");
                    ipcRenderer.send('load-page', page, 'main_content');
                    if (attendanceContentArea) attendanceContentArea.innerHTML = ''; 
                }

            } else if (page) {

                if (attendanceContentArea) {
                    attendanceContentArea.innerHTML = ''; 
                }

                ipcRenderer.send('load-page', page, 'main_content');
            }
            return; 
        }

        const subMenuLink = event.target.closest('.nav_link_attendance'); 
        if (subMenuLink) {
            event.preventDefault();
            const page = subMenuLink.getAttribute('data-page');
            if (page) {
                ipcRenderer.send('load-page', page, 'main_content_attendace');
            }
            return; 
        }
    });

    document.addEventListener('submit', (event) => {
    event.preventDefault();
    const formId = event.target.id;

    if(alertaEntradaSpan) alertaEntradaSpan.textContent = '';
    if(alertaSalidaSpan) alertaSalidaSpan.textContent = '';

    if (formId === 'form-entrada' || formId === 'form-salida') {
        
        let idTecnicoInput;
        let currentSubmitButton; 
        let currentAlertSpan; 
        let data = {};
        
        if (formId === 'form-entrada') {
            idTecnicoInput = idInputIn; 
            currentSubmitButton = submitButtonIn; 
            currentAlertSpan = alertaEntradaSpan; 
            data.type = 'Entrada';
            lastSubmittedInputId = 'id_in';
        } else { // form-salida
            idTecnicoInput = idInputOut; 
            currentSubmitButton = submitButtonOut; 
            currentAlertSpan = alertaSalidaSpan; 
            data.type = 'Salida';
            lastSubmittedInputId = 'id_out';
        }

        let idValue = idTecnicoInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        idTecnicoInput.value = idValue;
        const idPattern = /^[A-Z0-9]{5}$/; 

        if (!idPattern.test(idValue)) {
            if (currentAlertSpan) {
                currentAlertSpan.textContent = 'El ID debe contener exactamente 5 letras MAYÚSCULAS o números.';
                currentAlertSpan.className = 'alerta-mensaje alerta-error';
            }
            idTecnicoInput.focus(); 
            return; // Detiene solo esta rama
        }

        data.id = idValue;
        
        console.log('Enviando datos de asistencia al backend:', data);
        ipcRenderer.send('submit-attendance', data);
        
        idTecnicoInput.value = '';
        
        const fakeEvent = { target: idTecnicoInput };
        checkInput(fakeEvent, currentSubmitButton, currentAlertSpan); 

    
    } else if (formId === 'form-capacitacion') {
        
        console.log('Formulario de capacitación detectado.');
        
        const idTecnicoInput = document.getElementById('training_id_tecnico');
        const cursoSelect = document.getElementById('curso-select');
        const fechaInput = document.getElementById('fecha-capacitacion');
        const fileInput = document.getElementById('file-certificado'); 
        
        const alertSpan = document.getElementById('alerta-capacitacion');
        const submitButton = document.getElementById('submit-capacitacion');
        
        const estatusRadio = document.querySelector('input[name="estatus_curso"]:checked');
        const estatusValor = estatusRadio ? estatusRadio.value : 'Terminado'; 

        if(alertSpan) alertSpan.textContent = '';

        const idTecnico = idTecnicoInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        const nombreCurso = cursoSelect.value;
        const fechaRealizacion = fechaInput.value;

        let rutaArchivo = null;
        if (fileInput.files.length > 0) {
            rutaArchivo = fileInput.files[0].path; 
        }

        if (idTecnico.length !== 5) {
            alertSpan.textContent = 'El ID de Técnico debe tener 5 caracteres.';
            alertSpan.className = 'alerta-mensaje alerta-error';
            return; 
        }
        if (nombreCurso === "") {
            alertSpan.textContent = 'Debe seleccionar un curso.';
            alertSpan.className = 'alerta-mensaje alerta-error';
            return;
        }
        if (fechaRealizacion === "") {
            alertSpan.textContent = 'Debe seleccionar una fecha.';
            alertSpan.className = 'alerta-mensaje alerta-error';
            return; 
        }
        
        if (estatusValor === 'Terminado' && !rutaArchivo) {
 
        }

        const data = {
            idTecnico,
            nombreCurso,
            fechaRealizacion,
            estatus: estatusValor,
            rutaArchivo: rutaArchivo 
        };

        console.log('Enviando capacitación con archivo:', data);
        ipcRenderer.send('submit-training', data);
        
        idTecnicoInput.value = '';
        cursoSelect.value = '';
        fechaInput.value = '';
        fileInput.value = ''; 
        document.getElementById('status-terminado').checked = true;
        submitButton.disabled = true;
    }
});
    ipcRenderer.on('page-loaded', (event, html, targetId) => {
        const contentArea = document.getElementById(targetId);
        if (contentArea) {
            contentArea.innerHTML = html;

            const elementosReloj = document.querySelectorAll('.reloj');
            if (elementosReloj.length > 0) {
                actualizarReloj();
                clockInterval = setInterval(actualizarReloj, 1000);
            }
            idInputIn = document.getElementById('id_in');
            submitButtonIn = document.getElementById('submit-entrada');
            alertaEntradaSpan = document.getElementById('alerta_entrada');
            idInputOut = document.getElementById('id_out');
            submitButtonOut = document.getElementById('submit-salida');
            alertaSalidaSpan = document.getElementById('alerta_salida');

            if (idInputIn && submitButtonIn && alertaEntradaSpan) {
                idInputIn.addEventListener('input', (event) => checkInput(event, submitButtonIn, alertaEntradaSpan)); 
            }
            if (idInputOut && submitButtonOut && alertaSalidaSpan) {
                idInputOut.addEventListener('input', (event) => checkInput(event, submitButtonOut, alertaSalidaSpan));
            }

            const trainingIdInput = document.getElementById('training_id_tecnico');
            const trainingCursoSelect = document.getElementById('curso-select');
            const trainingFechaInput = document.getElementById('fecha-capacitacion');
            const trainingSubmitBtn = document.getElementById('submit-capacitacion');

            const checkTrainingForm = () => {
                if (!trainingIdInput || !trainingCursoSelect || !trainingFechaInput || !trainingSubmitBtn) return;
                
                const idVal = trainingIdInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                if (trainingIdInput.value !== idVal) {
                    trainingIdInput.value = idVal;
                }

                const idValido = trainingIdInput.value.length === 5;
                const cursoValido = trainingCursoSelect.value !== "";
                const fechaValida = trainingFechaInput.value !== "";

                if (idValido && cursoValido && fechaValida) {
                    trainingSubmitBtn.disabled = false;
                } else {
                    trainingSubmitBtn.disabled = true;
                }
            };
            
            if (trainingIdInput) trainingIdInput.addEventListener('input', checkTrainingForm);
            if (trainingCursoSelect) trainingCursoSelect.addEventListener('change', checkTrainingForm);
            if (trainingFechaInput) trainingFechaInput.addEventListener('change', checkTrainingForm);
            const tableBody = document.getElementById('table-body');
            const filterDateInput = document.getElementById('filter-date');
            
            if (tableBody && filterDateInput) {
                const todayDateObject = new Date();
                const year = todayDateObject.getFullYear();
                const month = String(todayDateObject.getMonth() + 1).padStart(2, '0');
                const day = String(todayDateObject.getDate()).padStart(2, '0');
                const today = `${year}-${month}-${day}`;
                filterDateInput.value = today;
                console.log(`Vista de consulta cargada, pidiendo datos para HOY (${today})...`);
                ipcRenderer.send('fetch-attendance-data', today);

                filterDateInput.addEventListener('change', () => {
                    const newDate = filterDateInput.value;
                    console.log(`Fecha cambiada, pidiendo datos para ${newDate}...`);
                    tableBody.innerHTML = '<tr><td colspan="8">Cargando...</td></tr>';
                    ipcRenderer.send('fetch-attendance-data', newDate);
                });
                
                
            }
            const tableBody2 = document.getElementById('table-body2');
            
                if (tableBody2) {
                    console.log('Vista de productividad cargada, pidiendo datos...');
                    tableBody2.innerHTML = '<tr><td colspan="6">Cargando datos...</td></tr>';
                    ipcRenderer.send('fetch-productivity-data');

                    const pdfButton = document.getElementById('download-pdf-btn');
                    const pdfStatus = document.getElementById('pdf-status');
    
                    if (pdfButton && pdfStatus) {
                        pdfButton.addEventListener('click', () => {
                            pdfStatus.textContent = 'Generando PDF...';
                            pdfButton.disabled = true; // Desactiva el botón mientras genera
                            ipcRenderer.send('generate-pdf-productivity');
                        });
                    }
                }
                    const tableBodyTrainingSummary = document.getElementById('table-body-training-summary');
                    const tableBodyOT = document.getElementById('table-body-ot'); 
                    if (tableBodyOT) {
                        console.log('Vista de Órdenes de Trabajo cargada, pidiendo datos...');
                        tableBodyOT.innerHTML = '<tr><td colspan="5">Cargando Órdenes...</td></tr>';
                        
                        ipcRenderer.send('fetch-ot-data'); 
                        
                        const pdfButton = document.getElementById('download-pdf-btn');
                        if (pdfButton) {
                            pdfButton.addEventListener('click', () => {
                                ipcRenderer.send('generate-pdf-productivity'); 
                            });
                        }
                    }
                    
                if (tableBodyTrainingSummary) {
                    console.log('Vista de resumen de capacitaciones cargada, pidiendo datos...');

                    ipcRenderer.send('fetch-training-summary-data');
                }

            const userRole = localStorage.getItem('userRole');

            if (userRole === 'Tecnico') {

                const consultarLink = document.querySelector('.nav_link_attendance[data-page="show_attendance"]');
                if (consultarLink) consultarLink.style.display = 'none';
                const capacitaLink = document.querySelector('.nav_link_attendance[data-page="take_training"]'); 
                if (capacitaLink) capacitaLink.style.display = 'none';
                const consultarCapacitaLink = document.querySelector('.nav_link_attendance[data-page="show_training"]');
                if (consultarCapacitaLink) consultarCapacitaLink.style.display = 'none';
            }
            const dashboardWidget = document.querySelector('.Dashboard');
            if (dashboardWidget) {
                console.log('Dashboard cargado, pidiendo datos...');
                ipcRenderer.send('fetch-dashboard-data');
            }

        } else {
            console.error('Error: No se encontró el área de contenido:', targetId);
        }
    });

    ipcRenderer.on('attendance-reply', (event, response) => {
        
        let targetSpan = null;
        if (lastSubmittedInputId === 'id_in') {
            targetSpan = alertaEntradaSpan;
        } else if (lastSubmittedInputId === 'id_out') {
            targetSpan = alertaSalidaSpan;
        }

        if (targetSpan) {
            targetSpan.textContent = response.message;
            if (response.success) {
                targetSpan.className = 'alerta-mensaje alerta-success';
                setTimeout(() => { 
                    if (targetSpan.classList.contains('alerta-success')) { 
                       targetSpan.textContent = '';
                       targetSpan.className = 'alerta-mensaje'; 
                    }
                }, 4000);
            } else {
                targetSpan.className = 'alerta-mensaje alerta-error';
            }
        } 
        
        if (lastSubmittedInputId) {
            setTimeout(() => {
                const inputToFocus = document.getElementById(lastSubmittedInputId);
                if (inputToFocus) {
                    inputToFocus.focus();
                }
                lastSubmittedInputId = null;
            }, 50); 
        }
    });
    ipcRenderer.on('training-reply', (event, response) => {
        const alertSpan = document.getElementById('alerta-capacitacion');
        if (!alertSpan) return;

        alertSpan.textContent = response.message;
        if (response.success) {
            alertSpan.className = 'alerta-mensaje alerta-success';
            setTimeout(() => { 
                if (alertSpan.classList.contains('alerta-success')) { 
                   alertSpan.textContent = '';
                   alertSpan.className = 'alerta-mensaje'; 
                }
            }, 4000);
        } else {
            alertSpan.className = 'alerta-mensaje alerta-error';
        }

        const inputToFocus = document.getElementById('training_id_tecnico');
        if (inputToFocus) {
            inputToFocus.focus();
        }
    });
    ipcRenderer.on('attendance-data-loaded', (event, response) => {
        console.log('Datos de asistencia recibidos del backend.');
        const tableBody = document.getElementById('table-body');
        if (!tableBody) return;
        tableBody.innerHTML = ''; 

        if (response.success && response.data) {
            if (response.data.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="8">No se encontraron registros para esta fecha.</td></tr>';
                return;
            }
            
            response.data.forEach(record => {
                const row = document.createElement('tr');
                const idRh = record.idUsuarioRH === null ? 'N/A' : record.idUsuarioRH;
                let retardoTexto = 'N/A';
                if (record.minutosRetardo !== null) { 
                    retardoTexto = (record.minutosRetardo === 0) ? 'A tiempo' : `${record.minutosRetardo} min`;
                }
                
                row.innerHTML = `
                    <td>${record.idRegistro}</td>
                    <td>${record.idTecnico}</td>
                    <td>${record.nombreTecnico}</td>
                    <td>${record.tipoRegistro}</td>
                    <td>${record.Fecha_Hora_Formateada}</td> 
                    <td>${record.metodoRegistro}</td>
                    <td>${idRh}</td>
                    <td>${retardoTexto}</td>
                `;
                tableBody.appendChild(row);
            });
        } else {
             tableBody.innerHTML = `<tr><td colspan="8">Error al cargar datos: ${response.message}</td></tr>`;
        }
    });
});
ipcRenderer.on('productivity-data-loaded', (event, response) => {
    console.log('Datos de productividad recibidos del backend.');
    const tableBody2 = document.getElementById('table-body2');
    if (!tableBody2) return; 
    
    tableBody2.innerHTML = ''; 

    if (response.success && response.data) {
        if (response.data.length === 0) {
            tableBody2.innerHTML = '<tr><td colspan="6">No se encontraron datos de asistencia para calcular.</td></tr>';
            return;
        }
        
        response.data.forEach(record => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${record.idTecnico}</td>
                <td>${record.NombreCompleto}</td>
                <td>${record.puesto}</td>
                <td>${record.DiasAsistidos}</td>
                <td>${record.TotalDiasLaborales}</td>
                <td>${record.PorcentajeAsistencia}</td>
            `;
            tableBody2.appendChild(row);
        });

    } else {
         tableBody2.innerHTML = `<tr><td colspan="6">Error al cargar datos: ${response.message}</td></tr>`;
    }
});
ipcRenderer.on('training-summary-data-loaded', (event, response) => {
    console.log('Datos de resumen de capacitación recibidos del backend.');
    const tableBody = document.getElementById('table-body-training-summary');
    if (!tableBody) return; 
    
    tableBody.innerHTML = ''; 

    if (response.success && response.data) {
        if (response.data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="5">No se encontraron técnicos para mostrar.</td></tr>';
            return;
        }
        
        response.data.forEach(record => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${record.idTecnico}</td>
                <td>${record.NombreCompleto}</td>
                <td>${record.puesto}</td>
                <td>${record.TotalCapacitaciones}</td>
                <td>${record.CursosRealizados}</td>
            `;
            tableBody.appendChild(row);
        });

    } else {
         tableBody.innerHTML = `<tr><td colspan="5">Error al cargar datos: ${response.message}</td></tr>`;
    }
});
ipcRenderer.on('dashboard-data-loaded', (event, response) => {
    console.log('Datos del dashboard recibidos:', response);
    
    const cifrasAsistencia = document.getElementById('asistencia-dia-cifras');
    if (cifrasAsistencia && response.success) {
        cifrasAsistencia.innerHTML = `${response.data.presentes} <span style="font-size:1rem; color:#999">/ ${response.data.total}</span>`;
    }

    const kpiValue = document.getElementById('kpi-training-value');
    const kpiCircle = document.getElementById('kpi-training-circle');
    const kpiDatos = document.getElementById('kpi-datos'); 

    if (kpiValue && kpiCircle && response.success && response.data.kpi) {
        const pct = response.data.kpi.porcentaje;
        const real = response.data.kpi.horasReales; 
        const meta = response.data.kpi.horasMeta;   

        kpiValue.textContent = `${pct}%`;
        if(kpiDatos) kpiDatos.textContent = `${real} / ${meta} cursos`;

        let color = '#ff3b30';
        if (pct >= 40) color = '#ff9f00';
        if (pct >= 80) color = '#4cc790'; 

        kpiCircle.style.background = `conic-gradient(${color} ${pct * 3.6}deg, #f0f0f0 0deg)`;
    }
});
ipcRenderer.on('ot-data-loaded', (event, response) => {
    const tableBodyOT = document.getElementById('table-body-ot');
    if (!tableBodyOT) return;

    tableBodyOT.innerHTML = '';

    if (response.success && response.data) {
        if (response.data.length === 0) {
            tableBodyOT.innerHTML = '<tr><td colspan="5">No hay órdenes registradas.</td></tr>';
            return;
        }
        
        response.data.forEach(record => {
            const row = document.createElement('tr');
            let style = '';
            if(record.estatus === 'Terminado') style = 'color:green; font-weight:bold';
            if(record.estatus === 'En Proceso') style = 'color:orange; font-weight:bold';

            row.innerHTML = `
                <td>${record.idOT}</td>
                <td>${record.idTecnico}</td>
                <td>${record.NombreTecnico}</td>
                <td style="${style}">${record.estatus}</td>
                <td>${record.fechaEntrega}</td>
            `;
            tableBodyOT.appendChild(row);
        });
    } else {
        tableBodyOT.innerHTML = `<tr><td colspan="5">Error: ${response.message}</td></tr>`;
    }
});
ipcRenderer.on('pdf-generation-complete', (event, response) => {
    const pdfButton = document.getElementById('download-pdf-btn');
    const pdfStatus = document.getElementById('pdf-status');
    
    if (!pdfStatus || !pdfButton) return;

    pdfStatus.textContent = response.message;
    pdfButton.disabled = false; 

    setTimeout(() => {
        if (pdfStatus) pdfStatus.textContent = '';
    }, 3000);
});
