/* global URLSearchParams */
const {
  salasPermitidas,
  turnosPermitidos,
  estadosPermitidos,
  extraerDatosReserva,
  extraerReemplazo,
  extraerCambioEstado,
  valoresParaFormulario,
} = require("../middleware/reservas");
const { ErrorEntrada } = require("../errores");
const { leerCriterios } = require("../servicios/criterios-reservas");

function armarEnlace(criterios, pagina) {
  const params = new URLSearchParams();
  if (criterios.q !== "") params.set("q", criterios.q);
  if (criterios.sala !== "") params.set("sala", criterios.sala);
  params.set("orden", criterios.orden);
  params.set("limite", String(criterios.limite));
  params.set("pagina", String(pagina));
  return `/reservas?${params.toString()}`;
}

function crearControladorReservas(servicioReservas) {
  function mostrarFormulario(res, estado, error, valores) {
    res.status(estado).render("reservas/nueva", {
      titulo: "Nueva Reserva de Sala",
      error,
      valores,
      salasPermitidas,
      turnosPermitidos,
    });
  }

  function mostrarEdicion(res, estado, error, id, valores) {
    res.status(estado).render("reservas/editar", {
      titulo: "Editar Reserva de Sala",
      error,
      id,
      valores,
      salasPermitidas,
      turnosPermitidos,
      estadosPermitidos,
    });
  }

  function mostrarCambioEstado(res, estado, error, id, valores) {
    res.status(estado).render("reservas/estado", {
      titulo: "Cambiar Estado de Reserva",
      error,
      id,
      valores,
      estadosPermitidos,
    });
  }

  function mostrarEliminar(res, estado, error, reserva) {
    res.status(estado).render("reservas/eliminar", {
      titulo: "Eliminar Reserva",
      error,
      reserva,
    });
  }

  function reservaNoEncontrada(res) {
    res.status(404).render("no-encontrado", {
      titulo: "Reserva no encontrada",
      mensaje: "No existe una reserva con ese ID.",
    });
  }

  function exigirIdValido(id) {
    if (!servicioReservas.esIdValido(id)) {
      throw new ErrorEntrada("El id no tiene un formato valido.");
    }
  }

  return {
    mostrarInicio(req, res) {
      res.render("inicio", { titulo: "Inicio" });
    },

    async mostrarEstado(req, res) {
      res.json({
        servicio: "activo",
        reservas: await servicioReservas.contar(),
        solicitudId: res.locals.solicitudId,
      });
    },

    async listarReservas(req, res) {
      const criterios = leerCriterios(req.query);
      const resultado = await servicioReservas.buscar(criterios);

      const hayPagina = resultado.datos.length > 0;
      const fueraDeRango = resultado.total > 0 && !hayPagina;

      res.render("reservas/lista", {
        titulo: "Listado de Reservas",
        reservas: resultado.datos,
        criterios,
        pagina: resultado.pagina,
        limite: resultado.limite,
        total: resultado.total,
        paginas: resultado.paginas,
        fueraDeRango,
        enlaceAnterior:
          hayPagina && resultado.pagina > 1
            ? armarEnlace(criterios, resultado.pagina - 1)
            : null,
        enlaceSiguiente:
          hayPagina && resultado.pagina < resultado.paginas
            ? armarEnlace(criterios, resultado.pagina + 1)
            : null,
        enlacePrimera: armarEnlace(criterios, 1),
        salasPermitidas,
      });
    },

    mostrarFormularioNueva(req, res) {
      mostrarFormulario(res, 200, null, {});
    },

    async mostrarDetalle(req, res) {
      const id = req.params.id;
      const reserva = servicioReservas.esIdValido(id)
        ? await servicioReservas.obtenerPorId(id)
        : null;

      if (!reserva) {
        return reservaNoEncontrada(res);
      }

      res.render("reservas/detalle", {
        titulo: "Detalle de Reserva",
        reserva,
      });
    },

    async crearReserva(req, res) {
      const valores = valoresParaFormulario(req.body);
      const resultado = extraerDatosReserva(req.body);

      if (resultado.error) {
        return mostrarFormulario(res, 400, resultado.error, valores);
      }

      try {
        await servicioReservas.crear(resultado.datos);
      } catch (error) {
        if (error.name === "ValidationError") {
          const mensajes = Object.values(error.errors).map((e) => e.message);
          return mostrarFormulario(res, 400, mensajes.join(". "), valores);
        }
        throw error;
      }

      res.redirect("/reservas");
    },

    async mostrarFormularioEditar(req, res) {
      const id = req.params.id;
      exigirIdValido(id);

      const reserva = await servicioReservas.obtenerPorId(id);
      if (!reserva) {
        return reservaNoEncontrada(res);
      }

      mostrarEdicion(res, 200, null, id, valoresParaFormulario(reserva));
    },

    async guardarEdicion(req, res) {
      const id = req.params.id;
      exigirIdValido(id);

      const valores = valoresParaFormulario(req.body);
      res.locals.edicion = { id, valores };

      const resultado = extraerReemplazo(req.body);
      if (resultado.error) {
        return mostrarEdicion(res, 400, resultado.error, id, valores);
      }

      const reserva = await servicioReservas.reemplazar(id, resultado.datos);
      if (!reserva) {
        return reservaNoEncontrada(res);
      }

      res.redirect(303, `/reservas/${id}`);
    },

    async mostrarFormularioEstado(req, res) {
      const id = req.params.id;
      exigirIdValido(id);

      const reserva = await servicioReservas.obtenerPorId(id);
      if (!reserva) {
        return reservaNoEncontrada(res);
      }

      mostrarCambioEstado(res, 200, null, id, { estado: reserva.estado });
    },

    async guardarEstado(req, res) {
      const id = req.params.id;
      exigirIdValido(id);

      const estadoRecibido = req.body ? req.body.estado : "";
      const valores = {
        estado: typeof estadoRecibido === "string" ? estadoRecibido : "",
      };
      res.locals.cambioEstado = { id, valores };

      const resultado = extraerCambioEstado(req.body);
      if (resultado.error) {
        return mostrarCambioEstado(res, 400, resultado.error, id, valores);
      }

      const reserva = await servicioReservas.actualizarParcial(
        id,
        resultado.datos,
      );
      if (!reserva) {
        return reservaNoEncontrada(res);
      }

      res.redirect(303, `/reservas/${id}`);
    },

    async mostrarFormularioEliminar(req, res) {
      const id = req.params.id;
      exigirIdValido(id);

      const reserva = await servicioReservas.obtenerPorId(id);
      if (!reserva) {
        return reservaNoEncontrada(res);
      }

      mostrarEliminar(res, 200, null, reserva);
    },

    async eliminarReserva(req, res) {
      const id = req.params.id;
      exigirIdValido(id);

      const cuerpo = req.body || {};
      const campos = Object.keys(cuerpo);
      const confirmado =
        campos.length === 1 &&
        campos[0] === "confirmar" &&
        cuerpo.confirmar === "si";

      if (!confirmado) {
        const reserva = await servicioReservas.obtenerPorId(id);
        if (!reserva) {
          return reservaNoEncontrada(res);
        }
        return mostrarEliminar(
          res,
          400,
          "Hay que confirmar la eliminacion y no enviar otros campos.",
          reserva,
        );
      }

      const eliminada = await servicioReservas.eliminar(id);
      if (!eliminada) {
        return reservaNoEncontrada(res);
      }

      res.redirect(303, "/reservas");
    },
  };
}

module.exports = {
  crearControladorReservas,
};
