const { ocultarCredenciales } = require("../config/base-datos");
const {
  salasPermitidas,
  turnosPermitidos,
  estadosPermitidos,
} = require("./reservas");

function manejarErrores(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let estado = 500;
  let mensaje = "Error interno del servidor.";
  let detalles;

  if (error.name === "ErrorEntrada") {
    estado = 400;
    mensaje = error.message;
  } else if (error.name === "ValidationError") {
    estado = 400;
    mensaje = "La reserva no es valida.";
    detalles = Object.values(error.errors).map((e) => e.message);
  } else if (error.type === "entity.parse.failed") {
    estado = 400;
    mensaje = "El JSON enviado esta mal formado.";
  }

  if (estado === 500) {
    console.error(
      `Error inesperado (${error.name}): ${ocultarCredenciales(error.message)}`,
    );
  }

  if (req.originalUrl.startsWith("/api")) {
    const cuerpo = { error: mensaje };
    if (detalles) cuerpo.detalles = detalles;
    return res.status(estado).json(cuerpo);
  }

  if (res.locals.cambioEstado && estado === 400) {
    const { id, valores } = res.locals.cambioEstado;
    return res.status(400).render("reservas/estado", {
      titulo: "Cambiar Estado de Reserva",
      error: detalles ? detalles.join(". ") : mensaje,
      id,
      valores,
      estadosPermitidos,
    });
  }

  if (res.locals.edicion && estado === 400) {
    const { id, valores } = res.locals.edicion;
    return res.status(400).render("reservas/editar", {
      titulo: "Editar Reserva de Sala",
      error: detalles ? detalles.join(". ") : mensaje,
      id,
      valores,
      salasPermitidas,
      turnosPermitidos,
      estadosPermitidos,
    });
  }

  res.status(estado).render("error", {
    titulo: estado === 500 ? "Error del servidor" : "Solicitud invalida",
    mensaje,
  });
}

module.exports = {
  manejarErrores,
};
