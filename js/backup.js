// ============================================================
//  BACKUP — gera um arquivo com todos os dados e compartilha
//  (Drive, WhatsApp, e-mail...); restaurar lê esse arquivo de volta
// ============================================================

// Fica fora de "dados" para não ser trocado ao restaurar
const CHAVE_BACKUP = "farol-ultimo-backup";
const DIAS_LEMBRETE = 15;

function ultimoBackup() {
  return localStorage.getItem(CHAVE_BACKUP); // "AAAA-MM-DD" ou null
}

function diasSemBackup() {
  const ultimo = ultimoBackup();
  if (!ultimo) return null;
  return Math.round((new Date(hojeTexto() + "T12:00") - new Date(ultimo + "T12:00")) / 86400000);
}

// Lembrete no Início: sem backup há 15 dias ou mais (ou nunca feito, se já há lançamentos)
function precisaLembrarBackup() {
  const dias = diasSemBackup();
  if (dias === null) return dados.lancamentos.length > 0;
  return dias >= DIAS_LEMBRETE;
}

function mostrarAvisoBackup() {
  const $a = document.getElementById("aviso-backup");
  if (!precisaLembrarBackup()) { $a.innerHTML = ""; return; }
  const dias = diasSemBackup();
  $a.innerHTML = `
    <section class="cartao aviso-backup">
      <p>💾 ${dias === null ? "Você ainda não fez nenhum backup" : `Faz ${dias} dias sem backup`}</p>
      <button class="botao mini" id="backup-agora">Fazer agora</button>
    </section>`;
  document.getElementById("backup-agora").onclick = () => fazerBackup(telaInicio);
}

// Android só compartilha alguns tipos de arquivo; texto puro é aceito em todos
async function fazerBackup(aoTerminar) {
  const hoje = hojeTexto();
  const conteudo = JSON.stringify({ app: "farol", versao: 1, criado: new Date().toISOString(), dados });
  const nome = `farol-backup-${hoje}.txt`;
  const arquivo = new File([conteudo], nome, { type: "text/plain" });

  try {
    if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
      await navigator.share({ files: [arquivo], title: "Backup do Farol" });
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(arquivo);
      a.download = nome;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  } catch (e) {
    if (e.name !== "AbortError") avisoRapido("Não foi possível fazer o backup");
    return; // cancelou o compartilhamento: não conta como backup
  }

  localStorage.setItem(CHAVE_BACKUP, hoje);
  aoTerminar();
  avisoRapido("Backup feito ✅");
}

function escolherArquivoBackup() {
  const input = document.createElement("input");
  input.type = "file"; // sem filtro de tipo: no Android o filtro esconde arquivos vindos do WhatsApp/Drive
  input.onchange = async () => {
    const arq = input.files[0];
    if (!arq) return;
    let backup;
    try {
      backup = JSON.parse(await arq.text());
    } catch (e) {
      backup = null;
    }
    if (!backup || backup.app !== "farol" || !Array.isArray(backup.dados?.lancamentos)) {
      avisoRapido("Esse arquivo não é um backup do Farol");
      return;
    }
    confirmarRestaurar(backup);
  };
  input.click();
}

function confirmarRestaurar(backup) {
  const criado = backup.criado ? dataCompleta(backup.criado.slice(0, 10)) : "data desconhecida";
  const fundo = document.createElement("div");
  fundo.className = "painel-fundo";
  fundo.innerHTML = `<div class="painel">
    <h3>Restaurar backup?</h3>
    <p>Backup de <strong>${criado}</strong> com <strong>${backup.dados.lancamentos.length}</strong> lançamentos.</p>
    <p class="gasto">Todos os dados atuais do app serão trocados pelos do backup.</p>
    <button class="botao perigo" data-sim>Restaurar</button>
    <button class="botao secundario" data-nao>Cancelar</button>
  </div>`;
  document.body.appendChild(fundo);

  const fechar = () => fundo.remove();
  fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); });
  fundo.querySelector("[data-nao]").onclick = fechar;
  fundo.querySelector("[data-sim]").onclick = () => {
    localStorage.setItem(CHAVE, JSON.stringify(backup.dados));
    dados = carregar();
    gerarRecorrentes();
    atualizarMenu();
    fechar();
    abrir("inicio");
    avisoRapido("Backup restaurado ✅");
  };
}

// ---------- Tela de Ajustes (⚙️ no topo do Início) ----------
function telaAjustes() {
  const ultimo = ultimoBackup();
  $tela.innerHTML = `
    <h1>⚙️ Ajustes</h1>

    <section class="cartao">
      <h2>Backup</h2>
      <p class="suave">Gera um arquivo com todos os seus dados para guardar no Google Drive, WhatsApp ou e-mail. Se trocar de celular ou limpar o navegador, é só restaurar.</p>
      <button class="botao largo" id="fazer-backup">💾 Fazer backup</button>
      <button class="botao secundario largo" id="restaurar">📂 Restaurar backup</button>
      <p class="suave">Último backup: ${ultimo ? dataCompleta(ultimo) : "nenhum ainda"}</p>
    </section>

    <section class="cartao">
      <h2>Começar do zero</h2>
      <p class="suave">Apaga todos os lançamentos, contas, entradas fixas e a Caderneta, deixando o Farol como no primeiro dia. Não tem volta: faça um backup antes, se quiser guardar.</p>
      <button class="botao perigo largo" id="zerar">🗑️ Apagar tudo e começar do zero</button>
    </section>

    <div style="text-align:center"><button class="link" id="voltar">voltar para o início</button></div>`;

  document.getElementById("fazer-backup").onclick = () => fazerBackup(telaAjustes);
  document.getElementById("restaurar").onclick = escolherArquivoBackup;
  document.getElementById("zerar").onclick = confirmarZerar;
  document.getElementById("voltar").onclick = () => abrir("inicio");
}

// "Configuração de fábrica": aviso com Sim / Não
function confirmarZerar() {
  const total = dados.lancamentos.length;
  const fundo = document.createElement("div");
  fundo.className = "painel-fundo";
  fundo.innerHTML = `<div class="painel">
    <h3>Apagar tudo?</h3>
    <p>Somem <strong>${total}</strong> lançamento(s), as contas, as entradas fixas, os recorrentes e a Caderneta.</p>
    <p class="gasto">Isso não pode ser desfeito.</p>
    <button class="botao perigo" data-sim>Sim, apagar tudo</button>
    <button class="botao secundario" data-nao>Não</button>
  </div>`;
  document.body.appendChild(fundo);

  const fechar = () => fundo.remove();
  fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); });
  fundo.querySelector("[data-nao]").onclick = fechar;

  fundo.querySelector("[data-sim]").onclick = () => {
    localStorage.removeItem(CHAVE);
    localStorage.removeItem(CHAVE_BACKUP);
    dados = carregar();
    atualizarMenu();
    fechar();
    abrir("inicio");
    avisoRapido("Farol zerado. Começando do zero ✅");
  };
}
