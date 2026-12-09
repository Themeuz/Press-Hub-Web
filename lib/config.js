// lib/config.js
// Lê e valida a configuração vinda de variáveis de ambiente.
// Funções puras que recebem o valor da variável: testáveis sem tocar em process.env.
// Valor inválido lança erro: melhor o servidor não subir do que subir mal configurado.

const DEFAULT_PORT = 3000;

function parsePort(value) {
  if (value === undefined || value === '') return DEFAULT_PORT;

  const port = Number(value);
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new Error(`PORT inválida: "${value}". Use um inteiro entre 1 e 65535.`);
  }
  return port;
}

// Cada item precisa ser uma origem exata (protocolo + host + porta opcional),
// igual ao cabeçalho Origin enviado pelo navegador. Ex.: http://localhost:5173
function parseCorsOrigins(value) {
  if (!value) return [];

  const origins = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((origin) => {
      let parsed;
      try {
        parsed = new URL(origin);
      } catch {
        parsed = null;
      }
      const isHttp = parsed && (parsed.protocol === 'http:' || parsed.protocol === 'https:');
      if (!isHttp || parsed.origin !== origin) {
        throw new Error(
          `CORS_ORIGIN inválida: "${origin}". Use origens exatas separadas por vírgula, ex.: http://localhost:5173`
        );
      }
      return origin;
    });

  // Definida, mas só com vírgulas/espaços: provavelmente um erro de digitação.
  if (origins.length === 0) {
    throw new Error(`CORS_ORIGIN inválida: "${value}" não contém nenhuma origem.`);
  }
  return origins;
}

// Cada parser é exportado separadamente: o app.js só precisa do CORS e o
// server.js só da porta, assim uma variável não derruba quem não a usa.
module.exports = { parsePort, parseCorsOrigins };
