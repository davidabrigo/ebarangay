
var db = window.sb;

var MAX_ID_MB = 5;
var ALLOWED_ID_TYPES = ['image/jpeg', 'image/png'];

function showToast(msg, type) {
  type = type || 'success';
  var toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = 'toast show ' + type;
  var ms = type === 'error' ? 6000 : 3000;
  setTimeout(function () { toast.classList.remove('show'); }, ms);
}

function setButtonLoading(btn, on) {
  if (!btn) return;
  var text = btn.querySelector('.btn-text');
  var spinner = btn.querySelector('.spinner');
  if (on) {
    btn.classList.add('loading');
    if (text) text.style.display = 'none';
    if (spinner) spinner.style.display = 'inline-block';
  } else {
    btn.classList.remove('loading');
    if (text) text.style.display = 'inline';
    if (spinner) spinner.style.display = 'none';
  }
}

function delay(ms) {
  return new Promise(function (r) { setTimeout(r, ms); });
}

function friendlyError(err) {
  var msg = (err && err.message) ? err.message : 'May error. Subukan ulit.';
  if (msg.indexOf('Failed to fetch') !== -1 || msg.indexOf('NetworkError') !== -1) {
    return 'Hindi maka-connect sa server. Check ang internet o ang Supabase URL.';
  }
  if (msg.indexOf('Invalid login credentials') !== -1) {
    return 'Mali ang email o password.';
  }
  if (msg.indexOf('already registered') !== -1) {
    return 'May account na gamit ang email na ito. Subukan mag-log in.';
  }
  if (msg.toLowerCase().indexOf('rate limit') !== -1) {
    return 'Masyadong maraming email requests. Maghintay ng ilang minuto bago subukan ulit.';
  }
  return msg;
}

function showPage(pageId) {
  var pages = document.querySelectorAll('.page');
  for (var i = 0; i < pages.length; i++) pages[i].classList.remove('active');

  var page = document.getElementById(pageId);
  if (page) page.classList.add('active');

  window.scrollTo(0, 0);

  var links = document.querySelectorAll('.nav-link');
  for (var j = 0; j < links.length; j++) {
    links[j].classList.toggle('active', links[j].getAttribute('data-page') === pageId);
  }

  if (pageId === 'profile') renderMyRequests();
}

document.querySelectorAll('.nav-link').forEach(function (link) {
  link.addEventListener('click', function (e) {
    e.preventDefault();
    var page = link.getAttribute('data-page');
    var scroll = link.getAttribute('data-scroll');
    showPage(page);
    if (scroll) {
      setTimeout(function () {
        var el = document.getElementById(scroll);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  });
});


function validateIdFile(file) {
  if (!file) return '';
  if (ALLOWED_ID_TYPES.indexOf(file.type) === -1) {
    return 'JPG o PNG lang ang pwede.';
  }
  if (file.size > MAX_ID_MB * 1024 * 1024) {
    return 'Masyadong malaki ang file. Hanggang ' + MAX_ID_MB + ' MB lang.';
  }
  return '';
}

function updateFileName(input) {
  var el = document.getElementById('file-name');
  var file = input.files[0];

  if (!file) {
    if (el) el.textContent = 'No file chosen';
    return;
  }

  var err = validateIdFile(file);
  if (err) {
    input.value = '';
    if (el) el.textContent = 'No file chosen';
    showToast(err, 'error');
    return;
  }

  if (el) el.textContent = file.name;
}

function switchAuth(mode) {
  var loginForm = document.getElementById('login-form');
  var signupForm = document.getElementById('signup-form');
  var forgotForm = document.getElementById('forgot-form');
  var tabLogin = document.getElementById('tab-login');
  var tabSignup = document.getElementById('tab-signup');

  if (forgotForm) forgotForm.style.display = 'none';

  if (mode === 'login') {
    if (loginForm) loginForm.style.display = 'block';
    if (signupForm) signupForm.style.display = 'none';
    if (tabLogin) tabLogin.classList.add('active');
    if (tabSignup) tabSignup.classList.remove('active');
  } else {
    if (loginForm) loginForm.style.display = 'none';
    if (signupForm) signupForm.style.display = 'block';
    if (tabLogin) tabLogin.classList.remove('active');
    if (tabSignup) tabSignup.classList.add('active');
  }
}

function showForgotPassword() {
  var loginForm = document.getElementById('login-form');
  var signupForm = document.getElementById('signup-form');
  var forgotForm = document.getElementById('forgot-form');
  if (loginForm) loginForm.style.display = 'none';
  if (signupForm) signupForm.style.display = 'none';
  if (forgotForm) forgotForm.style.display = 'block';
  var tabLogin = document.getElementById('tab-login');
  var tabSignup = document.getElementById('tab-signup');
  if (tabLogin) tabLogin.classList.remove('active');
  if (tabSignup) tabSignup.classList.remove('active');
}

function updateNavbar(isLoggedIn, userName) {
  var loginBtn = document.getElementById('nav-login-btn');
  var navUser = document.getElementById('nav-user');
  var navUserName = document.getElementById('nav-user-name');
  var navLoginLink = document.getElementById('nav-login-link');
  var navProfileLink = document.getElementById('nav-profile-link');

  if (isLoggedIn) {
    if (loginBtn) loginBtn.style.display = 'none';
    if (navUser) navUser.classList.add('visible');
    if (navUserName) navUserName.textContent = userName || 'Resident';
    if (navLoginLink) navLoginLink.style.display = 'none';
    if (navProfileLink) navProfileLink.style.display = 'inline';
  } else {
    if (loginBtn) loginBtn.style.display = 'inline-block';
    if (navUser) navUser.classList.remove('visible');
    if (navLoginLink) navLoginLink.style.display = 'inline';
    if (navProfileLink) navProfileLink.style.display = 'none';
  }
}

function updateProfileUI(name) {
  var nameEl = document.getElementById('profile-fullname');
  var avatarEl = document.getElementById('profile-avatar');
  if (nameEl) nameEl.textContent = name;
  if (avatarEl) {
    var parts = name.split(' ');
    var initials = '';
    for (var i = 0; i < parts.length && i < 2; i++) {
      if (parts[i][0]) initials += parts[i][0];
    }
    avatarEl.textContent = initials.toUpperCase() || 'R';
  }
}


async function handleLogin(e) {
  e.preventDefault();
  var btn = document.getElementById('login-btn');
  var errEl = document.getElementById('login-error');
  if (errEl) errEl.textContent = '';
  setButtonLoading(btn, true);

  var email = document.getElementById('login-email').value.trim();
  var password = document.getElementById('login-password').value;

  try {
    if (!email || !password) throw new Error('Please fill in all fields.');
    if (!db) throw new Error('Supabase not loaded. Check your script tags.');

    var result = await db.auth.signInWithPassword({ email: email, password: password });
    if (result.error) throw new Error(result.error.message);

    var user = result.data.user;
    var displayName = email.split('@')[0];
    var role = 'Resident';

    // Kunin ang profile (name + role). Gumagana kahit "name" o "full_name" ang column.
    var profileRes = await db.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (profileRes.error) console.warn('Profile lookup error:', profileRes.error.message);
    if (profileRes.data) {
      var p = profileRes.data;
      if (p.name) displayName = p.name;
      else if (p.full_name) displayName = p.full_name;
      if (p.role) role = p.role;
    }

    var lower = email.toLowerCase();
    var isAdmin = role === 'admin' || role === 'staff' || role === 'Staff Account' ||
      lower.indexOf('admin') !== -1 || lower.indexOf('staff') !== -1;

    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('userEmail', email);
    localStorage.setItem('userId', user.id);
    localStorage.setItem('userName', displayName);

    if (isAdmin) {
      localStorage.setItem('userRole', 'Staff Account');
      window.location.href = 'dashboard.html';
      return;
    }

    localStorage.setItem('userRole', 'Resident');
    updateNavbar(true, displayName);
    updateProfileUI(displayName);
    showPage('profile');
    showToast('Welcome back, ' + displayName + '!');
  } catch (err) {
    var m = friendlyError(err);
    if (errEl) errEl.textContent = m;
    showToast(m, 'error');
  } finally {
    setButtonLoading(btn, false);
  }
}



async function handleSignup(e) {
  e.preventDefault();
  var btn = document.getElementById('signup-btn');
  var errEl = document.getElementById('signup-error');
  if (errEl) errEl.textContent = '';
  setButtonLoading(btn, true);

  var first = document.getElementById('signup-firstname').value.trim();
  var last = document.getElementById('signup-lastname').value.trim();
  var email = document.getElementById('signup-email').value.trim();
  var pass = document.getElementById('signup-password').value;
  var confirm = document.getElementById('signup-confirm').value;

  try {
    if (pass !== confirm) throw new Error('Passwords do not match.');
    if (pass.length < 6) throw new Error('Password must be at least 6 characters.');
    if (!db) throw new Error('Supabase not loaded. Check your script tags.');

    var result = await db.auth.signUp({ email: email, password: pass });
    if (result.error) throw new Error(result.error.message);

    var user = result.data.user;
    var session = result.data.session;
    var displayName = (first + ' ' + last).trim() || 'Resident';

    // Kapag may email na pala dati (naka-ON ang Confirm email), walang identities
    if (user && user.identities && user.identities.length === 0) {
      throw new Error('already registered');
    }

    if (user) {
      var ins = await db.from('profiles').insert({
        id: user.id,
        name: displayName,
        email: email,
        role: 'resident'
      });
      if (ins.error) {

        var ins2 = await db.from('profiles').insert({
          id: user.id,
          full_name: displayName,
          email: email,
          role: 'resident'
        });
        if (ins2.error) console.warn('Profile insert failed:', ins.error.message, '|', ins2.error.message);
      }
    }

   
    if (!session) {
      showToast('Check your email para i-confirm ang account, tapos mag-log in.');
      switchAuth('login');
      var loginEmail = document.getElementById('login-email');
      if (loginEmail) loginEmail.value = email;
      return;
    }

    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('userEmail', email);
    localStorage.setItem('userId', user ? user.id : '');
    localStorage.setItem('userRole', 'Resident');
    localStorage.setItem('userName', displayName);

    updateNavbar(true, displayName);
    updateProfileUI(displayName);
    showPage('profile');
    showToast('Account created! Welcome, ' + displayName);
  } catch (err) {
    var m = friendlyError(err);
    if (errEl) errEl.textContent = m;
    showToast(m, 'error');
  } finally {
    setButtonLoading(btn, false);
  }
}


