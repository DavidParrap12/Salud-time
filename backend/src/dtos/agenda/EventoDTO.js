const BaseDTO = require('../BaseDTO');

class EventoDTO extends BaseDTO {
  constructor(data) {
    super();
    this.tipo = data.tipo;
    this.titulo = BaseDTO.texto(data.titulo);
    this.fecha = data.fecha;
    // La consulta de PostgreSQL devuelve HH:MM:SS y el formulario trabaja en minutos.
    this.hora = typeof data.hora === 'string' ? data.hora.replace(/^(\d\d:\d\d):00$/, '$1') : data.hora;
    this.lugar = BaseDTO.texto(data.lugar) ?? null;
    this.aviso_minutos = data.aviso_minutos;
  }

  static rules() {
    return {
      tipo: { required: true, type: 'enum', values: ['CITA', 'EXAMEN', 'CONTROL', 'VACUNA', 'OTRO'], message: 'Selecciona un tipo de evento válido.' },
      titulo: { required: true, type: 'string', max: 120, message: 'Escribe un título de hasta 120 caracteres.' },
      fecha: { required: true, type: 'date', message: 'Revisa la fecha del evento.' },
      hora: { required: true, type: 'time', max: 5, message: 'Indica la hora en formato HH:MM.' },
      lugar: { type: 'string', max: 180, message: 'El lugar admite hasta 180 caracteres.' },
      aviso_minutos: { required: true, type: 'enum', values: [15, 30, 60, 120, 1440], message: 'Selecciona la anticipación del aviso.' }
    };
  }
}

class EstadoEventoDTO extends BaseDTO {
  constructor(data) {
    super();
    this.estado = data.estado;
  }

  static rules() {
    return { estado: { required: true, type: 'enum', values: ['PENDIENTE', 'REALIZADO', 'CANCELADO'] } };
  }
}

module.exports = { EventoDTO, EstadoEventoDTO };
