// public/js/auth.js
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const errorMsg = document.getElementById('errorMsg');
    const loginLoader = document.getElementById('loginLoader');
    const btnText = loginForm.querySelector('button span');

    // If already logged in, redirect
    const user = getUser();
    if (user) {
        if (user.role === 'ADMIN') window.location.href = '/admin.html';
        else if (user.role === 'DEALER') window.location.href = '/dealer.html';
    }

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        
        errorMsg.classList.add('hidden');
        btnText.style.display = 'none';
        loginLoader.style.display = 'block';

        try {
            const data = await fetchAPI('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ username, password })
            });

            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));

            if (data.user.role === 'ADMIN') {
                window.location.href = '/admin.html';
            } else {
                window.location.href = '/dealer.html';
            }
        } catch (error) {
            errorMsg.textContent = error.message;
            errorMsg.classList.remove('hidden');
        } finally {
            loginLoader.style.display = 'none';
            btnText.style.display = 'block';
        }
    });
});
