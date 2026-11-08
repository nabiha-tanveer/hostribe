function showAddExpenseModal() {
    state.expenseModalMode = 'create';
    state.editingExpenseId = null;
    state.expenseSplitMode = 'EQUAL';
    state.exactSplits = {};
    renderExpenseModal();
}

function showEditExpenseModal(expenseId) {
    const exp = state.currentGroupExpenses.find(e => e.id === expenseId);
    if (!exp) return;

    state.expenseModalMode = 'edit';
    state.editingExpenseId = expenseId;
    state.expenseSplitMode = exp.split_type || 'EQUAL';
    state.exactSplits = {};
    if (exp.splits) {
        exp.splits.forEach(s => {
            state.exactSplits[s.user_id] = s.amount;
        });
    }

    renderExpenseModal(exp);
}

function renderExpenseModal(existing = null) {
    const isEdit = state.expenseModalMode === 'edit';
    const group = state.currentGroup;
    const members = state.currentMembers;
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const description = existing ? existing.description : '';
    const amount = existing ? existing.amount : '';
    const paidBy = existing ? existing.paid_by : state.user.id;
    const date = existing ? existing.expense_date : today;

    openModal(`
        <div class="modal-header">
            <h3 class="modal-title">${isEdit ? 'Edit Expense' : 'Add Expense'}</h3>
            <button class="modal-close" onclick="closeModal()" aria-label="Close dialog">x</button>
        </div>
        <form onsubmit="handleExpenseFormSubmit(event)">
            <div class="form-group">
                <label class="form-label">Description</label>
                <input type="text" id="expense-desc" class="form-control" placeholder="What was this expense for?" value="${escapeHtml(description)}" required>
            </div>

            <div style="display: grid; gap: 0.75rem;" class="expense-fields-grid">
                <div class="form-group">
                    <label class="form-label">Amount</label>
                    <input type="number" step="0.01" min="0.01" id="expense-amount" class="form-control" placeholder="0.00" value="${amount}" oninput="updateExpenseSplitsPreview()" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Expense Date</label>
                    <input type="date" id="expense-date" class="form-control" value="${date}" required>
                </div>
            </div>

            <div class="form-group">
                <label class="form-label">Paid By</label>
                <select id="expense-paid-by" class="form-control">
                    ${members.map(m => `
                        <option value="${m.id}" ${Number(m.id) === Number(paidBy) ? 'selected' : ''}>
                            ${escapeHtml(m.username)} ${Number(m.id) === Number(state.user.id) ? '(You)' : ''}
                        </option>
                    `).join('')}
                </select>
            </div>

            <div class="form-group">
                <label class="form-label">Split Mode</label>
                <div class="split-mode-selector">
                    <div class="split-pill ${state.expenseSplitMode === 'EQUAL' ? 'active' : ''}" data-mode="EQUAL" onclick="setSplitMode('EQUAL')">
                        Equal Split (Default)
                    </div>
                    <div class="split-pill ${state.expenseSplitMode === 'EXACT' ? 'active' : ''}" data-mode="EXACT" onclick="setSplitMode('EXACT')">
                        Exact Amounts
                    </div>
                </div>
            </div>

            <div class="form-group">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.45rem;">
                    <label class="form-label" style="margin-bottom: 0;">Split Participants</label>
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <button type="button" id="distribute-exact-btn" class="btn btn-secondary btn-sm" onclick="distributeEvenlyToExact()" style="display: ${state.expenseSplitMode === 'EXACT' ? 'inline-flex' : 'none'}; font-size: 0.72rem; padding: 0.2rem 0.5rem;">
                            Distribute Evenly
                        </button>
                        <span id="split-mode-helper" style="font-size: 0.75rem; color: var(--primary); font-weight: 600;"></span>
                    </div>
                </div>

                <div class="split-members-list" id="expense-members-list">
                    ${members.map(m => {
                        const isChecked = existing && existing.splits ? existing.splits.some(s => Number(s.user_id) === Number(m.id)) : true;
                        const exactVal = state.exactSplits[m.id] !== undefined ? state.exactSplits[m.id] : '';
                        return `
                            <div class="split-member-row">
                                <label style="display: flex; align-items: center; gap: 0.5rem; flex: 1; cursor: pointer;">
                                    <input type="checkbox" value="${m.id}" class="member-split-cb" ${isChecked ? 'checked' : ''} onchange="updateExpenseSplitsPreview()">
                                    <span>${escapeHtml(m.username)} ${Number(m.id) === Number(state.user.id) ? '(You)' : ''}</span>
                                </label>
                                <div class="exact-amount-container" style="${state.expenseSplitMode === 'EXACT' ? 'display: block;' : 'display: none;'}">
                                    <input type="number" step="0.01" min="0" class="form-control exact-split-input" style="width: 105px; padding: 0.3rem 0.55rem; text-align: right; font-family: var(--font-mono);" data-userid="${m.id}" value="${exactVal}" placeholder="0.00" oninput="handleExactInputChange(${m.id}, this.value)">
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>

            <div id="exact-split-warning" style="display: none; color: var(--danger); background-color: var(--surface-secondary); border: 1px solid var(--danger); border-radius: var(--radius-sm); padding: 0.55rem 0.75rem; font-size: 0.8125rem; margin-bottom: 1rem;"></div>
<div class="modal-footer-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" id="expense-submit-btn" class="btn btn-primary">${isEdit ? 'Update Expense' : 'Save Expense'}</button>
            </div>
        </form>
    `);

    updateExpenseSplitsPreview();
}

function setSplitMode(mode) {
    state.expenseSplitMode = mode;
    document.querySelectorAll('.split-pill').forEach(p => {
        p.classList.toggle('active', p.getAttribute('data-mode') === mode);
    });

    const exactContainers = document.querySelectorAll('.exact-amount-container');
    exactContainers.forEach(c => {
        c.style.display = mode === 'EXACT' ? 'block' : 'none';
    });

    const distBtn = document.getElementById('distribute-exact-btn');
    if (distBtn) {
        distBtn.style.display = mode === 'EXACT' ? 'inline-flex' : 'none';
    }

    updateExpenseSplitsPreview();
}

function handleExactInputChange(userId, val) {
    state.exactSplits[userId] = parseFloat(val) || 0;
    updateExpenseSplitsPreview();
}

function distributeEvenlyToExact() {
    const amount = parseFloat(document.getElementById('expense-amount')?.value) || 0;
    const checked = Array.from(document.querySelectorAll('.member-split-cb:checked')).map(cb => parseInt(cb.value, 10));
    if (amount <= 0 || checked.length === 0) return;

    const count = checked.length;
    const baseShare = Math.floor((amount / count) * 100) / 100;
    const remainder = parseFloat((amount - (baseShare * count)).toFixed(2));

    checked.forEach((uid, index) => {
        const val = index === 0 ? parseFloat((baseShare + remainder).toFixed(2)) : baseShare;
        state.exactSplits[uid] = val;
        const input = document.querySelector(`.exact-split-input[data-userid="${uid}"]`);
        if (input) input.value = val.toFixed(2);
    });

    updateExpenseSplitsPreview();
}

function updateExpenseSplitsPreview() {
    const amount = parseFloat(document.getElementById('expense-amount')?.value) || 0;
    const checked = Array.from(document.querySelectorAll('.member-split-cb:checked')).map(cb => parseInt(cb.value, 10));
    const helper = document.getElementById('split-mode-helper');
    const warning = document.getElementById('exact-split-warning');
    const submitBtn = document.getElementById('expense-submit-btn');

    document.querySelectorAll('.split-member-row').forEach(row => {
        const cb = row.querySelector('.member-split-cb');
        const input = row.querySelector('.exact-split-input');
        if (cb && input) {
            input.disabled = !cb.checked;
            input.style.opacity = cb.checked ? '1' : '0.35';
        }
    });

    if (!helper) return;

    if (checked.length === 0) {
        helper.textContent = 'Select at least 1 person';
        helper.style.color = 'var(--color-coral)';
        if (submitBtn) submitBtn.disabled = true;
        return;
    }

    helper.style.color = 'var(--color-teal)';

    if (state.expenseSplitMode === 'EQUAL') {
        if (warning) warning.style.display = 'none';
        if (submitBtn) submitBtn.disabled = (amount <= 0);

        const count = checked.length;
        if (count > 0 && amount > 0) {
            const each = (amount / count).toFixed(2);
            helper.textContent = `${each} each (${count} member${count > 1 ? 's' : ''})`;
        } else {
            helper.textContent = `0.00 each`;
        }
    } else {

        let sum = 0;
        checked.forEach(uid => {
            const input = document.querySelector(`.exact-split-input[data-userid="${uid}"]`);
            const val = input ? parseFloat(input.value) || 0 : 0;
            sum += val;
        });

        sum = parseFloat(sum.toFixed(2));
        const diff = parseFloat((amount - sum).toFixed(2));
        helper.textContent = `Allocated: ${sum.toFixed(2)} / ${amount.toFixed(2)}`;

        if (amount <= 0) {
            if (warning) {
                warning.textContent = 'Please enter a total expense amount greater than 0.';
                warning.style.display = 'block';
            }
            if (submitBtn) submitBtn.disabled = true;
        } else if (Math.abs(diff) > 0.01) {
            if (warning) {
                if (diff > 0) {
                    warning.textContent = `Remaining to allocate: ${diff.toFixed(2)} (Sum: ${sum.toFixed(2)} of ${amount.toFixed(2)})`;
                } else {
                    warning.textContent = `Over-allocated by ${Math.abs(diff).toFixed(2)} (Sum: ${sum.toFixed(2)} of ${amount.toFixed(2)})`;
                }
                warning.style.display = 'block';
            }
            if (submitBtn) submitBtn.disabled = true;
        } else {
            if (warning) warning.style.display = 'none';
            if (submitBtn) submitBtn.disabled = false;
        }
    }
}

async function handleExpenseFormSubmit(e) {
    e.preventDefault();
    const group_id = state.currentGroup.id;
    const description = document.getElementById('expense-desc').value.trim();
    const amount = parseFloat(document.getElementById('expense-amount').value);
    const expense_date = document.getElementById('expense-date').value;
    const paid_by = parseInt(document.getElementById('expense-paid-by').value, 10);
    const split_type = state.expenseSplitMode;

    const checkedMembers = Array.from(document.querySelectorAll('.member-split-cb:checked')).map(cb => parseInt(cb.value, 10));
    if (checkedMembers.length === 0) {
        showToast('Please select at least one member for split', 'error');
        return;
    }

    let splits = [];
    if (split_type === 'EQUAL') {
        splits = checkedMembers.map(uid => ({ user_id: uid }));
    } else {
        splits = checkedMembers.map(uid => {
            const input = document.querySelector(`.exact-split-input[data-userid="${uid}"]`);
            return {
                user_id: uid,
                amount: input ? parseFloat(input.value) || 0 : 0
            };
        });
    }

    try {
        const payload = {
            description, amount, paid_by, expense_date, split_type, splits,
        };

        if (state.expenseModalMode === 'edit') {
            await api.put(`/expenses/${state.editingExpenseId}`, payload);
            showToast('Expense updated successfully');
        } else {
            payload.group_id = group_id;
            await api.post('/expenses', payload);
            showToast('Expense added successfully');
        }
            closeModal();
        if (typeof renderGroupView === 'function') {
            await renderGroupView(group_id);
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function handleDeleteExpense(expenseId) {
    showConfirmModal({
        title: 'Delete Expense',
        message: 'Are you sure you want to delete this expense? This action will permanently remove it and recalculate all group balances.',
        confirmText: 'Delete Expense',
        confirmClass: 'btn-danger',
        onConfirm: async () => {
            try {
                await api.delete(`/expenses/${expenseId}`);
                showToast('Expense deleted');
                if (typeof renderGroupView === 'function') {
                    await renderGroupView(state.currentGroup.id);
                }
            } catch (err) {
                showToast(err.message, 'error');
            }
        }
    });
}

function toggleExpenseDetails(expenseId) {
    const box = document.getElementById(`split-box-${expenseId}`);
    if (box) {
        box.style.display = box.style.display === 'none' ? 'block' : 'none';
    }
}

window.showAddExpenseModal = showAddExpenseModal;
window.showEditExpenseModal = showEditExpenseModal;
window.renderExpenseModal = renderExpenseModal;
window.setSplitMode = setSplitMode;
window.handleExactInputChange = handleExactInputChange;
window.distributeEvenlyToExact = distributeEvenlyToExact;
window.updateExpenseSplitsPreview = updateExpenseSplitsPreview;
window.handleExpenseFormSubmit = handleExpenseFormSubmit;
window.handleDeleteExpense = handleDeleteExpense;
window.toggleExpenseDetails = toggleExpenseDetails;

function showSettlementModal(payerId, payeeId, amount) {
    const members = state.currentMembers;

    openModal(`
        <div class="modal-header">
            <h3 class="modal-title">Record Payment / Settlement</h3>
            <button class="modal-close" onclick="closeModal()" aria-label="Close dialog">x</button>
        </div>
        <form onsubmit="handleSettlementSubmit(event)">
            <div class="form-group">
                <label class="form-label">Payer (Who Paid)</label>
                <select id="settle-payer" class="form-control">
                    ${members.map(m => `
                        <option value="${m.id}" ${Number(m.id) === Number(payerId) ? 'selected' : ''}>
                            ${escapeHtml(m.username)} ${Number(m.id) === Number(state.user.id) ? '(You)' : ''}
                        </option>
                    `).join('')}
                </select>
            </div>

            <div class="form-group">
                <label class="form-label">Payee (Who Received)</label>
                <select id="settle-payee" class="form-control">
                    ${members.map(m => `
                        <option value="${m.id}" ${Number(m.id) === Number(payeeId) ? 'selected' : ''}>
                            ${escapeHtml(m.username)} ${Number(m.id) === Number(state.user.id) ? '(You)' : ''}
                        </option>
                    `).join('')}
                </select>
            </div>

            <div class="form-group">
                <label class="form-label">Amount</label>
                <input type="number" step="0.01" min="0.01" id="settle-amount" class="form-control" value="${amount ? amount.toFixed(2) : ''}" required>
            </div>

            <div class="form-group">
                <label class="form-label">Notes (Optional)</label>
                <input type="text" id="settle-notes" class="form-control" placeholder="e.g. Bank transfer, Cash, Raast">
            </div>

            <div class="modal-footer-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Record Settlement</button>
            </div>
        </form>
    `);
}

function showCustomSettlementModal() {
    const otherMember = state.currentMembers.find(member => Number(member.id) !== Number(state.user.id));
    if (!otherMember) {
        showToast('A settlement requires another group member', 'error');
        return;
    }
    showSettlementModal(state.user.id, otherMember.id, 0);
}

async function handleSettlementSubmit(e) {
    e.preventDefault();
    const group_id = state.currentGroup.id;
    const payer_id = parseInt(document.getElementById('settle-payer').value, 10);
    const payee_id = parseInt(document.getElementById('settle-payee').value, 10);
    const amount = parseFloat(document.getElementById('settle-amount').value);
    const notes = document.getElementById('settle-notes').value.trim();

    if (payer_id === payee_id) {
        showToast('Payer and Payee cannot be the same person', 'error');
        return;
    }

    try {
        await api.post('/settlements', { group_id, payer_id, payee_id, amount, notes });
        closeModal();
        showToast('Settlement recorded successfully!');
        if (typeof renderGroupView === 'function') {
            await renderGroupView(group_id);
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}

window.showSettlementModal = showSettlementModal;
window.showCustomSettlementModal = showCustomSettlementModal;
window.handleSettlementSubmit = handleSettlementSubmit;

