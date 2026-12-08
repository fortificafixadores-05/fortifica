/**
 * Fortifica Fixadores · Área administrativa do catálogo
 *
 * Este script fica dentro da planilha do catálogo (Extensões > Apps Script) e é publicado
 * como App da Web. O site lê os produtos daqui no build, e a página /admin/ grava aqui.
 *
 * Propriedades do script (Configurações do projeto > Propriedades do script):
 *   ADMIN_PASSWORD      senha da área admin. Nunca vai para o código do site.
 *   VERCEL_DEPLOY_HOOK  (opcional) URL do Deploy Hook da Vercel. Depois de salvar,
 *                       o script chama essa URL e o site é publicado de novo sozinho.
 *
 * Primeira vez: rode a função configurar() uma vez no editor para criar as abas,
 * a pasta de fotos no Drive e autorizar o acesso.
 */

var ABA_PRODUTOS = "PRODUTOS";
var ABA_CONFIG = "CONFIGURACOES";

var COLUNAS = [
  "ID", "Linha", "Nome do produto", "Código base", "Descrição curta", "Descrição completa",
  "Imagem", "Bitolas", "Comprimentos", "Acabamentos", "Informações técnicas",
  "Aplicações", "Relacionados", "Ativo", "Ordem"
];

// Chave interna do site -> nome da linha na aba CONFIGURACOES
var CONFIG_CHAVES = {
  whatsapp: "WhatsApp",
  telefone: "Telefone",
  email: "E-mail",
  instagram: "Instagram",
  horario: "Horário de atendimento"
};

var LINHAS_VALIDAS = ["parafuso", "barra", "porca", "arruela"];


// ---------------------------------------------------------------- leitura

function doGet(e) {
  try {
    var p = (e && e.parameter) || {};

    if (p.action === "upload_result") {
      var uploadId = String(p.uploadId || "");
      var r = uploadId ? CacheService.getScriptCache().get("upload_" + uploadId) : null;
      return r
        ? ContentService.createTextOutput(r).setMimeType(ContentService.MimeType.JSON)
        : jsonOutput({ status: "pendente" });
    }

    return jsonOutput({
      status: "sucesso",
      produtos: lerProdutos(),
      configuracoes: lerConfig(),
      atualizadoEm: PropertiesService.getScriptProperties().getProperty("ULTIMA_GRAVACAO") || ""
    });
  } catch (err) {
    return jsonOutput({ status: "erro", mensagem: String(err) });
  }
}

function lerProdutos() {
  var aba = planilha().getSheetByName(ABA_PRODUTOS);
  if (!aba) return [];
  var dados = aba.getDataRange().getValues();
  var produtos = [];

  for (var i = 1; i < dados.length; i++) {
    var c = linhaParaObjeto(dados[0], dados[i]);
    if (!c["ID"] || !c["Nome do produto"]) continue;
    var linha = String(c["Linha"] || "").trim().toLowerCase();
    if (LINHAS_VALIDAS.indexOf(linha) === -1) continue;

    var comprimentos = lista(c["Comprimentos"]);
    produtos.push({
      id: String(c["ID"]).trim(),
      productType: linha,
      name: String(c["Nome do produto"]).trim(),
      baseCode: String(c["Código base"] || "").trim(),
      shortDescription: String(c["Descrição curta"] || ""),
      longDescription: String(c["Descrição completa"] || ""),
      image: String(c["Imagem"] || "").trim(),
      configurableOptions: {
        diameters: lista(c["Bitolas"]),
        lengths: comprimentos.length ? comprimentos : null,
        finishes: lista(c["Acabamentos"])
      },
      technicalInfo: String(c["Informações técnicas"] || "")
        .split("\n")
        .map(function (l) {
          var k = l.indexOf(":");
          return k > 0 ? { label: l.slice(0, k).trim(), value: l.slice(k + 1).trim() } : null;
        })
        .filter(function (x) { return x && x.label; }),
      applicationsList: String(c["Aplicações"] || "").split("\n").map(trim).filter(Boolean),
      relatedProducts: lista(c["Relacionados"]),
      active: String(c["Ativo"] || "SIM").trim().toUpperCase() !== "NÃO",
      order: Number(c["Ordem"]) || i
    });
  }

  produtos.sort(function (a, b) { return a.order - b.order; });
  return produtos;
}

function lerConfig() {
  var aba = planilha().getSheetByName(ABA_CONFIG);
  var config = {};
  if (!aba) return config;
  var dados = aba.getDataRange().getValues();
  var porNome = {};
  for (var i = 1; i < dados.length; i++) porNome[String(dados[i][0])] = dados[i][1];
  Object.keys(CONFIG_CHAVES).forEach(function (k) {
    var v = porNome[CONFIG_CHAVES[k]];
    if (v !== undefined && v !== "") config[k] = String(v);
  });
  return config;
}


// ---------------------------------------------------------------- gravação

function doPost(e) {
  var dados;
  try {
    dados = JSON.parse(e.postData.contents);

    if (dados.action === "login") return entrar(dados);

    if (dados.action === "logout") {
      if (dados.token) CacheService.getScriptCache().remove(PREFIXO_SESSAO + String(dados.token));
      return jsonOutput({ status: "sucesso" });
    }

    exigirSessao(dados);

    if (dados.action === "upload_product_image") return enviarFoto(dados);
    if (dados.action === "salvar_catalogo") return salvarCatalogo(dados);

    throw new Error("Ação não reconhecida.");
  } catch (err) {
    if (dados && dados.action === "upload_product_image" && dados.uploadId) {
      CacheService.getScriptCache().put(
        "upload_" + String(dados.uploadId),
        JSON.stringify({ status: "erro", mensagem: String(err) }),
        600
      );
    }
    return jsonOutput({ status: "erro", mensagem: String(err).replace(/^Error: /, "") });
  }
}

function salvarCatalogo(dados) {
  var produtos = Array.isArray(dados.produtos) ? dados.produtos : [];
  if (!produtos.length) throw new Error("Nenhum produto para salvar.");

  var ids = {};
  var linhas = [COLUNAS];
  produtos.forEach(function (p, i) {
    var id = String(p.id || "").trim();
    if (!id) throw new Error("Há um produto sem ID (linha " + (i + 1) + ").");
    if (ids[id]) throw new Error("ID repetido: " + id);
    ids[id] = true;
    if (LINHAS_VALIDAS.indexOf(p.productType) === -1) throw new Error("Linha inválida em " + id);

    var o = p.configurableOptions || {};
    linhas.push([
      id,
      p.productType,
      String(p.name || ""),
      String(p.baseCode || ""),
      String(p.shortDescription || ""),
      String(p.longDescription || ""),
      String(p.image || ""),
      (o.diameters || []).join("; "),
      (o.lengths || []).join("; "),
      (o.finishes || []).join("; "),
      (p.technicalInfo || []).map(function (t) { return t.label + ": " + t.value; }).join("\n"),
      (p.applicationsList || []).join("\n"),
      (p.relatedProducts || []).join("; "),
      p.active === false ? "NÃO" : "SIM",
      i + 1
    ]);
  });

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = planilha();
    var aba = ss.getSheetByName(ABA_PRODUTOS) || ss.insertSheet(ABA_PRODUTOS);
    aba.clearContents();
    aba.getRange(1, 1, linhas.length, COLUNAS.length).setValues(linhas);
    aba.setFrozenRows(1);

    var cfg = dados.configuracoes || {};
    var abaC = ss.getSheetByName(ABA_CONFIG) || ss.insertSheet(ABA_CONFIG);
    var atual = abaC.getDataRange().getValues();
    var mapa = {};
    for (var i = 1; i < atual.length; i++) if (atual[i][0]) mapa[String(atual[i][0])] = atual[i][1];
    Object.keys(CONFIG_CHAVES).forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(cfg, k)) mapa[CONFIG_CHAVES[k]] = String(cfg[k] || "");
    });
    var linhasC = [["Chave", "Valor"]];
    Object.keys(mapa).forEach(function (k) { linhasC.push([k, mapa[k]]); });
    abaC.clearContents();
    abaC.getRange(1, 1, linhasC.length, 2).setValues(linhasC);

    PropertiesService.getScriptProperties().setProperty("ULTIMA_GRAVACAO", new Date().toISOString());
  } finally {
    lock.releaseLock();
  }

  var publicado = publicarSite();
  return jsonOutput({
    status: "sucesso",
    totalProdutos: produtos.length,
    publicando: publicado,
    mensagem: publicado
      ? "Catálogo salvo. O site está sendo publicado e atualiza em 1 a 2 minutos."
      : "Catálogo salvo na planilha. Falta configurar o VERCEL_DEPLOY_HOOK para publicar sozinho."
  });
}

function publicarSite() {
  var hook = PropertiesService.getScriptProperties().getProperty("VERCEL_DEPLOY_HOOK");
  if (!hook) return false;
  var r = UrlFetchApp.fetch(hook, { method: "post", muteHttpExceptions: true });
  return r.getResponseCode() >= 200 && r.getResponseCode() < 300;
}


// ---------------------------------------------------------------- fotos

function enviarFoto(dados) {
  var uploadId = String(dados.uploadId || "");
  if (!/^[a-zA-Z0-9-]{8,100}$/.test(uploadId)) throw new Error("Identificador de envio inválido.");

  var mime = String(dados.mimeType || "");
  if (["image/jpeg", "image/png", "image/webp"].indexOf(mime) === -1) {
    throw new Error("Use uma imagem JPG, PNG ou WebP.");
  }
  var base64 = String(dados.base64 || "");
  if (!base64 || base64.length > 4500000) throw new Error("Imagem vazia ou grande demais.");

  var ext = mime === "image/png" ? ".png" : mime === "image/webp" ? ".webp" : ".jpg";
  var nome = String(dados.fileName || "produto").replace(/[\\/:*?"<>|#%{}^~\[\]`]/g, "-").slice(0, 80);
  if (!/\.(jpe?g|png|webp)$/i.test(nome)) nome += ext;

  var arquivo = pastaDeFotos().createFile(Utilities.newBlob(Utilities.base64Decode(base64), mime, nome));
  arquivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  var resultado = {
    status: "sucesso",
    fileId: arquivo.getId(),
    imageUrl: "https://lh3.googleusercontent.com/d/" + arquivo.getId()
  };
  CacheService.getScriptCache().put("upload_" + uploadId, JSON.stringify(resultado), 600);
  return jsonOutput(resultado);
}

function pastaDeFotos() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("PASTA_FOTOS_ID");
  if (id) return DriveApp.getFolderById(id);
  var pasta = DriveApp.createFolder("Fotos - Site Fortifica");
  props.setProperty("PASTA_FOTOS_ID", pasta.getId());
  return pasta;
}


// ---------------------------------------------------------------- acesso

var PREFIXO_SESSAO = "sessao_admin_";
var SESSAO_SEGUNDOS = 21600; // 6 horas
var CHAVE_FALHAS = "falhas_login";
var MAX_FALHAS = 10;
var BLOQUEIO_SEGUNDOS = 600;

function entrar(dados) {
  var cache = CacheService.getScriptCache();
  var falhas = Number(cache.get(CHAVE_FALHAS)) || 0;
  if (falhas >= MAX_FALHAS) {
    return jsonOutput({ status: "erro", mensagem: "Muitas tentativas. Aguarde 10 minutos e tente de novo." });
  }
  var senha = PropertiesService.getScriptProperties().getProperty("ADMIN_PASSWORD");
  if (!senha) return jsonOutput({ status: "erro", mensagem: "A senha da área admin ainda não foi configurada no Apps Script." });

  if (!iguais(String(dados.senha || ""), senha)) {
    cache.put(CHAVE_FALHAS, String(falhas + 1), BLOQUEIO_SEGUNDOS);
    return jsonOutput({ status: "erro", mensagem: "Senha incorreta." });
  }
  var token = Utilities.getUuid() + Utilities.getUuid();
  cache.put(PREFIXO_SESSAO + token, "1", SESSAO_SEGUNDOS);
  return jsonOutput({ status: "sucesso", token: token });
}

function exigirSessao(dados) {
  var token = String(dados.token || "");
  if (!token || !CacheService.getScriptCache().get(PREFIXO_SESSAO + token)) {
    throw new Error("Sessão expirada. Entre de novo na área admin.");
  }
}

// Compara sem parar no primeiro caractere diferente, para o tempo de resposta não revelar a senha.
function iguais(a, b) {
  var diff = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}


// ---------------------------------------------------------------- utilidades

/** Rode uma vez no editor: cria as abas, a pasta de fotos e pede as autorizações. */
function configurar() {
  var ss = planilha();
  var aba = ss.getSheetByName(ABA_PRODUTOS) || ss.insertSheet(ABA_PRODUTOS);
  if (aba.getLastRow() === 0) {
    aba.getRange(1, 1, 1, COLUNAS.length).setValues([COLUNAS]);
    aba.setFrozenRows(1);
  }
  var abaC = ss.getSheetByName(ABA_CONFIG) || ss.insertSheet(ABA_CONFIG);
  if (abaC.getLastRow() === 0) abaC.getRange(1, 1, 1, 2).setValues([["Chave", "Valor"]]);
  pastaDeFotos();
  UrlFetchApp.getRequest("https://api.vercel.com"); // pede a permissão de acesso externo
  Logger.log("Pronto. Agora publique como App da Web (Implantar > Nova implantação).");
}

function planilha() {
  var id = PropertiesService.getScriptProperties().getProperty("PLANILHA_ID");
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function linhaParaObjeto(cabecalho, linha) {
  var o = {};
  for (var i = 0; i < cabecalho.length; i++) o[String(cabecalho[i]).trim()] = linha[i];
  return o;
}

function lista(v) {
  return String(v || "").split(/[;\n]/).map(trim).filter(Boolean);
}

function trim(s) { return String(s).trim(); }

function jsonOutput(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
