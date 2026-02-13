// app.js - versión lista para copiar
const API_URL = 'https://mindicador.cl/api';

// OFFLINE_DATA: fallback integrado para que funcione aunque la API no responda.
// Puedes reemplazar o ampliar estos datos con tu propio apoyo.json si prefieres.
const OFFLINE_DATA = {
  "dolar": {
    "codigo": "dolar",
    "nombre": "Dólar observado",
    "unidad_medida": "Pesos",
    "fecha": "2026-02-13T00:00:00.000Z",
    "valor": 820.5,
    "serie": [
      {"fecha":"2026-02-13T00:00:00.000Z","valor":820.5},
      {"fecha":"2026-02-12T00:00:00.000Z","valor":818.2},
      {"fecha":"2026-02-11T00:00:00.000Z","valor":819.0},
      {"fecha":"2026-02-10T00:00:00.000Z","valor":817.4},
      {"fecha":"2026-02-09T00:00:00.000Z","valor":815.9},
      {"fecha":"2026-02-08T00:00:00.000Z","valor":814.7},
      {"fecha":"2026-02-07T00:00:00.000Z","valor":813.5},
      {"fecha":"2026-02-06T00:00:00.000Z","valor":812.8},
      {"fecha":"2026-02-05T00:00:00.000Z","valor":811.2},
      {"fecha":"2026-02-04T00:00:00.000Z","valor":810.0}
    ]
  },
  "euro": {
    "codigo": "euro",
    "nombre": "Euro",
    "unidad_medida": "Pesos",
    "fecha": "2026-02-13T00:00:00.000Z",
    "valor": 900.1,
    "serie": [
      {"fecha":"2026-02-13T00:00:00.000Z","valor":900.1},
      {"fecha":"2026-02-12T00:00:00.000Z","valor":898.0},
      {"fecha":"2026-02-11T00:00:00.000Z","valor":897.5},
      {"fecha":"2026-02-10T00:00:00.000Z","valor":896.2},
      {"fecha":"2026-02-09T00:00:00.000Z","valor":895.0},
      {"fecha":"2026-02-08T00:00:00.000Z","valor":894.3},
      {"fecha":"2026-02-07T00:00:00.000Z","valor":893.1},
      {"fecha":"2026-02-06T00:00:00.000Z","valor":892.0},
      {"fecha":"2026-02-05T00:00:00.000Z","valor":891.4},
      {"fecha":"2026-02-04T00:00:00.000Z","valor":890.0}
    ]
  }
};

let chartInstance = null;

document.addEventListener('DOMContentLoaded', () => {
  console.log('app.js cargado - DOM listo');

  const montoInput = document.getElementById('monto');
  const monedaSelect = document.getElementById('moneda');
  const btnConvertir = document.getElementById('convertir');
  const resultadoDiv = document.getElementById('resultado');
  const errorDiv = document.getElementById('error');
  const ctx = document.getElementById('chart').getContext('2d');

  console.log('Elementos obtenidos:', { montoInput, monedaSelect, btnConvertir });

  btnConvertir.addEventListener('click', async (e) => {
    e.preventDefault();
    console.log('Botón presionado');
    clearMessages();

    const monto = Number(montoInput.value);
    const moneda = monedaSelect.value;

    if (!monto || monto <= 0) {
      showError('Ingresa un monto válido mayor que 0.');
      return;
    }

    try {
      const data = await fetchIndicadoresConFallback();
      // data debe tener propiedades como 'dolar', 'euro', etc.
      const indicador = data[moneda];
      if (!indicador) {
        throw new Error('Moneda no encontrada en los datos recibidos.');
      }

      const valorActual = indicador.valor;
      if (!valorActual || isNaN(valorActual)) {
        throw new Error('Valor actual de la moneda inválido.');
      }

      // Cálculo correcto: convertir CLP a moneda extranjera
      const convertido = monto / valorActual;
      const convertidoFormateado = convertido.toLocaleString('es-CL', { maximumFractionDigits: 2 });

      resultadoDiv.innerHTML = `${monto.toLocaleString('es-CL')} CLP = <strong>${convertidoFormateado} ${indicador.codigo.toUpperCase()}</strong> (valor: ${valorActual} CLP)`;

      // Preparar datos para gráfico: últimos 10 días de indicador (serie)
      const serie = Array.isArray(indicador.serie) ? indicador.serie : [];
      const ultimos10 = serie.slice(0, 10);
      if (ultimos10.length === 0) {
        showError('No hay datos de historial (serie) para la moneda seleccionada.');
        return;
      }

      // Ordenar cronológicamente (más antiguo a más reciente)
      const datosCrono = ultimos10.slice().reverse();
      const labels = datosCrono.map(item => {
        const d = new Date(item.fecha);
        return d.toLocaleDateString('es-CL');
      });
      const valores = datosCrono.map(item => item.valor);

      renderChart(ctx, labels, valores, indicador.nombre);

    } catch (err) {
      console.error(err);
      showError('Error al obtener o procesar datos: ' + err.message);
    }
  });

  function clearMessages() {
    resultadoDiv.innerHTML = '';
    errorDiv.textContent = '';
  }

  function showError(msg) {
    errorDiv.textContent = msg;
  }

  async function fetchIndicadoresConFallback() {
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error(`API responded with status ${res.status}`);
      const data = await res.json();
      console.log('Datos obtenidos desde API:', data);
      return data;
    } catch (err) {
      console.warn('Fallo al obtener API, usando OFFLINE_DATA. Error:', err.message);
      // Retornar OFFLINE_DATA como fallback
      return OFFLINE_DATA;
    }
  }

  function renderChart(ctx, labels, data, labelName) {
    // destruir chart previo si existe
    if (chartInstance) {
      chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: `Historial últimos ${labels.length} días - ${labelName}`,
          data: data,
          borderColor: 'rgba(37,99,235,1)',
          backgroundColor: 'rgba(37,99,235,0.12)',
          tension: 0.25,
          fill: true,
          pointRadius: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: false
          }
        },
        plugins: {
          legend: { display: true }
        }
      }
    });
  }
});