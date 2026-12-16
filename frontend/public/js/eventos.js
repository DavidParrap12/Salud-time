(function iniciarEventos() {
  if (!SaludTime.exigirSesion()) return;
  const form = document.getElementById('formEvento');
  const campos = form.elements;
  const guardar = form.querySelector('[type=submit]');
  const cancelar = document.getElementById('cancelarEdicion');
  const lista = document.getElementById('listaEventos');
  const filtro = document.getElementById('filtroAgenda');
  const mensaje = document.getElementById('mensajeAgenda');
  let editando = null;

  function mostrarPanel() {
    const agenda = location.hash === '#agenda';
    document.getElementById('panelMedicamentos').hidden = agenda;
    document.getElementById('panelAgenda').hidden = !agenda;
    document.querySelectorAll('.agenda-tabs a').forEach(a => {
      if (a.hash === (agenda ? '#agenda' : '#medicamentos')) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  window.addEventListener('hashchange', mostrarPanel);
  mostrarPanel();
  for (const [tipo, texto] of Object.entries(Agenda.tipos)) {
    campos.tipo.add(new Option(texto, tipo));
  }

  function editar(evento) {
    editando = evento?.id_evento ?? null;
    form.reset();
    campos.fecha.value = SaludTime.fechaISO();
    document.getElementById('tituloEvento').textContent = editando ? 'Editar evento' : 'Nuevo evento';
    guardar.textContent = editando ? 'Guardar cambios' : 'Guardar evento';
    cancelar.hidden = !editando;
    if (evento) {
      for (const campo of ['tipo', 'titulo', 'fecha', 'lugar', 'aviso_minutos']) {
        campos[campo].value = evento[campo] ?? '';
      }
      campos.hora.value = SaludTime.formatearHora(evento.hora);
      campos.titulo.focus();
    }
  }

  function pintar() {
    const pendientes = filtro.value === 'PENDIENTE';
    const eventos = Agenda.lista().filter(e => e.estado === filtro.value);
    if (!pendientes) eventos.reverse();
    const acciones = pendientes
      ? `<button class="btn-small" data-accion="REALIZADO">Marcar realizado</button>
         <button class="btn-small" data-accion="editar">Editar</button>
         <button class="btn-small" data-accion="descargar">Descargar .ics</button>
         <button class="btn-small btn-danger" data-accion="CANCELADO">Cancelar evento</button>`
      : '<button class="btn-small" data-accion="PENDIENTE">Volver a pendientes</button>';
    lista.innerHTML = eventos.map(e => Agenda.ficha(e, '<div class="evento-acciones">' + acciones + '</div>')).join('') ||
      '<p class="empty-state">No hay eventos en esta sección.</p>';
  }

  editar();
  cancelar.addEventListener('click', () => editar());
  filtro.addEventListener('change', pintar);
  document.addEventListener('agendaActualizada', pintar);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    SaludTime.ocultarMensaje(mensaje);
    const datos = Object.fromEntries(new FormData(form));
    datos.aviso_minutos = Number(datos.aviso_minutos);
    if (!datos.titulo.trim() || !datos.fecha || !datos.hora) {
      SaludTime.mostrarMensaje(mensaje, 'Completa el título, la fecha y la hora del evento.');
      return;
    }
    guardar.disabled = true;
    try {
      const resultado = await SaludTime.api(editando ? '/agenda/' + editando : '/agenda', {
        method: editando ? 'PUT' : 'POST', body: datos
      });
      filtro.value = resultado.estado;
      Agenda.guardar(resultado);
      editar();
      SaludTime.mostrarMensaje(mensaje, 'Evento guardado en tu agenda.', 'success');
    } catch (error) {
      SaludTime.mostrarMensaje(mensaje, error.message);
    } finally {
      guardar.disabled = false;
    }
  });

  lista.addEventListener('click', async (event) => {
    const boton = event.target.closest('[data-accion]');
    if (!boton) return;
    const id = Number(boton.closest('[data-evento]').dataset.evento);
    const evento = Agenda.lista().find(e => e.id_evento === id);
    const accion = boton.dataset.accion;
    if (accion === 'editar') return editar(evento);
    if (accion === 'descargar') return descargar(evento);

    boton.disabled = true;
    try {
      const actualizado = await SaludTime.api('/agenda/' + id + '/estado', {
        method: 'PATCH', body: { estado: accion }
      });
      if (editando === id) editar();
      Agenda.guardar(actualizado);
      const destino = filtro.querySelector('option[value="' + accion + '"]').textContent;
      SaludTime.mostrarMensaje(mensaje, 'Evento movido a ' + destino + '.', 'success');
    } catch (error) {
      boton.disabled = false;
      SaludTime.mostrarMensaje(mensaje, error.message);
    }
  });

  function descargar(e) {
    const texto = valor => String(valor ?? '').replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[,;]/g, '\\$&');
    const inicio = e.fecha.replaceAll('-', '') + 'T' + e.hora.slice(0, 5).replace(':', '') + '00';
    const sello = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const lineas = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SaludTime//Agenda//ES',
      'BEGIN:VEVENT', 'UID:evento-' + e.id_evento + '@saludtime', 'DTSTAMP:' + sello,
      'DTSTART:' + inicio, 'SUMMARY:' + texto(e.titulo), 'LOCATION:' + texto(e.lugar),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + texto(e.titulo),
      'TRIGGER:-PT' + e.aviso_minutos + 'M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''
    ];
    // Cada línea de iCalendar admite 75 octetos, sin partir caracteres UTF-8.
    const encoder = new TextEncoder();
    const contenido = lineas.map(linea => {
      let resultado = '';
      let bytes = 0;
      for (const letra of linea) {
        const ancho = encoder.encode(letra).length;
        if (bytes + ancho > 75) {
          resultado += '\r\n ';
          bytes = 1;
        }
        bytes += ancho;
        resultado += letra;
      }
      return resultado;
    }).join('\r\n');
    const enlace = document.createElement('a');
    enlace.download = 'saludtime-' + e.fecha + '.ics';
    enlace.href = URL.createObjectURL(new Blob([contenido], { type: 'text/calendar;charset=utf-8' }));
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  }
})();
