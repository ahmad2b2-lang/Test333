// Sage: main app (screens, chat flow, sidebar, settings).
import { SupabaseStore, LocalStore, normalizeUsername, validUsername, validPin } from "./store.js";
import { RemoteAI, DemoAI } from "./ai.js";
import { renderMarkdown } from "./markdown.js";
import { $, esc, icons, toast, copyText, openDialog, confirmDialog, promptDialog, openMenu, closeMenu } from "./ui.js";

/* ---------------- setup ---------------- */
const cfg = window.SAGE_CONFIG || {};
const APP_NAME = (cfg.appName || "Sage").trim();
const DEMO = !cfg.supabaseUrl || !cfg.supabaseAnonKey;
const store = DEMO ? new LocalStore() : new SupabaseStore(cfg.supabaseUrl, cfg.supabaseAnonKey);
const ai = DEMO ? new DemoAI(APP_NAME) : new RemoteAI(store);

const MODES = {
  fast: { label: "Fast", sub: "Quick answers for everyday tasks", icon: icons.bolt },
  think: { label: "Thinking", sub: "Thinks first: better for hard problems, slower", icon: icons.brain },
};
const SUGGESTIONS = [
  { icon: icons.write, label: "Write", text: "Help me write a short, friendly message to " },
  { icon: icons.learn, label: "Learn", text: "Explain in simple words how " },
  { icon: icons.code, label: "Code", text: "Help me find the bug in this code:\n\n" },
  { icon: icons.life, label: "Life stuff", text: "Give me some ideas for " },
];

const S = {
  profile: null,
  chats: [],
  currentId: null,
  messages: [],
  gens: new Map(),    // chatId -> live reply { text, reasoning, thinkStart, thoughtMs, ctrl, mode }
  errors: new Map(),  // chatId -> error text shown under the chat
  editingId: null,
  search: "",
  searchHits: null,
  loadToken: 0,
  pinTo: null,        // id of the user message kept near the top while a reply streams
};

const el = {
  boot: $("#boot"), auth: $("#auth"), app: $("#app"), main: $("#main"), sidebar: $("#sidebar"), scrim: $("#scrim"),
  chatList: $("#chatList"), search: $("#search"), chatTitle: $("#chatTitle"), scroller: $("#scroller"),
  thread: $("#thread"), spacer: $("#spacer"), home: $("#home"), greeting: $("#greeting"), suggestions: $("#suggestions"),
  composer: $("#composer"), input: $("#input"), sendBtn: $("#sendBtn"), modeBtn: $("#modeBtn"), modeLabel: $("#modeLabel"),
  homeSlot: $("#homeComposerSlot"), dockSlot: $("#dockComposerSlot"), toBottom: $("#toBottom"),
  meName: $("#meName"), meSub: $("#meSub"), meAvatar: $("#meAvatar"),
};

const isTouch = matchMedia("(pointer: coarse)").matches;
const isPhone = () => matchMedia("(max-width: 820px)").matches;

/* ---------------- phone-app feel: no pinch / double-tap zoom ---------------- */
["gesturestart", "gesturechange", "gestureend"].forEach((ev) =>
  document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
document.addEventListener("touchmove", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

/* ---------------- start ---------------- */
document.querySelectorAll("[data-app-name]").forEach((n) => (n.textContent = APP_NAME));
document.title = APP_NAME;
el.input.placeholder = "How can I help you today?";

boot();

async function boot() {
  store.onSignedOut(() => { if (!el.app.hidden) showAuth(); });
  let user = null;
  try { user = await store.init(); } catch (e) { console.error(e); }
  if (user) startApp();
  else showAuth();
}

/* ---------------- sign in ---------------- */
let authMode = "signin";
function showAuth(message = "") {
  el.boot.hidden = true;
  el.app.hidden = true;
  el.auth.hidden = false;
  setAuthMode("signin");
  $("#authError").textContent = message;
  $("#authPin").value = "";
  if (!isTouch) setTimeout(() => $("#authUser").focus(), 50);
}
function setAuthMode(mode) {
  authMode = mode;
  const up = mode === "signup";
  $("#authSub").textContent = up ? "Create your account" : "Sign in to continue";
  $("#authSubmit").textContent = up ? "Create account" : "Sign in";
  $("#authSwitch").textContent = up ? "Have an account? Sign in" : "New here? Create an account";
  $("#inviteField").hidden = !up;
  $("#authPin").autocomplete = up ? "new-password" : "current-password";
  $("#authError").textContent = "";
}
$("#authSwitch").addEventListener("click", () => setAuthMode(authMode === "signin" ? "signup" : "signin"));
$("#authPin").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 8); });
$("#authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("#authError");
  const username = normalizeUsername($("#authUser").value);
  const pin = $("#authPin").value.trim();
  if (!validUsername(username)) { err.textContent = "Username must be 3 to 30 characters, without @."; return; }
  if (!validPin(pin)) { err.textContent = "PIN must be 4 to 8 digits."; return; }
  const btn = $("#authSubmit");
  btn.disabled = true;
  err.textContent = "";
  try {
    if (authMode === "signup") await store.signUp(username, pin, $("#authInvite").value.trim());
    else await store.signIn(username, pin);
    el.auth.hidden = true;
    startApp();
  } catch (ex) {
    err.textContent = ex.message;
  } finally {
    btn.disabled = false;
  }
});

/* ---------------- app ---------------- */
async function startApp() {
  el.boot.hidden = false;
  try {
    S.profile = await store.getProfile();
    S.chats = await store.listChats();
  } catch (e) {
    console.error(e);
    if (!DEMO) { await store.signOut().catch(() => {}); }
    showAuth(e.message + " Is the database set up?");
    return;
  }
  el.boot.hidden = true;
  el.auth.hidden = true;
  el.app.hidden = false;
  renderMe();
  renderMode();
  renderSuggestions();
  renderChatList();
  route();
}

window.addEventListener("hashchange", route);
function route() {
  if (el.app.hidden) return;
  const m = location.hash.match(/^#\/c\/([0-9a-f-]{36})$/i);
  if (m) openChat(m[1]);
  else goHome();
}
// Change screen right away (the browser's hashchange event comes later, which
// could let a fast tap land on the old screen). Back/forward still fire hashchange.
function navigate(hash) {
  if (location.hash !== hash) history.pushState(null, "", hash);
  route();
}

function setHomeMode(home) {
  el.main.classList.toggle("is-home", home);
  const slot = home ? el.homeSlot : el.dockSlot;
  if (el.composer.parentElement !== slot) slot.appendChild(el.composer);
  autosize();
}

function goHome() {
  S.loadToken++;
  S.currentId = null;
  S.messages = [];
  S.editingId = null;
  S.pinTo = null;
  setHomeMode(true);
  renderGreeting();
  renderTitle();
  renderChatList();
  updateSendBtn();
  el.scroller.scrollTop = 0;
  el.toBottom.hidden = true;
  if (!isTouch) el.input.focus();
}

async function openChat(id) {
  if (!S.chats.some((c) => c.id === id)) { navigate("#/"); return; }
  const token = ++S.loadToken;
  S.currentId = id;
  S.editingId = null;
  S.pinTo = null;
  S.messages = [];
  setHomeMode(false);
  renderTitle();
  renderChatList();
  el.thread.innerHTML = "";
  updateSendBtn();
  try {
    const msgs = await store.listMessages(id);
    if (token !== S.loadToken) return;
    S.messages = msgs;
  } catch (e) {
    if (token !== S.loadToken) return;
    toast(e.message);
  }
  renderThread();
  scrollToBottom();
  if (!isTouch) el.input.focus();
}

/* ---------------- header & profile ---------------- */
const currentChat = () => S.chats.find((c) => c.id === S.currentId);

function renderTitle() {
  const c = currentChat();
  el.chatTitle.textContent = c ? c.title : "";
  el.chatTitle.disabled = !c;
  document.title = c && c.title !== "New chat" ? `${c.title} · ${APP_NAME}` : APP_NAME;
}

function displayName() {
  return (S.profile?.display_name || "").trim();
}

function renderMe() {
  const name = displayName() || S.profile?.username || "You";
  el.meName.textContent = name;
  el.meAvatar.textContent = [...name][0]?.toUpperCase() || "?";
  el.meSub.innerHTML = DEMO ? '<span class="tag-demo">Demo mode</span>' : "Settings";
}

function renderGreeting() {
  const h = new Date().getHours();
  const part = h < 5 ? "Hello" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 22 ? "Good evening" : "Hello";
  const name = displayName();
  el.greeting.textContent = name ? `${part}, ${name}` : `${part}! How can I help?`;
}

function renderSuggestions() {
  el.suggestions.innerHTML = "";
  SUGGESTIONS.forEach((s) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.innerHTML = s.icon + `<span>${esc(s.label)}</span>`;
    b.addEventListener("click", () => {
      el.input.value = s.text;
      autosize();
      updateSendBtn();
      el.input.focus();
      el.input.setSelectionRange(s.text.length, s.text.length);
    });
    el.suggestions.appendChild(b);
  });
}

function renderMode() {
  el.modeLabel.textContent = MODES[S.profile?.model]?.label || "Fast";
}

el.modeBtn.addEventListener("click", () => {
  openMenu(el.modeBtn, Object.entries(MODES).map(([key, m]) => ({
    label: m.label, sub: m.sub, selected: S.profile.model === key,
    onClick: () => setMode(key),
  })), { above: true });
});

async function setMode(mode) {
  if (S.profile.model === mode) return;
  S.profile.model = mode;
  renderMode();
  try { await store.saveProfile({ model: mode }); } catch (e) { toast(e.message); }
}

/* ---------------- chat list ---------------- */
function groupLabel(iso) {
  const d = new Date(iso);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const day = 86400000;
  if (d >= today) return "Today";
  if (d >= today - day) return "Yesterday";
  if (d >= today - 7 * day) return "Previous 7 days";
  if (d >= today - 30 * day) return "Previous 30 days";
  return "Older";
}

function renderChatList() {
  const q = S.search.trim().toLowerCase();
  let chats = S.chats;
  if (q) chats = chats.filter((c) => c.title.toLowerCase().includes(q) || S.searchHits?.has(c.id));
  el.chatList.innerHTML = "";
  if (!chats.length) {
    el.chatList.innerHTML = `<div class="list-empty">${q ? "No chats match your search." : "Your chats will show up here."}</div>`;
    return;
  }
  let last = null;
  for (const c of chats) {
    const g = q ? "Results" : groupLabel(c.updated_at);
    if (g !== last) {
      const h = document.createElement("div");
      h.className = "group-label";
      h.textContent = g;
      el.chatList.appendChild(h);
      last = g;
    }
    const item = document.createElement("div");
    item.className = "chat-item" + (c.id === S.currentId ? " active" : "");
    item.dataset.id = c.id;
    item.innerHTML = `<button class="chat-link" dir="auto">${esc(c.title)}</button>` +
      (S.gens.has(c.id) ? '<span class="live" title="Replying…"></span>' : "") +
      `<button class="chat-more" aria-label="Chat options">${icons.more}</button>`;
    el.chatList.appendChild(item);
  }
}

el.chatList.addEventListener("click", (e) => {
  const item = e.target.closest(".chat-item");
  if (!item) return;
  const id = item.dataset.id;
  if (e.target.closest(".chat-more")) {
    item.classList.add("menu-open");
    openMenu(e.target.closest(".chat-more"), [
      { label: "Rename", icon: icons.pen, onClick: () => renameChat(id) },
      { label: "Delete", icon: icons.trash, danger: true, onClick: () => deleteChat(id) },
    ], { align: "end" });
    return;
  }
  closeSidebar();
  navigate(`#/c/${id}`);
});

let searchTimer;
el.search.addEventListener("input", () => {
  S.search = el.search.value;
  renderChatList();
  clearTimeout(searchTimer);
  const q = S.search.trim();
  if (q.length < 2) { S.searchHits = null; return; }
  searchTimer = setTimeout(async () => {
    const hits = await store.searchMessages(q);
    if (S.search.trim() === q) { S.searchHits = hits; renderChatList(); }
  }, 300);
});

function bumpChat(id) {
  const i = S.chats.findIndex((c) => c.id === id);
  if (i < 0) return;
  const [c] = S.chats.splice(i, 1);
  c.updated_at = new Date().toISOString();
  S.chats.unshift(c);
  renderChatList();
}

async function renameChat(id) {
  const c = S.chats.find((x) => x.id === id);
  if (!c) return;
  const title = await promptDialog("Rename chat", c.title, { maxLength: 100 });
  if (!title || title === c.title) return;
  const old = c.title;
  c.title = title;
  renderChatList();
  renderTitle();
  try { await store.renameChat(id, title); } catch (e) { c.title = old; renderChatList(); renderTitle(); toast(e.message); }
}

async function deleteChat(id) {
  const c = S.chats.find((x) => x.id === id);
  if (!c) return;
  const ok = await confirmDialog("Delete chat?", `“${c.title}” and all its messages will be deleted. This can't be undone.`, "Delete", true);
  if (!ok) return;
  S.gens.get(id)?.ctrl.abort();
  try {
    await store.deleteChat(id);
  } catch (e) { toast(e.message); return; }
  S.chats = S.chats.filter((x) => x.id !== id);
  S.errors.delete(id);
  if (S.currentId === id) navigate("#/");
  else renderChatList();
  toast("Chat deleted");
}

el.chatTitle.addEventListener("click", () => { if (S.currentId) renameChat(S.currentId); });

/* ---------------- messages ---------------- */
const userNodeId = (m) => "m-" + m.id;

function renderThread() {
  const frag = document.createDocumentFragment();
  const lastAi = [...S.messages].reverse().find((m) => m.role === "assistant");
  const gen = S.gens.get(S.currentId);
  S.messages.forEach((m, i) => {
    if (m.role === "user") frag.appendChild(userNode(m));
    else frag.appendChild(aiNode(m, m === lastAi && i === S.messages.length - 1 && !gen));
  });
  if (gen) frag.appendChild(streamNode());
  const err = S.errors.get(S.currentId);
  if (err && !gen) {
    const d = document.createElement("div");
    d.className = "msg-error";
    d.innerHTML = `<span>${esc(err)}</span><button class="btn" data-act="retry-error">Try again</button>`;
    frag.appendChild(d);
  }
  el.thread.replaceChildren(frag);
  if (gen) updateStream();
  adjustSpacer();
  onScroll();
}

function userNode(m) {
  const d = document.createElement("div");
  d.className = "msg user";
  d.id = userNodeId(m);
  d.dataset.id = m.id;
  if (S.editingId === m.id) {
    d.innerHTML = `<div class="edit-box"><textarea dir="auto" aria-label="Edit message"></textarea>
      <div class="edit-actions"><button class="btn ghost" data-act="edit-cancel">Cancel</button><button class="btn primary" data-act="edit-save">Send</button></div></div>`;
    const ta = d.querySelector("textarea");
    ta.value = m.content;
    requestAnimationFrame(() => { fit(ta); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); });
    ta.addEventListener("input", () => fit(ta));
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { S.editingId = null; renderThread(); }
      if (e.key === "Enter" && !e.shiftKey && !isTouch) { e.preventDefault(); d.querySelector('[data-act="edit-save"]').click(); }
    });
    return d;
  }
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.dir = "auto";
  bubble.textContent = m.content;
  const acts = document.createElement("div");
  acts.className = "msg-actions";
  acts.innerHTML = `<button class="act" data-act="copy" aria-label="Copy" title="Copy">${icons.copy}</button>` +
    (S.gens.has(S.currentId) ? "" : `<button class="act" data-act="edit" aria-label="Edit" title="Edit">${icons.edit}</button>`);
  d.append(bubble, acts);
  return d;
}

function aiNode(m, isLast) {
  const d = document.createElement("div");
  d.className = "msg ai";
  d.dataset.id = m.id;
  const body = document.createElement("div");
  body.className = "md";
  renderMarkdown(body, m.content);
  const acts = document.createElement("div");
  acts.className = "msg-actions";
  const fb = m.feedback;
  acts.innerHTML =
    `<button class="act" data-act="copy" aria-label="Copy" title="Copy">${icons.copy}</button>` +
    (isLast ? `<button class="act" data-act="retry" aria-label="Retry" title="Retry">${icons.retry}</button>` : "") +
    `<button class="act${fb === 1 ? " on" : ""}" data-act="up" aria-label="Good reply" title="Good reply">${icons.up}</button>` +
    `<button class="act${fb === -1 ? " on" : ""}" data-act="down" aria-label="Bad reply" title="Bad reply">${icons.down}</button>`;
  const notes = [];
  if (m.meta?.thought_secs) notes.push(`Thought for ${m.meta.thought_secs}s`);
  if (m.meta?.stopped) notes.push("Stopped");
  if (notes.length) acts.insertAdjacentHTML("beforeend", `<span class="msg-note">${esc(notes.join(" · "))}</span>`);
  d.append(body, acts);
  return d;
}

function streamNode() {
  const d = document.createElement("div");
  d.className = "msg ai";
  d.id = "streamNode";
  d.innerHTML = `<div class="md"></div><div class="ai-status"><svg class="logo-mark pulse" viewBox="0 0 64 64"><use href="#logo"/></svg><span class="status-text"></span></div>`;
  return d;
}

let streamRaf = 0, lastStreamPaint = 0, thinkTimer = 0;
function scheduleStreamUpdate() {
  if (streamRaf) return;
  streamRaf = requestAnimationFrame(() => {
    streamRaf = 0;
    const now = performance.now();
    if (now - lastStreamPaint < 60) { scheduleStreamUpdate(); return; }
    lastStreamPaint = now;
    updateStream();
  });
}

function updateStream() {
  const gen = S.gens.get(S.currentId);
  const node = document.getElementById("streamNode");
  if (!gen || !node) return;
  const md = node.querySelector(".md");
  const status = node.querySelector(".status-text");
  if (gen.text) renderMarkdown(md, gen.text, { highlight: gen.text.length < 30000 });
  const thinking = gen.thinkStart && !gen.text;
  status.className = "status-text" + (thinking ? " shimmer" : "");
  status.textContent = thinking ? `Thinking… ${Math.round((performance.now() - gen.thinkStart) / 1000)}s` : "";
  clearTimeout(thinkTimer);
  if (thinking) thinkTimer = setTimeout(updateStream, 1000);
  adjustSpacer();
  onScroll();
}

// Keep the sent message near the top while the reply grows below it
// (the reader is not pulled to the bottom while reading).
function adjustSpacer() {
  const pinned = S.pinTo && document.getElementById(S.pinTo);
  if (!pinned) { el.spacer.style.height = "0px"; return; }
  const below = el.thread.offsetTop + el.thread.offsetHeight - pinned.offsetTop;
  el.spacer.style.height = Math.max(0, el.scroller.clientHeight - below - 16) + "px";
}

function contentBottom() { return el.thread.offsetTop + el.thread.offsetHeight + 16; }
function scrollToBottom(smooth = false) {
  const top = Math.max(0, contentBottom() - el.scroller.clientHeight);
  el.scroller.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
}
function pinScroll() {
  const pinned = S.pinTo && document.getElementById(S.pinTo);
  if (pinned) el.scroller.scrollTo({ top: Math.max(0, pinned.offsetTop - 12), behavior: "smooth" });
}
function onScroll() {
  el.main.classList.toggle("scrolled", el.scroller.scrollTop > 4);
  if (el.main.classList.contains("is-home")) { el.toBottom.hidden = true; return; }
  el.toBottom.hidden = el.scroller.scrollTop + el.scroller.clientHeight >= contentBottom() - 80;
}
el.scroller.addEventListener("scroll", onScroll, { passive: true });
el.toBottom.addEventListener("click", () => scrollToBottom(true));
window.addEventListener("resize", () => { adjustSpacer(); onScroll(); });

// Message buttons
el.thread.addEventListener("click", async (e) => {
  const codeBtn = e.target.closest(".code-copy");
  if (codeBtn) {
    const code = codeBtn.closest(".code-block").querySelector("pre code");
    await copyText(code.textContent);
    const span = codeBtn.querySelector("span");
    span.textContent = "Copied";
    setTimeout(() => (span.textContent = "Copy"), 1500);
    return;
  }
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const act = btn.dataset.act;
  if (act === "retry-error") { retryLast(); return; }
  const id = btn.closest(".msg")?.dataset.id;
  const m = S.messages.find((x) => x.id === id);
  if (!m) return;
  if (act === "copy") {
    await copyText(m.content);
    btn.innerHTML = icons.check;
    setTimeout(() => (btn.innerHTML = icons.copy), 1500);
  } else if (act === "retry") {
    retryFrom(m);
  } else if (act === "up" || act === "down") {
    const v = act === "up" ? 1 : -1;
    const next = m.feedback === v ? null : v;
    m.feedback = next;
    renderThread();
    try { await store.updateMessage(m.id, { feedback: next }); } catch (ex) { toast(ex.message); }
    if (next) toast("Thanks for the feedback");
  } else if (act === "edit") {
    if (S.gens.has(S.currentId)) return;
    S.editingId = m.id;
    renderThread();
  } else if (act === "edit-cancel") {
    S.editingId = null;
    renderThread();
  } else if (act === "edit-save") {
    const text = btn.closest(".edit-box").querySelector("textarea").value.trim();
    if (!text) return;
    S.editingId = null;
    if (text === m.content) { renderThread(); return; }
    resendFrom(m, text);
  }
});

/* ---------------- sending & replies ---------------- */
async function send(text) {
  text = text.trim();
  if (!text) return;
  if (S.currentId && S.gens.has(S.currentId)) return;
  el.input.value = "";
  autosize();
  updateSendBtn();
  let chatId = S.currentId;
  let isNew = false;
  try {
    if (!chatId) {
      const chat = await store.createChat("New chat");
      S.chats.unshift(chat);
      chatId = chat.id;
      S.currentId = chatId;
      S.messages = [];
      isNew = true;
      S.loadToken++;
      history.pushState(null, "", `#/c/${chatId}`);
      setHomeMode(false);
      renderTitle();
      renderChatList();
    }
    S.errors.delete(chatId);
    const m = await store.addMessage(chatId, { role: "user", content: text });
    if (S.currentId === chatId) S.messages.push(m);
    bumpChat(chatId);
    if (isNew) autoTitle(chatId, text);
    generate(chatId);
  } catch (e) {
    toast(e.message);
    if (!el.input.value) { el.input.value = text; autosize(); updateSendBtn(); }
  }
}

async function generate(chatId) {
  const isCurrent = () => S.currentId === chatId;
  let history;
  try {
    history = (isCurrent() ? S.messages : await store.listMessages(chatId)).map((m) => ({ role: m.role, content: m.content }));
  } catch (e) { toast(e.message); return; }
  const gen = { text: "", reasoning: "", thinkStart: 0, thoughtMs: 0, ctrl: new AbortController(), mode: S.profile.model || "fast" };
  S.gens.set(chatId, gen);
  S.errors.delete(chatId);
  if (isCurrent()) {
    const lastUser = [...S.messages].reverse().find((m) => m.role === "user");
    S.pinTo = lastUser ? userNodeId(lastUser) : null;
    renderThread();
    pinScroll();
  }
  renderChatList();
  updateSendBtn();

  let stopped = false, error = null, finish = null;
  try {
    finish = await ai.stream({
      messages: history,
      mode: gen.mode,
      name: displayName(),
      instructions: S.profile.custom_instructions || "",
      signal: gen.ctrl.signal,
      onDelta: (d) => {
        if (d.reasoning) { if (!gen.thinkStart) gen.thinkStart = performance.now(); gen.reasoning += d.reasoning; }
        if (d.content) {
          if (gen.thinkStart && !gen.thoughtMs) gen.thoughtMs = performance.now() - gen.thinkStart;
          gen.text += d.content;
        }
        if (isCurrent()) scheduleStreamUpdate();
      },
    });
  } catch (e) {
    if (e.name === "AbortError") stopped = true;
    else { console.error(e); error = e.message || "Something went wrong. Try again."; }
  }
  if (gen.thinkStart && !gen.thoughtMs) gen.thoughtMs = performance.now() - gen.thinkStart;

  let saved = null;
  if (gen.text.trim()) {
    const meta = { mode: gen.mode };
    if (gen.thoughtMs) meta.thought_secs = Math.max(1, Math.round(gen.thoughtMs / 1000));
    // No finish reason means the reply was cut off (stopped, error, or time limit).
    if (stopped || error || !finish) meta.stopped = true;
    try { saved = await store.addMessage(chatId, { role: "assistant", content: gen.text, meta }); }
    catch (e) { error = error || e.message; }
  } else if (!stopped && !error) {
    error = "The reply came back empty. Try again.";
  }
  S.gens.delete(chatId);
  if (error) S.errors.set(chatId, error);
  if (saved) {
    if (isCurrent()) S.messages.push(saved);
    bumpChat(chatId);
  }
  if (isCurrent()) renderThread();
  renderChatList();
  updateSendBtn();
}

async function autoTitle(chatId, text) {
  let title = "";
  try { title = await ai.title(text); } catch (e) { console.warn("title", e); }
  if (!title) title = text.trim().replace(/\s+/g, " ").split(" ").slice(0, 6).join(" ").slice(0, 60);
  const c = S.chats.find((x) => x.id === chatId);
  if (!c || c.title !== "New chat") return;
  c.title = title;
  renderChatList();
  renderTitle();
  try { await store.renameChat(chatId, title); } catch (e) { console.warn(e); }
}

async function retryFrom(aiMsg) {
  const chatId = S.currentId;
  if (S.gens.has(chatId)) return;
  try { await store.deleteFrom(chatId, aiMsg.seq); } catch (e) { toast(e.message); return; }
  S.messages = S.messages.filter((m) => m.seq < aiMsg.seq);
  generate(chatId);
}

async function retryLast() {
  const chatId = S.currentId;
  if (!chatId || S.gens.has(chatId)) return;
  S.errors.delete(chatId);
  const last = S.messages[S.messages.length - 1];
  if (!last) return;
  if (last.role === "assistant") return retryFrom(last);
  generate(chatId);
}

async function resendFrom(userMsg, text) {
  const chatId = S.currentId;
  if (S.gens.has(chatId)) return;
  try {
    await store.deleteFrom(chatId, userMsg.seq);
    S.messages = S.messages.filter((m) => m.seq < userMsg.seq);
    S.errors.delete(chatId);
    const m = await store.addMessage(chatId, { role: "user", content: text });
    S.messages.push(m);
    bumpChat(chatId);
    generate(chatId);
  } catch (e) {
    toast(e.message);
    openChat(chatId);
  }
}

function stop() { S.gens.get(S.currentId)?.ctrl.abort(); }

/* ---------------- composer ---------------- */
function fit(ta) { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + "px"; }
function autosize() { fit(el.input); }
function updateSendBtn() {
  const busy = !!(S.currentId && S.gens.has(S.currentId));
  el.sendBtn.classList.toggle("stop", busy);
  el.sendBtn.setAttribute("aria-label", busy ? "Stop" : "Send");
  el.sendBtn.disabled = !busy && !el.input.value.trim();
}
el.input.addEventListener("input", () => { autosize(); updateSendBtn(); });
el.input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !isTouch) {
    e.preventDefault();
    if (!(S.currentId && S.gens.has(S.currentId))) send(el.input.value);
  }
});
el.composer.addEventListener("submit", (e) => {
  e.preventDefault();
  if (S.currentId && S.gens.has(S.currentId)) stop();
  else send(el.input.value);
});

/* ---------------- new chat ---------------- */
function newChat() { closeSidebar(); navigate("#/"); }
$("#newChat").addEventListener("click", newChat);
$("#newChatTop").addEventListener("click", newChat);

/* ---------------- settings ---------------- */
$("#openSettings").addEventListener("click", openSettings);
async function openSettings() {
  closeSidebar();
  const p = S.profile;
  let mode = p.model || "fast";
  const account = DEMO
    ? `<p><span class="tag-demo">Demo mode</span> Chats are saved in this browser only and replies are samples.
       To use the real AI, fill in <b>web/config.js</b> (see the README).</p>`
    : `<p>Signed in as <b dir="auto">${esc(p.username)}</b></p>`;
  await openDialog({
    title: "Settings",
    html: `
      <label class="field"><span>What should ${esc(APP_NAME)} call you?</span>
        <input id="setName" maxlength="60" dir="auto" autocomplete="off"></label>
      <label class="field"><span>How should ${esc(APP_NAME)} respond?</span>
        <textarea id="setInstr" maxlength="4000" dir="auto"
          placeholder="For example: Keep answers short. I'm learning JavaScript. Reply in Arabic."></textarea></label>
      <div class="field"><span>Model</span></div>
      <div class="radio-row" id="setMode">${Object.entries(MODES).map(([k, m]) =>
        `<button type="button" class="radio-card" data-mode="${k}"><b>${m.label}</b><span>${esc(m.sub)}</span></button>`).join("")}</div>
      <div class="settings-section">${account}</div>`,
    actions: [
      DEMO
        ? { label: "Clear demo data", kind: "ghost", onClick: async (close) => {
            if (await confirmDialog("Clear demo data?", "All demo chats in this browser will be deleted.", "Clear", true)) {
              store.reset(); close(); location.hash = "#/"; location.reload();
            }
          } }
        : { label: "Sign out", kind: "ghost", onClick: async (close) => {
            close();
            S.gens.forEach((g) => g.ctrl.abort());
            await store.signOut();
            S.chats = []; S.currentId = null;
            history.replaceState(null, "", "#/");
            showAuth();
          } },
      { label: "Cancel", value: null },
      { label: "Save", kind: "primary", onClick: async (close) => {
          const patch = {
            display_name: $("#setName").value.trim(),
            custom_instructions: $("#setInstr").value.trim(),
            model: mode,
          };
          try {
            S.profile = { ...S.profile, ...(await store.saveProfile(patch)) };
          } catch (e) { toast(e.message); return; }
          renderMe(); renderMode(); renderGreeting();
          close();
          toast("Settings saved");
        } },
    ],
    onMount: (dlg) => {
      dlg.querySelector("#setName").value = p.display_name || "";
      dlg.querySelector("#setInstr").value = p.custom_instructions || "";
      const cards = dlg.querySelectorAll(".radio-card");
      const paint = () => cards.forEach((c) => c.classList.toggle("selected", c.dataset.mode === mode));
      cards.forEach((c) => c.addEventListener("click", () => { mode = c.dataset.mode; paint(); }));
      paint();
    },
  });
}

/* ---------------- side menu on phones ---------------- */
function openSidebar() { el.app.classList.add("side-open"); }
function closeSidebar() { el.app.classList.remove("side-open"); }
$("#openSide").addEventListener("click", openSidebar);
$("#closeSide").addEventListener("click", closeSidebar);
el.scrim.addEventListener("click", closeSidebar);

// Swipe from the left edge to open, swipe left to close.
(() => {
  let sx = null, sy = 0, dragging = false, startOpen = false, pos = 0;
  document.addEventListener("touchstart", (e) => {
    if (!isPhone() || e.touches.length !== 1 || el.app.hidden) return;
    const t = e.touches[0];
    startOpen = el.app.classList.contains("side-open");
    if (!startOpen && t.clientX > 24) return;
    sx = t.clientX; sy = t.clientY; dragging = false;
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (sx === null) return;
    const t = e.touches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (!dragging) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { dragging = true; el.app.classList.add("dragging"); }
      else if (Math.abs(dy) > 10) { sx = null; return; }
      else return;
    }
    const w = el.sidebar.offsetWidth;
    pos = startOpen ? Math.min(0, dx) : Math.min(0, -w + dx);
    pos = Math.max(-w, pos);
    el.sidebar.style.transform = `translateX(${pos}px)`;
    el.scrim.style.opacity = String(1 + pos / w);
    el.scrim.style.pointerEvents = "auto";
  }, { passive: true });
  document.addEventListener("touchend", () => {
    if (sx === null) return;
    sx = null;
    if (!dragging) return;
    dragging = false;
    el.app.classList.remove("dragging");
    el.sidebar.style.transform = "";
    el.scrim.style.opacity = "";
    el.scrim.style.pointerEvents = "";
    if (pos > -el.sidebar.offsetWidth / 2) openSidebar(); else closeSidebar();
  });
})();
