// --- ESTADO GLOBAL ---
let listaCarreras = JSON.parse(localStorage.getItem('carreras_bd')) || [];
let listaEgresados = JSON.parse(localStorage.getItem('egresados_bd')) || [];
let indiceEdicionCarrera = null;
let indiceEdicionEgresado = null;

// --- EXPRESIONES REGULARES ---
const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const regexCedula = /^[0-9]{9,12}$/;
const regexTelefono = /^[0-9]{4}-[0-9]{4}$/;

// --- EVENTOS ---
document.getElementById('btn-logout')?.addEventListener('click', () => navegar('./inicio-sesion.html'));
document.getElementById('logo')?.addEventListener('click', () => navegar('./inicio.html'));
document.getElementById('btn-submit-carrera')?.addEventListener('click', guardarCarrera);
document.getElementById('btn-submit-egresado')?.addEventListener('click', guardarEgresado);
document.getElementById('form-submit')?.addEventListener('click', validarLogin);

// --- SISTEMA DE MENSAJES ---
let timeoutMensaje;
function mostrarMensaje(texto, esError = false) {
    const caja = document.getElementById('message-box');
    clearTimeout(timeoutMensaje);

    caja.textContent = texto;
    caja.style.backgroundColor = esError ? 'var(--danger-color)' : 'var(--success-color)';
    caja.style.display = 'block';

    timeoutMensaje = setTimeout(() => {
        caja.style.display = 'none';
    }, 4000);
}

// --- GENERAL ---
function navegar(url) {
    window.location.href = url;
}

// --- API REST ---
const API_URL = 'http://localhost:3000';

async function obtenerEgresados() {
    try {
        const respuesta = await fetch(API_URL + '/egresados');
        if (!respuesta.ok) throw new Error('Error al obtener los egresados');
        return await respuesta.json();
    } catch (error) {
        mostrarMensaje('No se pudo conectar con el servidor.', true);
        return [];
    }
}

async function obtenerCarreras() {
    try {
        const respuesta = await fetch(API_URL + '/carreras');
        if (!respuesta.ok) throw new Error('Error al obtener las carreras');
        return await respuesta.json();
    } catch (error) {
        mostrarMensaje('No se pudo conectar con el servidor.', true);
        return [];
    }
}

async function crearEgresado(datos) {
    try {
        const respuesta = await fetch(API_URL + '/egresados', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
        });
        const cuerpo = await respuesta.json();
        if (!respuesta.ok) throw new Error(cuerpo.mensajeError || 'Error al crear el egresado');
        return cuerpo;
    } catch (error) {
        mostrarMensaje(error.message, true);
        throw error;
    }
}

async function crearCarrera(datos) {
    try {
        const respuesta = await fetch(API_URL + '/carreras', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
        });
        const cuerpo = await respuesta.json();
        if (!respuesta.ok) throw new Error(cuerpo.mensajeError || 'Error al crear la carrera');
        return cuerpo;
    } catch (error) {
        mostrarMensaje(error.message, true);
        throw error;
    }
}

// --- LOGIN ---
function validarLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-pass').value;

    if (!regexCorreo.test(email)) {
        mostrarMensaje("Ingrese un correo válido.", true);
        document.getElementById('login-email').focus();
        return;
    }
    if (pass.trim() === '') {
        mostrarMensaje("La contraseña es requerida.", true);
        document.getElementById('login-pass').focus();
        return;
    }

    navegar('./inicio.html');
}

// --- CARRERAS ---
function guardarCarrera(e) {
    e.preventDefault();
    const nombre = document.getElementById('car-nombre').value;
    const descripcion = document.getElementById('car-descripcion').value;

    if (nombre.trim() === '') {
        mostrarMensaje("El nombre de la carrera es obligatorio.", true);
        document.getElementById('car-nombre').focus(); return;
    }
    if (descripcion.trim() === '') {
        mostrarMensaje("La descripción de la carrera es obligatoria.", true);
        document.getElementById('car-descripcion').focus(); return;
    }

    if (indiceEdicionCarrera !== null) {
        listaCarreras[indiceEdicionCarrera] = { nombre, descripcion };
        mostrarMensaje("Carrera actualizada exitosamente.");
        salirModoEdicionCarrera();
    } else {
        listaCarreras.push({ nombre, descripcion });
        mostrarMensaje("Carrera registrada exitosamente.");
    }

    document.getElementById('form-carrera').reset();

    guardarListasEnLocalStorage();
    renderizarCarreras();
}

function renderizarCarreras() {
    const container = document.getElementById('tabla-carreras-container');
    const tbody = document.getElementById('tbody-carreras');
    const emptyState = document.getElementById('empty-carreras');

    tbody.innerHTML = '';

    if (listaCarreras.length === 0) {
        emptyState.style.display = 'block';
        container.classList.add('hidden');
    } else {
        emptyState.style.display = 'none';
        container.classList.remove('hidden');

        listaCarreras.forEach((carrera, index) => {
            const fila = document.createElement('tr');
            fila.innerHTML = `
                        <th scope="row">${carrera.nombre}</th>
                        <td>${carrera.descripcion}</td>
                        <td>
                            <div class="table-actions">
                                <button type="button" class="btn-icon edit" onclick="entrarModoEdicionCarrera(${index})">
                                    <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                                    <span class="sr-only">Editar ${carrera.nombre}</span>
                                </button>
                                <button type="button" class="btn-icon delete" onclick="eliminarCarrera(${index})">
                                    <i class="fa-solid fa-trash" aria-hidden="true"></i>
                                    <span class="sr-only">Eliminar ${carrera.nombre}</span>
                                </button>
                            </div>
                        </td>
                    `;
            tbody.appendChild(fila);
        });
    }
}

function entrarModoEdicionCarrera(index) {
    const carrera = listaCarreras[index];
    document.getElementById('car-nombre').value = carrera.nombre;
    document.getElementById('car-descripcion').value = carrera.descripcion;
    indiceEdicionCarrera = index;
    document.getElementById('texto-btn-carrera').textContent = 'Actualizar Carrera';
    document.getElementById('btn-cancelar-carrera').classList.remove('hidden');
}

function salirModoEdicionCarrera() {
    indiceEdicionCarrera = null;
    document.getElementById('texto-btn-carrera').textContent = 'Guardar Carrera';
    document.getElementById('btn-cancelar-carrera').classList.add('hidden');
}

function cancelarEdicionCarrera() {
    salirModoEdicionCarrera();
    document.getElementById('form-carrera').reset();
}

function eliminarCarrera(index) {
    if (confirm('¿Eliminar esta carrera?')) {
        listaCarreras.splice(index, 1);
        mostrarMensaje('Carrera eliminada.');
        guardarListasEnLocalStorage();
        renderizarCarreras();
    }
}

// --- EGRESADOS ---
function guardarEgresado(e) {
    e.preventDefault();
    const identificacion = document.getElementById('egr-identificacion').value;
    const nombre = document.getElementById('egr-nombre').value;
    const correo = document.getElementById('egr-correo').value;
    const telefono = document.getElementById('egr-telefono').value;
    const fecha = document.getElementById('egr-fecha').value;

    if (!regexCedula.test(identificacion)) {
        mostrarMensaje("Identificación inválida.", true); 
        document.getElementById('egr-identificacion').focus(); return;
    }
    if (nombre.trim() === '') {
        mostrarMensaje("El nombre es requerido.", true);
        document.getElementById('egr-nombre').focus(); return;
    }
    if (!regexCorreo.test(correo)) {
        mostrarMensaje("Correo inválido.", true); 
        document.getElementById('egr-correo').focus(); return;
    }
    if (!regexTelefono.test(telefono)) {
        mostrarMensaje("Teléfono inválido (formato 8888-8888).", true); 
        document.getElementById('egr-telefono').focus(); return;
    }
    if (fecha === '') {
        mostrarMensaje("La fecha de registro es requerida.", true); 
        document.getElementById('egr-fecha').focus(); return;
    }

    if (indiceEdicionEgresado !== null) {
        listaEgresados[indiceEdicionEgresado] = { identificacion, nombre, correo, telefono, fecha };
        mostrarMensaje("Egresado actualizado correctamente.");
        salirModoEdicionEgresado();
    } else {
        listaEgresados.push({ identificacion, nombre, correo, telefono, fecha });
        mostrarMensaje("Egresado registrado correctamente.");
    }

    document.getElementById('form-egresado').reset();

    guardarListasEnLocalStorage();
    renderizarEgresados();
}

function renderizarEgresados() {
    const container = document.getElementById('tabla-egresados-container');
    const tbody = document.getElementById('tbody-egresados');
    const emptyState = document.getElementById('empty-egresados');

    tbody.innerHTML = '';

    if (listaEgresados.length === 0) {
        emptyState.style.display = 'block';
        container.classList.add('hidden');
    } else {
        emptyState.style.display = 'none';
        container.classList.remove('hidden');

        listaEgresados.forEach((egresado, index) => {
            const fila = document.createElement('tr');
            fila.innerHTML = `
                        <th scope="row">${egresado.identificacion}</th>
                        <td>${egresado.nombre}</td>
                        <td>${egresado.correo}</td>
                        <td>${egresado.telefono}</td>
                        <td>${egresado.fecha}</td>
                        <td>
                            <div class="table-actions">
                                <button type="button" class="btn-icon view" id="btn-ver-${index}" onclick="abrirPerfil(${index})">
                                    <i class="fa-solid fa-eye" aria-hidden="true"></i>
                                    <span class="sr-only">Ver perfil de ${egresado.nombre}</span>
                                </button>
                                <button type="button" class="btn-icon edit" onclick="entrarModoEdicionEgresado(${index})">
                                    <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                                    <span class="sr-only">Editar ${egresado.nombre}</span>
                                </button>
                                <button type="button" class="btn-icon delete" onclick="eliminarEgresado(${index})">
                                    <i class="fa-solid fa-trash" aria-hidden="true"></i>
                                    <span class="sr-only">Eliminar ${egresado.nombre}</span>
                                </button>
                            </div>
                        </td>
                    `;
            tbody.appendChild(fila);
        });
    }
}

function entrarModoEdicionEgresado(index) {
    const egresado = listaEgresados[index];
    document.getElementById('egr-identificacion').value = egresado.identificacion;
    document.getElementById('egr-nombre').value = egresado.nombre;
    document.getElementById('egr-correo').value = egresado.correo;
    document.getElementById('egr-telefono').value = egresado.telefono;
    document.getElementById('egr-fecha').value = egresado.fecha;
    indiceEdicionEgresado = index;
    document.getElementById('texto-btn-egresado').textContent = 'Actualizar Egresado';
    document.getElementById('btn-cancelar-egresado').classList.remove('hidden');
}

function salirModoEdicionEgresado() {
    indiceEdicionEgresado = null;
    document.getElementById('texto-btn-egresado').textContent = 'Guardar Egresado';
    document.getElementById('btn-cancelar-egresado').classList.add('hidden');
}

function cancelarEdicionEgresado() {
    salirModoEdicionEgresado();
    document.getElementById('form-egresado').reset();
}

function eliminarEgresado(index) {
    if (confirm('¿Eliminar este egresado?')) {
        listaEgresados.splice(index, 1);
        mostrarMensaje('Egresado eliminado.');
        guardarListasEnLocalStorage();
        renderizarEgresados();
    }
}

// --- VER PERFIL ---
function abrirPerfil(index) {
    localStorage.setItem('perfil_seleccionado', index);
    navegar('./perfil-egresado.html');
}

function cargarDatosPerfil() {
    let listaEgresados = JSON.parse(localStorage.getItem('egresados_bd')) || [];
    let indice = localStorage.getItem('perfil_seleccionado');

    if (indice !== null && listaEgresados[indice]) {
        
        const egresado = listaEgresados[indice];
            
        document.getElementById('perfil-inicial').textContent = egresado.nombre.charAt(0).toUpperCase();
        document.getElementById('perfil-nombre').textContent = egresado.nombre;
        document.getElementById('perfil-email').textContent = egresado.email;
        document.getElementById('perfil-cedula').textContent = egresado.cedula;
        document.getElementById('perfil-numero').textContent = egresado.numero;
        document.getElementById('perfil-carrera').textContent = egresado.carrera;
        document.getElementById('perfil-anio').textContent = egresado.anio;

    } else {
        window.location.href = './gestion-egresados.html';
    }
}

function cerrarPerfil() {
    navegar('./gestion-egresados.html');
}

/* --- INICIO --- */
function renderizarDatos() {   
    document.getElementById('stat-egresados').textContent = listaEgresados.length;
    document.getElementById('stat-carreras').textContent = listaCarreras.length;
}

function guardarListasEnLocalStorage() {
    localStorage.setItem('carreras_bd', JSON.stringify(listaCarreras));
    localStorage.setItem('egresados_bd', JSON.stringify(listaEgresados));
}