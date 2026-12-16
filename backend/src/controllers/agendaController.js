const { Router } = require('express');
const endpoint = require('../http/endpoint');
const validarId = require('../middlewares/validarId');
const { EventoSalud } = require('../models');
const { EventoDTO, EstadoEventoDTO } = require('../dtos/agenda/EventoDTO');
const { NotFoundError } = require('../errors/AppError');
const { ok, created } = require('../views/response');

const router = Router();

const listar = async ({ usuario }) => {
  const eventos = await EventoSalud.findAll({
    where: { id_usuario: usuario.id_usuario },
    order: [['fecha', 'ASC'], ['hora', 'ASC'], ['id_evento', 'ASC']]
  });
  return ok(eventos);
};

const crear = async ({ usuario, body }) => {
  const evento = await EventoSalud.create({ ...body, id_usuario: usuario.id_usuario });
  return created(evento, 'Evento guardado');
};

// Ambos DTO limitan qué campos se pueden cambiar. El propietario siempre sale del JWT.
const modificar = async ({ usuario, params, body }) => {
  const [cantidad, eventos] = await EventoSalud.update({ ...body }, {
    where: { id_evento: params.id, id_usuario: usuario.id_usuario },
    returning: true
  });
  if (!cantidad) throw new NotFoundError('Evento no encontrado');
  return ok(eventos[0], 'Evento actualizado');
};

router.get('/', endpoint(listar));
router.post('/', endpoint(crear, { body: EventoDTO }));
router.put('/:id', validarId(), endpoint(modificar, { body: EventoDTO }));
router.patch('/:id/estado', validarId(), endpoint(modificar, { body: EstadoEventoDTO }));

module.exports = router;
