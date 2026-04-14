/**
 * Client-side authentication utilities
 * Provides helper functions for checking auth status, logout, etc.
 */

/**
 * Check if user is authenticated by calling /api/auth/me
 * Si no está autenticado, devuelve null (sin redirigir)
 * Para redirigir, el frontend debe hacerlo explícitamente
 * @returns {Promise<Object|null>} User object con id, nombre, rol o null si no autenticado
 */
async function checkAuth() {
  try {
    const response = await fetch('/api/auth/me', {
      credentials: 'include'  // ✅ Enviar cookies
    });

    if (!response.ok) {
      // No autenticado - devolver null pero NO redirigir
      return null;
    }

    const data = await response.json();
    return data.user;
  } catch (error) {
    console.error('Auth check error:', error);
    return null;
  }
}

/**
 * Hacer login y crear sesión
 */
async function login(username, password) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // ✅ Enviar cookies
    body: JSON.stringify({ username, password })
  });

  if (res.ok) {
    window.location.href = '/index.html';
    return true;
  }

  const error = await res.json();
  return { success: false, error: error.error || 'Login failed' };
}

/**
 * Logout current user
 */
async function logout() {
  try {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include'  // ✅ Enviar cookies
    });

    if (response.ok) {
      console.log('✅ Logout successful');
    } else {
      console.error('Logout error:', response.status, response.statusText);
    }
  } catch (error) {
    console.error('❌ Logout fetch error:', error);
  } finally {
    // Siempre redirigir a login, sin importar el resultado
    console.log('Redirigiendo a login...');
    window.location.href = '/login.html';
  }
}

/**
 * Check if current user is admin
 */
function isAdmin(user) {
  return user && user.rol === 'admin';
}

/**
 * Check if current user is employee
 */
function isEmployee(user) {
  return user && user.rol === 'employee';
}

/**
 * Check if user has required role
 */
function hasRole(user, requiredRole) {
  if (!user) return false;

  if (Array.isArray(requiredRole)) {
    return requiredRole.includes(user.rol);
  }

  return user.rol === requiredRole;
}

/**
 * Update navbar with user information and logout button
 */
function updateNavbar(user) {
  if (!user) return;

  const userDisplay = document.getElementById('userDisplay');
  if (userDisplay) {
    userDisplay.textContent = user.nombre;
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      logout();
    });
  }
}

/**
 * Hide page elements that should not be visible to the current user
 */
function applyRoleBasedVisibility(user) {
  if (!user) return;

  const adminElements = document.querySelectorAll('[data-role="admin-only"]');
  adminElements.forEach(el => {
    if (user.rol !== 'admin') {
      el.style.display = 'none';
    }
  });

  const employeeElements = document.querySelectorAll('[data-role="employee-only"]');
  employeeElements.forEach(el => {
    if (user.rol !== 'employee') {
      el.style.display = 'none';
    }
  });
}
