function renderPendingInvitesAlert() {
    if (!state.pendingInvites || state.pendingInvites.length === 0) return '';
    return `
        <div class="invitation-alert">
            <div class="invitation-alert-title">Pending Group Invitations (${state.pendingInvites.length})</div>
            <div>
                ${state.pendingInvites.map(invite => `
                    <div class="invitation-item">
                        <div><span class="invitation-group-name">${escapeHtml(invite.group_name)}</span>
                        <span class="invitation-by">invited by ${escapeHtml(invite.inviter_name)}</span></div>
                        <div class="invitation-actions">
                            <button class="btn btn-primary btn-sm" onclick="respondToInvite(${invite.id}, 'accept')">Accept</button>
                            <button class="btn btn-secondary btn-sm" onclick="respondToInvite(${invite.id}, 'ignore')">Ignore</button>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function renderGroupCard(group) {
    const net = group.user_net_balance || 0;
    const isOwed = net > 0.005;
    const owes = net < -0.005;
    return `
        <div class="card card-interactive" tabindex="0" role="link"
             onclick="window.location.href='group.html?id=${group.id}'"
             onkeydown="if(event.key==='Enter'||event.key===' ')window.location.href='group.html?id=${group.id}'">
            <div class="group-card-header">
                <div><h3 class="group-name">${escapeHtml(group.group_name)}</h3>
                    <div class="group-member-count">${group.member_count} member${group.member_count !== 1 ? 's' : ''}</div></div>
                <div class="group-card-balance"><div class="group-balance-label">Your Balance</div>
                    <div class="group-balance-value ${isOwed ? 'text-positive' : owes ? 'text-negative' : 'text-neutral'}">
                        ${isOwed ? `+${formatMoney(net)}` : owes ? `-${formatMoney(Math.abs(net))}` : 'Settled up'}
                    </div></div>
            </div>
            <div class="group-card-footer"><span>Group #${group.id}</span><span>Created ${formatDate(group.created_at)}</span></div>
        </div>
    `;
}

async function loadDashboardPage() {
    const groupsContent = document.getElementById('groups-content');
    if (groupsContent) groupsContent.innerHTML = '<div class="card loading-card">Loading your groups...</div>';

    try {
        const data = await api.get('/balances/dashboard');
        state.dashboard = data;
        if (typeof loadPendingInvites === 'function') await loadPendingInvites();

        const summary = data.summary || { total_you_owe: 0, total_owed_to_you: 0, net_balance: 0 };
        const groups = data.groups || [];

        document.getElementById('welcome-username').textContent = state.user?.username || 'there';
        document.getElementById('metric-you-owe').textContent = formatMoney(summary.total_you_owe);
        document.getElementById('metric-owed-to-you').textContent = formatMoney(summary.total_owed_to_you);
        document.getElementById('metric-net-balance').textContent = formatMoney(summary.net_balance, true);
        document.getElementById('metric-you-owe-note').textContent = summary.total_you_owe > 0.005 ? 'Payment owed across active groups' : 'You are completely square';
        document.getElementById('metric-owed-to-you-note').textContent = summary.total_owed_to_you > 0.005 ? 'Receivables pending from members' : 'No pending receivables';
        document.getElementById('metric-net-balance-note').textContent = summary.net_balance > 0.005 ? 'Overall positive balance' : summary.net_balance < -0.005 ? 'Overall payment required' : 'All balances fully settled';
        const net = document.getElementById('metric-net-balance');
        net.className = `metric-value ${summary.net_balance > 0.005 ? 'text-positive' : summary.net_balance < -0.005 ? 'text-negative' : 'text-neutral'}`;
        const netDot = document.getElementById('metric-net-dot');
        netDot.className = `metric-dot ${summary.net_balance > 0.005 ? 'metric-dot-positive' : summary.net_balance < -0.005 ? 'metric-dot-negative' : 'metric-dot-neutral'}`;

        document.getElementById('pending-invites-alert').innerHTML = renderPendingInvitesAlert();
        document.getElementById('groups-count').textContent = `${groups.length} active`;
        groupsContent.innerHTML = groups.length
            ? `<div class="groups-grid">${groups.map(renderGroupCard).join('')}</div>`
            : `<div class="card empty-state"><p class="empty-state-title">No Groups Yet</p><p class="empty-state-text">Create a group for trips, roommates, or dinner to start splitting expenses fairly!</p><button class="btn btn-primary" onclick="showCreateGroupModal()">+ Create First Group</button></div>`;
    } catch (error) {
        showToast(error.message, 'error');
        if (groupsContent) groupsContent.innerHTML = '<div class="card empty-state">Could not load your dashboard. Please refresh the page.</div>';
    }
}

window.loadDashboardPage = loadDashboardPage;
window.renderPendingInvitesAlert = renderPendingInvitesAlert;
window.renderGroupCard = renderGroupCard;
window.appReady.then(loadDashboardPage);
