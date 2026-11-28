/* ==========================================================
   CGPA & GRADE CALCULATOR - MAIN SCRIPT
   ========================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // Determine active page context
    const path = window.location.pathname;

    if (path.includes('login.html')) {
        initLogin();
    } else if (path.includes('register.html')) {
        initRegister();
    } else if (path.includes('dashboard.html')) {
        initDashboard();
    }
});

/* --- AUTHENTICATION & LOCALSTORAGE HELPERS --- */
function getUsers() {
    return JSON.parse(localStorage.getItem('gradepro_users')) || [];
}

function saveUsers(users) {
    localStorage.setItem('gradepro_users', JSON.stringify(users));
}

function getCurrentUser() {
    return JSON.parse(localStorage.getItem('gradepro_current_user')) || null;
}

function setCurrentUser(user) {
    localStorage.setItem('gradepro_current_user', JSON.stringify(user));
}

/* --- LOGIN PAGE LOGIC --- */
function initLogin() {
    const loginForm = document.getElementById('loginForm');
    const togglePassword = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('password');
    const formAlert = document.getElementById('formAlert');

    togglePassword.addEventListener('click', () => {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        togglePassword.innerHTML = type === 'password' ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
    });

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        formAlert.className = 'form-alert';
        formAlert.style.display = 'none';

        const identifier = document.getElementById('identifier').value.trim();
        const password = passwordInput.value.trim();

        if (!identifier || !password) {
            showAlert(formAlert, 'Please fill in all fields.', 'error');
            return;
        }

        const users = getUsers();
        const foundUser = users.find(u => (u.email === identifier || u.username === identifier) && u.password === password);

        if (foundUser) {
            setCurrentUser(foundUser);
            showAlert(formAlert, 'Login successful! Redirecting to dashboard...', 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        } else {
            showAlert(formAlert, 'Invalid email/username or password.', 'error');
        }
    });
}

/* --- REGISTRATION PAGE LOGIC --- */
function initRegister() {
    const registerForm = document.getElementById('registerForm');
    const toggleRegPassword = document.getElementById('toggleRegPassword');
    const regPasswordInput = document.getElementById('regPassword');
    const formAlert = document.getElementById('formAlert');

    toggleRegPassword.addEventListener('click', () => {
        const type = regPasswordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        regPasswordInput.setAttribute('type', type);
        toggleRegPassword.innerHTML = type === 'password' ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
    });

    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        formAlert.className = 'form-alert';
        formAlert.style.display = 'none';

        const fullname = document.getElementById('fullname').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        const username = document.getElementById('regUsername').value.trim();
        const password = regPasswordInput.value.trim();

        if (!fullname || !email || !username || !password) {
            showAlert(formAlert, 'All fields are required.', 'error');
            return;
        }

        if (password.length < 6) {
            showAlert(formAlert, 'Password must be at least 6 characters long.', 'error');
            return;
        }

        const users = getUsers();
        if (users.some(u => u.email === email)) {
            showAlert(formAlert, 'Email is already registered.', 'error');
            return;
        }

        if (users.some(u => u.username === username)) {
            showAlert(formAlert, 'Username is already taken.', 'error');
            return;
        }

        const newUser = { fullname, email, username, password };
        users.push(newUser);
        saveUsers(users);
        setCurrentUser(newUser);

        showAlert(formAlert, 'Account created successfully! Redirecting...', 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);
    });
}

function showAlert(element, message, type) {
    element.textContent = message;
    element.className = `form-alert ${type}`;
    element.style.display = 'block';
}


/* --- DASHBOARD & CALCULATOR LOGIC --- */
function initDashboard() {
    const currentUser = getCurrentUser();
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    // Set Header User Profile Info
    document.getElementById('navUsername').textContent = currentUser.fullname || currentUser.username;
    document.getElementById('welcomeName').textContent = currentUser.fullname || currentUser.username;
    document.getElementById('studentName').value = currentUser.fullname || '';

    // Sidebar Navigation
    const menuLinks = document.querySelectorAll('.menu-link');
    const sections = document.querySelectorAll('.content-section');
    const toggleSidebar = document.querySelector('.toggle-sidebar');
    const sidebar = document.querySelector('.sidebar');

    toggleSidebar.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });

    menuLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            menuLinks.forEach(l => l.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));

            link.classList.add('active');
            const targetSection = document.getElementById(link.getAttribute('data-section'));
            if (targetSection) targetSection.classList.add('active');

            if (window.innerWidth <= 992) {
                sidebar.classList.remove('open');
            }
        });
    });

    // Logout Button
    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('gradepro_current_user');
        window.location.href = 'login.html';
    });

    // Initialize Calculator Subject Rows
    setupCalculator();
    loadDashboardStats();
    renderHistory();

    // Clear History Button
    document.getElementById('clearHistoryBtn').addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all calculation history?')) {
            localStorage.removeItem('gradepro_history');
            renderHistory();
            loadDashboardStats();
            alert('History cleared successfully.');
        }
    });
}

/* Global Switch Section Function */
window.switchSection = function(sectionId) {
    const link = document.querySelector(`[data-section="${sectionId}"]`);
    if (link) link.click();
};

/* --- CALCULATOR SUBJECT MANAGEMENT --- */
function setupCalculator() {
    const subjectsList = document.getElementById('subjectsList');
    const addSubjectBtn = document.getElementById('addSubjectBtn');
    const calcForm = document.getElementById('calcForm');

    // Add initial 3 default subject rows for user convenience
    for (let i = 1; i <= 3; i++) {
        addSubjectRow(`Subject ${i}`);
    }

    addSubjectBtn.addEventListener('click', () => {
        const count = subjectsList.children.length + 1;
        addSubjectRow(`Subject ${count}`);
    });

    calcForm.addEventListener('submit', (e) => {
        e.preventDefault();
        calculateResults();
    });
}

function addSubjectRow(defaultName = '') {
    const subjectsList = document.getElementById('subjectsList');
    const row = document.createElement('div');
    row.className = 'subject-item';

    row.innerHTML = `
        <input type="text" class="subject-name-input" placeholder="Subject Name" value="${defaultName}" required>
        <input type="number" class="marks-input" placeholder="Marks (0-100)" min="0" max="100" required>
        <button type="button" class="btn-remove-subject" title="Remove Subject"><i class="fa-solid fa-trash"></i></button>
    `;

    row.querySelector('.btn-remove-subject').addEventListener('click', () => {
        if (subjectsList.children.length > 1) {
            row.remove();
        } else {
            alert('You must have at least one subject in the calculator.');
        }
    });

    subjectsList.appendChild(row);
}

/* --- GRADING & CALCULATION LOGIC --- */
function getGradeAndPoints(marks) {
    if (marks >= 90) return { grade: 'O', points: 10 };
    if (marks >= 80) return { grade: 'A+', points: 9 };
    if (marks >= 70) return { grade: 'A', points: 8 };
    if (marks >= 60) return { grade: 'B+', points: 7 };
    if (marks >= 50) return { grade: 'B', points: 6 };
    if (marks >= 40) return { grade: 'C', points: 5 };
    return { grade: 'F', points: 0 };
}

function getPerformanceStatus(gpa) {
    if (gpa >= 9.0) return 'Outstanding';
    if (gpa >= 8.0) return 'Excellent';
    if (gpa >= 7.0) return 'Very Good';
    if (gpa >= 6.0) return 'Good';
    if (gpa >= 5.0) return 'Average';
    return 'Needs Improvement';
}

function calculateResults() {
    const studentName = document.getElementById('studentName').value.trim() || 'Student';
    const rows = document.querySelectorAll('.subject-item');

    let totalMarksObtained = 0;
    let maxPossibleMarks = rows.length * 100;
    let totalGradePoints = 0;
    let subjectResults = [];

    let hasError = false;

    rows.forEach(row => {
        const name = row.querySelector('.subject-name-input').value.trim() || 'Unnamed Subject';
        const marksVal = row.querySelector('.marks-input').value;
        const marks = parseFloat(marksVal);

        if (isNaN(marks) || marks < 0 || marks > 100) {
            hasError = true;
            alert(`Please enter valid marks between 0 and 100 for "${name}".`);
            return;
        }

        totalMarksObtained += marks;
        const { grade, points } = getGradeAndPoints(marks);
        totalGradePoints += points;

        subjectResults.push({
            name,
            marks,
            maxMarks: 100,
            grade,
            points
        });
    });

    if (hasError) return;

    const percentage = (totalMarksObtained / maxPossibleMarks) * 100;
    const gpa = totalGradePoints / rows.length;
    const cgpa = gpa; // Illustrative CGPA calculation
    const performance = getPerformanceStatus(gpa);

    // Display Results in UI
    document.getElementById('resName').textContent = studentName;
    document.getElementById('resTotalMarks').textContent = `${totalMarksObtained} / ${maxPossibleMarks}`;
    document.getElementById('resPercentage').textContent = `${percentage.toFixed(2)}%`;
    document.getElementById('resCGPA').textContent = cgpa.toFixed(2);
    document.getElementById('resPerformance').textContent = performance;

    const tableBody = document.getElementById('resTableBody');
    tableBody.innerHTML = '';

    subjectResults.forEach(sub => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${sub.name}</strong></td>
            <td>${sub.marks}</td>
            <td>${sub.maxMarks}</td>
            <td><span class="badge-grade ${sub.grade.toLowerCase().replace('+', 'p')}">${sub.grade}</span></td>
            <td>${sub.points}</td>
        `;
        tableBody.appendChild(tr);
    });

    document.getElementById('resultCardContainer').classList.remove('hidden');
    document.getElementById('resultCardContainer').scrollIntoView({ behavior: 'smooth' });

    // Save to History in localStorage
    saveCalculationHistory({
        date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        studentName,
        totalSubjects: rows.length,
        totalMarksObtained,
        maxPossibleMarks,
        percentage: percentage.toFixed(2),
        cgpa: cgpa.toFixed(2),
        performance,
        subjects: subjectResults
    });

    loadDashboardStats();
    renderHistory();
}

/* --- PERSISTENT HISTORY & STATS --- */
function saveCalculationHistory(resultObj) {
    let history = JSON.parse(localStorage.getItem('gradepro_history')) || [];
    history.unshift(resultObj); // Add to beginning
    localStorage.setItem('gradepro_history', JSON.stringify(history));
}

function loadDashboardStats() {
    const history = JSON.parse(localStorage.getItem('gradepro_history')) || [];
    const statSubjects = document.getElementById('statSubjects');
    const statPercentage = document.getElementById('statPercentage');
    const statCGPA = document.getElementById('statCGPA');
    const statPerformance = document.getElementById('statPerformance');
    const latestSummary = document.getElementById('latestResultSummary');

    if (history.length === 0) {
        statSubjects.textContent = '0';
        statPercentage.textContent = '0.00%';
        statCGPA.textContent = '0.00';
        statPerformance.textContent = '-';
        statPerformance.className = 'status-badge';
        latestSummary.innerHTML = `<p class="empty-state">No calculations performed yet. Go to the Calculator tab to evaluate your grades.</p>`;
        return;
    }

    const latest = history[0];
    statSubjects.textContent = latest.totalSubjects;
    statPercentage.textContent = latest.percentage + '%';
    statCGPA.textContent = latest.cgpa;
    statPerformance.textContent = latest.performance;

    // Set performance badge class
    let badgeClass = 'status-badge ';
    const perf = latest.performance.toLowerCase();
    if (perf.includes('outstanding')) badgeClass += 'outstanding';
    else if (perf.includes('excellent')) badgeClass += 'excellent';
    else if (perf.includes('very')) badgeClass += 'very-good';
    else if (perf.includes('good')) badgeClass += 'good';
    else if (perf.includes('average')) badgeClass += 'average';
    else badgeClass += 'needs-improvement';
    statPerformance.className = badgeClass;

    latestSummary.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
            <div>
                <p><strong>Calculated on:</strong> ${latest.date}</p>
                <p><strong>Student:</strong> ${latest.studentName} (${latest.totalSubjects} Subjects)</p>
            </div>
            <div>
                <p><strong>Percentage:</strong> ${latest.percentage}% | <strong>CGPA:</strong> ${latest.cgpa}</p>
                <p><strong>Status:</strong> <span class="${badgeClass}">${latest.performance}</span></p>
            </div>
        </div>
    `;
}

function renderHistory() {
    const historyContainer = document.getElementById('historyContainer');
    const history = JSON.parse(localStorage.getItem('gradepro_history')) || [];

    if (history.length === 0) {
        historyContainer.innerHTML = `<div class="empty-state"><p>No previous calculation records found.</p></div>`;
        return;
    }

    historyContainer.innerHTML = '';
    history.forEach((item, index) => {
        const card = document.div || document.createElement('div');
        card.className = 'history-card';

        let subjectsHtml = item.subjects.map(s => `${s.name}: ${s.marks}/100 (${s.grade})`).join(', ');

        card.innerHTML = `
            <div class="history-details">
                <h4>${item.studentName} — CGPA: ${item.cgpa} (${item.performance})</h4>
                <p><strong>Date:</strong> ${item.date} | <strong>Percentage:</strong> ${item.percentage}%</p>
                <p style="margin-top: 0.5rem; font-size: 0.85rem; color: var(--text-dark);"><strong>Subjects:</strong> ${subjectsHtml}</p>
            </div>
            <button class="btn-remove-subject" onclick="deleteHistoryItem(${index})" title="Delete Record"><i class="fa-solid fa-trash"></i></button>
        `;
        historyContainer.appendChild(card);
    });
}

window.deleteHistoryItem = function(index) {
    if (confirm('Are you sure you want to delete this calculation record?')) {
        let history = JSON.parse(localStorage.getItem('gradepro_history')) || [];
        history.splice(index, 1);
        localStorage.setItem('gradepro_history', JSON.stringify(history));
        renderHistory();
        loadDashboardStats();
    }
};