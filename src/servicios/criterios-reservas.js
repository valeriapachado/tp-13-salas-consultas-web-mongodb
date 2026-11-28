const { ErrorEntrada } = require("../errores");

const clavesPermitidas = ["q", "sala", "orden", "pagina", "limite"];
const ordenesValidos = ["estudiante", "personas-asc", "personas-desc"];

function leerTexto(query, nombre, maximo) {
  const valor = query[nombre];
  if (valor === undefined) {
    return "";
  }
  if (typeof valor !== "string") {
    throw new ErrorEntrada(`El parametro ${nombre} debe ser un solo texto.`);
  }
  const texto = valor.trim();
  if (texto.length > maximo) {
    throw new ErrorEntrada(
      `El parametro ${nombre} no puede pasar de ${maximo} caracteres.`,
    );
  }
  return texto;
}

function leerEntero(query, nombre, porDefecto, minimo, maximo) {
  const valor = query[nombre];
  if (valor === undefined) {
    return porDefecto;
  }
  if (typeof valor !== "string") {
    throw new ErrorEntrada(`El parametro ${nombre} debe ser un solo texto.`);
  }
  const numero = Number(valor);
  if (valor.trim() === "" || !Number.isInteger(numero)) {
    throw new ErrorEntrada(`El parametro ${nombre} debe ser un entero.`);
  }
  if (numero < minimo || numero > maximo) {
    throw new ErrorEntrada(
      `El parametro ${nombre} debe estar entre ${minimo} y ${maximo}.`,
    );
  }
  return numero;
}

function leerCriterios(query) {
  for (const clave of Object.keys(query)) {
    if (!clavesPermitidas.includes(clave)) {
      throw new ErrorEntrada(`El parametro ${clave} no esta permitido.`);
    }
  }

  const q = leerTexto(query, "q", 60);
  const sala = leerTexto(query, "sala", 80);

  let orden = "estudiante";
  if (query.orden !== undefined) {
    if (typeof query.orden !== "string") {
      throw new ErrorEntrada("El parametro orden debe ser un solo texto.");
    }
    orden = query.orden.trim();
    if (!ordenesValidos.includes(orden)) {
      throw new ErrorEntrada(
        "El orden debe ser estudiante, personas-asc o personas-desc.",
      );
    }
  }

  const pagina = leerEntero(query, "pagina", 1, 1, 1000);
  const limite = leerEntero(query, "limite", 2, 1, 20);

  return { q, sala, orden, pagina, limite };
}

function escaparTexto(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = {
  leerCriterios,
  escaparTexto,
};
