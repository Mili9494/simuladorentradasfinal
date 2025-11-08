/* main.js
   Proyecto Final - Simulador de Entradas
   - Carga productos desde data/productos.json (simulación de datos remotos)
   - Genera HTML desde JS (DOM)
   - Maneja carrito con objetos y arrays
   - Guarda carrito en localStorage
   - No usa prompt/alert/console.log en la versión final
*/

/* ---------- Estado y constantes ---------- */
const RUTA_PRODUCTOS = 'js/producto.json'; // datos simulados
let productos = []; // array de productos cargados
let carrito = JSON.parse(localStorage.getItem('carrito')) || []; // persistencia

/* ---------- Elementos del DOM ---------- */
const productosList = document.getElementById('productosList');
const carritoVista = document.getElementById('carritoVista');
const botonVaciar = document.getElementById('botonVaciar');
const botonCheckout = document.getElementById('botonCheckout');

/* ---------- Cargar productos (asíncrono) ---------- */
async function cargarProductos() {
    try {
        const resp = await fetch(RUTA_PRODUCTOS);
        productos = await resp.json();
        renderProductos(productos);
    } catch (error) {
        // Si fetch falla (por abrir localmente), renderizamos desde el array vacío y mostramos mensaje amigable
        productosList.innerHTML = '<p>Error al cargar el catálogo. Asegurate de usar un servidor local o revisar la ruta de productos.</p>';
    }
}

/* ---------- Render del catálogo (HTML generado por JS) ---------- */
function renderProductos(lista) {
    productosList.innerHTML = '';
    lista.forEach(producto => {
        const card = document.createElement('div');
        card.className = 'producto';

        card.innerHTML = `
      <h3>${producto.nombre}</h3>
      <p>${producto.descripcion}</p>
      <p class="precio">$${producto.precio}</p>
      <div>
        <label for="cantidad-${producto.id}">Cantidad</label>
        <input id="cantidad-${producto.id}" type="number" min="1" value="1" style="width:70px; margin-left:8px;">
      </div>
      <div style="margin-top:8px;">
        <button class="btn" data-id="${producto.id}">Agregar al carrito</button>
      </div>
    `;

        // Event listener para el botón de agregar: delegamos con data-id
        const botonAgregar = card.querySelector('button');
        botonAgregar.addEventListener('click', () => {
            const cantidadInput = document.getElementById(`cantidad-${producto.id}`);
            const cantidad = parseInt(cantidadInput.value);
            agregarAlCarrito(producto.id, cantidad);
        });

        productosList.appendChild(card);
    });
}

/* ---------- Agregar al carrito ---------- */
function agregarAlCarrito(productoId, cantidad) {
    if (isNaN(cantidad) || cantidad <= 0) {
        // Mensaje visual simple con SweetAlert2
        Swal.fire({
            icon: 'warning',
            title: 'Cantidad inválida',
            text: 'Ingresá una cantidad válida (1 o más).'
        });
        return;
    }

    const producto = productos.find(p => p.id === productoId);
    if (!producto) return;

    // Verificar si ya existe en el carrito
    const existente = carrito.find(item => item.id === productoId);
    if (existente) {
        existente.cantidad += cantidad;
        existente.subtotal = existente.cantidad * existente.precio;
    } else {
        const item = {
            id: producto.id,
            nombre: producto.nombre,
            precio: producto.precio,
            cantidad: cantidad,
            subtotal: cantidad * producto.precio
        };
        carrito.push(item);
    }

    guardarCarrito();
    renderCarrito();
    // Mensaje de confirmación
    Swal.fire({
        icon: 'success',
        title: 'Agregado',
        text: `${producto.nombre} x${cantidad} agregado al carrito.`,
        timer: 1200,
        showConfirmButton: false
    });
}

/* ---------- Guardar y recuperar en localStorage ---------- */
function guardarCarrito() {
    localStorage.setItem('carrito', JSON.stringify(carrito));
}

/* ---------- Render del carrito (salida visual) ---------- */
function renderCarrito() {
    carritoVista.innerHTML = '';
    if (carrito.length === 0) {
        carritoVista.innerHTML = '<p>El carrito está vacío.</p>';
        return;
    }

    carrito.forEach(item => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'item-carrito';
        itemDiv.innerHTML = `
      <span>${item.nombre} (x${item.cantidad})</span>
      <span>$${item.subtotal}</span>
      <div>
        <button class="btn" data-action="menos" data-id="${item.id}">-</button>
        <button class="btn" data-action="mas" data-id="${item.id}">+</button>
        <button class="btn" data-action="eliminar" data-id="${item.id}">Eliminar</button>
      </div>
    `;
        // Eventos de los botones (menos, más, eliminar)
        const btnMenos = itemDiv.querySelector('button[data-action="menos"]');
        const btnMas = itemDiv.querySelector('button[data-action="mas"]');
        const btnEliminar = itemDiv.querySelector('button[data-action="eliminar"]');

        btnMenos.addEventListener('click', () => modificarCantidad(item.id, -1));
        btnMas.addEventListener('click', () => modificarCantidad(item.id, +1));
        btnEliminar.addEventListener('click', () => eliminarItem(item.id));

        carritoVista.appendChild(itemDiv);
    });

    const total = calcularTotal();
    const totalDiv = document.createElement('div');
    totalDiv.className = 'total';
    totalDiv.textContent = `Total: $${total}`;
    carritoVista.appendChild(totalDiv);
}

/* ---------- Modificar cantidad y eliminar ---------- */
function modificarCantidad(id, delta) {
    const item = carrito.find(i => i.id === id);
    if (!item) return;
    item.cantidad += delta;
    if (item.cantidad <= 0) {
        // Eliminar del carrito
        carrito = carrito.filter(i => i.id !== id);
    } else {
        item.subtotal = item.cantidad * item.precio;
    }
    guardarCarrito();
    renderCarrito();
}

function eliminarItem(id) {
    carrito = carrito.filter(i => i.id !== id);
    guardarCarrito();
    renderCarrito();
}

/* ---------- Calcular total (incluye ejemplo de descuento por cantidad) ---------- */
function calcularTotal() {
    let total = 0;
    carrito.forEach(item => total += item.subtotal);

    // Ejemplo de lógica de negocio: 10% de descuento si total supera $3000
    if (total > 3000) {
        total = Math.round(total * 0.9);
    }

    return total;
}

/* ---------- Vaciar carrito ---------- */
botonVaciar.addEventListener('click', () => {
    if (carrito.length === 0) {
        Swal.fire({ icon: 'info', title: 'Carrito vacío', text: 'No hay productos para vaciar.' });
        return;
    }

    Swal.fire({
        title: 'Vaciar carrito?',
        text: 'Esta acción eliminará todos los productos del carrito.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, vaciar',
        cancelButtonText: 'Cancelar'
    }).then(result => {
        if (result.isConfirmed) {
            carrito = [];
            guardarCarrito();
            renderCarrito();
            Swal.fire({ icon: 'success', title: 'Carrito vaciado', timer: 1000, showConfirmButton: false });
        }
    });
});

/* ---------- Checkout (procesar compra) ---------- */
botonCheckout.addEventListener('click', () => {
    if (carrito.length === 0) {
        Swal.fire({ icon: 'info', title: 'Carrito vacío', text: 'Agregá productos antes de finalizar la compra.' });
        return;
    }

    // Resumen breve
    const resumen = carrito.map(i => `${i.nombre} x${i.cantidad} = $${i.subtotal}`).join('\n');
    const total = calcularTotal();

    Swal.fire({
        title: 'Confirmar compra',
        html: `<pre style="text-align:left">${resumen}\n\nTotal: $${total}</pre>`,
        showCancelButton: true,
        confirmButtonText: 'Confirmar',
        cancelButtonText: 'Cancelar'
    }).then(result => {
        if (result.isConfirmed) {
            procesarCompra(total);
        }
    });
});

/* ---------- Procesar compra (lógica de salida) ---------- */
function procesarCompra(total) {
    // Aquí podrías simular guardado remoto; por ahora solo limpiamos carrito y confirmamos
    carrito = [];
    guardarCarrito();
    renderCarrito();

    Swal.fire({
        icon: 'success',
        title: 'Compra realizada',
        text: `El pago de $${total} se ha procesado (simulado). Gracias.`,
        timer: 2000,
        showConfirmButton: false
    });
}

/* ---------- Inicialización ---------- */
function inicializarApp() {
    cargarProductos();
    renderCarrito();
}

inicializarApp();
