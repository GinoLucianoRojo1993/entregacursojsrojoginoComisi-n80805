(function () {
  function formatearPrecio(monto) {
    return monto.toLocaleString("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 0
    });
  }

  class PedidoApp {
    constructor() {
      this.productos = [];
      this.carrito = [];

      this.listaProductosEl = document.getElementById("lista-productos");
      this.estadoMenuEl = document.getElementById("estado-menu");
      this.listaCarritoEl = document.getElementById("lista-carrito");
      this.carritoVacioEl = document.getElementById("carrito-vacio");

      this.subtotalEl = document.getElementById("subtotal");
      this.envioEl = document.getElementById("envio");
      this.descuentoEl = document.getElementById("descuento");
      this.totalEl = document.getElementById("total");

      this.busquedaEl = document.getElementById("busqueda");
      this.categoriaEl = document.getElementById("categoria");
      this.ordenEl = document.getElementById("orden");
      this.formDatosEl = document.getElementById("form-datos");
      this.codigoDescuentoEl = document.getElementById("codigo-descuento");
    }

    async iniciar() {
      this.estadoMenuEl.textContent = "Cargando menú...";

      try {
        const menu = await DataService.cargarMenu();
        this.productos = menu;
        this.configurarEventos();
        this.renderizarProductos();
        this.actualizarResumen();
        this.estadoMenuEl.textContent = "";
      } catch (error) {
        this.estadoMenuEl.textContent = "No se pudo cargar el menú.";
        if (window.Swal) {
          Swal.fire("Error", "No se pudo cargar el menú. Intentá de nuevo más tarde.", "error");
        }
      }
    }

    configurarEventos() {
      this.busquedaEl.addEventListener("input", () => {
        this.renderizarProductos();
      });

      this.categoriaEl.addEventListener("change", () => {
        this.renderizarProductos();
      });

      this.ordenEl.addEventListener("change", () => {
        this.renderizarProductos();
      });

      this.codigoDescuentoEl.addEventListener("input", () => {
        this.actualizarResumen();
      });

      this.formDatosEl.addEventListener("submit", (evento) => {
        evento.preventDefault();
        this.confirmarPedido();
      });
    }

    obtenerProductosFiltrados() {
      const texto = this.busquedaEl.value.trim().toLowerCase();
      const categoria = this.categoriaEl.value;
      const orden = this.ordenEl.value;

      let resultado = [];
      for (let i = 0; i < this.productos.length; i++) {
        const producto = this.productos[i];
        const coincideTexto =
          texto === "" ||
          producto.nombre.toLowerCase().includes(texto);
        const coincideCategoria =
          categoria === "todas" || producto.categoria === categoria;

        if (coincideTexto && coincideCategoria) {
          resultado.push(producto);
        }
      }

      if (orden === "precio-asc") {
        resultado.sort(function (a, b) {
          return a.precio - b.precio;
        });
      } else if (orden === "precio-desc") {
        resultado.sort(function (a, b) {
          return b.precio - a.precio;
        });
      } else {
        resultado.sort(function (a, b) {
          if (a.recomendado === b.recomendado) {
            return a.nombre.localeCompare(b.nombre);
          }
          return a.recomendado ? -1 : 1;
        });
      }

      return resultado;
    }

    renderizarProductos() {
      const productos = this.obtenerProductosFiltrados();
      this.listaProductosEl.innerHTML = "";

      if (productos.length === 0) {
        this.estadoMenuEl.textContent = "No se encontraron pizzas con esos filtros.";
        return;
      }

      this.estadoMenuEl.textContent = "";

      for (let i = 0; i < productos.length; i++) {
        const producto = productos[i];
        const tarjeta = document.createElement("article");
        tarjeta.className = "producto";
        tarjeta.dataset.id = String(producto.id);

        const header = document.createElement("div");
        header.className = "producto-header";

        const nombre = document.createElement("h3");
        nombre.className = "producto-nombre";
        nombre.textContent = producto.nombre;

        const precio = document.createElement("span");
        precio.className = "producto-precio";
        precio.textContent = formatearPrecio(producto.precio);

        header.appendChild(nombre);
        header.appendChild(precio);

        const descripcion = document.createElement("p");
        descripcion.className = "producto-descripcion";
        descripcion.textContent = producto.descripcion;

        const etiquetas = document.createElement("div");
        etiquetas.className = "producto-etiquetas";

        const etiquetaCategoria = document.createElement("span");
        etiquetaCategoria.className = "etiqueta";
        if (producto.categoria === "clasica") {
          etiquetaCategoria.textContent = "Clásica";
        } else if (producto.categoria === "especial") {
          etiquetaCategoria.textContent = "Especial";
        } else if (producto.categoria === "vegana") {
          etiquetaCategoria.textContent = "Vegana";
        } else {
          etiquetaCategoria.textContent = producto.categoria;
        }
        etiquetas.appendChild(etiquetaCategoria);

        if (producto.picante) {
          const etiquetaPicante = document.createElement("span");
          etiquetaPicante.className = "etiqueta";
          etiquetaPicante.textContent = "Picante";
          etiquetas.appendChild(etiquetaPicante);
        }

        if (producto.recomendado) {
          const etiquetaRecomendado = document.createElement("span");
          etiquetaRecomendado.className = "etiqueta etiqueta-destacada";
          etiquetaRecomendado.textContent = "Recomendada";
          etiquetas.appendChild(etiquetaRecomendado);
        }

        const acciones = document.createElement("div");
        acciones.className = "producto-acciones";

        const botonAgregar = document.createElement("button");
        botonAgregar.type = "button";
        botonAgregar.className = "btn btn-primario";
        botonAgregar.textContent = "Agregar";
        botonAgregar.addEventListener("click", () => {
          this.agregarAlCarrito(producto.id);
        });

        acciones.appendChild(botonAgregar);

        tarjeta.appendChild(header);
        tarjeta.appendChild(descripcion);
        tarjeta.appendChild(etiquetas);
        tarjeta.appendChild(acciones);

        this.listaProductosEl.appendChild(tarjeta);
      }
    }

    buscarEnCarrito(idProducto) {
      for (let i = 0; i < this.carrito.length; i++) {
        if (this.carrito[i].id === idProducto) {
          return this.carrito[i];
        }
      }
      return null;
    }

    agregarAlCarrito(idProducto) {
      const producto = this.productos.find(function (item) {
        return item.id === idProducto;
      });

      if (!producto) {
        return;
      }

      const existente = this.buscarEnCarrito(idProducto);

      if (existente) {
        existente.cantidad += 1;
      } else {
        this.carrito.push({
          id: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          cantidad: 1
        });
      }

      this.renderizarCarrito();
      this.actualizarResumen();
    }

    cambiarCantidad(idProducto, diferencia) {
      for (let i = 0; i < this.carrito.length; i++) {
        const item = this.carrito[i];
        if (item.id === idProducto) {
          item.cantidad += diferencia;
          if (item.cantidad <= 0) {
            this.carrito.splice(i, 1);
          }
          break;
        }
      }
      this.renderizarCarrito();
      this.actualizarResumen();
    }

    eliminarDelCarrito(idProducto) {
      this.carrito = this.carrito.filter(function (item) {
        return item.id !== idProducto;
      });
      this.renderizarCarrito();
      this.actualizarResumen();
    }

    renderizarCarrito() {
      this.listaCarritoEl.innerHTML = "";

      if (this.carrito.length === 0) {
        this.carritoVacioEl.style.display = "block";
        return;
      }

      this.carritoVacioEl.style.display = "none";

      for (let i = 0; i < this.carrito.length; i++) {
        const item = this.carrito[i];

        const li = document.createElement("li");
        li.className = "item-carrito";

        const info = document.createElement("div");
        info.className = "item-carrito-info";

        const nombre = document.createElement("span");
        nombre.className = "item-carrito-nombre";
        nombre.textContent = item.nombre;

        const detalle = document.createElement("span");
        detalle.className = "item-carrito-detalle";
        const totalItem = item.precio * item.cantidad;
        detalle.textContent =
          item.cantidad + " x " + formatearPrecio(item.precio) + " = " + formatearPrecio(totalItem);

        info.appendChild(nombre);
        info.appendChild(detalle);

        const controles = document.createElement("div");
        controles.className = "item-carrito-controles";

        const btnMenos = document.createElement("button");
        btnMenos.type = "button";
        btnMenos.className = "btn-cantidad";
        btnMenos.textContent = "-";
        btnMenos.addEventListener("click", () => {
          this.cambiarCantidad(item.id, -1);
        });

        const cantidad = document.createElement("span");
        cantidad.textContent = String(item.cantidad);

        const btnMas = document.createElement("button");
        btnMas.type = "button";
        btnMas.className = "btn-cantidad";
        btnMas.textContent = "+";
        btnMas.addEventListener("click", () => {
          this.cambiarCantidad(item.id, 1);
        });

        const btnEliminar = document.createElement("button");
        btnEliminar.type = "button";
        btnEliminar.className = "btn-eliminar";
        btnEliminar.textContent = "Quitar";
        btnEliminar.addEventListener("click", () => {
          this.eliminarDelCarrito(item.id);
        });

        controles.appendChild(btnMenos);
        controles.appendChild(cantidad);
        controles.appendChild(btnMas);
        controles.appendChild(btnEliminar);

        li.appendChild(info);
        li.appendChild(controles);

        this.listaCarritoEl.appendChild(li);
      }
    }

    calcularSubtotal() {
      let subtotal = 0;
      for (let i = 0; i < this.carrito.length; i++) {
        const item = this.carrito[i];
        subtotal += item.precio * item.cantidad;
      }
      return subtotal;
    }

    calcularEnvio(subtotal) {
      if (subtotal === 0) {
        return 0;
      }
      if (subtotal >= 10000) {
        return 0;
      }
      return 1000;
    }

    calcularDescuento(subtotal) {
      const codigo = this.codigoDescuentoEl.value.trim().toUpperCase();
      if (codigo === "PIZZA10" && subtotal >= 8000) {
        return Math.round(subtotal * 0.1);
      }
      return 0;
    }

    actualizarResumen() {
      const subtotal = this.calcularSubtotal();
      const envio = this.calcularEnvio(subtotal);
      const descuento = this.calcularDescuento(subtotal);
      const total = subtotal + envio - descuento;

      this.subtotalEl.textContent = formatearPrecio(subtotal);
      this.envioEl.textContent = formatearPrecio(envio);
      this.descuentoEl.textContent = descuento > 0 ? "-" + formatearPrecio(descuento) : formatearPrecio(0);
      this.totalEl.textContent = formatearPrecio(total);
    }

    confirmarPedido() {
      if (this.carrito.length === 0) {
        if (window.Swal) {
          Swal.fire("Pedido vacío", "Agregá al menos una pizza antes de confirmar.", "warning");
        }
        return;
      }

      const nombre = this.formDatosEl.nombre.value.trim();
      const direccion = this.formDatosEl.direccion.value.trim();
      const metodoPago = this.formDatosEl["metodo-pago"].value;
      const total = this.totalEl.textContent;

      let detallePizzas = "";
      for (let i = 0; i < this.carrito.length; i++) {
        const item = this.carrito[i];
        detallePizzas += "- " + item.cantidad + " x " + item.nombre + "\n";
      }

      const mensaje =
        "Nombre: " + nombre + "\n" +
        "Dirección: " + direccion + "\n" +
        "Pago: " + metodoPago + "\n\n" +
        "Detalle del pedido:\n" +
        detallePizzas + "\n" +
        "Total: " + total;

      if (window.Swal) {
        Swal.fire({
          title: "Pedido confirmado",
          icon: "success",
          html: "<pre style='text-align:left; white-space:pre-wrap; font-size:0.8rem;'>" +
            mensaje +
            "</pre>",
          confirmButtonText: "Aceptar"
        });
      }

      this.carrito = [];
      this.renderizarCarrito();
      this.actualizarResumen();
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    const app = new PedidoApp();
    app.iniciar();
  });
})();