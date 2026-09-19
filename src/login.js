// src/login.js
const { ipcRenderer } = require('electron');

document.addEventListener('DOMContentLoaded', () => {
    
    const loginForm = document.getElementById('login-form');
    const usernameInput = document.getElementById('username'); 
    const passwordInput = document.getElementById('password');
    const errorDiv = document.getElementById('login-error');

    loginForm.addEventListener('submit', (event) => {
        event.preventDefault();
        
        const username = usernameInput.value; 
        const password = passwordInput.value;
        
        errorDiv.textContent = '';
        
        ipcRenderer.send('login-attempt', { username, password });
    });

   ipcRenderer.on('login-result', (event, response) => {
        if (response.success) {

            localStorage.setItem('userRole', response.user.Rol); 
            localStorage.setItem('userName', response.user.Username); 

            ipcRenderer.send('login-successful-load-main-page');
        } else {
            errorDiv.textContent = response.message;
            errorDiv.className = 'alerta-mensaje alerta-error';
        }
    });
});