// Group page: load and display group expenses and balances.
async function loadGroupPage(groupIdOverride = null) {
    const groupId = Number(groupIdOverride || new URLSearchParams(window.location.search).get('id'));
    if (!groupId) {
        showToast('Group not found', 'error');
        window.location.href = 'dashboard.html';
        return;
    }

    try {
        const [groupRes, expRes, balRes] = await Promise.all([
            api.get(`/groups/${groupId}`),
            api.get(`/expenses/group/${groupId}`),
            api.get(`/balances/group/${groupId}/balances`)
        ]);

        state.currentGroup = groupRes.group;
        state.currentMembers = groupRes.members || [];
        state.currentGroupExpenses = expRes.expenses || [];
        state.currentGroupBalances = balRes.balances || [];
        state.currentSuggestedSettlements = balRes.suggested_settlements || [];

        const group = state.currentGroup;
        const totalSpending = balRes.total_spending || 0;
        const myBal = state.currentGroupBalances.find(item => Number(item.user_id) === Number(state.user.id));
        const myNet = myBal ? myBal.net_balance : 0;

        document.getElementById('group-name').textContent = group.group_name;
        document.getElementById('group-total-spending').textContent = formatMoney(totalSpending);
        const myBalance = document.getElementById('group-my-balance');
        myBalance.textContent = formatMoney(myNet, true);
        myBalance.className = myNet > 0.005 ? 'text-positive' : myNet < -0.005 ? 'text-negative' : 'text-neutral';
        document.getElementById('group-add-expense').onclick = showAddExpenseModal;
        document.getElementById('group-invite-member').onclick = showInviteMemberModal;
        document.getElementById('group-leave').onclick = () => handleLeaveGroup(group.id);
        document.getElementById('expenses-tab-count').textContent = state.currentGroupExpenses.length;
        document.getElementById('balances-tab-count').textContent = state.currentSuggestedSettlements.length;
        document.getElementById('members-strip').innerHTML = `
            <span class="members-label">Members:</span>
            ${state.currentMembers.map(member => `
                <div class="member-chip"><div class="member-chip-avatar">${escapeHtml(member.username.charAt(0).toUpperCase())}</div>
                <span>${escapeHtml(member.username)} ${Number(member.id) === Number(state.user.id) ? '(You)' : ''}</span></div>
            `).join('')}
        `;
        document.querySelectorAll('.tab-btn').forEach(button => {
            button.onclick = () => switchGroupTab(button.dataset.tab);
        });
        renderGroupTabContentIntoPage();
    } catch (error) {
        showToast(error.message, 'error');
        window.location.href = 'dashboard.html';
    }
}

async function renderGroupView(groupId) {
    await loadGroupPage(groupId);
}

function switchGroupTab(tab) {
    state.activeGroupTab = tab;
    document.querySelectorAll('.tab-btn').forEach(button => {
        button.classList.toggle('active', button.dataset.tab === tab);
    });
    renderGroupTabContentIntoPage();
}

function renderGroupTabContentIntoPage() {
    const target = document.getElementById('group-tab-content');
    if (target) target.innerHTML = renderGroupTabContent();
}

function renderGroupTabContent() {
    if (state.activeGroupTab === 'expenses') return renderExpensesTab();
    if (state.activeGroupTab === 'balances') return renderBalancesTab();
    return renderExpensesTab();
}

function renderExpensesTab() {
    const expenses = state.currentGroupExpenses;

    if (!expenses.length) {
        return `
            <div class="card" style="text-align: center; padding: 3rem 1.5rem;">
                <p style="color: var(--text-primary); font-weight: 600; margin-bottom: 0.5rem;">No expenses recorded yet</p>
                <p style="color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 1.25rem;">Log your first group expense to begin splitting fairly!</p>
                <button class="btn btn-primary" onclick="showAddExpenseModal()">${ICONS.plus} Add Expense</button>
            </div>
        `;
    }

    return `
        <div>
            <div style="margin-bottom: 1rem; color: var(--text-muted); font-size: 0.875rem;">
                Showing ${expenses.length} recorded expense${expenses.length === 1 ? '' : 's'}
            </div>
            ${expenses.map(expense => {
                const date = new Date(`${expense.expense_date}T00:00:00`);
                const month = date.toLocaleString('default', { month: 'short' });
                const day = date.getDate();
                const isPayer = Number(expense.paid_by) === Number(state.user.id);

                return `
                    <div>
                        <div class="expense-item">
                            <div class="expense-left">
                                <div class="expense-date-badge">
                                    <span class="expense-date-month">${month}</span>
                                    <span class="expense-date-day">${day}</span>
                                </div>
                                <div>
                                    <div class="expense-desc">${escapeHtml(expense.description)}</div>
                                    <div class="expense-sub">
                                        Paid by <strong style="color: var(--text-primary);">${escapeHtml(expense.payer_name)} ${isPayer ? '(You)' : ''}</strong> |
                                        <span style="font-family: var(--font-mono);">${expense.split_type} Split (${(expense.splits || []).length})</span>
                                    </div>
                                </div>
                            </div>
                            <div class="expense-right">
                                <div class="expense-amount">${formatMoney(expense.amount)}</div>
                                <div style="display: flex; gap: 0.4rem;">
                                    <button class="btn btn-secondary btn-sm" onclick="toggleExpenseDetails(${expense.id})">Details</button>
                                    <button class="btn btn-secondary btn-sm" onclick="showEditExpenseModal(${expense.id})" title="Edit expense">${ICONS.edit}</button>
                                    <button class="btn btn-danger btn-sm" onclick="handleDeleteExpense(${expense.id})" title="Delete expense">${ICONS.trash}</button>
                                </div>
                            </div>
                        </div>
                        <div id="split-box-${expense.id}" class="split-breakdown-box" style="display: none;">
                            <div style="font-weight: 600; color: var(--text-secondary); margin-bottom: 0.35rem; font-size: 0.75rem;">Split Breakdown:</div>
                            ${(expense.splits || []).map(split => `
                                <div class="split-breakdown-row">
                                    <span>${escapeHtml(split.username)} ${Number(split.user_id) === Number(state.user.id) ? '(You)' : ''}</span>
                                    <span style="font-family: var(--font-mono); font-weight: 600;">${formatMoney(split.amount)}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function renderBalancesTab() {
    const suggested = state.currentSuggestedSettlements;
    const balances = state.currentGroupBalances;

    return `
        <div class="balances-layout">
            
            <div>
                <div class="section-header">
                    <h3 class="section-title">Suggested Debt Settlements</h3>
                    <button class="btn btn-secondary btn-sm" onclick="showCustomSettlementModal()">
                        + Custom Settle
                    </button>
                </div>

                ${suggested.length === 0 ? `
                    <div class="card" style="text-align: center; padding: 2rem 1.5rem; background-color: var(--surface-secondary); border: 1px solid var(--border);">
                        <p style="color: var(--primary); font-weight: 700; font-size: 1rem;">All debts in this group are fully settled!</p>
                        <p style="color: var(--text-muted); font-size: 0.8125rem; margin-top: 0.25rem;">All member balances are settled.</p>
                    </div>
                ` : `
                    <div>
                        ${suggested.map(s => {
                            const isPayer = Number(s.payer_id) === Number(state.user.id);
                            const isPayee = Number(s.payee_id) === Number(state.user.id);

                            return `
                                <div class="debt-card">
                                    <div class="debt-info">
                                        <div class="debt-avatar">${s.payer_name.charAt(0).toUpperCase()}</div>
                                        <div>
                                            <div style="font-size: 0.875rem; color: var(--text); font-weight: 600; display: flex; align-items: center; gap: 0.35rem; flex-wrap: wrap;">
                                                <span>${escapeHtml(s.payer_name)} ${isPayer ? '(You)' : ''}</span>
                                                <span class="debt-arrow" aria-label="pays">${ICONS.arrowRight}</span>
                                                <span>${escapeHtml(s.payee_name)} ${isPayee ? '(You)' : ''}</span>
                                            </div>
                                            <div style="font-size: 1.15rem; font-weight: 700; color: var(--danger); font-family: var(--font-mono); margin-top: 0.25rem;">
                                                ${formatMoney(s.amount)}
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <button class="btn btn-primary btn-sm" onclick="showSettlementModal(${s.payer_id}, ${s.payee_id}, ${s.amount})">
                                            Settle Up
                                        </button>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `}
            </div>

            <div>
                <div class="section-header">
                    <h3 class="section-title">Individual Member Balances</h3>
                </div>
                <div class="card" style="padding: 1rem 1.25rem;">
                    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                        ${balances.map(b => {
                            const isMe = Number(b.user_id) === Number(state.user.id);
                            const net = b.net_balance;
                            return `
                                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.65rem 0; border-bottom: 1px solid var(--border);">
                                    <div>
                                        <div style="font-size: 0.875rem; font-weight: 600; color: var(--text-primary);">
                                            ${escapeHtml(b.username)} ${isMe ? '(You)' : ''}
                                        </div>
                                        <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 0.15rem;">
                                            Paid: ${formatMoney(b.total_paid)} | Share: ${formatMoney(b.total_share)}
                                        </div>
                                    </div>
                                    <div style="font-family: var(--font-mono); font-weight: 700; font-size: 0.95rem;" class="${net > 0.005 ? 'text-positive' : net < -0.005 ? 'text-negative' : 'text-neutral'}">
                                        ${formatMoney(net, true)}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;
}




window.loadGroupPage = loadGroupPage;
window.renderGroupView = renderGroupView;
window.switchGroupTab = switchGroupTab;
window.renderGroupTabContent = renderGroupTabContent;
window.renderExpensesTab = renderExpensesTab;
window.renderBalancesTab = renderBalancesTab;
window.appReady.then(loadGroupPage);
