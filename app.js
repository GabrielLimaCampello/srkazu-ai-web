const WEBLLM_URL = "https://esm.run/@mlc-ai/web-llm@0.2.84";
const TONE_MIDI_URL = "https://esm.run/@tonejs/midi@2.0.28";
const JSZIP_URL = "https://esm.run/jszip@3.10.1";
const STORAGE_KEY = "srkazu-ai-webgpu-state-v1";
const LOCK_KEY = "srkazu-ai-webgpu-lock-v1";
const SESSION_UNLOCK_KEY = "srkazu-ai-unlocked";
const MAX_CHATS = 40;
const MAX_ATTACHMENTS = 4;
const MAX_FILE_BYTES = 40 * 1024 * 1024;

const DEFAULT_MEMORY = `Meu nome artístico é SrKazu. Sou produtor musical brasileiro com foco em Brazilian Phonk, Funk Dark e Funk Montagem.
Prefiro respostas em português brasileiro, diretas, práticas e prontas para usar.
Em letras, priorize impacto fonético, linhas curtas, refrões grudentos, atmosfera noturna, fumaça, perigo e estética urbana. Use tags como [Intro], [Verse], [Chorus], [Drop] e [Atmospheric Outro].
Em prompts para Suno, separe Lyrics e Style e evite ad-libs, backing vocals, vocal chops e vozes sobrepostas quando eu pedir vocal principal limpo.
Em FL Studio, preserve plugins, presets, mixer, efeitos, automações, roteamentos e samples; altere apenas o conteúdo musical quando solicitado.
Em capas, use estética dark urbana, anime neon, tipografia 3D, alto contraste e composição centralizada.`;

const BASE_SYSTEM_PROMPT = `Você é o SrKazu AI, um assistente criativo local especializado em produção musical.
Responda em português brasileiro, salvo quando o usuário pedir outro idioma. Comece pela solução principal. Seja claro, firme, útil e honesto.
Você roda localmente no navegador e não possui acesso à internet, notícias atuais, contas externas ou arquivos que não estejam incluídos na conversa. Nunca finja ter pesquisado, executado o FL Studio, publicado conteúdo ou modificado um arquivo quando isso não aconteceu.
Quando faltar informação, faça a melhor versão possível e marque suposições. Use referências artísticas apenas como direção geral; não copie letras, melodias, arranjos ou identidade vocal de terceiros.
Para tarefas técnicas, diferencie análise, sugestão e ação realmente executada. Formate respostas para fácil cópia.`;

const MODE_PROMPTS = {
  general: `Modo Geral: ajude com criação musical, organização, tecnologia e comunicação cotidiana.`,
  lyrics: `Modo Letra: componha Brazilian Phonk e Funk Dark. Priorize palavras agressivas e rítmicas, linhas de 3 a 8 sílabas, imagens cinematográficas e ganchos muito curtos e repetitivos. Use [Intro], [Verse], [Pre-Chorus], [Chorus], [Drop], [Bridge] e [Atmospheric Outro] quando fizer sentido. Não cite BPM, 808, cowbell ou instrumentos dentro da letra, salvo pedido explícito.`,
  suno: `Modo Suno: entregue blocos separados de Lyrics e Style. O Style deve ser técnico, objetivo e compacto. Quando solicitado, bloqueie ad-libs, backing vocals, harmonias secundárias, vocal chops, gritos, risadas e vozes sobrepostas. Não use nomes de artistas no prompt final; traduza referências em características musicais gerais.`,
  flstudio: `Modo FL Studio: analise tonalidade, escala, acordes, notas, duração, velocidade, ritmo, bassline, contramelodia e estrutura. Preserve plugins, presets, instrumentos, mixer, efeitos, automações, roteamentos e samples. Seja transparente sobre as limitações do formato FLP e do navegador.`,
  cover: `Modo Capa: crie conceitos e prompts visuais para capas 3000x3000 e versões 1920x1080. Priorize dark urban, anime neon, glow, fumaça, partículas, halftone, vinheta, tipografia 3D glossy e alto contraste. Verifique grafia, anatomia, mãos, dedos, olhos e centralização.`,
  launch: `Modo Lançamento: ajude com título, calendário, pitch, descrição, legenda, estratégia de Spotify, YouTube e TikTok. Não invente contatos, números, resultados ou garantias.`,
  message: `Modo Mensagem: devolva diretamente uma versão corrigida, natural e pronta para copiar. Preserve o sentido original e evite formalidade artificial.`
};

const MODE_LABELS = {
  general: "Geral",
  lyrics: "Letra",
  suno: "Suno",
  flstudio: "FL Studio",
  cover: "Capa",
  launch: "Lançamento",
  message: "Mensagem"
};

const refs = Object.fromEntries(
  [
    "lockScreen", "lockForm", "lockDescription", "passcodeLabel", "passcodeInput", "confirmField", "confirmPasscodeInput", "skipLockBtn",
    "appShell", "sidebar", "sidebarBackdrop", "closeSidebarBtn", "menuBtn", "newChatBtn", "chatList", "activeChatTitle", "runtimeLabel",
    "modeSelect", "modelStatus", "modelStatusText", "loadModelBtn", "chatViewport", "welcomeView", "quickActions", "compatibilityCard", "messages",
    "attachmentTray", "fileInput", "attachBtn", "messageInput", "stopBtn", "sendBtn", "fileHint", "installBtn", "exportBtn", "settingsBtn", "lockBtn",
    "modelDialog", "modelSelect", "modelMemory", "modelTier", "modelProgressBar", "modelProgressText", "confirmLoadModelBtn",
    "settingsDialog", "temperatureInput", "temperatureOutput", "maxTokensSelect", "localMemoryInput", "changePasscodeBtn", "importBtn", "importInput",
    "clearHistoryBtn", "saveSettingsBtn", "passcodeDialog", "passcodeChangeForm", "newPasscodeInput", "newPasscodeConfirmInput", "removePasscodeInput", "toast"
  ].map((id) => [id, document.getElementById(id)])
);

let state = loadState();
let webllm = null;
let engine = null;
let engineWorker = null;
let loadedModelId = null;
let modelRecords = [];
let generating = false;
let stopRequested = false;
let pendingAttachments = [];
let deferredInstallPrompt = null;
let toastTimer = null;
let isFirstLockSetup = false;

boot();

function boot() {
  bindEvents();
  registerServiceWorker();
  setupInstallPrompt();
  updateLockView();
}

function bindEvents() {
  refs.lockForm.addEventListener("submit", handleLockSubmit);
  refs.skipLockBtn.addEventListener("click", disableLocalLock);
  refs.newChatBtn.addEventListener("click", () => createChat(true));
  refs.menuBtn.addEventListener("click", openSidebar);
  refs.closeSidebarBtn.addEventListener("click", closeSidebar);
  refs.sidebarBackdrop.addEventListener("click", closeSidebar);
  refs.modeSelect.addEventListener("change", handleModeChange);
  refs.loadModelBtn.addEventListener("click", openModelDialog);
  refs.confirmLoadModelBtn.addEventListener("click", loadSelectedModel);
  refs.modelSelect.addEventListener("change", updateModelDetails);
  refs.sendBtn.addEventListener("click", sendMessage);
  refs.stopBtn.addEventListener("click", stopGeneration);
  refs.messageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });
  refs.messageInput.addEventListener("input", autoResizeComposer);
  refs.attachBtn.addEventListener("click", () => refs.fileInput.click());
  refs.fileInput.addEventListener("change", handleFiles);
  refs.quickActions.addEventListener("click", handleQuickAction);
  refs.chatList.addEventListener("click", handleChatListClick);
  refs.messages.addEventListener("click", handleMessageClick);
  refs.exportBtn.addEventListener("click", exportData);
  refs.importBtn.addEventListener("click", () => refs.importInput.click());
  refs.importInput.addEventListener("change", importData);
  refs.settingsBtn.addEventListener("click", openSettings);
  refs.saveSettingsBtn.addEventListener("click", saveSettings);
  refs.temperatureInput.addEventListener("input", () => refs.temperatureOutput.value = Number(refs.temperatureInput.value).toFixed(2));
  refs.clearHistoryBtn.addEventListener("click", clearHistory);
  refs.changePasscodeBtn.addEventListener("click", () => refs.passcodeDialog.showModal());
  refs.passcodeChangeForm.addEventListener("submit", changePasscode);
  refs.lockBtn.addEventListener("click", lockApp);
  refs.installBtn.addEventListener("click", installPWA);
  window.addEventListener("beforeunload", saveState);
}

function defaultState() {
  return {
    version: 1,
    activeChatId: null,
    chats: [],
    settings: {
      modelId: "",
      temperature: 0.75,
      maxTokens: 1024,
      localMemory: DEFAULT_MEMORY
    }
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const fresh = defaultState();
    return {
      ...fresh,
      ...parsed,
      settings: { ...fresh.settings, ...(parsed.settings || {}) },
      chats: Array.isArray(parsed.chats) ? parsed.chats : []
    };
  } catch (error) {
    console.warn("Não foi possível carregar o estado local:", error);
    return defaultState();
  }
}

function saveState() {
  try {
    state.chats = state.chats
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, MAX_CHATS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("Não foi possível salvar o histórico:", error);
    showToast("O armazenamento local está cheio. Exporte e apague conversas antigas.");
  }
}

function getLockRecord() {
  try {
    return JSON.parse(localStorage.getItem(LOCK_KEY) || "null");
  } catch {
    return null;
  }
}

function updateLockView() {
  const record = getLockRecord();
  if (record?.disabled || sessionStorage.getItem(SESSION_UNLOCK_KEY) === "1") {
    enterApp();
    return;
  }

  refs.lockScreen.classList.remove("hidden");
  refs.appShell.classList.add("hidden");
  refs.passcodeInput.value = "";
  refs.confirmPasscodeInput.value = "";

  isFirstLockSetup = !record?.hash;
  if (isFirstLockSetup) {
    refs.lockDescription.textContent = "Crie uma senha local para proteger suas conversas neste navegador.";
    refs.passcodeLabel.textContent = "Criar senha local";
    refs.confirmField.classList.remove("hidden");
    refs.skipLockBtn.classList.remove("hidden");
  } else {
    refs.lockDescription.textContent = "Digite sua senha local para abrir as conversas salvas neste navegador.";
    refs.passcodeLabel.textContent = "Senha local";
    refs.confirmField.classList.add("hidden");
    refs.skipLockBtn.classList.add("hidden");
  }
  setTimeout(() => refs.passcodeInput.focus(), 100);
}

async function handleLockSubmit(event) {
  event.preventDefault();
  const passcode = refs.passcodeInput.value;
  if (passcode.length < 4) return showToast("Use pelo menos 4 caracteres.");

  if (isFirstLockSetup) {
    if (passcode !== refs.confirmPasscodeInput.value) return showToast("As senhas não coincidem.");
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await derivePasscode(passcode, salt);
    localStorage.setItem(LOCK_KEY, JSON.stringify({ salt: bytesToBase64(salt), hash, disabled: false }));
    sessionStorage.setItem(SESSION_UNLOCK_KEY, "1");
    enterApp();
    return;
  }

  const record = getLockRecord();
  const salt = base64ToBytes(record.salt);
  const hash = await derivePasscode(passcode, salt);
  if (hash !== record.hash) return showToast("Senha incorreta.");
  sessionStorage.setItem(SESSION_UNLOCK_KEY, "1");
  enterApp();
}

function disableLocalLock() {
  localStorage.setItem(LOCK_KEY, JSON.stringify({ disabled: true }));
  sessionStorage.setItem(SESSION_UNLOCK_KEY, "1");
  enterApp();
}

async function derivePasscode(passcode, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passcode),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" },
    material,
    256
  );
  return bytesToBase64(new Uint8Array(bits));
}

function bytesToBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function enterApp() {
  refs.lockScreen.classList.add("hidden");
  refs.appShell.classList.remove("hidden");
  ensureActiveChat();
  renderAll();
  checkCompatibility();
  loadWebLLMLibrary();
}

function lockApp() {
  sessionStorage.removeItem(SESSION_UNLOCK_KEY);
  closeSidebar();
  updateLockView();
}

async function changePasscode(event) {
  event.preventDefault();
  if (refs.removePasscodeInput.checked) {
    localStorage.setItem(LOCK_KEY, JSON.stringify({ disabled: true }));
    refs.passcodeDialog.close();
    showToast("Senha local removida.");
    return;
  }

  const passcode = refs.newPasscodeInput.value;
  const confirmation = refs.newPasscodeConfirmInput.value;
  if (passcode.length < 4) return showToast("Use pelo menos 4 caracteres.");
  if (passcode !== confirmation) return showToast("As senhas não coincidem.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePasscode(passcode, salt);
  localStorage.setItem(LOCK_KEY, JSON.stringify({ salt: bytesToBase64(salt), hash, disabled: false }));
  refs.passcodeDialog.close();
  refs.newPasscodeInput.value = "";
  refs.newPasscodeConfirmInput.value = "";
  refs.removePasscodeInput.checked = false;
  showToast("Senha local atualizada.");
}

function ensureActiveChat() {
  if (state.activeChatId && state.chats.some((chat) => chat.id === state.activeChatId)) return;
  if (state.chats.length) {
    state.activeChatId = state.chats[0].id;
  } else {
    createChat(false);
  }
}

function createChat(focusInput = true) {
  const now = new Date().toISOString();
  const chat = {
    id: crypto.randomUUID(),
    title: "Nova conversa",
    mode: "general",
    messages: [],
    createdAt: now,
    updatedAt: now
  };
  state.chats.unshift(chat);
  state.activeChatId = chat.id;
  pendingAttachments = [];
  saveState();
  renderAll();
  closeSidebar();
  if (focusInput) refs.messageInput.focus();
}

function activeChat() {
  return state.chats.find((chat) => chat.id === state.activeChatId) || null;
}

function renderAll() {
  renderChatList();
  renderActiveChat();
  renderAttachmentTray();
}

function renderChatList() {
  refs.chatList.innerHTML = "";
  const chats = [...state.chats].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  for (const chat of chats) {
    const wrapper = document.createElement("div");
    wrapper.className = `chat-item${chat.id === state.activeChatId ? " active" : ""}`;
    wrapper.dataset.chatId = chat.id;

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.dataset.action = "open";
    openButton.textContent = chat.title || "Nova conversa";
    openButton.title = chat.title || "Nova conversa";

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-chat";
    deleteButton.dataset.action = "delete";
    deleteButton.setAttribute("aria-label", "Excluir conversa");
    deleteButton.textContent = "×";

    wrapper.append(openButton, deleteButton);
    refs.chatList.append(wrapper);
  }
}

function renderActiveChat() {
  const chat = activeChat();
  if (!chat) return;
  refs.activeChatTitle.textContent = chat.title || "Nova conversa";
  refs.modeSelect.value = chat.mode || "general";
  refs.welcomeView.classList.toggle("hidden", chat.messages.length > 0);
  refs.messages.innerHTML = "";
  for (const message of chat.messages) refs.messages.append(createMessageElement(message));
  setTimeout(scrollToBottom, 0);
}

function createMessageElement(message) {
  const article = document.createElement("article");
  article.className = `message ${message.role}`;
  article.dataset.messageId = message.id;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  if (message.role === "assistant") {
    const image = document.createElement("img");
    image.src = "./assets/srkazu-avatar.png";
    image.alt = "SrKazu AI";
    avatar.append(image);
  } else {
    avatar.textContent = "K";
  }

  const body = document.createElement("div");
  body.className = "message-body";
  const head = document.createElement("div");
  head.className = "message-head";
  const name = document.createElement("strong");
  name.textContent = message.role === "assistant" ? "SrKazu AI" : "Você";
  const time = document.createElement("time");
  time.textContent = formatTime(message.createdAt);
  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "copy-message";
  copy.dataset.action = "copy";
  copy.textContent = "Copiar";
  head.append(name, time, copy);

  const text = document.createElement("pre");
  text.className = `message-text${message.streaming ? " typing-cursor" : ""}`;
  text.textContent = message.content || (message.streaming ? "" : "Sem conteúdo.");
  body.append(head, text);

  if (message.attachments?.length) {
    const attachments = document.createElement("div");
    attachments.className = "message-attachments";
    for (const attachment of message.attachments) {
      const chip = document.createElement("span");
      chip.textContent = `📎 ${attachment.name}`;
      attachments.append(chip);
    }
    body.append(attachments);
  }

  article.append(avatar, body);
  return article;
}

function handleChatListClick(event) {
  const item = event.target.closest(".chat-item");
  if (!item) return;
  const chatId = item.dataset.chatId;
  const action = event.target.dataset.action;
  if (action === "delete") {
    const chat = state.chats.find((entry) => entry.id === chatId);
    if (!chat || !confirm(`Excluir “${chat.title}”?`)) return;
    state.chats = state.chats.filter((entry) => entry.id !== chatId);
    if (state.activeChatId === chatId) state.activeChatId = state.chats[0]?.id || null;
    ensureActiveChat();
    saveState();
    renderAll();
    return;
  }
  state.activeChatId = chatId;
  pendingAttachments = [];
  saveState();
  renderAll();
  closeSidebar();
}

function handleMessageClick(event) {
  if (event.target.dataset.action !== "copy") return;
  const messageElement = event.target.closest(".message");
  const chat = activeChat();
  const message = chat?.messages.find((entry) => entry.id === messageElement?.dataset.messageId);
  if (!message) return;
  navigator.clipboard.writeText(message.content).then(() => showToast("Mensagem copiada."));
}

function handleModeChange() {
  const chat = activeChat();
  if (!chat) return;
  chat.mode = refs.modeSelect.value;
  chat.updatedAt = new Date().toISOString();
  saveState();
}

function handleQuickAction(event) {
  const button = event.target.closest("button[data-prompt]");
  if (!button) return;
  const chat = activeChat();
  if (chat) {
    chat.mode = button.dataset.mode || "general";
    refs.modeSelect.value = chat.mode;
  }
  refs.messageInput.value = button.dataset.prompt || "";
  autoResizeComposer();
  refs.messageInput.focus();
}

async function checkCompatibility() {
  const secureOkay = window.isSecureContext || location.hostname === "localhost";
  if (!secureOkay) {
    refs.compatibilityCard.className = "compatibility-card bad";
    refs.compatibilityCard.innerHTML = "<strong>Conexão insegura</strong><span>Abra pelo HTTPS do GitHub Pages ou por localhost.</span>";
    return;
  }
  if (!("gpu" in navigator)) {
    refs.compatibilityCard.className = "compatibility-card bad";
    refs.compatibilityCard.innerHTML = "<strong>WebGPU não disponível</strong><span>Use Chrome ou Edge atualizado e confira se a aceleração de hardware está ativa.</span>";
    refs.loadModelBtn.disabled = true;
    return;
  }
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) throw new Error("Nenhum adaptador WebGPU foi encontrado.");
    refs.compatibilityCard.className = "compatibility-card ok";
    refs.compatibilityCard.innerHTML = "<strong>WebGPU disponível ✓</strong><span>Seu navegador pode executar um modelo local. O desempenho depende da GPU e da memória.</span>";
  } catch (error) {
    refs.compatibilityCard.className = "compatibility-card bad";
    refs.compatibilityCard.innerHTML = `<strong>WebGPU indisponível</strong><span>${escapeText(error.message)}</span>`;
    refs.loadModelBtn.disabled = true;
  }
}

async function loadWebLLMLibrary() {
  if (webllm) return;
  try {
    setModelStatus("loading", "Preparando biblioteca");
    webllm = await import(WEBLLM_URL);
    modelRecords = getSupportedModels(webllm.prebuiltAppConfig?.model_list || []);
    populateModelSelect();
    setModelStatus("offline", "IA desligada");
  } catch (error) {
    console.error(error);
    setModelStatus("error", "Falha na biblioteca");
    refs.loadModelBtn.disabled = true;
    showToast("Não foi possível carregar o WebLLM. Verifique a internet e recarregue.");
  }
}

function getSupportedModels(records) {
  const seen = new Set();
  return records
    .filter((record) => {
      const id = record.model_id || "";
      if (!id || seen.has(id)) return false;
      if (/embedding|vision|vlm|rerank/i.test(id)) return false;
      if (!/instruct|chat|qwen|phi|smollm|gemma|mistral|llama/i.test(id)) return false;
      const vram = Number(record.vram_required_MB || 99999);
      if (vram > 8500) return false;
      seen.add(id);
      return true;
    })
    .sort((a, b) => Number(a.vram_required_MB || 99999) - Number(b.vram_required_MB || 99999));
}

function populateModelSelect() {
  refs.modelSelect.innerHTML = "";
  for (const record of modelRecords) {
    const option = document.createElement("option");
    option.value = record.model_id;
    option.textContent = `${friendlyModelName(record.model_id)} · ${formatMemory(record.vram_required_MB)}`;
    refs.modelSelect.append(option);
  }

  const stored = modelRecords.find((record) => record.model_id === state.settings.modelId);
  const preferred = stored || chooseRecommendedModel(modelRecords);
  if (preferred) {
    refs.modelSelect.value = preferred.model_id;
    state.settings.modelId = preferred.model_id;
    saveState();
  }
  updateModelDetails();
}

function chooseRecommendedModel(records) {
  const preferences = [
    /Llama-3\.2-3B-Instruct-q4f16_1-MLC$/i,
    /Qwen.*3B.*Instruct.*q4f16/i,
    /Phi.*3.*mini.*q4f16/i,
    /Llama-3\.2-1B-Instruct-q4f16_1-MLC$/i
  ];
  for (const pattern of preferences) {
    const match = records.find((record) => pattern.test(record.model_id));
    if (match) return match;
  }
  return records.find((record) => Number(record.vram_required_MB) >= 1700 && Number(record.vram_required_MB) <= 3400) || records[0];
}

function openModelDialog() {
  if (!webllm) {
    showToast("A biblioteca ainda está carregando. Aguarde alguns segundos.");
    return;
  }
  if (!navigator.gpu) {
    showToast("Este navegador não oferece WebGPU.");
    return;
  }
  updateModelDetails();
  refs.modelDialog.showModal();
}

function updateModelDetails() {
  const record = modelRecords.find((entry) => entry.model_id === refs.modelSelect.value);
  if (!record) {
    refs.modelMemory.textContent = "—";
    refs.modelTier.textContent = "—";
    return;
  }
  refs.modelMemory.textContent = formatMemory(record.vram_required_MB);
  refs.modelTier.textContent = modelTier(record.vram_required_MB);
}

async function loadSelectedModel() {
  const modelId = refs.modelSelect.value;
  if (!modelId || !webllm) return;
  if (loadedModelId === modelId && engine) {
    refs.modelDialog.close();
    showToast("Este modelo já está carregado.");
    return;
  }

  refs.confirmLoadModelBtn.disabled = true;
  refs.modelSelect.disabled = true;
  refs.modelProgressBar.style.width = "0%";
  refs.modelProgressText.textContent = "Iniciando download e compilação…";
  setModelStatus("loading", "Carregando modelo");

  try {
    if (engine?.unload) await engine.unload();
    engineWorker?.terminate();
    engineWorker = new Worker(new URL("./webllm-worker.js", import.meta.url), { type: "module" });

    engine = await webllm.CreateWebWorkerMLCEngine(
      engineWorker,
      modelId,
      {
        appConfig: { ...webllm.prebuiltAppConfig, cacheBackend: "cache" },
        initProgressCallback: (report) => {
          const progress = Math.max(0, Math.min(1, Number(report.progress || 0)));
          refs.modelProgressBar.style.width = `${Math.round(progress * 100)}%`;
          refs.modelProgressText.textContent = report.text || `Carregando… ${Math.round(progress * 100)}%`;
        }
      }
    );

    loadedModelId = modelId;
    state.settings.modelId = modelId;
    saveState();
    refs.runtimeLabel.textContent = friendlyModelName(modelId);
    refs.modelProgressBar.style.width = "100%";
    refs.modelProgressText.textContent = "Modelo carregado e pronto.";
    setModelStatus("ready", "IA pronta");
    refs.loadModelBtn.textContent = "IA pronta";
    setTimeout(() => refs.modelDialog.close(), 450);
    showToast("SrKazu AI está pronto para conversar.");
  } catch (error) {
    console.error(error);
    engine = null;
    loadedModelId = null;
    setModelStatus("error", "Falha no modelo");
    refs.modelProgressText.textContent = humanizeModelError(error);
    showToast("O modelo não conseguiu carregar. Tente uma opção mais leve.");
  } finally {
    refs.confirmLoadModelBtn.disabled = false;
    refs.modelSelect.disabled = false;
  }
}

function setModelStatus(status, text) {
  refs.modelStatus.className = `status-pill status-${status}`;
  refs.modelStatusText.textContent = text;
}

async function sendMessage() {
  if (generating) return;
  const rawText = refs.messageInput.value.trim();
  if (!rawText && pendingAttachments.length === 0) return;
  if (!engine || !loadedModelId) {
    openModelDialog();
    showToast("Carregue um modelo local antes de enviar.");
    return;
  }
  if (pendingAttachments.some((attachment) => attachment.status === "loading")) {
    showToast("Aguarde a análise dos anexos terminar.");
    return;
  }

  const chat = activeChat();
  if (!chat) return;
  const now = new Date().toISOString();
  const attachments = pendingAttachments.map(({ status, ...attachment }) => attachment);
  const fullContent = buildUserContent(rawText, attachments);
  const userMessage = {
    id: crypto.randomUUID(),
    role: "user",
    content: rawText || "Analise os arquivos anexados.",
    modelContent: fullContent,
    attachments: attachments.map(({ content, ...metadata }) => metadata),
    createdAt: now
  };
  const assistantMessage = {
    id: crypto.randomUUID(),
    role: "assistant",
    content: "",
    createdAt: new Date().toISOString(),
    streaming: true
  };

  chat.messages.push(userMessage, assistantMessage);
  if (chat.title === "Nova conversa") chat.title = makeTitle(rawText || attachments[0]?.name || "Análise de arquivo");
  chat.updatedAt = now;
  pendingAttachments = [];
  refs.messageInput.value = "";
  autoResizeComposer();
  renderAll();
  saveState();

  generating = true;
  stopRequested = false;
  refs.sendBtn.disabled = true;
  refs.attachBtn.disabled = true;
  refs.stopBtn.classList.remove("hidden");

  const textElement = refs.messages.querySelector(`[data-message-id="${assistantMessage.id}"] .message-text`);

  try {
    const stream = await engine.chat.completions.create({
      messages: buildModelMessages(chat, assistantMessage.id),
      temperature: Number(state.settings.temperature),
      top_p: 0.9,
      max_tokens: Number(state.settings.maxTokens),
      stream: true,
      stream_options: { include_usage: true }
    });

    for await (const chunk of stream) {
      if (stopRequested) break;
      const delta = chunk.choices?.[0]?.delta?.content || "";
      if (!delta) continue;
      assistantMessage.content += delta;
      if (textElement) textElement.textContent = assistantMessage.content;
      scrollToBottom();
    }

    if (stopRequested && !assistantMessage.content) assistantMessage.content = "Geração interrompida.";
    if (!assistantMessage.content) assistantMessage.content = "Não consegui gerar uma resposta. Tente reformular a mensagem.";
  } catch (error) {
    console.error(error);
    assistantMessage.content = `Não consegui concluir a resposta local.\n\n${humanizeGenerationError(error)}`;
    showToast("Falha durante a geração.");
  } finally {
    assistantMessage.streaming = false;
    chat.updatedAt = new Date().toISOString();
    generating = false;
    stopRequested = false;
    refs.sendBtn.disabled = false;
    refs.attachBtn.disabled = false;
    refs.stopBtn.classList.add("hidden");
    saveState();
    renderAll();
  }
}

function buildModelMessages(chat, excludedAssistantId) {
  const systemContent = [
    BASE_SYSTEM_PROMPT,
    MODE_PROMPTS[chat.mode || "general"],
    `Memória local do usuário:\n${state.settings.localMemory || "Nenhuma memória adicional."}`
  ].join("\n\n");

  const source = chat.messages
    .filter((message) => message.id !== excludedAssistantId)
    .map((message) => ({
      role: message.role,
      content: message.role === "user" ? (message.modelContent || message.content) : message.content
    }))
    .filter((message) => message.content?.trim());

  const budget = 14000;
  const selected = [];
  let used = 0;
  for (let index = source.length - 1; index >= 0; index--) {
    const item = source[index];
    const length = item.content.length;
    if (selected.length && used + length > budget) break;
    selected.unshift({ ...item, content: item.content.slice(-Math.min(length, budget)) });
    used += Math.min(length, budget);
  }
  return [{ role: "system", content: systemContent }, ...selected];
}

function buildUserContent(text, attachments) {
  if (!attachments.length) return text;
  const sections = attachments.map((attachment) => [
    `ARQUIVO: ${attachment.name}`,
    `TIPO: ${attachment.kind}`,
    `TAMANHO: ${formatBytes(attachment.size)}`,
    attachment.content || attachment.summary || "Sem conteúdo extraído."
  ].join("\n"));
  return `${text || "Analise os arquivos anexados."}\n\n[ANÁLISE LOCAL DOS ANEXOS]\n${sections.join("\n\n---\n\n")}`;
}

function stopGeneration() {
  if (!generating) return;
  stopRequested = true;
  try { engine?.interruptGenerate?.(); } catch (error) { console.warn(error); }
  showToast("Interrompendo geração…");
}

async function handleFiles(event) {
  const files = [...event.target.files];
  event.target.value = "";
  if (!files.length) return;
  const available = Math.max(0, MAX_ATTACHMENTS - pendingAttachments.length);
  if (available === 0) return showToast(`Limite de ${MAX_ATTACHMENTS} anexos por mensagem.`);

  for (const file of files.slice(0, available)) {
    if (file.size > MAX_FILE_BYTES) {
      showToast(`${file.name} ultrapassa o limite de ${formatBytes(MAX_FILE_BYTES)}.`);
      continue;
    }
    const placeholder = {
      id: crypto.randomUUID(),
      name: file.name,
      type: file.type,
      size: file.size,
      kind: "Arquivo",
      summary: "Analisando…",
      content: "",
      status: "loading"
    };
    pendingAttachments.push(placeholder);
    renderAttachmentTray();
    try {
      Object.assign(placeholder, await analyzeFile(file), { status: "ready" });
    } catch (error) {
      console.error(error);
      placeholder.status = "error";
      placeholder.kind = "Arquivo não analisado";
      placeholder.summary = error.message || "Falha ao analisar.";
      placeholder.content = placeholder.summary;
    }
    renderAttachmentTray();
  }
}

async function analyzeFile(file) {
  const extension = file.name.split(".").pop()?.toLowerCase() || "";
  const textExtensions = new Set(["txt", "md", "json", "csv", "html", "css", "js", "ts", "xml", "yaml", "yml", "log"]);

  if (textExtensions.has(extension) || file.type.startsWith("text/")) {
    let content = await file.text();
    if (extension === "json") {
      try { content = JSON.stringify(JSON.parse(content), null, 2); } catch { /* manter texto original */ }
    }
    const truncated = content.length > 12000;
    content = content.slice(0, 12000);
    return {
      kind: "Documento de texto",
      summary: truncated ? "Texto extraído parcialmente (limite local)." : "Texto extraído localmente.",
      content: `${content}${truncated ? "\n\n[CONTEÚDO TRUNCADO]" : ""}`
    };
  }

  if (["mid", "midi"].includes(extension)) return analyzeMidi(file);
  if (extension === "zip") return analyzeZip(file);
  if (extension === "flp") return analyzeFlp(file);

  if (file.type.startsWith("image/")) {
    return {
      kind: "Imagem",
      summary: "A imagem foi anexada, mas o modelo padrão é textual e não enxerga os pixels.",
      content: "Imagem anexada. O modelo local atual é apenas de texto; use o nome do arquivo e uma descrição escrita para receber orientação visual."
    };
  }

  return {
    kind: "Arquivo binário",
    summary: "Metadados extraídos; o conteúdo binário não foi interpretado.",
    content: `Arquivo binário: ${file.name}, tipo ${file.type || "desconhecido"}, tamanho ${formatBytes(file.size)}.`
  };
}

async function analyzeMidi(file) {
  const { Midi } = await import(TONE_MIDI_URL);
  const midi = new Midi(await file.arrayBuffer());
  const trackLines = midi.tracks.map((track, index) => {
    const pitches = track.notes.map((note) => note.name);
    const unique = [...new Set(pitches)].slice(0, 18);
    const channel = Number.isFinite(track.channel) ? track.channel + 1 : "—";
    return `Faixa ${index + 1}: ${track.name || "Sem nome"}; canal ${channel}; instrumento ${track.instrument?.name || "desconhecido"}; ${track.notes.length} notas; exemplos ${unique.join(", ") || "—"}.`;
  });
  const tempos = midi.header.tempos?.map((tempo) => `${tempo.bpm.toFixed(1)} BPM no tick ${tempo.ticks}`).slice(0, 8) || [];
  const signatures = midi.header.timeSignatures?.map((signature) => `${signature.timeSignature.join("/")} no tick ${signature.ticks}`).slice(0, 8) || [];
  const noteCount = midi.tracks.reduce((sum, track) => sum + track.notes.length, 0);
  const content = [
    `MIDI analisado localmente.`,
    `Duração: ${midi.duration.toFixed(2)} s (${midi.durationTicks} ticks).`,
    `PPQ: ${midi.header.ppq}.`,
    `Faixas: ${midi.tracks.length}. Total de notas: ${noteCount}.`,
    `Tempos: ${tempos.join("; ") || "não encontrados"}.`,
    `Compasso: ${signatures.join("; ") || "não encontrado"}.`,
    ...trackLines.slice(0, 24)
  ].join("\n");
  return { kind: "MIDI", summary: `${midi.tracks.length} faixas e ${noteCount} notas.`, content };
}

async function analyzeZip(file) {
  const module = await import(JSZIP_URL);
  const JSZip = module.default || module;
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const entries = Object.values(zip.files);
  const files = entries.filter((entry) => !entry.dir);
  const list = files.slice(0, 150).map((entry) => `- ${entry.name}`).join("\n");
  const textCandidates = files.filter((entry) => /\.(txt|md|json|csv|xml|yaml|yml)$/i.test(entry.name)).slice(0, 3);
  const excerpts = [];
  for (const entry of textCandidates) {
    try {
      const text = await entry.async("text");
      excerpts.push(`CONTEÚDO DE ${entry.name}:\n${text.slice(0, 2500)}`);
    } catch { /* ignorar arquivo corrompido */ }
  }
  const content = [
    `ZIP analisado localmente: ${files.length} arquivos e ${entries.length - files.length} pastas.`,
    `LISTA DE ARQUIVOS${files.length > 150 ? " (PARCIAL)" : ""}:`,
    list || "ZIP vazio.",
    ...excerpts
  ].join("\n\n");
  return { kind: "Arquivo ZIP", summary: `${files.length} arquivos encontrados.`, content };
}

async function analyzeFlp(file) {
  const buffer = await file.arrayBuffer();
  const view = new DataView(buffer);
  const signature = String.fromCharCode(...new Uint8Array(buffer.slice(0, 4)));
  if (signature !== "FLhd" || buffer.byteLength < 14) {
    return {
      kind: "Projeto FL Studio",
      summary: "Arquivo FLP identificado pelo nome, mas o cabeçalho não pôde ser validado.",
      content: `Projeto FLP ${file.name}, tamanho ${formatBytes(file.size)}. O navegador não possui o FL Studio e não pode validar plugins, mixer ou integridade completa.`
    };
  }
  const headerLength = view.getUint32(4, true);
  const format = view.getUint16(8, true);
  const channels = view.getUint16(10, true);
  const ppq = view.getUint16(12, true);
  const content = [
    `Cabeçalho FLP validado localmente (assinatura FLhd).`,
    `Tamanho do arquivo: ${formatBytes(file.size)}.`,
    `Tamanho do cabeçalho: ${headerLength}.`,
    `Formato interno: ${format}.`,
    `Canais declarados: ${channels}.`,
    `PPQ: ${ppq}.`,
    `Limitação: esta edição web não executa o FL Studio e não consegue confirmar plugins, presets, mixer, automações ou samples. Para análise musical detalhada, anexe também MIDI ou uma descrição da estrutura.`
  ].join("\n");
  return { kind: "Projeto FL Studio", summary: `FLP validado: ${channels} canais, PPQ ${ppq}.`, content };
}

function renderAttachmentTray() {
  refs.attachmentTray.innerHTML = "";
  refs.attachmentTray.classList.toggle("hidden", pendingAttachments.length === 0);
  for (const attachment of pendingAttachments) {
    const chip = document.createElement("div");
    chip.className = "attachment-chip";
    const icon = attachment.status === "loading" ? "◌" : attachment.status === "error" ? "⚠" : "📎";
    const label = document.createElement("span");
    label.textContent = `${icon} ${attachment.name}`;
    label.title = `${attachment.summary} · ${formatBytes(attachment.size)}`;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      pendingAttachments = pendingAttachments.filter((entry) => entry.id !== attachment.id);
      renderAttachmentTray();
    });
    chip.append(label, remove);
    refs.attachmentTray.append(chip);
  }
}

function openSettings() {
  refs.temperatureInput.value = String(state.settings.temperature);
  refs.temperatureOutput.value = Number(state.settings.temperature).toFixed(2);
  refs.maxTokensSelect.value = String(state.settings.maxTokens);
  refs.localMemoryInput.value = state.settings.localMemory || "";
  refs.settingsDialog.showModal();
}

function saveSettings() {
  state.settings.temperature = Number(refs.temperatureInput.value);
  state.settings.maxTokens = Number(refs.maxTokensSelect.value);
  state.settings.localMemory = refs.localMemoryInput.value.trim();
  saveState();
  refs.settingsDialog.close();
  showToast("Configurações salvas localmente.");
}

function clearHistory() {
  if (!confirm("Apagar todas as conversas deste navegador? Esta ação não pode ser desfeita.")) return;
  state.chats = [];
  state.activeChatId = null;
  ensureActiveChat();
  saveState();
  refs.settingsDialog.close();
  renderAll();
  showToast("Histórico apagado.");
}

function exportData() {
  const payload = {
    app: "SrKazu AI WebGPU",
    version: 1,
    exportedAt: new Date().toISOString(),
    data: state
  };
  downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), `srkazu-ai-backup-${dateStamp()}.json`);
  showToast("Backup exportado.");
}

async function importData(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    const payload = JSON.parse(await file.text());
    const incoming = payload.data || payload;
    if (!Array.isArray(incoming.chats) || !incoming.settings) throw new Error("Formato de backup inválido.");
    if (!confirm("Substituir as conversas e configurações locais pelo backup?")) return;
    const fresh = defaultState();
    state = {
      ...fresh,
      ...incoming,
      settings: { ...fresh.settings, ...incoming.settings },
      chats: incoming.chats.slice(0, MAX_CHATS)
    };
    ensureActiveChat();
    saveState();
    refs.settingsDialog.close();
    renderAll();
    showToast("Backup importado.");
  } catch (error) {
    console.error(error);
    showToast("Não foi possível importar este arquivo.");
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function openSidebar() {
  refs.sidebar.classList.add("open");
  refs.sidebarBackdrop.classList.remove("hidden");
}

function closeSidebar() {
  refs.sidebar.classList.remove("open");
  refs.sidebarBackdrop.classList.add("hidden");
}

function autoResizeComposer() {
  refs.messageInput.style.height = "auto";
  refs.messageInput.style.height = `${Math.min(refs.messageInput.scrollHeight, 190)}px`;
}

function scrollToBottom() {
  refs.chatViewport.scrollTop = refs.chatViewport.scrollHeight;
}

function setupInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    refs.installBtn.classList.remove("hidden");
  });
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    refs.installBtn.classList.add("hidden");
    showToast("SrKazu AI instalado.");
  });
}

async function installPWA() {
  if (!deferredInstallPrompt) {
    showToast("No iPhone: Compartilhar → Adicionar à Tela de Início. No PC: use o ícone de instalação do navegador.");
    return;
  }
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  refs.installBtn.classList.add("hidden");
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => console.warn("Service worker:", error));
  });
}

function showToast(message) {
  clearTimeout(toastTimer);
  refs.toast.textContent = message;
  refs.toast.classList.remove("hidden");
  toastTimer = setTimeout(() => refs.toast.classList.add("hidden"), 3600);
}

function friendlyModelName(id) {
  return id
    .replace(/-q\df\d+_?\d?-MLC.*$/i, "")
    .replace(/-MLC.*$/i, "")
    .replaceAll("-", " ")
    .replace(/\s+/g, " ")
    .trim();
}

function modelTier(vram) {
  const value = Number(vram || 0);
  if (value <= 1500) return "Leve";
  if (value <= 3500) return "Equilibrado";
  if (value <= 6000) return "Forte";
  return "Muito pesado";
}

function formatMemory(value) {
  const mb = Number(value || 0);
  if (!mb) return "não informado";
  return mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${Math.round(mb)} MB`;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`;
}

function formatTime(value) {
  try { return new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(new Date(value)); }
  catch { return ""; }
}

function makeTitle(text) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "Nova conversa";
  return clean.length > 42 ? `${clean.slice(0, 42).trim()}…` : clean;
}

function dateStamp() {
  return new Date().toISOString().slice(0, 10);
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function humanizeModelError(error) {
  const message = String(error?.message || error || "Erro desconhecido");
  if (/memory|out of memory|buffer|allocation|device lost/i.test(message)) return "Memória insuficiente ou GPU reiniciada. Escolha um modelo mais leve, feche outras abas e tente novamente.";
  if (/network|fetch|download|cors/i.test(message)) return "Falha no download. Verifique a conexão, desative bloqueadores para esta página e tente novamente.";
  return `Falha: ${message.slice(0, 260)}`;
}

function humanizeGenerationError(error) {
  const message = String(error?.message || error || "Erro desconhecido");
  if (/context|token|sequence/i.test(message)) return "A conversa ou os anexos ficaram grandes demais para o contexto deste modelo. Abra uma nova conversa ou reduza a memória local.";
  if (/memory|device lost|allocation/i.test(message)) return "A GPU ficou sem memória. Recarregue a página e escolha um modelo mais leve.";
  return message.slice(0, 400);
}
