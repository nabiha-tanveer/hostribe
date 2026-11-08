

let activeModalEscapeHandler = null;

function openModal(html) {
    closeModal();
    const overlay = document.createElement('div');
    overlay.id = 'active-modal-overlay';
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `
        <div class="modal-content" onclick="event.stopPropagation()">
            ${html}
        </div>
    `;
    overlay.onclick = closeModal;
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    if (typeof setupPasswordToggles === 'function') {
        setupPasswordToggles(overlay);
    }

    activeModalEscapeHandler = (e) => {
        if (e.key === 'Escape' || e.keyCode === 27) {
            closeModal();
        }
    };
    document.addEventListener('keydown', activeModalEscapeHandler);
}

function closeModal() {

    const existing = document.getElementById('active-modal-overlay');
    if (existing) {
        existing.remove();
    }
    document.body.style.overflow = '';
    if (activeModalEscapeHandler) {
        document.removeEventListener('keydown', activeModalEscapeHandler);
        activeModalEscapeHandler = null;
    }
}

function showConfirmModal({ title = 'Are you sure?', message = '', confirmText = 'Confirm', confirmClass = 'btn-danger', onConfirm }) {
    openModal(`
        <div class="modal-header">
            <h3 class="modal-title">${escapeHtml(title)}</h3>
            <button class="modal-close" onclick="closeModal()" aria-label="Close dialog">x</button>
        </div>
        <div style="margin-bottom: 1.5rem; color: var(--text-secondary); font-size: 0.875rem; line-height: 1.6;">
            ${escapeHtml(message)}
        </div>
        <div class="modal-footer-actions">
            <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
            <button type="button" id="confirm-modal-action-btn" class="btn ${confirmClass}">${escapeHtml(confirmText)}</button>
        </div>
    `);

    const btn = document.getElementById('confirm-modal-action-btn');
    if (btn) {
        btn.onclick = async () => {
            closeModal();
            if (typeof onConfirm === 'function') {
                await onConfirm();
            }
        };
    }
}

window.openModal = openModal;
window.closeModal = closeModal;
window.showConfirmModal = showConfirmModal;

function showCreateGroupModal() {
    openModal(`
        <div class="modal-header">
            <h3 class="modal-title">Create New Group</h3>
            <button class="modal-close" onclick="closeModal()" aria-label="Close dialog">x</button>
        </div>
        <form onsubmit="handleCreateGroupSubmit(event)">
            <div class="form-group">
                <label class="form-label">Group Name</label>
                <input type="text" id="new-group-name" class="form-control" placeholder="e.g. Hunza Trip 2026, Flat 402" required autofocus>
            </div>
            <div class="modal-footer-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Create Group</button>
            </div>
        </form>
    `);
}

async function handleCreateGroupSubmit(e) {
    e.preventDefault();
    const group_name = document.getElementById('new-group-name').value.trim();

    try {
        const res = await api.post('/groups/create', { group_name });
        closeModal();
        showToast('Group created successfully!');
        window.location.href = `group.html?id=${res.group.id}`;
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function handleLeaveGroup(groupId) {
    showConfirmModal({
        title: 'Leave Group',
        message: 'Are you sure you want to leave this group? Note that your net balance must be settled (0.00) before leaving.',
        confirmText: 'Leave Group',
        confirmClass: 'btn-danger',
        onConfirm: async () => {
            try {
                const res = await api.post(`/groups/${groupId}/leave`);
                showToast(res.message);
                window.location.href = 'dashboard.html';
            } catch (err) {
                showToast(err.message, 'error');
            }
        }
    });
}

window.showCreateGroupModal = showCreateGroupModal;
window.handleCreateGroupSubmit = handleCreateGroupSubmit;
window.handleLeaveGroup = handleLeaveGroup;

