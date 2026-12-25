# Portfolio — Jason Caballero

Portafolio técnico profesional de **Jason Caballero** enfocado en ciberseguridad **Red Team**, **Telecomunicaciones Cisco**, infraestructura virtualizada con **Proxmox VE** y bases de datos relacionales (**PostgreSQL y MariaDB**).

Diseñado bajo el sistema visual **Obsidian Dossier** ([DESIGN.md](DESIGN.md)) y documentado en [PRODUCT.md](PRODUCT.md).

## Estructura del proyecto

```text
portfolio/
├── index.html                   # HTML5 semántico, metadatos OG/JSON-LD y <dialog> nativos
├── css/
│   ├── input.css                # Tokens @theme (Tailwind CSS v4) y estilos de plataforma moderna
│   └── app.css                  # CSS estático compilado y minificado para producción
├── js/
│   ├── globe.js                 # Globo interactivo de red en Canvas 2D ortográfico (0 dependencias)
│   └── main.js                  # Vanilla JS modular (drawer, scroll-spy, texto scroll, sándwich, dialog, Formspree)
├── img/                         # Activos optimizados (.webp), insignias Credly y og-cover.png
├── files/
│   └── cv-jason-caballero.pdf   # Currículum descargable
├── tests/
│   ├── test_responsive.py       # Auditoría de HTML5, SEO, accesibilidad, imágenes y CSS/JS
│   └── test_viewports_simulation.py
├── DESIGN.md                    # Sistema de diseño (paleta carbón/carmesí/papel mineral, tipografía, reglas)
├── PRODUCT.md                   # Verdad de producto, audiencia e inventario verificado
└── package.json                 # Scripts de compilación de Tailwind CSS v4 (despliegue 100% estático)
```

## Cómo ejecutar localmente

El sitio es 100% estático y no requiere backend ni build para servirse (`css/app.css` se mantiene compilado en el repo):

```bash
python3 -m http.server 3000
```

Luego abre `http://localhost:3000` en tu navegador.

## Desarrollo de estilos (Tailwind CSS v4) y pruebas

```bash
# Instalar dependencias de desarrollo (solo Tailwind CSS v4 CLI)
npm install

# Compilar estilos en modo watch durante edición
npm run dev:css

# Compilar css/app.css minificado para producción
npm run build:css

# Ejecutar la suite de validación estructural, accesibilidad y geometría
npm run test:responsive
```
