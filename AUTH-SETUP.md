# 🔐 Sistema de Autenticación y Autorización - ERP Vallegrande

## ✅ Implementación Completada

Se ha implementado un sistema robusto de autenticación y control de acceso basado en roles (RBAC) para el ERP Vallegrande.

### 📋 Resumen de Cambios

#### 1️⃣ **Nuevos Archivos Creados**

- **`frontend/login.html`** - Página de inicio de sesión profesional
- **`frontend/auth.js`** - Utilidades de autenticación del lado del cliente
- **`routes/auth.js`** - Endpoints de autenticación (login, logout, me)
- **`middleware/authenticate.js`** - Middleware para verificar autenticación
- **`middleware/authorize.js`** - Middleware para verificar autorización por rol
- **`utils/passwordUtils.js`** - Funciones de hash y verificación de contraseñas
- **`.env`** - Archivo de configuración (no hacer commit)
- **`sql-setup-users.sql`** - Script SQL para crear usuarios de prueba

#### 2️⃣ **Archivos Modificados**

**Backend:**
- `app.js` - Agregó sesiones, middlewares de autenticación, rutas protegidas
- `models/usuario.js` - Agregó campos `username`, `isActive`, validaciones
- `routes/remisiones.js` - Filtrado por usuario (empleados ven solo sus remisiones), autenticación
- `routes/reportes.js` - Restringido a admin-only
- `routes/productos.js` - Protegido, POST/PUT/DELETE solo para admin
- `routes/clientes.js` - Protegido, POST solo para admin
- `routes/despachos.js` - Protegido, POST solo para admin
- `routes/pdf.js` - Protegido con autenticación
- `routes/pdfRemisiones.js` - Protegido con autenticación
- `package.json` - Nuevas dependencias: bcryptjs, express-session, dotenv

**Frontend:**
- `frontend/index.html` - Navegación based-in roles, navbar con usuario/logout

#### 3️⃣ **Nuevas Dependencias**

```bash
npm install bcryptjs express-session dotenv
```

### 🔐 Características de Seguridad

1. **Autenticación Basada en Sesiones**
   - HTTP-only cookies (previene XSS)
   - SameSite=lax (protege contra CSRF)
   - Timeout de 24 horas

2. **Contraseñas Seguras**
   - Hashing con bcryptjs (10 rounds)
   - Nunca se almacenan en texto plano
   - Validación de longitud mínima

3. **Control de Acceso (RBAC)**
   - **Rol "admin"**: Acceso completo al sistema
   - **Rol "employee"**: Solo sus remisiones, sin reportes ni estadísticas

4. **Protección de Rutas**
   - Todas las rutas requieren autenticación
   - Algunas rutas requieren rol específico
   - Redirección automática a login si no autenticado

---

## 🚀 Configuración Inicial

### Paso 1: Actualizar base de datos

Ejecuta el script SQL para crear los usuarios iniciales:

```bash
mysql -u root erp_vallegrande < sql-setup-users.sql
```

**O manualmente en phpMyAdmin:**

1. Abre la base de datos `erp_vallegrande`
2. Ejecuta las queries en `sql-setup-users.sql`

### Paso 2: Variables de Entorno

El archivo `.env` ya está creado con:
- `SESSION_SECRET` - Clave para sesiones (cambiar en producción)
- `DATABASE_PASSWORD` - Contraseña de MySQL
- `NODE_ENV` - development/production
- `PORT` - Puerto del servidor (3000)

### Paso 3: Iniciar Servidor

```bash
npm start
```

El servidor inicia en `http://localhost:3000`

---

## 👤 Usuarios de Prueba

**Credenciales para pruebas** (todas tienen contraseña: `admin123`):

| Usuario | Username | Rol | Acceso |
|---------|----------|-----|--------|
| Admin | `admin` | admin | ✅ Todo |
| Juan Pérez | `juan` | employee | 📝 Solo sus remisiones |
| María García | `maria` | employee | 📝 Solo sus remisiones |

---

## 🔄 Flujo de Autenticación

### Primer Acceso

```
Usuario abre http://localhost:3000
    ↓
Middleware checkAuth() llama a /api/auth/me
    ↓
No tiene sesión → Redirect a /login.html
    ↓
Usuario ingresa credenciales
    ↓
POST /api/auth/login con username/password
    ↓
Validar, crear sesión, retornar user data
    ↓
Redirect a /index.html (Dashboard)
```

### Acceso Protegido

```
Usuario autenticado accede a /api/remisiones
    ↓
Middleware authenticate verifica req.session.userId
    ↓
Si es employee → Filtra por creadoPor = userId
Si es admin → Retorna todas
    ↓
Envía datos filtrados al cliente
```

### Logout

```
Usuario hace click en "Salir"
    ↓
Llama a fetch POST /api/auth/logout
    ↓
Destruye sesión del servidor
    ↓
Limpia cookie de sesión
    ↓
Redirect a /login.html
```

---

## 📱 Restricciones por Rol

### 👤 EMPLEADO

**Puede hacer:**
- ✅ Ver sus propias remisiones (creadoPor = idUsuario)
- ✅ Ver cliente y detalles de sus remisiones
- ✅ Crear nuevas remisiones (se asignan automáticamente a él)
- ✅ Ver el dashboard (sin gráficos/estadísticas)

**No puede hacer:**
- ❌ Ver remisiones de otros empleados
- ❌ Acceder a reportes
- ❌ Ver gráficos de ventas
- ❌ Crear/editar productos
- ❌ Crear/editar clientes
- ❌ Crear/ver despachos
- ❌ Acceder a configuración

### 👑 ADMINISTRADOR

**Puede hacer:**
- ✅ Ver TODAS las remisiones
- ✅ Ver reportes completos
- ✅ Ver gráficos y estadísticas
- ✅ CRUD de productos
- ✅ CRUD de clientes
- ✅ Crear despachos
- ✅ Acceso total al sistema

---

## 🛠️ Endpoints de API

### Autenticación (SIN protección)

| Método | Endpoint | Parámetros | Respuesta |
|--------|----------|-----------|----------|
| POST | `/api/auth/login` | `{username, password}` | `{user, message}` o error 401 |
| POST | `/api/auth/logout` | - | `{message}` |

### Autenticación (CON protección)

| Método | Endpoint | Protección | Rol |
|--------|----------|-----------|-----|
| GET | `/api/auth/me` | authenticate | Cualquiera |

### Datos (ALL protegidas)

| Método | Endpoint | Rol Requerido |
|--------|----------|--|
| GET | `/api/remisiones` | employee/admin |
| POST | `/api/remisiones` | employee/admin |
| GET | `/api/productos` | employee/admin |
| POST/PUT/DELETE | `/api/productos` | admin |
| GET | `/api/clientes` | employee/admin |
| POST | `/api/clientes` | admin |
| GET/POST | `/api/reportes` | admin |
| GET/POST | `/api/despachos` | admin |
| GET | `/api/pdf/:id` | employee/admin |

---

##  Frontend - Cambios Visuales

### Navbar Actualizada

- Muestra nombre del usuario autenticado
- Muestra rol (👑 Admin o 👤 Empleado)
- Botón "Salir" para logout
- Avatar con inicial del usuario

### Sidebar Dinámico

**Para EMPLEADOS:**
- ✅ Dashboard
- ✅ Remisiones
- ❌ Inventario (oculto)
- ❌ Clientes (oculto)
- ❌ Reportes (oculto)
- ❌ Despachos (oculto)
- ❌ Configuración (oculto)

**Para ADMIN:**
- ✅ Dashboard
- ✅ Inventario
- ✅ Clientes
- ✅ Remisiones
- ✅ Reportes
- ✅ Despachos
- ✅ Configuración

### Gráficos

- **Empleados**: Ocultos todos los gráficos
- **Admin**: Visible todo

---

## 🧪 Testing Manual

### Test 1: Login Correcto
```
1. Ir a http://localhost:3000/login.html
2. Username: admin
3. Password: admin123
4. ✅ Debe ir a /index.html y mostrar "Admin"
```

### Test 2: Empleado Solo Ve Sus Remisiones
```
1. Login con username: juan
2. Ir a Remisiones
3. ✅ Solo debe ver remisiones donde creadoPor = 2 (Juan)
4. No puede ver remisiones de María
```

### Test 3: Empleado No Accede a Reportes
```
1. Login como juan
2. Intentar acceder a /api/reportes
3. ✅ Debe recibir 403 Forbidden
4. Pestaña Reportes debe estar oculta
```

### Test 4: Logout
```
1. Estar autenticado
2. Hacer click en "Salir"
3. ✅ Debe ir a /login.html
4. Intentar acceder a /index.html
5. ✅ Debe redirigir a /login.html
```

### Test 5: Admin Ve Todo
```
1. Login como admin
2. ✅ Todas las opciones del sidebar deben estar visibles
3. ✅ Pueden ver reportes sin problemas
4. ✅ Pueden ver remisiones de todos los empleados
```

---

## 🔒 Consideraciones de Seguridad

### Actuales
- ✅ Contraseñas hasheadas con bcryptjs
- ✅ HTTP-only cookies
- ✅ Sesiones del lado del servidor
- ✅ Protección CSRF básica con SameSite
- ✅ Validación de roles

### Mejoras Futuras Recomendadas
- 🔲 HTTPS en producción (secure cookie flag)
- 🔲 Rate limiting en login (prevenir fuerza bruta)
- 🔲 2FA para admin
- 🔲 Auditoría de acciones
- 🔲 Expiración de sesión por inactividad
- 🔲 Encriptación de datos sensibles en la BD

---

## 📝 Notas Importantes

1. **El archivo `.env` NO debe commitearse** (ya está en .gitignore)
2. **Las contraseñas de prueba deben cambiarse en producción**
3. **El SESSION_SECRET debe ser una cadena larga y aleatoria en producción**
4. **En producción, usar HTTPS y secure cookies**
5. **Los hashes bcryptjs tienen formato `$2b$10$...` (60 caracteres)**

---

## 🎯 Próximos Pasos (Opcional)

Si quieres mejorar el sistema más:

1. **Agregar endpoint para cambiar contraseña**
2. **Agregar panel de admin para gestionar usuarios**
3. **Agregar auditoría de acciones (quién hizo qué y cuándo)**
4. **Implementar 2FA para admin**
5. **Rate limiting en endpoint de login**
6. **Reset de contraseña por email**

---

## 📞 Soporte

Para problemas:
1. Verificar que el servidor está corriendo: `npm start`
2. Verificar que la BD tiene los usuarios (ejecutar sql-setup-users.sql)
3. Verificar .env tiene valores correctos
4. Revisar console.error en el servidor para logs de error
5. Revisar console en el navegador para errores de cliente

---

**Sistema implementado con Express.js, Sequelize y bcryptjs**
✅ Listo para usar
