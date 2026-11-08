async function handleLoginSubmit(e) {
    e.preventDefault();
    const identifier = document.getElementById('login-identifier').value.trim();
    const password = document.getElementById('login-password').value;
    const errBox = document.getElementById('auth-error-box');
    const submitBtn = document.getElementById('login-submit-btn');

    errBox.style.display = 'none';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging in...';

    try {
        const res = await api.post('/auth/login', { identifier, password });
        state.user = res.user;
        if (typeof updateNavUser === 'function') {
            updateNavUser();
        }
        showToast(`Welcome back, ${res.user.username}..!`);
        window.location.href = 'dashboard.html';
    } catch (err) {
        errBox.textContent = err.message || 'Invalid credentials';
        errBox.style.display = 'block';
        showToast(err.message || 'Invalid credentials', 'error');
        setTimeout(() => {
            if (errBox) errBox.style.display = 'none';
        }, 3000);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Log In';
    }
}

async function handleSignupSubmit(e) {
    e.preventDefault();
    const username = document.getElementById('signup-username').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm-password').value;
    const errBox = document.getElementById('auth-error-box');
    const submitBtn = document.getElementById('signup-submit-btn');

    errBox.style.display = 'none';

    if (password !== confirmPassword) {
        errBox.textContent = 'Passwords do not match';
        errBox.style.display = 'block';
        showToast('Passwords do not match', 'error');
        setTimeout(() => {
            if (errBox) errBox.style.display = 'none';
        }, 3000);
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';

    try {
        const res = await api.post('/auth/signup', { username, email, password });
        state.user = res.user;
        if (typeof updateNavUser === 'function') {
            updateNavUser();
        }
        showToast(`Account created successfully! Welcome to Hostribe, ${res.user.username}`);
        window.location.href = 'dashboard.html';
    } catch (err) {
        errBox.textContent = err.message || 'Signup failed';
        errBox.style.display = 'block';
        showToast(err.message || 'Signup failed', 'error');
        setTimeout(() => {
            if (errBox) errBox.style.display = 'none';
        }, 3000);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Account Free';
    }
}

async function handleForgotPasswordSubmit(e) {
    e.preventDefault();

    const email = document.getElementById('forgot-email').value.trim();
    const password = document.getElementById('forgot-password').value;
    const confirmPassword = document.getElementById('forgot-confirm-password').value;
    const errBox = document.getElementById('auth-error-box');
    const submitBtn = document.getElementById('forgot-submit-btn');

    errBox.style.display = 'none';

    if (password.length < 6) {
        errBox.textContent = 'Password must be at least 6 characters long';
        errBox.style.display = 'block';
        showToast('Password must be at least 6 characters long', 'error');
        setTimeout(() => {
            if (errBox) errBox.style.display = 'none';
        }, 3000);
        return;
    }

    if (password !== confirmPassword) {
        errBox.textContent = 'Passwords do not match';
        errBox.style.display = 'block';
        showToast('Passwords do not match', 'error');
        setTimeout(() => {
            if (errBox) errBox.style.display = 'none';
        }, 3000);
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Resetting Password...';

    try {
        const response = await api.post('/password_reset/reset', { email, password });
        showToast(response.message || 'Password reset successfully! Please log in.');
        window.location.href = 'login.html';
    } catch (error) {
        errBox.textContent = error.message || 'Could not reset password';
        errBox.style.display = 'block';
        showToast(error.message || 'Could not reset password', 'error');
        setTimeout(() => {
            if (errBox) errBox.style.display = 'none';
        }, 3000);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Reset Password';
    }
}



function initializeAuthPage() {
    setupPasswordToggles();

    const page = document.body.dataset.page;
    const formMap = {
        login: ['login-form', handleLoginSubmit],
        signup: ['signup-form', handleSignupSubmit],
        forgot: ['forgot-form', handleForgotPasswordSubmit],
    };
    const config = formMap[page];
    if (!config) return;
    const form = document.getElementById(config[0]);
    if (form) form.addEventListener('submit', config[1]);
}

window.appReady.then(initializeAuthPage);
