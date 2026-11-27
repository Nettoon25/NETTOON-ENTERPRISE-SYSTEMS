/* Universal People & HR profile photos. Images are stored as Blobs in IndexedDB, keyed by permanent person ID. */
(function () {
  const store = () => window.NEMSBinaryStore;
  const urls = new Map();
  const pending = new Set();
  const PHOTO_MAX = 8 * 1024 * 1024;

  function modalPersonId() {
    const modal = document.getElementById('people-modal');
    if (!modal) return null;
    const label = modal.querySelector('.section-kicker')?.textContent || '';
    const match = label.match(/PERSONNEL RECORD\s*[·•-]\s*(P-[A-Z0-9-]+)/i);
    if (match) return match[1];
    const name = modal.querySelector('#profile-title, .people-modal-head h2')?.textContent?.trim().toLowerCase();
    if (!name) return null;
    const person = (window.NEMSPeople?.people || []).find(p => `${p.firstName} ${p.lastName}`.trim().toLowerCase() === name);
    return person?.id || null;
  }

  function personIdForAvatar(node) {
    const owner = node.closest('[data-id]');
    if (owner?.dataset.id) return owner.dataset.id;
    if (node.closest('#people-modal')) return modalPersonId();
    return null;
  }

  async function hydrateAvatar(node, id) {
    if (!id || !store() || node.dataset.photoHydrated === 'true' || pending.has(id)) return;
    pending.add(id);
    try {
      const record = await store().get(`person-photo:${id}`);
      if (!node.isConnected) return;
      const matching = document.querySelectorAll(`[data-person-avatar="${CSS.escape(id)}"]`);
      matching.forEach(avatar => { avatar.dataset.photoHydrated = 'true'; });
      if (!record?.blob) return;
      let cached = urls.get(id);
      if (!cached || cached.updatedAt !== record.updatedAt) {
        if (cached) URL.revokeObjectURL(cached.url);
        cached = { url: URL.createObjectURL(record.blob), updatedAt: record.updatedAt };
        urls.set(id, cached);
      }
      matching.forEach(avatar => {
        let image = avatar.querySelector('img');
        if (!image) { image = document.createElement('img'); image.alt = ''; avatar.replaceChildren(image); }
        image.src = cached.url;
      });
      const removeButton = document.querySelector('#people-modal .profile-photo-controls [data-person-photo-action="remove"]');
      if (removeButton && modalPersonId() === id) removeButton.disabled = false;
    } catch (error) {
      console.warn('NEMS profile image could not be loaded:', error);
    } finally { pending.delete(id); }
  }

  function ensureProfileControls() {
    const modal = document.getElementById('people-modal');
    const summary = modal?.querySelector('.profile-summary');
    if (!modal || !summary || summary.querySelector('.profile-photo-controls')) return;
    const id = modalPersonId();
    if (!id) return;
    const controls = document.createElement('div');
    controls.className = 'profile-photo-controls';
    controls.innerHTML = `<input class="profile-photo-input" type="file" accept="image/*" data-person-photo-input="${id}" aria-label="Choose profile photo"><button type="button" class="button button-outline" data-person-photo-action="choose" data-id="${id}">Change photo</button><button type="button" class="button button-quiet" data-person-photo-action="remove" data-id="${id}">Remove</button>`;
    summary.append(controls);
  }

  function decorate() {
    ensureProfileControls();
    document.querySelectorAll('#page-content .people-avatar, #people-modal .people-avatar').forEach(node => {
      const id = personIdForAvatar(node);
      if (!id) return;
      node.dataset.personAvatar = id;
      hydrateAvatar(node, id);
    });
    const controls = document.querySelector('#people-modal .profile-photo-controls');
    if (controls) {
      const id = modalPersonId();
      const remove = controls.querySelector('[data-person-photo-action="remove"]');
      if (remove) remove.disabled = !urls.has(id);
      const avatar = document.querySelector('#people-modal .avatar-large');
      if (avatar && avatar.querySelector('img')) remove?.removeAttribute('disabled');
    }
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-person-photo-action]');
    if (!button) return;
    const id = button.dataset.id;
    if (button.dataset.personPhotoAction === 'choose') {
      document.querySelector(`[data-person-photo-input="${CSS.escape(id)}"]`)?.click();
    } else if (button.dataset.personPhotoAction === 'remove') {
      if (!window.confirm('Remove this person’s profile photo?')) return;
      store()?.delete(`person-photo:${id}`).then(() => {
        const cached = urls.get(id);
        if (cached) URL.revokeObjectURL(cached.url);
        urls.delete(id);
        document.querySelectorAll(`[data-person-avatar="${CSS.escape(id)}"]`).forEach(node => {
          node.dataset.photoHydrated = 'true';
          const person = (window.NEMSPeople?.people || []).find(p => p.id === id);
          node.textContent = person ? `${person.firstName[0] || ''}${person.lastName[0] || ''}`.toUpperCase() : '';
        });
        decorate();
        window.dispatchEvent(new CustomEvent('nems:profile-photo-updated', { detail: { personId: id } }));
        try { localStorage.setItem('nems-profile-photo-sync', JSON.stringify({ personId: id, at: new Date().toISOString() })); } catch (_) {}
        window.NEMSApp?.toast('Profile photo removed.');
      }).catch(error => window.NEMSApp?.toast(error.message || 'Could not remove profile photo.'));
    }
  });

  document.addEventListener('change', event => {
    const input = event.target.closest('[data-person-photo-input]');
    if (!input) return;
    const file = input.files?.[0];
    const id = input.dataset.personPhotoInput;
    if (!file) return;
    if (!file.type.startsWith('image/')) { window.NEMSApp?.toast('Choose a valid image file.'); input.value = ''; return; }
    if (file.size > PHOTO_MAX) { window.NEMSApp?.toast('Profile photos must be 8 MB or smaller.'); input.value = ''; return; }
    store()?.put(`person-photo:${id}`, file).then(() => {
      const old = urls.get(id);
      if (old) URL.revokeObjectURL(old.url);
      urls.set(id, { url: URL.createObjectURL(file), updatedAt: new Date().toISOString() });
      document.querySelectorAll(`[data-person-avatar="${CSS.escape(id)}"]`).forEach(node => {
        node.dataset.photoHydrated = 'true';
        const image = document.createElement('img'); image.alt = ''; image.src = urls.get(id).url; node.replaceChildren(image);
      });
      decorate();
      window.dispatchEvent(new CustomEvent('nems:profile-photo-updated', { detail: { personId: id } }));
      try { localStorage.setItem('nems-profile-photo-sync', JSON.stringify({ personId: id, at: new Date().toISOString() })); } catch (_) {}
      window.NEMSApp?.toast('Profile photo saved to this browser.');
    }).catch(error => window.NEMSApp?.toast(error.message || 'Could not save profile photo.'));
    input.value = '';
  });

  const observer = new MutationObserver(() => decorate());
  observer.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('storage', event => {
    if (event.key === 'nems-people-demo-v1') decorate();
    if (event.key === 'nems-profile-photo-sync' && event.newValue) {
      try { const id = JSON.parse(event.newValue).personId; document.querySelectorAll(`[data-person-avatar=\"${CSS.escape(id)}\"]`).forEach(node => { node.dataset.photoHydrated = 'false'; }); decorate(); } catch (_) {}
    }
  });
  window.addEventListener('nems:profile-photo-updated', decorate);
  window.NEMSPeoplePhotos = { refresh: decorate };
  decorate();
})();
