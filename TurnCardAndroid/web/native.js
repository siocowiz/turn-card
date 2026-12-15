let importTarget = null;
function pickJson(callback) {
  importTarget = callback;
  native.restoreBackup();
}
window.TurnCardRestoreBackup = (str) => {
  const callback = importTarget;
  importTarget = null;
  if (callback) callback(new File([str], 'turncard.json', { type: 'application/json' }));
};
window.TurnCardBackupSaved = () => {
  db.changes = 0;
  store();
  updateUI();
};
window.TurnCardBack = () => {
  if (pendingGuide) {
    cancelGuide();
    return true;
  }
  if (panel.open) {
    panel.close();
    return true;
  }
  if (reading) {
    closeReader();
    return true;
  }
  if (isLib(category) && queryOpen) {
    library(lib);
    return true;
  }
  return false;
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (a) {
    e.preventDefault();
    native.openOfficial(a.href);
  }
});
function saveBlob(blob, name) {
  let reader = new FileReader();
  reader.onload = () => native.saveFile(reader.result.split(',')[1], name);
  reader.onerror = () => toast('File could not be prepared');
  reader.readAsDataURL(blob);
}
function editPhoto(g, restore = false) {
  function picked(url) {
    try {
      const mem = buffer(),
        id = g.guideId || g.id;
      M.setCover(mem, id, url);
      const old = db.covers;
      db.covers = M.covers(mem);
      db.changes++;
      if (!store()) {
        db.changes--;
        db.covers = old;
        throw Error('Not enough storage. Try a smaller picture.');
      }
      byId(g.id).cover = g.cover = url || g.originalCover || '';
      invalidateTiles();
      panel.close();
      if (reading) renderGuide();
      mount(lineup());
      updateUI();
      toast(url ? 'Box photo updated' : 'Original cover restored');
    } catch (e) {
      panel.close();
      toast(e.message);
    }
  }
  if (restore) picked(null);
  else {
    window.TurnCardCoverPicked = picked;
    native.pickCover();
  }
}
function draftTools(form, r) {
  const box = document.createElement('details');
  box.innerHTML =
    '<summary>Draft with Venice</summary><p class="hint">Optional. Sends the title, edition, player range and any rules below to Venice using your key. Charges may apply. Check the draft before saving.</p><label>API key<input class="entry" id="venice" type="password" autocomplete="off"></label><button type="button" class="menuRow" id="forget">Forget saved key</button><label>Rulebook text<textarea id="ruleInput" rows="4" maxlength="200000"></textarea></label><button type="button" id="draft" class="menuRow">Draft empty chapters</button><p role="status" class="hint" id="draftState"></p>';
  form.querySelector('.warning').before(box);
  const message = $('#draftState'),
    key = $('#venice'),
    btn = $('#draft');
  const refresh = () => {
    key.placeholder = native.hasAiKey() ? 'Key saved on device' : 'Paste your key';
    $('#forget').hidden = !native.hasAiKey();
  };
  refresh();
  $('#forget').onclick = () => {
    native.forgetAiKey();
    key.value = '';
    refresh();
  };
  btn.onclick = () => {
    if (!form.reportValidity()) return;
    if (key.value && !native.saveAiKey(key.value)) {
      message.textContent = 'Check your API key.';
      return;
    }
    key.value = '';
    refresh();
    if (!native.hasAiKey()) {
      message.textContent = 'Enter a Venice API key first.';
      return;
    }
    const opts = {
      name: $('#newTitle').value,
      edition: $('#printing').value,
      min: +form.elements.min.value,
      max: +form.elements.max.value,
      rules: $('#ruleInput').value,
    };
    if (!native.aiDraft(JSON.stringify(opts))) {
      message.textContent = 'Check the player range or finish the current draft.';
      return;
    }
    btn.disabled = true;
    message.textContent = 'Preparing draft…';
    window.TurnCardAiResult = (raw) => {
      btn.disabled = false;
      if (!form.isConnected) return;
      const reply = JSON.parse(raw);
      if (!reply.ok) {
        message.textContent = reply.error;
        return;
      }
      for (let k of chapters)
        if (!form.elements[k].value.trim() && Array.isArray(reply.draft[k]))
          form.elements[k].value = reply.draft[k].join('\n').slice(0, 12000);
      r.aiDraft = true;
      r.aiNotes = (reply.draft.unsure || []).join('\n');
      form.querySelector('details').open = true;
      message.textContent = 'Review each chapter before saving. ' + r.aiNotes;
    };
  };
}
