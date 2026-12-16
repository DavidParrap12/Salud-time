// Agenda personal. Fecha y hora se interpretan en la zona local, igual que en el formulario.
const Agenda = (() => {
  const tipos = { CITA: 'Cita médica', EXAMEN: 'Examen', CONTROL: 'Control', VACUNA: 'Vacunación', OTRO: 'Otro' };
  const estados = { PENDIENTE: 'Pendiente', REALIZADO: 'Realizado', CANCELADO: 'Cancelado' };
  const momento = (e) => new Date(e.fecha + 'T' + e.hora).getTime();
  const pendientes = (e) => e.estado === 'PENDIENTE';
  const inicio = document.getElementById('proximosEventos');
  const aviso = document.createElement('div');
  aviso.className = 'aviso-agenda';
  aviso.setAttribute('role', 'status');
  aviso.hidden = true;
  document.querySelector('.welcome-section').after(aviso);

  let eventos = [];
  let version = 0;

  function ficha(e, acciones = '') {
    const fecha = SaludTime.formatearFecha(e.fecha);
    const hora = SaludTime.formatearHora(e.hora);
    const lugar = e.lugar ? ' · ' + SaludTime.escapar(e.lugar) : '';
    const pasado = pendientes(e) && momento(e) < Date.now() - 59999;
    const etiqueta = pasado ? 'Sin confirmar' : estados[e.estado];
    return `<article class="evento" data-evento="${e.id_evento}">
      <div class="evento-hora"><strong>${hora}</strong><span>${fecha}</span></div>
      <div class="med-info">
        <div class="med-dose">${tipos[e.tipo]} · ${etiqueta}</div>
        <div class="med-name">${SaludTime.escapar(e.titulo)}</div>
        <div class="med-dose">${e.aviso_minutos === 1440 ? 'Aviso 1 día antes' : 'Aviso ' + e.aviso_minutos + ' min antes'}${lugar}</div>
        ${acciones}
      </div>
    </article>`;
  }

  function pintarAvisos() {
    const ahora = Date.now();
    const proximos = eventos.filter(e => pendientes(e) && momento(e) + 60000 > ahora);
    const activos = proximos.filter(e => momento(e) - e.aviso_minutos * 60000 <= ahora);
    aviso.hidden = !activos.length;
    const contenido = activos.map(e => {
      const cuando = e.fecha === SaludTime.fechaISO() ? 'Hoy' : SaludTime.formatearFecha(e.fecha);
      return `<a href="recordatorios.html#agenda"><strong>${cuando} a las ${SaludTime.formatearHora(e.hora)}</strong> · ${SaludTime.escapar(e.titulo)}${e.lugar ? ' · ' + SaludTime.escapar(e.lugar) : ''}</a>`;
    }).join('');
    if (aviso.innerHTML !== contenido) aviso.innerHTML = contenido;
    if (inicio) {
      const fichas = proximos.slice(0, 3).map(e => ficha(e)).join('') ||
        '<p class="muted">No hay eventos próximos. Añade una cita, examen o control desde tu agenda.</p>';
      if (inicio.innerHTML !== fichas) inicio.innerHTML = fichas;
    }
  }

  function publicar(lista) {
    eventos = lista;
    pintarAvisos();
    document.dispatchEvent(new CustomEvent('agendaActualizada'));
  }

  async function cargar() {
    const peticion = ++version;
    try {
      const lista = await SaludTime.api('/agenda');
      if (peticion === version) publicar(lista);
    } catch (error) {
      if (peticion !== version) return;
      const destino = inicio || document.getElementById('listaEventos');
      if (destino && !eventos.length) destino.textContent = 'No se pudo cargar la agenda.';
      SaludTime.mostrarMensaje(document.getElementById('mensajeAgenda') || 'mensaje', error.message);
    }
  }

  function guardar(evento) {
    version++;
    const lista = eventos.filter(e => e.id_evento !== evento.id_evento);
    lista.push(evento);
    publicar(lista.sort((a, b) => momento(a) - momento(b)));
  }

  if (SaludTime.token()) {
    cargar();
    window.setInterval(() => {
      if (eventos.length && !document.hidden) pintarAvisos();
    }, 15000);
    window.addEventListener('storage', event => {
      if (event.key === 'saludtime_token') window.location.reload();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) cargar();
    });
  }
  return { tipos, ficha, guardar, lista: () => eventos };
})();
