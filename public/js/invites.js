function showInviteMemberModal() {
    openModal(`
        <div class="modal-header">
            <h3 class="modal-title">Invite Member to Group</h3>
            <button class="modal-close" onclick="closeModal()" aria-label="Close dialog">x</button>
        </div>
        <form onsubmit="handleInviteMemberSubmit(event)">
            <div class="form-group">
                <label class="form-label">Member's Email Address</label>
                <input type="email" id="invite-email" class="form-control" placeholder="friend@example.com" required>
            </div>
            <div class="modal-footer-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Send Invitation</button>
            </div>
        </form>
    `);
}

async function handleInviteMemberSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('invite-email').value.trim();
    const group_id = state.currentGroup.id;

    try {
        const res = await api.post(`/groups/${group_id}/invite`, { email });
        closeModal();
        showToast(res.message);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function showInvitesModal() {
    openModal(`
        <div class="modal-header">
            <h3 class="modal-title">Pending Invitations (${state.pendingInvites.length})</h3>
            <button class="modal-close" onclick="closeModal()" aria-label="Close dialog">x</button>
        </div>
        <div>
            ${state.pendingInvites.length === 0 ? `
                <p style="color: var(--text-secondary); text-align: center; padding: 2rem 0;">No pending invitations.</p>
            ` : `
                <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                    ${state.pendingInvites.map(inv => `
                        <div class="invite-modal-row">
                            <div>
                                <div style="display: flex; align-items: center; gap: 0.45rem;">
                                    <span style="font-weight: 700; color: var(--text-primary);">${escapeHtml(inv.group_name)}</span>
                                </div>
                                <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 0.15rem;">
                                    Invited by ${escapeHtml(inv.inviter_name)} | ${new Date(inv.created_at).toLocaleDateString()}
                                </div>
                            </div>
                            <div class="invite-modal-actions">
                                <button class="btn btn-primary btn-sm" onclick="respondToInvite(${inv.id}, 'accept')">
                                    Accept
                                </button>
                                <button class="btn btn-secondary btn-sm" onclick="respondToInvite(${inv.id}, 'ignore')">
                                    Ignore
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `}
        </div>
    `);
}

async function respondToInvite(inviteId, action) {
    try {
        const res = await api.post(`/invites/${inviteId}/respond`, { action });
        closeModal();
        showToast(res.message);
        await loadPendingInvites();
        if (action === 'accept' && res.group_id) {
            window.location.href = `group.html?id=${res.group_id}`;
        } else {
            window.location.href = 'dashboard.html';
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function loadPendingInvites() {
    if (!state.user) return;
    try {
        const res = await api.get('/invites/pending');
        state.pendingInvites = res.invitations || [];
        if (typeof updateNavUser === 'function') {
            updateNavUser();
        }
    } catch (e) {
        state.pendingInvites = [];
    }
}


window.showInviteMemberModal = showInviteMemberModal;
window.handleInviteMemberSubmit = handleInviteMemberSubmit;
window.showInvitesModal = showInvitesModal;
window.respondToInvite = respondToInvite;
window.loadPendingInvites = loadPendingInvites;

