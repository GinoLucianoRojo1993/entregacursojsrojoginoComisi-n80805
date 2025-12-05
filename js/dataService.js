const DataService = (function () {
  const MENU_URL = "./data/menu.json";

  async function cargarMenu() {
    const respuesta = await fetch(MENU_URL);

    if (!respuesta.ok) {
      throw new Error("No se pudo cargar el menú");
    }

    const datos = await respuesta.json();
    return datos;
  }

  return {
    cargarMenu
  };
})();