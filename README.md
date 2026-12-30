# Portfolio — Jason Caballero

Portafolio técnico profesional de **Jason Caballero** enfocado en ciberseguridad **Red Team**, **Telecomunicaciones Cisco**, infraestructura virtualizada con **Proxmox VE** y bases de datos relacionales (**PostgreSQL y MariaDB**).

Diseñado bajo el sistema visual **Obsidian Dossier** ([DESIGN.md](DESIGN.md)) y documentado en [PRODUCT.md](PRODUCT.md).

## Estructura del proyecto

```text
portfolio/
├── src/
│   └── index.template.html      # Plantilla única HTML5 (fuente de verdad para ES y EN)
├── i18n/
│   ├── es.json                  # Diccionario español + LinkedIn (?locale=es-ES) + CV ES
│   └── en.json                  # Diccionario inglés + LinkedIn (?locale=en-US) + CV EN
├── scripts/
│   └── build-i18n.mjs           # Generador estático 0-dependencias con validación de paridad
├── index.html                   # Salida generada en español (https://whoamijason.com/)
├── en/
│   └── index.html               # Salida generada en inglés (https://whoamijason.com/en)
├── css/
│   ├── input.css                # Tokens @theme (Tailwind CSS v4) y estilos de plataforma moderna
│   └── app.css                  # CSS estático compilado y minificado para producción
├── js/
│   ├── globe.js                 # Globo interactivo de red en Canvas 2D/WebGL2 (0 dependencias)
│   └── main.js                  # Vanilla JS modular (drawer, scroll-spy, texto scroll, i18n runtime, dialog, Formspree)
├── img/                         # Activos optimizados (.webp), insignias Credly y og-cover.png
├── files/
│   ├── main.tex                 # Fuente LaTeX del CV en español
│   ├── main-en.tex              # Fuente LaTeX del CV en inglés
│   ├── cv-jason-caballero.pdf   # Currículum descargable (ES)
│   └── cv-jason-caballero-en.pdf# Currículum descargable (EN)
├── tests/
│   ├── test_i18n.mjs            # Validación de paridad ES/EN, hreflang, LinkedIn, CV y runtime EN
│   ├── test_responsive.py       # Auditoría de HTML5, SEO, accesibilidad, imágenes y CSS/JS (ES y EN)
│   └── test_viewports_simulation.py
├── DESIGN.md                    # Sistema de diseño (paleta carbón/carmesí/papel mineral, tipografía, reglas)
├── PRODUCT.md                   # Verdad de producto, audiencia e inventario verificado
└── package.json                 # Scripts de compilación i18n + Tailwind CSS v4 (despliegue 100% estático)
```

## Cómo ejecutar localmente

El sitio es 100% estático y no requiere backend ni build para servirse (`css/app.css` se mantiene compilado en el repo):

```bash
python3 -m http.server 3000
```

Luego abre `http://localhost:3000` en tu navegador.

## Desarrollo (i18n + Tailwind CSS v4) y pruebas

Para editar textos, modifica `i18n/es.json` e `i18n/en.json`. Para editar estructura/maquetación, modifica `src/index.template.html` y recompila ambos idiomas:

```bash
# Instalar dependencias de desarrollo (solo Tailwind CSS v4 CLI)
npm install

# Compilar páginas bilingües (index.html + en/index.html) y css/app.css minificado
npm run build

# Compilar solo HTML bilingüe (valida paridad exacta ES/EN)
npm run build:i18n

# Compilar estilos en modo watch durante edición
npm run dev:css

# Ejecutar toda la suite de pruebas (i18n, responsive, proyectos, carrusel, capacidades y credenciales)
npm test
```
