class CookieJar {
    static set(name, value, days = 7) {
        const d = new Date();
        d.setTime(d.getTime() + (days*24*60*60*1000));
        let expires = "expires="+ d.toUTCString();
        document.cookie = `${name}=${encodeURIComponent(JSON.stringify(value))};${expires};path=/`;
    }

    static get(name) {
        let nameEQ = name + "=";
        let ca = document.cookie.split(';');
        for(let i=0; i < ca.length; i++) {
            let c = ca[i].trim();
            if (c.indexOf(nameEQ) == 0) {
                try {
                    return JSON.parse(decodeURIComponent(c.substring(nameEQ.length, c.length)));
                } catch(e) { return null; }
            }
        }
        return null;
    }

    static erase(name) {
        document.cookie = name+'=; Max-Age=-99999999; path=/;';
    }
}

class PasswordValidator {
    static check(pass) {
        let score = 0;
        if (pass.length > 8) score++;
        if (/[0-9]/.test(pass)) score++;
        if (/[A-Z]/.test(pass)) score++;
        if (/[^A-Za-z0-9]/.test(pass)) score++;

        const results = [
            { label: 'Очень слабый', color: '#ff4d4d', w: '25%' },
            { label: 'Слабый', color: '#ffa500', w: '50%' },
            { label: 'Средний', color: '#ffd700', w: '75%' },
            { label: 'Надежный', color: '#2ecc71', w: '100%' }
        ];
        return results[score-1] || { label: 'Никакой', color: '#eee', w: '0%' };
    }
}

class BlueVaultApp {
    constructor() {
        this.currentUser = null;
        this.accounts = [];
        this.init();
    }

    init() {
        document.getElementById('authBtn').onclick = () => this.handleAuth();
        document.getElementById('logoutBtn').onclick = () => this.logout();
        document.getElementById('genBtn').onclick = () => this.generate();
        document.getElementById('saveAccBtn').onclick = () => this.saveAccount();
        document.getElementById('clearData').onclick = () => this.clearAllData();
        document.getElementById('resultPass').oninput = (e) => this.updateUI(e.target.value);
        document.getElementById('passLength').oninput = (e) => {
            document.getElementById('lengthVal').textContent = e.target.value;
        };

        const session = CookieJar.get('active_session');
        if (session) this.showApp(session.user);
    }

    handleAuth() {
        const user = document.getElementById('username').value.trim();
        const pass = document.getElementById('loginPassword').value.trim();

        if (!user || !pass) return alert("Введите логин и пароль!");

        const storedUser = CookieJar.get(`reg_data_${user}`);

        if (storedUser) {
            if (storedUser.password === pass) {
                this.showApp(user);
            } else {
                alert("Неверный пароль!");
            }
        } else {
            if (confirm(`Создать новый аккаунт для ${user}?`)) {
                CookieJar.set(`reg_data_${user}`, { username: user, password: pass });
                this.showApp(user);
            }
        }
    }

    showApp(user) {
        this.currentUser = user;
        CookieJar.set('active_session', { user });

        document.getElementById('userDisplay').textContent = user;
        document.getElementById('authOverlay').classList.add('hidden');
        document.getElementById('mainApp').classList.remove('hidden');

        this.accounts = CookieJar.get(`vault_${user}`) || [];
        this.render();
    }

    logout() {
        CookieJar.erase('active_session');
        location.reload();
    }

    generate() {
        const len = document.getElementById('passLength').value;
        const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
        let res = "";
        for (let i=0; i<len; i++) res += charset.charAt(Math.floor(Math.random()*charset.length));

        document.getElementById('resultPass').value = res;
        this.updateUI(res);
    }

    updateUI(pass) {
        const info = PasswordValidator.check(pass);
        const bar = document.getElementById('strengthBar');
        bar.style.width = info.w;
        bar.style.backgroundColor = info.color;
        document.getElementById('strengthText').textContent = `Сложность: ${info.label}`;
    }

    saveAccount() {
        const service = document.getElementById('serviceName').value.trim();
        const login = document.getElementById('accLogin').value.trim();
        const pass = document.getElementById('resultPass').value;

        if (!service || !login || !pass) return alert("Заполните все поля!");

        this.accounts.unshift({ service, login, pass });
        CookieJar.set(`vault_${this.currentUser}`, this.accounts);

        this.render();
        document.getElementById('serviceName').value = "";
        document.getElementById('accLogin').value = "";
    }

    render() {
        const list = document.getElementById('accountList');
        if (this.accounts.length === 0) {
            list.innerHTML = "<p style='color:#888'>Тут пока пусто...</p>";
            return;
        }
        list.innerHTML = this.accounts.map(a => `
            <div class="acc-item">
                <strong>${this.esc(a.service)}</strong>
                <small>Логин: ${this.esc(a.login)}</small><br>
                Пароль: <code>${this.esc(a.pass)}</code>
            </div>
        `).join('');
    }

    clearAllData() {
        if (confirm("Удалить все ваши сохраненные пароли?")) {
            CookieJar.erase(`vault_${this.currentUser}`);
            this.accounts = [];
            this.render();
        }
    }

    esc(str) {
        const d = document.createElement('div');
        d.textContent = str;
        return d.innerHTML;
    }
}

window.onload = () => new BlueVaultApp();