'use strict';

/*
 * Gruppi «per chi» (es. adulti, bambini): un piatto della settimana può essere solo per alcuni,
 * con un piccolo simbolo accanto al nome; senza gruppo è per tutti. I gruppi li crea chi usa il
 * sito, con un nome e un simbolo scelto tra quelli qui sotto (niente immagini da caricare).
 * Il gruppo si sceglie aggiungendo il piatto (finestra di scelta del piatto) e si cambia
 * toccando il piatto nel tabellone.
 * Usa lo stato e le funzioni di app.js, caricato prima.
 */

// Simboli disponibili: chiave (anche in api.php, DINER_ICONS) => [emoji, descrizione].
const DINER_ICONS = {
  bimbo: ['🧒', 'bambino'],
  neonato: ['👶', 'neonato'],
  adulto: ['🧑', 'adulto'],
  anziano: ['🧓', 'anziano'],
  donna: ['👩', 'donna'],
  uomo: ['👨', 'uomo'],
  famiglia: ['👪', 'famiglia'],
  ospiti: ['🎉', 'ospiti'],
  vino: ['🍷', 'vino'],
  biberon: ['🍼', 'biberon'],
  orsetto: ['🧸', 'orsetto'],
  pallone: ['⚽', 'pallone'],
  zaino: ['🎒', 'scuola'],
  valigetta: ['💼', 'lavoro'],
  casa: ['🏠', 'casa'],
  cuore: ['❤️', 'cuore'],
  stella: ['⭐', 'stella'],
  foglia: ['🌱', 'vegetariano'],
  spiga: ['🌾', 'glutine'],
  pesce: ['🐟', 'pesce'],
  peperoncino: ['🌶️', 'piccante'],
  muscolo: ['💪', 'sport'],
  luna: ['🌙', 'sera'],
  torta: ['🎂', 'festa'],
};
const MAX_DINER_GROUPS = 12; // come in api.php

const dinerGroup = (id) => (id ? state.dinerGroups.find((g) => g.id === id) ?? null : null);
const dinerIcon = (group) => DINER_ICONS[group.icon]?.[0] ?? '•';

// Il simbolo accanto al piatto, nel tabellone e nello storico ('' se è per tutti).
function dinerMark(id) {
  const group = dinerGroup(id);
  if (!group) return '';
  return `<span class="diner-mark" role="img" title="Per: ${esc(group.name)}" aria-label="per ${esc(group.name)}">${dinerIcon(group)}</span>`;
}

// Nella finestra di scelta del piatto: per chi è (tutti, se non si sceglie).
function pickerForHtml(selected) {
  if (!state.dinerGroups.length) {
    return `<span class="for-label">Per tutti</span>
      <button type="button" class="link-btn" data-action="diners-manage">Piatti solo per alcuni? Crea dei gruppi</button>`;
  }
  const option = (id, label) => `<button type="button" class="for-option" role="radio" aria-checked="${id === selected}"
    data-for="${id ?? ''}">${label}</button>`;
  return `
    <span class="for-label" id="picker-for-label">Per</span>
    <span class="for-options" role="radiogroup" aria-labelledby="picker-for-label">
      ${option(null, 'Tutti')}${state.dinerGroups.map((g) => option(g.id, `${dinerIcon(g)} ${esc(g.name)}`)).join('')}
    </span>
    <button type="button" class="link-btn" data-action="diners-manage">Gruppi…</button>`;
}

// ---------------------------------------------------------------------------
// Finestra «Per chi»: per chi è un piatto del tabellone, e gestione dei gruppi
// ---------------------------------------------------------------------------

const diners = {
  dialog: document.getElementById('diners'),
  body: document.getElementById('diners-body'),
  entry: null, // { day, meal, index }: il piatto del tabellone di cui si sceglie il gruppo
  manage: false, // true: si creano e modificano i gruppi
  editing: null, // id del gruppo in modifica
};

function openEntryFor(day, meal, index) {
  Object.assign(diners, { entry: { day, meal, index }, manage: false, editing: null });
  renderDiners();
  diners.dialog.showModal();
}

function openDinersManage() {
  Object.assign(diners, { entry: null, manage: true, editing: null });
  renderDiners();
  diners.dialog.showModal();
  diners.body.querySelector('input[name="name"]')?.focus();
}

const dinersEntry = () => {
  const { day, meal, index } = diners.entry;
  return state.week?.meals[day]?.[meal]?.[index] ?? null;
};

function renderDiners() {
  const kicker = document.getElementById('diners-kicker');
  const title = document.getElementById('diners-title');
  const entry = diners.entry && dinersEntry();
  if (!diners.manage && entry) {
    const { day, meal } = diners.entry;
    const date = weekDays(state.week.key).find((d) => d.key === day);
    kicker.textContent = `${date.name} ${fmtShort.format(date.date)}, ${MEALS.find((m) => m.key === meal).name.toLowerCase()}`;
    title.textContent = entry.name;
    diners.body.innerHTML = entryForHtml(entry);
    return;
  }
  kicker.textContent = 'Per chi';
  title.textContent = 'Gruppi';
  diners.body.innerHTML = manageHtml();
}

function entryForHtml(entry) {
  const selected = entry.group ?? null;
  const option = (id, icon, label) => `
    <button type="button" class="diners-choice" role="radio" aria-checked="${id === selected}" data-for="${id ?? ''}">
      <span class="diners-icon" aria-hidden="true">${icon}</span><span>${label}</span></button>`;
  const choices = state.dinerGroups.length
    ? `<div class="diners-choices" role="radiogroup" aria-label="Per chi è">
        ${option(null, '', 'Tutti')}${state.dinerGroups.map((g) => option(g.id, dinerIcon(g), esc(g.name))).join('')}
      </div>`
    : '<p class="card-help">Non hai ancora gruppi: creane uno per i piatti solo per alcuni (es. adulti, bambini).</p>';
  return `
    <p class="diners-question">Per chi è?</p>
    ${choices}
    <button type="button" class="link-btn diners-switch" data-action="diners-to-manage">Crea o modifica i gruppi</button>`;
}

function manageHtml() {
  const editing = dinerGroup(diners.editing);
  const list = state.dinerGroups.length
    ? `<ul class="diners-list">${state.dinerGroups.map((g) => `
        <li${g.id === diners.editing ? ' class="is-editing"' : ''}>
          <span class="diners-icon" aria-hidden="true">${dinerIcon(g)}</span>
          <span class="diners-name">${esc(g.name)}</span>
          <button type="button" class="btn btn-ghost btn-sm" data-action="diner-edit" data-id="${g.id}">Modifica</button>
          <button type="button" class="btn btn-ghost btn-sm btn-danger" data-action="diner-delete" data-id="${g.id}">Elimina</button>
        </li>`).join('')}</ul>`
    : '';
  const full = !editing && state.dinerGroups.length >= MAX_DINER_GROUPS;
  const icon = editing?.icon ?? '';
  const form = full
    ? `<p class="card-help">Hai già ${MAX_DINER_GROUPS} gruppi: per crearne un altro eliminane uno.</p>`
    : `
      <form class="diners-form" data-submit="diner-save" autocomplete="off">
        <h3>${editing ? `Modifica «${esc(editing.name)}»` : 'Nuovo gruppo'}</h3>
        <label class="field"><span>Nome</span>
          <input name="name" required maxlength="30" placeholder="es. Bambini" value="${esc(editing?.name ?? '')}"></label>
        <fieldset class="icon-grid">
          <legend>Simbolo</legend>
          ${Object.entries(DINER_ICONS).map(([key, [emoji, label]]) => `
            <label class="icon-option" title="${label}"><input type="radio" name="icon" value="${key}" required
              aria-label="${label}"${key === icon ? ' checked' : ''}><span aria-hidden="true">${emoji}</span></label>`).join('')}
        </fieldset>
        <div class="diners-actions">
          <button type="submit" class="btn btn-primary btn-sm">${editing ? 'Salva' : 'Aggiungi'}</button>
          ${editing ? '<button type="button" class="btn btn-ghost btn-sm" data-action="diner-cancel">Annulla</button>' : ''}
        </div>
      </form>`;
  return `
    <p class="card-help">I piatti della settimana sono per tutti, se non scegli un gruppo. Con i gruppi (es. adulti,
      bambini) segni i piatti solo per alcuni: nel menù compare il loro simbolo accanto al nome.</p>
    <p id="diners-message" class="card-message" role="status" hidden></p>
    ${list}
    ${form}
    ${diners.entry ? '<button type="button" class="link-btn diners-switch" data-action="diners-to-entry">← Torna al piatto</button>' : ''}`;
}

function showDinersMessage(text, isError = false) {
  const el = document.getElementById('diners-message');
  if (!el) return;
  el.textContent = text;
  el.className = isError ? 'card-message login-error' : 'card-message login-note';
  el.hidden = false;
}

// Gruppi cambiati: simboli del tabellone e scelta nella finestra dei piatti.
function refreshDinerGroups() {
  if (picker.group && !dinerGroup(picker.group)) picker.group = null;
  if (state.week && document.getElementById('week-score')) renderSlots();
  if (picker.dialog.open) renderPicker();
}

function chooseFor(id) {
  const entry = dinersEntry();
  diners.dialog.close();
  if (!entry || (entry.group ?? null) === id) return;
  entry.group = id;
  renderSlots();
  scheduleSave();
}

async function saveDiner(form) {
  const { name, icon } = Object.fromEntries(new FormData(form));
  const button = form.querySelector('[type="submit"]');
  button.disabled = true;
  try {
    const was = diners.editing;
    state.dinerGroups = await api('diner-group-save', { body: { id: was ?? undefined, name, icon } });
    diners.editing = null;
    renderDiners();
    showDinersMessage(was ? 'Gruppo modificato' : `Gruppo «${name.trim()}» creato`);
    refreshDinerGroups();
  } catch (err) {
    button.disabled = false;
    if (!(err instanceof AuthError)) showDinersMessage(err.message, true);
  }
}

async function deleteDiner(id) {
  const group = dinerGroup(id);
  if (!confirm(`Eliminare il gruppo «${group.name}»?\n\nI piatti segnati per questo gruppo tornano per tutti, anche nelle settimane passate.`)) return;
  try {
    state.dinerGroups = await api('diner-group-delete', { body: { id } });
    // Nella settimana aperta i suoi piatti tornano per tutti (sul server lo fa già il database).
    for (const day of Object.values(state.week?.meals ?? {})) {
      for (const entries of Object.values(day)) {
        for (const entry of entries) if (entry.group === id) entry.group = null;
      }
    }
    if (diners.editing === id) diners.editing = null;
    renderDiners();
    showDinersMessage(`Gruppo «${group.name}» eliminato`);
    refreshDinerGroups();
  } catch (err) {
    if (!(err instanceof AuthError)) showDinersMessage(err.message, true);
  }
}

// La finestra sta fuori da #app: i suoi eventi passano da qui.
diners.dialog.addEventListener('click', (e) => {
  if (e.target === diners.dialog) return diners.dialog.close(); // clic sullo sfondo
  const choice = e.target.closest('[data-for]');
  if (choice) return chooseFor(choice.dataset.for || null);
  const el = e.target.closest('[data-action]');
  if (el) actions[el.dataset.action]?.(el, e);
});
diners.dialog.addEventListener('submit', (e) => {
  e.preventDefault();
  saveDiner(e.target);
});

// Il nome del piatto nel tabellone si apre anche da tastiera.
app.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.chip-name[data-action]')) {
    e.preventDefault();
    e.target.click();
  }
});

Object.assign(actions, {
  'entry-for': (el) => {
    const slot = el.closest('.slot');
    openEntryFor(slot.dataset.day, slot.dataset.meal, Number(el.closest('.chip').dataset.index));
  },
  'diners-manage': openDinersManage,
  'diners-close': () => diners.dialog.close(),
  'diners-to-manage': () => {
    Object.assign(diners, { manage: true, editing: null });
    renderDiners();
  },
  'diners-to-entry': () => {
    diners.manage = false;
    renderDiners();
  },
  'diner-edit': (el) => {
    diners.editing = el.dataset.id;
    renderDiners();
    diners.body.querySelector('input[name="name"]')?.focus();
  },
  'diner-cancel': () => {
    diners.editing = null;
    renderDiners();
  },
  'diner-delete': (el) => deleteDiner(el.dataset.id),
});
