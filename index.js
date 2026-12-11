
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

// Mas malinaw na error message para sa user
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

   
    if (user && user.identities && user.identities.length === 0) {
      throw new Error('already registered');
    }

    // Gawin ang profile row
    if (user) {
      var ins = await db.from('profiles').insert({
        id: user.id,
        name: displayName,
        email: email,
        role: 'resident'
      });
      if (ins.error) {
        // Baka "full_name" ang column imbes na "name"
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


async function handleForgotPassword(e) {
  e.preventDefault();
  var btn = document.getElementById('forgot-btn');
  var errEl = document.getElementById('forgot-error');
  if (errEl) errEl.textContent = '';
  setButtonLoading(btn, true);

  var email = document.getElementById('forgot-email').value.trim();

  try {
    if (!email) throw new Error('Please enter your email.');
    if (!db) throw new Error('Supabase not loaded.');

    var result = await db.auth.resetPasswordForEmail(email);
    if (result.error) throw new Error(result.error.message);

    showToast('If an account exists, a reset link was sent to ' + email);
    document.getElementById('forgot-email').value = '';
    setTimeout(function () { switchAuth('login'); }, 800);
  } catch (err) {
    var m = friendlyError(err);
    if (errEl) errEl.textContent = m;
    showToast(m, 'error');
  } finally {
    setButtonLoading(btn, false);
  }
}



async function handleLogout() {
  if (db) {
    try { await db.auth.signOut(); } catch (e) { console.warn(e); }
  }
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('userEmail');
  localStorage.removeItem('userRole');
  localStorage.removeItem('userName');
  localStorage.removeItem('userId');
  updateNavbar(false);
  showPage('home');
  showToast('Logged out successfully');
}



async function renderMyRequests() {
  var container = document.getElementById('my-requests-list');
  if (!container) return;

  var requests = [];

  // Supabase muna
  if (db && localStorage.getItem('isLoggedIn') === 'true') {
    try {
      var userId = localStorage.getItem('userId');
      var email = localStorage.getItem('userEmail');
      var q = db.from('requests').select('*').order('created_at', { ascending: false });
      if (userId) q = q.eq('user_id', userId);
      else if (email) q = q.eq('email', email);
      var res = await q;
      if (!res.error && res.data) {
        requests = res.data.map(function (r) {
          return {
            id: r.id,
            document: r.document_type,
            date: r.created_at ? new Date(r.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—',
            status: normalizeStatus(r.status)
          };
        });
      } else if (res.error) {
        console.warn('Requests fetch error:', res.error.message);
      }
    } catch (e) { /* fallback below */ }
  }

  if (!requests.length) {
    requests = JSON.parse(localStorage.getItem('myRequests') || '[]');
  }

  if (!requests.length) {
    container.innerHTML =
      '<div class="request-card" style="text-align:center;padding:2rem">' +
      '<p style="color:var(--text-muted);margin-bottom:1rem">No requests yet.</p>' +
      '<button class="btn btn-primary" type="button" onclick="showPage(\'request\')">Submit your first request</button>' +
      '</div>';
    return;
  }

  var steps = ['Pending', 'Approved', 'Processing', 'Completed'];
  var html = '';

  for (var i = 0; i < requests.length; i++) {
    var r = requests[i];
    var status = normalizeStatus(r.status);

    var statusClass = 'status-pending';
    if (status === 'Approved') statusClass = 'status-approved';
    if (status === 'Processing') statusClass = 'status-processing';
    if (status === 'Completed') statusClass = 'status-completed';
    if (status === 'Rejected') statusClass = 'status-rejected';

    var current = 0;
    if (status === 'Approved') current = 1;
    if (status === 'Processing') current = 2;
    if (status === 'Completed') current = 3;
    if (status === 'Rejected') current = -1;

    var stepsHtml = '';
    if (status === 'Rejected') {
      stepsHtml = '<div class="progress-step rejected"><div class="dot"></div>Rejected</div>';
    } else {
      for (var s = 0; s < steps.length; s++) {
        var cls = 'progress-step';
        if (s < current) cls += ' done';
        if (s === current) cls += ' active';
        stepsHtml += '<div class="' + cls + '"><div class="dot"></div>' + steps[s] + '</div>';
      }
    }

    html +=
      '<div class="request-card">' +
        '<div class="request-card-top">' +
          '<div>' +
            '<div class="request-card-title">' + esc(r.document || '—') + '</div>' +
            '<div class="request-card-date">Filed on ' + esc(r.date || '—') + '</div>' +
          '</div>' +
          '<span class="status-badge ' + statusClass + '">' + esc(status) + '</span>' +
        '</div>' +
        '<div class="progress-bar">' + stepsHtml + '</div>' +
      '</div>';
  }
  container.innerHTML = html;
}

function normalizeStatus(s) {
  if (!s) return 'Pending';
  var t = String(s).trim().toLowerCase();
  if (t === 'approved') return 'Approved';
  if (t === 'processing') return 'Processing';
  if (t === 'completed') return 'Completed';
  if (t === 'rejected') return 'Rejected';
  return 'Pending';
}


(function () {
  var isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  var role = localStorage.getItem('userRole');
  var name = localStorage.getItem('userName') || 'Resident';

  if (isLoggedIn) {
    if (role === 'Staff Account') {
      window.location.href = 'dashboard.html';
      return;
    }
    updateNavbar(true, name);
    updateProfileUI(name);
    showPage('profile');
  } else {
    updateNavbar(false);
    if (window.location.hash === '#login') showPage('login');
  }
})();



function startRequest(docType) {
  showPage('request');
  var select = document.getElementById('req-doctype');
  if (select) {
    select.value = docType;
    updateFormFields();
  }
}

function updateFormFields() {
  var doc = document.getElementById('req-doctype').value;
  var box = document.getElementById('extra-fields');
  if (!box) return;

  var html = '';

  if (doc === 'Barangay Certification / Clearance') {
    html =
      '<div class="form-row">' +
      '<div class="form-group"><label>Years as Resident</label><input type="number" id="req-years" placeholder="e.g. 5" min="0"></div>' +
      '<div class="form-group"><label>Purpose</label><input type="text" id="req-purpose" placeholder="Employment, school, travel"></div>' +
      '</div>';
  }
  else if (doc === 'Senior Citizen Certification') {
    html =
      '<div class="form-row">' +
      '<div class="form-group"><label>Date of Birth</label><input type="date" id="req-dob"></div>' +
      '<div class="form-group"><label>Proof of Age</label><input type="text" id="req-proof" placeholder="Birth certificate / valid ID"></div>' +
      '</div>';
  }
  else if (doc === 'PWD Certification') {
    html =
      '<div class="form-row">' +
      '<div class="form-group"><label>Date of Birth</label><input type="date" id="req-dob"></div>' +
      '<div class="form-group"><label>Type of Disability</label><input type="text" id="req-disability" placeholder="e.g. Visual"></div>' +
      '</div>' +
      '<div class="form-group"><label>Supporting Document</label><input type="text" id="req-support" placeholder="Medical certificate"></div>';
  }
  else if (doc === 'Solo Parent Certification') {
    html =
      '<div class="form-group"><label>Circumstance</label><select id="req-circumstance"><option value="">Select</option><option>Death of spouse</option><option>Separation</option><option>Abandonment</option><option>Other</option></select></div>' +
      '<div class="form-group"><label>Child 1 (Name, Age)</label><input type="text" id="req-child1" placeholder="Maria, 8"></div>' +
      '<div class="form-group"><label>Child 2 (optional)</label><input type="text" id="req-child2"></div>' +
      '<div class="form-group"><label>Child 3 (optional)</label><input type="text" id="req-child3"></div>';
  }
  else if (doc === 'Certificate of Indigency') {
    html =
      '<div class="form-group"><label>Purpose</label><select id="req-purpose"><option value="">Select</option><option>Medical assistance</option><option>Educational assistance</option><option>Legal assistance</option><option>Burial assistance</option><option>Other</option></select></div>';
  }
  else if (doc === 'Certificate to File Action (CFA)' || doc === 'Certificate to Bar Action (CBA)' || doc === 'Certificate to Bar Counter-Claim (CBC)') {
    html =
      '<div class="form-row">' +
      '<div class="form-group"><label>Complainant</label><input type="text" id="req-complainant"></div>' +
      '<div class="form-group"><label>Respondent</label><input type="text" id="req-respondent"></div>' +
      '</div>' +
      '<div class="form-row">' +
      '<div class="form-group"><label>Case No.</label><input type="text" id="req-caseno"></div>' +
      '<div class="form-group"><label>Nature of Dispute</label><input type="text" id="req-dispute"></div>' +
      '</div>' +
      '<div class="form-group"><label>Date Filed</label><input type="date" id="req-datefiled"></div>';
  }
  else if (doc === 'Barangay Protection Order (BPO)') {
    html =
      '<div class="form-row">' +
      '<div class="form-group"><label>Applicant / Victim</label><input type="text" id="req-applicant"></div>' +
      '<div class="form-group"><label>Respondent</label><input type="text" id="req-respondent"></div>' +
      '</div>' +
      '<div class="form-group"><label>Relationship</label><select id="req-relationship"><option value="">Select</option><option>Spouse</option><option>Former spouse</option><option>Dating relationship</option><option>Common child</option><option>Other</option></select></div>';
  }
  box.innerHTML = html;
}

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function val(id) {
  var el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

function collectExtraFields() {
  var out = [];
  document.querySelectorAll('#extra-fields .form-group').forEach(function (g) {
    var labelEl = g.querySelector('label');
    if (!labelEl) return;
    var label = labelEl.textContent.trim();
    var boxes = g.querySelectorAll('input[type="checkbox"]');
    var value = '';
    if (boxes.length) {
      value = Array.prototype.filter.call(boxes, function (b) { return b.checked; })
        .map(function (b) { return b.value; }).join(', ');
    } else {
      var input = g.querySelector('input, select');
      value = input ? input.value.trim() : '';
    }
    out.push({ label: label, value: value || '—' });
  });
  return out;
}

function readProofImage(file) {
  return new Promise(function (resolve) {
    if (!file || file.type.indexOf('image/') !== 0) return resolve('');
    var reader = new FileReader();
    reader.onerror = function () { resolve(''); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { resolve(''); };
      img.onload = function () {
        var scale = Math.min(1, 800 / Math.max(img.width, img.height));
        var canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handleSubmit(e) {
  e.preventDefault();
  var form = e.target;
  var btn = document.getElementById('submit-btn');
  setButtonLoading(btn, true);

  try {
    var fileInput = document.getElementById('file-upload');
    var file = fileInput && fileInput.files[0];

 
    var fileErr = validateIdFile(file);
    if (fileErr) {
      showToast(fileErr, 'error');
      return;
    }

    var proofImage = await readProofImage(file);

    var docType = val('req-doctype');
    var fullName = val('req-fullname');
    var contact = val('req-contact');
    var address = val('req-address');
    var email = val('req-email') || localStorage.getItem('userEmail') || '';
    var purpose = val('req-purpose') || '';
    var details = collectExtraFields();

    
    var savedToDb = false;
    var dbErrorMsg = '';
    if (db) {
      try {
        var userId = localStorage.getItem('userId') || null;
        var insertRes = await db.from('requests').insert({
          user_id: userId,
          document_type: docType,
          full_name: fullName,
          age: val('req-age') || null,
          civil_status: val('req-civil') || null,
          contact: contact,
          email: email,
          address: address,
          purpose: purpose,
          years: val('req-years') || null,
          details: details,
          proof: file ? file.name : null,
          proof_image: proofImage || null,
          status: 'Pending'
        });
        if (insertRes.error) {
          dbErrorMsg = insertRes.error.message;
          console.warn('Supabase insert error:', insertRes.error.message);
        } else {
          savedToDb = true;
        }
      } catch (dbErr) {
        dbErrorMsg = (dbErr && dbErr.message) ? dbErr.message : 'Unknown error';
        console.warn('Supabase insert failed, using localStorage', dbErr);
      }
    }

   
    var request = {
      id: Date.now(),
      document: docType,
      name: fullName,
      age: val('req-age'),
      civil: val('req-civil'),
      contact: contact,
      address: address,
      email: email,
      years: val('req-years'),
      purpose: purpose,
      details: details,
      proof: file ? file.name : '',
      proofImage: proofImage,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      status: 'Pending'
    };

    var requests = JSON.parse(localStorage.getItem('myRequests') || '[]');
    requests.unshift(request);
    try {
      localStorage.setItem('myRequests', JSON.stringify(requests));
    } catch (quotaErr) {
      request.proofImage = '';
      localStorage.setItem('myRequests', JSON.stringify(requests));
    }

    if (savedToDb) {
      showToast('Request submitted to database!');
    } else {
  
      showToast('HINDI na-save sa database: ' + (dbErrorMsg || 'walang koneksyon'), 'error');
    }

    form.reset();
    document.getElementById('extra-fields').innerHTML = '';
    var fn = document.getElementById('file-name');
    if (fn) fn.textContent = 'No file chosen';

    if (localStorage.getItem('isLoggedIn') === 'true') {
      setTimeout(function () { showPage('profile'); }, 600);
    }
  } catch (err) {
    showToast('Failed to submit request', 'error');
  } finally {
    setButtonLoading(btn, false);
  }
}
