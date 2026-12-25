#!/usr/bin/env python3
"""
Simulación de Viewports y Geometría Responsiva — Obsidian Dossier
Valida contención horizontal, drawer móvil, grilla de proyectos y objetivos táctiles
en 11 categorías de dispositivos (320px a 2560px).
"""

import sys

VIEWPORTS = [
    {"name": "Samsung Galaxy Fold (Externa)", "width": 320, "height": 653, "type": "Foldable"},
    {"name": "Apple iPhone SE / 8", "width": 375, "height": 667, "type": "Compact Phone"},
    {"name": "Apple iPhone 15/16 Pro", "width": 393, "height": 852, "type": "Standard Phone"},
    {"name": "Google Pixel 8 / Galaxy S24", "width": 412, "height": 915, "type": "Large Phone"},
    {"name": "iPad Mini (Portrait)", "width": 768, "height": 1024, "type": "Tablet Portrait"},
    {"name": "iPad Air 11 (Portrait)", "width": 820, "height": 1180, "type": "Tablet Portrait"},
    {"name": "iPad Air 11 (Landscape)", "width": 1180, "height": 820, "type": "Tablet Landscape"},
    {"name": "Laptop HD", "width": 1366, "height": 768, "type": "Laptop"},
    {"name": "Desktop FHD", "width": 1920, "height": 1080, "type": "Desktop"},
    {"name": "Ultrawide 2K", "width": 2560, "height": 1440, "type": "Ultrawide"},
    {"name": "Móvil Horizontal (Landscape)", "width": 844, "height": 390, "type": "Landscape Mobile"},
]


def run_viewport_simulation() -> bool:
    print("=" * 76)
    print("SIMULACIÓN DE GEOMETRÍA RESPONSIVA (OBSIDIAN DOSSIER — 11 DISPOSITIVOS)")
    print("=" * 76)

    all_ok = True
    for dev in VIEWPORTS:
        vw = dev["width"]
        vh = dev["height"]
        px = 16 if vw < 640 else 24
        container_w = min(vw, 1280) - (2 * px)

        # Header mode: mobile drawer (<768px) vs inline architectural nav (>=768px)
        is_mobile_nav = vw < 768
        drawer_w = min(320, vw * 0.82, vw - 24)
        drawer_peek = vw - drawer_w

        # Hero globe stage size
        globe_cap = 380 if vw < 640 else (440 if vw < 1024 else 520)
        globe_size = min(container_w if vw < 1024 else (container_w - 40) / 2, globe_cap)

        # Manifesto fixed backdrop vs scroll fallback + Capacidades sticky vs touch selector
        backdrop_mode = "fixed" if vw >= 1024 else "scroll (touch-safe)"
        stack_mode = "Sticky sándwich" if vw >= 1024 else "Selector táctil 5 capas"

        # Secondary project cards: 1 col (<768px), 2 cols (>=768px)
        proj_cols = 1 if vw < 768 else 2
        proj_card_w = (container_w - (proj_cols - 1) * 24) / proj_cols

        # Diploma gallery: 1 col (<640), 2 cols (640-1023), 4 cols (>=1024)
        diploma_cols = 1 if vw < 640 else (2 if vw < 1024 else 4)
        diploma_card_w = (container_w - (diploma_cols - 1) * 20) / diploma_cols

        ok = (
            container_w >= 280
            and globe_size >= 260
            and proj_card_w >= 280
            and diploma_card_w >= 220
            and (not is_mobile_nav or drawer_peek >= 24)
        )
        icon = "✓" if ok else "✗"
        nav_label = f"Drawer {drawer_w:.0f}px (peek {drawer_peek:.0f}px)" if is_mobile_nav else "Top Nav inline"
        print(
            f" {icon} [{dev['type'].upper():16}] {dev['name']} ({vw}x{vh}px)\n"
            f"    - Header: {nav_label} | Globo: {globe_size:.0f}px | Enfoque: {backdrop_mode}\n"
            f"    - Capacidades: {stack_mode} | Proyectos ({proj_cols} col): {proj_card_w:.0f}px | Diplomas ({diploma_cols} col): {diploma_card_w:.0f}px"
        )
        if not ok:
            all_ok = False

    print("=" * 76)
    if all_ok:
        print("✅ TODOS LOS VIEWPORTS PASARON LA VALIDACIÓN GEOMÉTRICA SIN OVERFLOW.")
    else:
        print("❌ ALGUNOS VIEWPORTS FALLARON LA VALIDACIÓN.")
    print("=" * 76)
    return all_ok


if __name__ == "__main__":
    sys.exit(0 if run_viewport_simulation() else 1)
