function showProfileModal() {
    openModal(`
        <div class="modal-header">
            <h3 class="modal-title">Profile Settings</h3>
            <button class="modal-close" onclick="closeModal()" aria-label="Close dialog">x</button>
        </div>
        <form onsubmit="handleProfileUpdateSubmit(event)">
            <div class="form-group">
                <label class="form-label">Email Address</label>
                <input type="email" id="profile-email" class="form-control" value="${escapeHtml(state.user?.email || '')}" required autocomplete="email">
            </div>

            <div class="form-group">
                <label class="form-label">Current Password</label>
                <input type="password" id="profile-current-password" class="form-control" autocomplete="current-password">
            </div>

            <div class="form-group">
                <label class="form-label">Change Password</label>
                <div class="password-input-wrapper">
                    <input type="password" id="profile-password" class="form-control" value="" placeholder="Enter new password (optional)" minlength="6" autocomplete="new-password">
                    <button type="button" class="password-toggle-btn" title="Toggle password visibility">${ICONS.eye}</button>
                </div>
                <span style="display: block; font-size: 0.75rem; color: var(--text-tertiary); margin-top: 0.35rem;">Leave empty to keep your current password.</span>
            </div>

            <div class="form-group" id="profile-confirm-group" style="display: none;">
                <label class="form-label">Confirm New Password</label>
                <div class="password-input-wrapper">
                    <input type="password" id="profile-confirm-password" class="form-control" value="" placeholder="Confirm your new password" minlength="6" autocomplete="new-password">
                    <button type="button" class="password-toggle-btn" title="Toggle password visibility">${ICONS.eye}</button>
                </div>
            </div>

            <div class="modal-footer-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Save Profile</button>
            </div>
        </form>
    `);

    const pwdInput = document.getElementById('profile-password');
    const confirmGroup = document.getElementById('profile-confirm-group');
    if (pwdInput && confirmGroup) {
        pwdInput.addEventListener('input', () => {
            confirmGroup.style.display = pwdInput.value.trim().length > 0 ? 'block' : 'none';
        });
    }
}

async function handleProfileUpdateSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('profile-email').value.trim();
    const password = document.getElementById('profile-password').value;
    const currentPassword = document.getElementById('profile-current-password').value;
    const confirmPassword = document.getElementById('profile-confirm-password')?.value || '';

    const payload = { email };
    if (password) {
        if (password.length < 6) {
            showToast('New password must be at least 6 characters long', 'error');
            return;
        }
        if (password !== confirmPassword) {
            showToast('New password and confirmation do not match', 'error');
            return;
        }
        if (!currentPassword) {
            showToast('Enter your current password', 'error');
            return;
        }
        payload.password = password;
        payload.current_password = currentPassword;
    }

    try {
        const res = await api.post('/auth/update-profile', payload);
        state.user = res.user;
        if (typeof updateNavUser === 'function') {
            updateNavUser();
        }
        closeModal();
        showToast(res.message);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

window.showProfileModal = showProfileModal;
window.handleProfileUpdateSubmit = handleProfileUpdateSubmit;
