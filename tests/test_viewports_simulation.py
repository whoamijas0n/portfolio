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

        # Hero full-viewport: 100dvh desktop (>=1024) & 100svh full-bleed globe behind copy on mobile/tablet (<1024)
        is_desktop_hero = vw >= 1024
        hero_h = max(680, vh) if is_desktop_hero else vh
        if is_desktop_hero:
            globe_radius = max(250, min(440, min(hero_h * 0.455, vw * 0.34)))
            globe_size = globe_radius * 2
            hero_label = f"100dvh ({hero_h}px) | Globo 3D Ø{globe_size:.0f}px"
        elif vw > vh:
            globe_radius = max(165, min(275, min(hero_h * 0.52, vw * 0.33)))
            globe_size = globe_radius * 2
            hero_label = f"100svh landscape ({hero_h}px, detrás) | Globo 3D Ø{globe_size:.0f}px"
        elif vw >= 640:
            globe_radius = max(250, min(395, min(vw * 0.47, hero_h * 0.36)))
            globe_size = globe_radius * 2
            hero_label = f"100svh tablet ({hero_h}px, detrás) | Globo 3D Ø{globe_size:.0f}px"
        else:
            globe_radius = max(190, min(305, max(vw * 0.62, hero_h * 0.29)))
            globe_size = globe_radius * 2
            hero_label = f"100svh móvil ({hero_h}px, detrás) | Globo 3D Ø{globe_size:.0f}px"

        # Manifesto fixed backdrop vs scroll fallback + Capacidades 100dvh sticky timeline across all viewports
        backdrop_mode = "fixed" if vw >= 1024 else "scroll (touch-safe)"
        if vw >= 1024:
            cap_stage_usable_h = max(620, vh) - 68
            cap_visual_h = cap_stage_usable_h
            stack_mode = f"Diapositiva 100dvh ({cap_stage_usable_h}px útiles) + Split 50/50 + Iso 3D"
        elif vh <= 540 and vw >= 560:
            cap_stage_usable_h = vh - 68
            cap_visual_h = cap_stage_usable_h
            stack_mode = f"Sticky 100dvh landscape ({cap_stage_usable_h}px útiles, 2 cols) + Iso 3D"
        elif vw >= 640:
            cap_stage_usable_h = vh - 68
            cap_visual_h = cap_stage_usable_h - 285
            stack_mode = f"Sticky 100dvh tablet (460svh, visual {cap_visual_h}px + callouts SVG)"
        else:
            cap_stage_usable_h = vh - 68
            cap_text_budget = 245 if vh <= 700 else 278
            cap_visual_h = cap_stage_usable_h - cap_text_budget
            stack_mode = f"Sticky 100dvh móvil (440svh, visual {cap_visual_h}px + Iso 3D)"

        # Projects asymmetric editorial catalogue (Propuesta C):
        # Mobile (<768): 1 col; Tablet & Desktop (>=768): DragonFly full-width + 8 cards in 2 cols (3 cols on 3/6 filters on >=1024)
        proj_cols = 1 if vw < 768 else 2
        proj_card_w = (container_w - (proj_cols - 1) * 24) / proj_cols
        featured_w = container_w
        featured_mode = "horizontal split" if featured_w >= 560 and vw >= 768 else "vertical stack"
        filter_target_h = 44  # min-height: 2.75rem (44px) single-row scrollable rail

        # Diploma podium: 1 col (<640), 2 cols (640-1023), indexed list (7/12 cols) (>=1024)
        diploma_cols = 1 if vw < 640 else (2 if vw < 1024 else 1)
        if vw < 1024:
            diploma_card_w = (container_w - (diploma_cols - 1) * 20) / diploma_cols
            diploma_label = f"Diplomas ({diploma_cols} col): {diploma_card_w:.0f}px"
        else:
            diploma_card_w = container_w * 7 / 12
            diploma_label = f"Diplomas (lista indexada): {diploma_card_w:.0f}px"

        # Kinetic Dual-Lane Infinite Tools Ribbon (10 items/lane × 3 groups = 30 items/lane)
        # Remaining visible strip at wrap point = 2 × single_group_w; must exceed viewport width without gap
        avg_item_w = 215 if vw >= 768 else 168
        single_group_w = 10 * avg_item_w
        wrap_visible_w = 2 * single_group_w
        ribbon_seamless = wrap_visible_w >= vw + 400

        ok = (
            container_w >= 280
            and globe_size >= 250
            and proj_card_w >= 280
            and featured_w >= 280
            and filter_target_h >= 44
            and diploma_card_w >= 220
            and ribbon_seamless
            and (not is_desktop_hero or hero_h >= 680)
            and (cap_stage_usable_h >= 552 if vw >= 1024 else cap_visual_h >= 290)
            and (not is_mobile_nav or drawer_peek >= 24)
        )
        icon = "✓" if ok else "✗"
        nav_label = f"Drawer {drawer_w:.0f}px (peek {drawer_peek:.0f}px)" if is_mobile_nav else "Header flotante"
        print(
            f" {icon} [{dev['type'].upper():16}] {dev['name']} ({vw}x{vh}px)\n"
            f"    - Nav: {nav_label} | Hero: {hero_label} | Enfoque: {backdrop_mode}\n"
            f"    - Capacidades: {stack_mode} | Proyectos (DragonFly {featured_w:.0f}px {featured_mode} + {proj_cols} col {proj_card_w:.0f}px) | {diploma_label}\n"
            f"    - Cinta infinita (2 carriles × 10): ciclo {single_group_w}px | cobertura al wrap {wrap_visible_w}px (> {vw}px)"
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
