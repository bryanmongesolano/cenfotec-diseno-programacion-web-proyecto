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
        return null;
    }
}

async function obtenerCarreras() {
    try {
        const respuesta = await fetch(API_URL + '/carreras');
        if (!respuesta.ok) throw new Error('Error al obtener las carreras');
        return await respuesta.json();
    } catch (error) {
        mostrarMensaje('No se pudo conectar con el servidor.', true);
        return null;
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

async function inicializarEgresados() {
    const datos = await obtenerEgresados();
    if (datos !== null) {
        listaEgresados = datos;
        guardarListasEnLocalStorage();
    }
    renderizarEgresados();
}

async function inicializarCarreras() {
    const datos = await obtenerCarreras();
    if (datos !== null) {
        listaCarreras = datos;
        guardarListasEnLocalStorage();
    }
    renderizarCarreras();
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
async function guardarCarrera(e) {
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
        document.getElementById('form-carrera').reset();
        guardarListasEnLocalStorage();
        renderizarCarreras();
        return;
    }

    await crearCarrera({ nombre, descripcion });
    document.getElementById('form-carrera').reset();
    mostrarMensaje("Carrera registrada exitosamente.");
    await inicializarCarreras();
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
async function guardarEgresado(e) {
    e.preventDefault();
    const identificacion = document.getElementById('egr-identificacion').value;
    const nombreCompleto = document.getElementById('egr-nombre').value;
    const correoElectronico = document.getElementById('egr-correo').value;
    const telefono = document.getElementById('egr-telefono').value;
    const fechaRegistro = document.getElementById('egr-fecha').value;

    if (!regexCedula.test(identificacion)) {
        mostrarMensaje("Identificación inválida.", true); 
        document.getElementById('egr-identificacion').focus(); return;
    }
    if (nombreCompleto.trim() === '') {
        mostrarMensaje("El nombre es requerido.", true);
        document.getElementById('egr-nombre').focus(); return;
    }
    if (!regexCorreo.test(correoElectronico)) {
        mostrarMensaje("Correo inválido.", true); 
        document.getElementById('egr-correo').focus(); return;
    }
    if (!regexTelefono.test(telefono)) {
        mostrarMensaje("Teléfono inválido (formato 8888-8888).", true); 
        document.getElementById('egr-telefono').focus(); return;
    }
    if (fechaRegistro === '') {
        mostrarMensaje("La fecha de registro es requerida.", true); 
        document.getElementById('egr-fecha').focus(); return;
    }

    if (indiceEdicionEgresado !== null) {
        listaEgresados[indiceEdicionEgresado] = { identificacion, nombreCompleto, correoElectronico, telefono, fechaRegistro };
        mostrarMensaje("Egresado actualizado correctamente.");
        salirModoEdicionEgresado();
        document.getElementById('form-egresado').reset();
        guardarListasEnLocalStorage();
        renderizarEgresados();
        return;
    }

    await crearEgresado({ identificacion, nombreCompleto, correoElectronico, telefono, fechaRegistro });
    document.getElementById('form-egresado').reset();
    mostrarMensaje("Egresado registrado correctamente.");
    await inicializarEgresados();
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
                        <td>${egresado.nombreCompleto}</td>
                        <td>${egresado.correoElectronico}</td>
                        <td>${egresado.telefono}</td>
                        <td>${egresado.fechaRegistro ? egresado.fechaRegistro.slice(0, 10) : ''}</td>
                        <td>
                            <div class="table-actions">
                                <button type="button" class="btn-icon view" id="btn-ver-${index}" onclick="abrirPerfil(${index})">
                                    <i class="fa-solid fa-eye" aria-hidden="true"></i>
                                    <span class="sr-only">Ver perfil de ${egresado.nombreCompleto}</span>
                                </button>
                                <button type="button" class="btn-icon edit" onclick="entrarModoEdicionEgresado(${index})">
                                    <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                                    <span class="sr-only">Editar ${egresado.nombreCompleto}</span>
                                </button>
                                <button type="button" class="btn-icon delete" onclick="eliminarEgresado(${index})">
                                    <i class="fa-solid fa-trash" aria-hidden="true"></i>
                                    <span class="sr-only">Eliminar ${egresado.nombreCompleto}</span>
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
    document.getElementById('egr-nombre').value = egresado.nombreCompleto;
    document.getElementById('egr-correo').value = egresado.correoElectronico;
    document.getElementById('egr-telefono').value = egresado.telefono;
    document.getElementById('egr-fecha').value = egresado.fechaRegistro ? egresado.fechaRegistro.slice(0, 10) : '';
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
    const egresado = listaEgresados[index];
    localStorage.setItem('perfil_seleccionado', egresado._id || index);
    navegar('./perfil-egresado.html');
}

async function cargarDatosPerfil() {
    const datos = await obtenerEgresados();
    const referencia = localStorage.getItem('perfil_seleccionado');
    let egresado = null;

    if (datos !== null) {
        egresado = datos.find(e => e._id === referencia);
    }
    if (!egresado) {
        const listaLocal = JSON.parse(localStorage.getItem('egresados_bd')) || [];
        egresado = listaLocal[referencia] || listaLocal.find(e => e._id === referencia);
    }

    if (egresado) {
        document.getElementById('perfil-inicial').textContent = egresado.nombreCompleto.charAt(0).toUpperCase();
        document.getElementById('perfil-nombre').textContent = egresado.nombreCompleto;
        document.getElementById('perfil-email').textContent = egresado.correoElectronico;
        document.getElementById('perfil-identificacion').textContent = egresado.identificacion;
        document.getElementById('perfil-telefono').textContent = egresado.telefono;
        document.getElementById('perfil-fecha').textContent = egresado.fechaRegistro ? egresado.fechaRegistro.slice(0, 10) : '';
    } else {
        window.location.href = './gestion-egresados.html';
    }
}

function cerrarPerfil() {
    navegar('./gestion-egresados.html');
}

/* --- INICIO --- */
async function inicializarDatos() {
    const egresados = await obtenerEgresados();
    const carreras = await obtenerCarreras();
    if (egresados !== null) {
        listaEgresados = egresados;
        guardarListasEnLocalStorage();
    }
    if (carreras !== null) {
        listaCarreras = carreras;
        guardarListasEnLocalStorage();
    }
    renderizarDatos();
}

function renderizarDatos() {   
    document.getElementById('stat-egresados').textContent = listaEgresados.length;
    document.getElementById('stat-carreras').textContent = listaCarreras.length;
}

function guardarListasEnLocalStorage() {
    localStorage.setItem('carreras_bd', JSON.stringify(listaCarreras));
    localStorage.setItem('egresados_bd', JSON.stringify(listaEgresados));
}