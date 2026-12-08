// ============================================================
//  DATAS E QUINZENAS
//  1ª quinzena: dia 1 ao dia 14. 2ª quinzena: dia 15 ao último dia do mês.
//  Salário fixo quinzenal: dias 1 e 15 (até 08/12/2026 eram 15 e 30).
//  Datas são guardadas como texto "AAAA-MM-DD".
// ============================================================

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

function ultimoDiaDoMes(ano, mes) { // mes: 0-11
  return new Date(ano, mes + 1, 0).getDate();
}

// Dia do 2º pagamento: 30, ou o último dia em fevereiro
function diaSegundoPagamento(ano, mes) {
  return Math.min(30, ultimoDiaDoMes(ano, mes));
}

function paraTexto(data) {
  const m = String(data.getMonth() + 1).padStart(2, "0");
  const d = String(data.getDate()).padStart(2, "0");
  return `${data.getFullYear()}-${m}-${d}`;
}

function deTexto(texto) {
  const [a, m, d] = texto.split("-").map(Number);
  return new Date(a, m - 1, d);
}

function hojeTexto() { return paraTexto(new Date()); }

function somarDias(texto, dias) {
  const d = deTexto(texto);
  d.setDate(d.getDate() + dias);
  return paraTexto(d);
}

// Soma meses mantendo o dia; se o dia não existir (ex.: 31), usa o último dia do mês
function somarMeses(texto, meses) {
  const [a, m, d] = texto.split("-").map(Number);
  const alvo = new Date(a, m - 1 + meses, 1);
  const dia = Math.min(d, ultimoDiaDoMes(alvo.getFullYear(), alvo.getMonth()));
  return paraTexto(new Date(alvo.getFullYear(), alvo.getMonth(), dia));
}

// "2026-10-17" → "17/10/2026"
function dataCompleta(texto) {
  const [a, m, d] = texto.split("-");
  return `${d}/${m}/${a}`;
}

// Retorna { inicio, fim } da quinzena que contém a data (textos AAAA-MM-DD):
// dia 1 a 14, ou dia 15 ao último dia do mês
function quinzenaDe(texto) {
  const d = deTexto(texto);
  const ano = d.getFullYear(), mes = d.getMonth();
  if (d.getDate() < 15) {
    return { inicio: paraTexto(new Date(ano, mes, 1)), fim: paraTexto(new Date(ano, mes, 14)) };
  }
  return { inicio: paraTexto(new Date(ano, mes, 15)), fim: paraTexto(new Date(ano, mes, ultimoDiaDoMes(ano, mes))) };
}

function quinzenaAnterior(q) { return quinzenaDe(somarDias(q.inicio, -1)); }
function quinzenaSeguinte(q) { return quinzenaDe(somarDias(q.fim, 1)); }

// "2026-10-15" → "15/10"
function diaMes(texto) {
  const [, m, d] = texto.split("-");
  return `${d}/${m}`;
}

// Valores são guardados em centavos (inteiros) para evitar erros de arredondamento
const formatoReal = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
function reais(centavos) { return formatoReal.format(centavos / 100); }
