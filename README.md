# Gaming Universe - Linktree Personalizado

Una página tipo **Link in Bio** (Linktree) moderna, personalizada y responsive con soporte para tema oscuro/claro.

## 🎨 Características

✅ **Diseño Personalizable** - Cambia colores, tamaños, todo a tu gusto  
✅ **Animaciones Suaves** - Transiciones visuales modernas  
✅ **Tema Oscuro/Claro** - Cambio automático o manual  
✅ **Responsive** - Funciona en mobile, tablet y desktop  
✅ **Código Limpio** - Fácil de personalizar sin JS complicado  
✅ **Sin dependencias** - Solo HTML, CSS y JavaScript vanilla  

## 🚀 PERSONALIZACIÓN RÁPIDA (3 PASOS)

### 1️⃣ Cambiar tu Nombre e Información

Abre **index.html** y busca esta sección:

```html
<h1 class="profile-name">Gaming Universe</h1>
<p class="profile-description">Apasionado por los videojuegos • Contenido diario • Streamings en vivo</p>
<img src="https://via.placeholder.com/150/5b6eff/ffffff?text=TU+FOTO" alt="Foto de perfil" class="profile-image">
```

**Cambia:**
- `Gaming Universe` → tu nombre
- La descripción → tu descripción
- La URL de la imagen → tu foto

### 2️⃣ Cambiar tus Enlaces (URLs)

Abre **script.js** y busca esto al inicio:

```javascript
const PERSONALIZATION = {
  'Ir a Twitch': 'https://twitch.tv',
  'Ver Videos': 'https://youtube.com',
  'Unirse': 'https://discord.gg',
  'Contactarme': 'mailto:tu-email@ejemplo.com',
  'Ver Tienda': 'https://tu-tienda.com',
  'Redes Sociales': 'https://linktree.com/tu-usuario'
};
```

**Cambia las URLs** con tus enlaces reales. El texto del botón (izquierda) DEBE coincidir exactamente con el del HTML.

### 3️⃣ Cambiar Colores de Botones

Abre **styles.css** y busca esto al inicio:

```css
:root {
  /* Colores de Botones - CAMBIA AQUÍ */
  --btn-1: #5b6eff;     /* Azul */
  --btn-2: #ff5b9a;     /* Rosa */
  --btn-3: #00bfa5;     /* Verde azulado */
  --btn-4: #ffa500;     /* Naranja */
  --btn-5: #00d084;     /* Verde */
  --btn-6: #9c27b0;     /* Morado */
}
```

**Cambia los códigos de color** (#5b6eff, etc.) con los colores que quieras. Usa [colorpicker.com](https://colorpicker.com) para obtener códigos.

---

## 🎨 PERSONALIZACIÓN AVANZADA

### Cambiar Título de la Página

En **index.html**, línea 5:
```html
<title>Gaming Universe - Linktree</title>
```

### Cambiar Tamaños de Botones

En **styles.css**, busca `.btn`:
```css
.btn {
  padding: 8px 16px;        /* Cambiar aquí para botones más grandes/pequeños */
  font-size: 0.8rem;        /* Cambiar tamaño de texto */
}
```

### Cambiar Colores de Fondo

En **styles.css**, en `:root`:
```css
--bg-primary: #ffffff;      /* Color fondo claro */
--bg-secondary: #f5f5f5;    /* Color fondo secundario claro */
--text-primary: #1a1a1a;    /* Color texto principal */
--text-secondary: #666666;  /* Color texto secundario */
```

En `body.dark-mode`:
```css
--bg-primary: #1a1a1a;      /* Color fondo oscuro */
--bg-secondary: #0d0d0d;    /* Color fondo secundario oscuro */
--text-primary: #ffffff;    /* Color texto claro */
--text-secondary: #b0b0b0;  /* Color texto secundario claro */
```

### Cambiar Título de Tarjetas

En **index.html**, busca `.link-card`:
```html
<div class="link-card">
  <div class="link-icon">🎮</div>
  <h3>Mi Canal de Twitch</h3>  <!-- CAMBIA AQUÍ -->
  <p>Vive mis streamings en directo</p>  <!-- Y AQUÍ -->
  <a href="#" class="btn btn-primary">Ir a Twitch</a>  <!-- El texto debe coincidir con script.js -->
</div>
```

---

## 📝 CÓDIGO LIMPIO Y SIMPLE

- **No hay gradientes automáticos** - Todo es controlable por ti
- **Variables CSS claras** - Cambia un valor y afecta todo
- **JavaScript mínimo** - Solo lo necesario, nada de IA generativa
- **Estructura HTML simple** - Fácil de entender y modificar

---

## 🌗 Tema Oscuro/Claro

El tema se cambia automáticamente según las preferencias de tu sistema operativo. Los usuarios pueden hacer clic en el botón flotante para cambiar manualmente.

La preferencia se guarda en el navegador (localStorage).

---

## 🔧 Requisitos

- Navegador moderno (Chrome, Firefox, Safari, Edge)
- Un servidor local o en línea para servir los archivos
- Ninguna dependencia externa

---

## 📱 Responsive

- **Desktop**: Optimizado para pantallas grandes
- **Tablet**: Ajustes de espaciado y tamaños
- **Mobile**: Interfaz compacta y táctil

---

## ✨ CONSEJOS

1. **URLs de redes sociales:**
   - Twitch: `https://twitch.tv/tu-usuario`
   - YouTube: `https://youtube.com/@tu-canal`
   - Discord: `https://discord.gg/tu-servidor`
   - Instagram: `https://instagram.com/tu-usuario`
   - Email: `mailto:tu-email@ejemplo.com`

2. **Colores recomendados:**
   - Usa colores que representen tu marca
   - Asegúrate de que haya contraste (colores claros y oscuros)
   - Prueba con [colorpicker.com](https://colorpicker.com)

3. **Emojis:**
   - Puedes cambiar los emojis en las tarjetas por otros
   - Búscalos en [emojipedia.org](https://emojipedia.org)

4. **Imágenes:**
   - Usa URLs HTTPS (seguras)
   - Asegúrate de que la imagen sea de buena calidad
   - Idealmente cuadrada (para que se vea bien como círculo)

---

**¡Listo! Tu Linktree personalizado está funcionando. Comparte el link con tus seguidores.**

Las reglas permiten:
- Avatares: solo el propietario puede subir/borrar.
- Posts: usuarios autenticados pueden subir imágenes.
- Lectura pública de todas las imágenes.

## Uso

1. Regístrate o inicia sesión.
2. Personaliza tu perfil en "Editar perfil".
3. Crea publicaciones y comenta en otras.
4. ¡Disfruta del estilo retro!

## Notas

- Requiere conexión a internet para Firebase.
- Las imágenes se suben automáticamente al cambiar avatar.
- El diseño es responsive pero optimizado para desktop retro. 
