#!/usr/bin/env python3
"""
Test Suite de Calidad, Semántica, Accesibilidad y Rendimiento (stdlib puro)
Portfolio Jason Caballero — Obsidian Dossier (Dirección 1: Arquitectura Viva)
"""

from html.parser import HTMLParser
import json
import os
import sys


class DOMCollector(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.elements: list[dict] = []
        self._stack: list[dict] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        node = {
            "tag": tag,
            "attrs": {k: ("" if v is None else v) for k, v in attrs},
            "text": "",
            "children": [],
            "parent": self._stack[-1] if self._stack else None,
        }
        if self._stack:
            self._stack[-1]["children"].append(node)
        self.elements.append(node)
        if tag not in {"meta", "link", "img", "input", "br", "hr", "source", "path", "line", "circle", "rect", "polygon", "polyline", "use"}:
            self._stack.append(node)

    def handle_endtag(self, tag: str) -> None:
        for i in range(len(self._stack) - 1, -1, -1):
            if self._stack[i]["tag"] == tag:
                del self._stack[i:]
                break

    def handle_data(self, data: str) -> None:
        if self._stack:
            self._stack[-1]["text"] += data


def has_class(node: dict, cls: str) -> bool:
    return cls in node["attrs"].get("class", "").split()


def full_text(node: dict) -> str:
    return node["text"] + "".join(full_text(c) for c in node["children"])


def has_ancestor(node: dict, tag: str, node_id: str | None = None) -> bool:
    cur = node.get("parent")
    while cur:
        if cur["tag"] == tag and (node_id is None or cur["attrs"].get("id") == node_id):
            return True
        cur = cur.get("parent")
    return False


def test_html_and_metadata(index_path: str, expected_lang: str = "es") -> None:
    print("=" * 68)
    print(f"1. ESTRUCTURA HTML5, METADATOS SEO Y ACCESIBILIDAD ({index_path})")
    print("=" * 68)

    with open(index_path, "r", encoding="utf-8") as f:
        html = f.read()

    base_dir = os.path.dirname(index_path)
    expected_prefix = "../" if base_dir else ""

    dom = DOMCollector()
    dom.feed(html)
    els = dom.elements
    id_list = [e["attrs"]["id"] for e in els if "id" in e["attrs"]]
    dups = sorted({i for i in id_list if id_list.count(i) > 1})
    assert not dups, f"FAIL: IDs duplicados en DOM: {dups}"
    by_id = {e["attrs"]["id"]: e for e in els if "id" in e["attrs"]}

    # 1.1 Viewport & lang
    html_nodes = [e for e in els if e["tag"] == "html"]
    assert html_nodes and html_nodes[0]["attrs"].get("lang") == expected_lang, f"FAIL: <html lang='{expected_lang}'> faltante"
    viewports = [e for e in els if e["tag"] == "meta" and e["attrs"].get("name") == "viewport"]
    assert viewports, "FAIL: meta viewport no encontrado"
    vp_content = viewports[0]["attrs"].get("content", "")
    for token in ("width=device-width", "initial-scale=1.0", "viewport-fit=cover"):
        assert token in vp_content, f"FAIL: '{token}' faltante en meta viewport"
    assert "user-scalable=no" not in vp_content, "FAIL: user-scalable=no deshabilita zoom"
    print(f" [PASS] Viewport y lang='{expected_lang}' correctos.")

    # 1.2 No legacy CDNs
    assert "cdn.tailwindcss.com" not in html, "FAIL: cdn.tailwindcss.com sigue presente"
    assert "font-awesome" not in html, "FAIL: FontAwesome CDN sigue presente"
    assert "devicon" not in html, "FAIL: Devicon CDN sigue presente"
    expected_css = f"{expected_prefix}css/app.css"
    assert any(
        e["tag"] == "link"
        and e["attrs"].get("rel") == "stylesheet"
        and e["attrs"].get("href", "").split("?", 1)[0] == expected_css
        for e in els
    ), f"FAIL: falta <link rel='stylesheet' href='{expected_css}'>"
    print(f" [PASS] Sin Play CDN ni icon-fonts externos; usa {expected_css} compilado.")

    # 1.3 SEO, Open Graph, Twitter Cards, hreflang & JSON-LD
    assert any(e["tag"] == "link" and e["attrs"].get("rel") == "canonical" for e in els), "FAIL: falta canonical"
    hreflangs = {
        e["attrs"].get("hreflang"): e["attrs"].get("href")
        for e in els
        if e["tag"] == "link" and e["attrs"].get("rel") == "alternate" and "hreflang" in e["attrs"]
    }
    assert hreflangs.get("es") == "https://whoamijason.com/", "FAIL: hreflang='es' incorrecto"
    assert hreflangs.get("en") == "https://whoamijason.com/en", "FAIL: hreflang='en' incorrecto"
    assert hreflangs.get("x-default") == "https://whoamijason.com/", "FAIL: hreflang='x-default' incorrecto"
    for prop in ("og:title", "og:description", "og:image", "og:url", "og:type", "og:locale", "og:locale:alternate"):
        assert any(e["tag"] == "meta" and e["attrs"].get("property") == prop for e in els), f"FAIL: falta {prop}"
    assert any(e["tag"] == "meta" and e["attrs"].get("name") == "twitter:card" for e in els), "FAIL: falta twitter:card"
    ld_scripts = [e for e in els if e["tag"] == "script" and e["attrs"].get("type") == "application/ld+json"]
    assert ld_scripts, "FAIL: falta JSON-LD"
    parsed_ld = json.loads(ld_scripts[0]["text"])
    assert parsed_ld.get("@type") == "Person", "FAIL: JSON-LD debe declarar @type Person"
    print(" [PASS] Metadatos canonical, hreflang, Open Graph, Twitter Card y JSON-LD válidos.")

    # 1.4 Landmarks, Header Navigation, Overflow Guards & Anchor Targets
    for landmark in ("header", "main", "footer"):
        assert any(e["tag"] == landmark for e in els), f"FAIL: falta <{landmark}>"
    assert any(e["tag"] == "a" and has_class(e, "skip-link") for e in els), "FAIL: falta skip-link"
    main_el = by_id.get("contenido-principal")
    assert main_el and has_class(main_el, "overflow-x-clip"), "FAIL: <main> requiere overflow-x-clip (sticky-safe)"
    for el in els:
        classes = set(el["attrs"].get("class", "").split())
        if "grid-cols-12" in classes:
            bad_gaps = [c for c in classes if c.startswith("gap-x-") or (c.startswith("gap-") and not c.startswith("gap-y-"))]
            assert not bad_gaps, f"FAIL: grid-cols-12 sin breakpoint combinado con {bad_gaps} causa overflow horizontal en móvil (<384px)"

    header_nav_links = [
        e for e in els
        if e["tag"] == "a" and "href" in e["attrs"] and has_ancestor(e, "nav") and has_ancestor(e, "header")
    ]
    assert len(header_nav_links) >= 5, f"FAIL: se esperaban >=5 enlaces en header nav, hallados {len(header_nav_links)}"
    for link in header_nav_links:
        href = link["attrs"]["href"]
        if href.startswith("#"):
            assert href[1:] in by_id, f"FAIL: enlace {href} apunta a ID inexistente"
    print(f" [PASS] Header semántico y {len(header_nav_links)} anclas verificadas.")

    # 1.5 Hero Full-Viewport + Interactive 3D WebGL2 Globe + Scroll Manifesto
    inicio = by_id.get("inicio")
    header = by_id.get("site-header")
    sentinel = by_id.get("header-sentinel")
    globe = by_id.get("network-globe")
    globe_labels = by_id.get("network-globe-labels")
    manifesto = by_id.get("scroll-manifesto")
    enfoque = by_id.get("enfoque")
    proof_div = [e for e in els if has_class(e, "hero-proof-divider") and has_ancestor(e, "section", "inicio")]
    globe_stage = [e for e in els if has_class(e, "hero-globe-stage") and has_ancestor(e, "section", "inicio")]
    hero_scrim = [e for e in els if has_class(e, "hero-readability-scrim") and has_ancestor(e, "section", "inicio")]
    assert inicio and has_class(inicio, "hero-full-viewport"), "FAIL: #inicio debe declarar .hero-full-viewport"
    assert globe_stage and has_class(globe_stage[0], "absolute") and has_class(globe_stage[0], "inset-0"), (
        "FAIL: .hero-globe-stage debe permanecer full-bleed (absolute inset-0) en móvil, tablet y desktop"
    )
    assert hero_scrim and not has_class(hero_scrim[0], "hidden"), (
        "FAIL: .hero-readability-scrim debe estar activo en móvil, tablet y desktop para garantizar contraste"
    )
    assert header and sentinel, "FAIL: faltan #site-header y #header-sentinel para el header flotante"
    assert globe and globe["tag"] == "canvas", "FAIL: falta <canvas id='network-globe'>"
    assert globe_labels and globe_labels["tag"] == "canvas", "FAIL: falta <canvas id='network-globe-labels'>"
    assert globe["attrs"].get("role") == "img" and globe["attrs"].get("aria-label"), "FAIL: canvas globo requiere role='img' y aria-label"
    assert proof_div, "FAIL: falta bloque .hero-proof-divider con evidencia y enlaces bajo los CTAs"
    assert by_id.get("globe-coords") is None, "FAIL: barra de coordenadas #globe-coords debía haberse eliminado"
    assert by_id.get("globe-toggle") is None, "FAIL: botón #globe-toggle debía haberse eliminado"
    assert "Saira" in html, "FAIL: falta carga de fuente display Saira en <head>"
    assert manifesto is not None and enfoque is not None, "FAIL: falta bloque #enfoque / #scroll-manifesto"
    assert has_class(enfoque, "manifesto-backdrop"), "FAIL: #enfoque debe aplicar .manifesto-backdrop"
    assert os.path.exists("img/infra-backdrop.webp"), "FAIL: falta imagen img/infra-backdrop.webp"
    print(" [PASS] Hero 100dvh sin rail inferior, evidencia bajo CTAs, globo WebGL2 y puente #enfoque verificados.")

    # 1.6 Native <dialog> elements
    drawer = by_id.get("mobile-drawer")
    cert_dialog = by_id.get("certificate-dialog")
    assert drawer and drawer["tag"] == "dialog", "FAIL: falta <dialog id='mobile-drawer'>"
    assert cert_dialog and cert_dialog["tag"] == "dialog", "FAIL: falta <dialog id='certificate-dialog'>"
    assert cert_dialog["attrs"].get("closedby") == "any", "FAIL: certificate-dialog debe declarar closedby='any'"
    print(" [PASS] Diálogos nativos <dialog> (drawer móvil y visor HD) verificados.")

    # 1.7 Project filters accuracy & anti-slop cards audit (Propuesta C)
    filter_btns = [e for e in els if e["tag"] == "button" and has_class(e, "project-filter-btn")]
    project_cards = [e for e in els if e["tag"] == "article" and has_class(e, "project-card")]
    assert len(project_cards) == 9, f"FAIL: se esperaban 9 proyectos, encontrados {len(project_cards)}"
    assert len(filter_btns) == 5, f"FAIL: se esperaban 5 botones de filtro, encontrados {len(filter_btns)}"
    for btn in filter_btns:
        cat = btn["attrs"].get("data-filter")
        cnt_spans = [c for c in btn["children"] if c["tag"] == "span" and has_class(c, "pj-cnt")]
        assert cnt_spans, f"FAIL: filtro '{cat}' debe incluir <span class='pj-cnt'>"
        expected_num = int(full_text(cnt_spans[0]).strip())
        actual_num = (
            len(project_cards)
            if cat == "all"
            else sum(1 for c in project_cards if cat in c["attrs"].get("data-categories", "").split())
        )
        assert actual_num == expected_num, f"FAIL: filtro '{cat}' muestra {expected_num}, coinciden {actual_num}"
    featured_cards = [c for c in project_cards if c["attrs"].get("data-featured") == "true"]
    assert len(featured_cards) == 1, f"FAIL: se esperaba exactamente 1 tarjeta protagonista (DragonFly), halladas {len(featured_cards)}"
    assert not any(has_class(e, "pj-badge") for e in els), "FAIL: no deben existir badges flotantes .pj-badge sobre las imágenes"
    assert not any(has_class(e, "pj-tag") for e in els), "FAIL: no deben existir cajitas .pj-tag de stack"
    assert by_id.get("projects-filter-scroller") is not None, "FAIL: falta #projects-filter-scroller"
    assert by_id.get("projects-visible-count") is not None, "FAIL: falta #projects-visible-count"
    print(" [PASS] Contadores de filtros, DragonFly protagonista y ausencia de badges/tags genéricos verificados.")

    # 1.8 Full-Viewport Slide-Timeline & 5-Layer Isometric Stack (Griffin — Desktop, Tablet & Mobile)
    stack_steps = [e for e in els if "data-stack-step" in e["attrs"] and has_ancestor(e, "section", "capacidades")]
    stack_plates = [e for e in els if "data-stack-plate" in e["attrs"] and has_ancestor(e, "section", "capacidades")]
    stack_jumps = [e for e in els if has_class(e, "stack-jump-btn")]
    mobile_jumps = [e for e in els if "data-mobile-jump" in e["attrs"] and has_ancestor(e, "section", "capacidades")]
    sentinels = [e for e in els if "data-cap-sentinel" in e["attrs"] and has_ancestor(e, "section", "capacidades")]
    rail_fill = by_id.get("cap-rail-fill")
    mobile_progress = by_id.get("cap-mobile-progress")
    mobile_step_code = by_id.get("cap-mobile-step-code")
    mobile_step_label = by_id.get("cap-mobile-step-label")
    cap_live = by_id.get("capabilities-live-status")
    assert len(stack_steps) == 5, f"FAIL: se esperaban 5 capítulos en #capacidades, hallados {len(stack_steps)}"
    assert len(stack_plates) == 5, f"FAIL: se esperaban 5 placas isométricas en #stack-stage, halladas {len(stack_plates)}"
    assert len(stack_jumps) == 5, f"FAIL: se esperaban 5 nodos de riel desktop en #capacidades, hallados {len(stack_jumps)}"
    assert len(mobile_jumps) == 0, f"FAIL: móvil/tablet debe ser 100% scroll sin botones data-mobile-jump, hallados {len(mobile_jumps)}"
    assert len(sentinels) == 6, f"FAIL: se esperaban 6 centinelas (Portada + 5 capas), hallados {len(sentinels)}"
    assert rail_fill is not None, "FAIL: falta #cap-rail-fill para progreso del riel vertical desktop"
    assert mobile_progress is not None, "FAIL: falta #cap-mobile-progress para barra de progreso móvil/tablet"
    assert mobile_step_code is not None and mobile_step_label is not None, (
        "FAIL: faltan #cap-mobile-step-code y #cap-mobile-step-label para el indicador minimalista móvil/tablet"
    )
    assert cap_live and cap_live["attrs"].get("aria-live") == "polite", "FAIL: falta #capabilities-live-status con aria-live='polite'"
    print(" [PASS] Diapositiva timeline 100dvh unificada (desktop + móvil/tablet scroll HUD, 5 capas, 5 placas 3D) verificada.")

    # 1.8b Kinetic Dual-Lane Infinite Tools Ribbon (Entorno y herramientas transversales)
    marquee = by_id.get("tools-marquee")
    assert marquee and marquee["attrs"].get("role") == "region", "FAIL: #tools-marquee requiere role='region'"
    assert marquee["attrs"].get("aria-labelledby") == "tools-marquee-heading", "FAIL: #tools-marquee requiere aria-labelledby='tools-marquee-heading'"
    marquee_buttons = [e for e in els if e["tag"] == "button" and has_ancestor(e, "div", "tools-marquee")]
    assert len(marquee_buttons) == 0, f"FAIL: no debe haber botones de control ni pausa dentro de #tools-marquee, hallados {len(marquee_buttons)}"
    symbols = [e for e in els if e["tag"] == "symbol" and has_ancestor(e, "div", "tools-marquee")]
    symbol_ids = {s["attrs"].get("id", "") for s in symbols}
    assert len(symbols) == 20 and len(symbol_ids) == 20, f"FAIL: se esperaban 20 <symbol> únicos en el sprite SVG, hallados {len(symbols)}"
    assert {"icon-tool-cloudflare", "icon-tool-ufw"}.issubset(symbol_ids), "FAIL: faltan símbolos SVG de Cloudflare y/o UFW"
    lanes = [e for e in els if "data-marquee-lane" in e["attrs"] and has_ancestor(e, "div", "tools-marquee")]
    assert [l["attrs"]["data-marquee-lane"] for l in lanes] == ["left", "right"], "FAIL: se esperaban 2 carriles en contraflujo (left y right)"
    primary_groups = [
        e for e in els
        if e["tag"] == "ul" and has_class(e, "tools-lane-group") and "data-marquee-clone" not in e["attrs"]
        and has_ancestor(e, "div", "tools-marquee")
    ]
    clone_groups = [
        e for e in els
        if e["tag"] == "ul" and has_class(e, "tools-lane-group") and e["attrs"].get("data-marquee-clone") == "true"
        and has_ancestor(e, "div", "tools-marquee")
    ]
    assert len(primary_groups) == 2, f"FAIL: se esperaban 2 grupos semánticos primarios, hallados {len(primary_groups)}"
    assert len(clone_groups) == 4, f"FAIL: se esperaban 4 grupos clones aria-hidden (2 por carril para cobertura 4K), hallados {len(clone_groups)}"
    for cg in clone_groups:
        assert cg["attrs"].get("aria-hidden") == "true", "FAIL: todo grupo clon de la cinta infinita debe llevar aria-hidden='true'"
    primary_items = [li for g in primary_groups for li in g["children"] if li["tag"] == "li"]
    primary_names = [li["attrs"].get("data-tool-name", "") for li in primary_items]
    assert len(primary_items) == 20 and len(set(primary_names)) == 20, (
        f"FAIL: se esperaban 20 herramientas únicas en los grupos semánticos, halladas {len(primary_items)}"
    )
    for li in primary_items:
        child_tags = [c["tag"] for c in li["children"]]
        assert child_tags == ["svg", "span"], f"FAIL: cada herramienta debe mostrar solo icono SVG y nombre, hallado {child_tags}"
    uses = [e for e in els if e["tag"] == "use" and has_ancestor(e, "div", "tools-marquee")]
    assert len(uses) == 60, f"FAIL: se esperaban 60 referencias <use> (20×3), halladas {len(uses)}"
    for u in uses:
        href = u["attrs"].get("href", "")
        assert href.startswith("#") and href[1:] in symbol_ids, f"FAIL: <use href='{href}'> apunta a símbolo inexistente"
    print(" [PASS] Cinta cinética infinita de doble carril (20 iconos SVG <symbol>/<use>, incl. Cloudflare y UFW) verificada.")

    # 1.9 Portrait relocated to Profile & Experience + Images verification
    images = [e for e in els if e["tag"] == "img"]
    assert len(images) >= 20, f"FAIL: pocas imágenes detectadas ({len(images)})"
    portrait_imgs = [e for e in images if e["attrs"].get("src", "").endswith("img/jason.webp")]
    assert portrait_imgs and has_ancestor(portrait_imgs[0], "section", "experiencia"), (
        "FAIL: el retrato img/jason.webp debe vivir dentro de section#experiencia"
    )
    award_rows = [e for e in els if e["tag"] == "li" and has_class(e, "award-row")]
    assert len(award_rows) == 4, f"FAIL: se esperaban 4 filas .award-row, halladas {len(award_rows)}"
    btns_in_rows = [
        e for e in els
        if e["tag"] == "button" and has_class(e, "open-diploma-btn") and has_ancestor(e, "li")
    ]
    row_btn_indices = []
    for row in award_rows:
        matching = []
        for b in btns_in_rows:
            cur = b.get("parent")
            while cur:
                if cur is row:
                    matching.append(b)
                    break
                cur = cur.get("parent")
        assert len(matching) == 1, "FAIL: cada .award-row debe contener exactamente 1 .open-diploma-btn"
        row_btn_indices.append(matching[0]["attrs"].get("data-diploma-index"))
    assert row_btn_indices == ["0", "1", "2", "3"], f"FAIL: data-diploma-index esperados ['0','1','2','3'], hallados {row_btn_indices}"
    assert "profile-local-time" in by_id, "FAIL: falta #profile-local-time para el reloj local en #experiencia"
    xp_entries = [e for e in els if e["tag"] == "li" and has_class(e, "xp-tl-entry") and has_ancestor(e, "section", "experiencia")]
    assert len(xp_entries) == 2, f"FAIL: se esperaban exactamente 2 etapas directas en .xp-timeline (Xentek y Freelance), halladas {len(xp_entries)}"
    assert "xp-role-xentek" in by_id and "xp-role-freelance" in by_id, "FAIL: faltan encabezados #xp-role-xentek y #xp-role-freelance"
    assert not any(has_class(e, "xp-ruler") for e in els), "FAIL: .xp-ruler obsoleta debía haberse eliminado"
    assert not any(has_class(e, "xp-tags") for e in els), "FAIL: cajitas .xp-tags debían haberse reemplazado por .pj-spec-list"
    assert any(has_class(e, "xp-engagement") and has_ancestor(e, "section", "experiencia") for e in els), "FAIL: falta bloque destacado .xp-engagement (Alcaldía de Usulután)"
    assert "awards-preview-open" in by_id, "FAIL: falta #awards-preview-open para la vista previa de diplomas"
    cred_canvas = by_id.get("credentials-blueprint-canvas")
    assert cred_canvas and cred_canvas["tag"] == "canvas" and has_ancestor(cred_canvas, "section", "credenciales"), (
        "FAIL: falta <canvas id='credentials-blueprint-canvas'> dentro de #credenciales"
    )
    cred_bg_wrappers = [e for e in els if has_class(e, "cred-bg") and has_ancestor(e, "section", "credenciales")]
    assert cred_bg_wrappers and cred_bg_wrappers[0]["attrs"].get("aria-hidden") == "true", (
        "FAIL: .cred-bg requiere aria-hidden='true'"
    )
    cred_sheets = [e for e in els if has_class(e, "cred-paper-sheet") and has_ancestor(e, "section", "credenciales")]
    assert cred_sheets and cred_sheets[0]["attrs"].get("aria-hidden") == "true", (
        "FAIL: .cred-paper-sheet requiere aria-hidden='true'"
    )
    for img in images:
        src = img["attrs"].get("src", "")
        resolved_src = os.path.normpath(os.path.join(base_dir, src)) if base_dir else src
        assert src and os.path.exists(resolved_src), f"FAIL: recurso de imagen inexistente: {src} (resuelto: {resolved_src})"
        assert img["attrs"].get("alt"), f"FAIL: falta alt descriptivo en {src}"
        assert img["attrs"].get("width") and img["attrs"].get("height"), f"FAIL: faltan width/height en {src}"
    print(f" [PASS] {len(images)} imágenes verificadas y retrato confirmado en #experiencia.")

    # 1.10 Accessible Contact Form
    assert "contact-form" in by_id, "FAIL: falta #contact-form"
    labels_for = {e["attrs"].get("for") for e in els if e["tag"] == "label" and has_ancestor(e, "form", "contact-form")}
    fields = [e for e in els if e["tag"] in {"input", "textarea"} and has_ancestor(e, "form", "contact-form")]
    assert len(fields) == 3, f"FAIL: se esperaban 3 campos de formulario, hallados {len(fields)}"
    for field in fields:
        fid = field["attrs"].get("id")
        err_id = field["attrs"].get("data-error")
        assert fid in labels_for, f"FAIL: campo {fid} sin <label for>"
        assert err_id and err_id in by_id, f"FAIL: mensaje de error #{err_id} faltante"
    print(" [PASS] Formulario Formspree con labels explícitos y mensajes de error vinculados.")


def test_css_and_js(input_css_path: str, compiled_css_path: str, js_path: str, globe_js_path: str) -> None:
    print("\n" + "=" * 68)
    print("2. CSS COMPILADO (TAILWIND V4), MOVIMIENTO Y VANILLA JS")
    print("=" * 68)

    assert os.path.exists(compiled_css_path), "FAIL: css/app.css no compilado"
    assert os.path.exists(globe_js_path), "FAIL: js/globe.js no encontrado"
    css_size_kb = os.path.getsize(compiled_css_path) / 1024
    assert css_size_kb < 86, f"FAIL: css/app.css demasiado pesado ({css_size_kb:.1f} KB)"

    with open(input_css_path, "r", encoding="utf-8") as f:
        input_css = f.read()
    with open(js_path, "r", encoding="utf-8") as f:
        js = f.read()
    with open(globe_js_path, "r", encoding="utf-8") as f:
        globe_js = f.read()

    for required in (
        "@theme",
        "--font-display",
        "prefers-reduced-motion",
        "@starting-style",
        "allow-discrete",
        "overscroll-behavior: contain",
        ":user-invalid",
        "hover: hover",
        ".hero-full-viewport",
        "min-height: 100svh",
        ".hero-proof-divider",
        ".site-header",
        ".btn-hero-primary",
        ".btn-hero-secondary",
        ".lang-switch",
        "@view-transition",
        ".capabilities-stage",
        ".cap-mobile-hud",
        ".cap-mobile-progress-fill",
        "cap-mobile-progress",
        ".iso-plate",
        ".iso-callouts",
        "view-timeline",
        "animation-range",
        "container-type: size",
        ".reveal-word",
        ".globe-canvas",
        ".manifesto-backdrop",
        "background-attachment: fixed",
        ".pj-filter-scroller",
        ".pj-filter-rail",
        "position-anchor: --pj-active-filter",
        "scroll(self inline)",
        ".pj-card",
        "container-type: inline-size",
        ".pj-spec-list",
        ".pj-repo-link",
        ".xp-timeline-wrap",
        ".xp-timeline-fill",
        ".xp-engagement",
        ".tools-ribbon-band",
        ".tools-lane-track",
        ".tool-ribbon-item",
        "tools-glide-left",
        "tools-glide-right",
        "animation-play-state: paused",
        "animation-duration: 96s",
        ".cred-paper-sheet",
        ".cred-canvas",
        ".cred-vellum",
        "overflow: clip",
        "cred-folio-in",
        "forced-colors: active",
    ):
        assert required in input_css, f"FAIL: falta regla moderna '{required}' en css/input.css"

    assert "transition: all" not in input_css, "FAIL: prohibido usar transition: all"
    assert "alert(" not in js, "FAIL: prohibido usar window.alert() en js/main.js"
    assert "cyber-cursor" not in js, "FAIL: residuo de cursor falso en js/main.js"
    assert "closedBy" in js, "FAIL: falta fallback JS de <dialog closedby>"
    assert "IntersectionObserver" in js, "FAIL: falta IntersectionObserver en js/main.js"
    assert "initCapabilitiesTimeline" in js, "FAIL: falta initCapabilitiesTimeline en js/main.js"
    assert "initToolsMarquee" in js, "FAIL: falta initToolsMarquee en js/main.js"
    assert "initCredentialsBlueprint" in js, "FAIL: falta initCredentialsBlueprint en js/main.js"
    assert "--marquee-shift" in js, "FAIL: falta cálculo subpíxel --marquee-shift en js/main.js"
    assert "visibilitychange" in js, "FAIL: falta pausa en pestaña inactiva (visibilitychange) en js/main.js"
    assert "animation-timeline: view()" in js, "FAIL: falta detección feature-check de animation-timeline en js/main.js"
    assert "webgl2" in globe_js, "FAIL: el globo debe renderizar mediante WebGL2"
    assert "webglcontextlost" in globe_js, "FAIL: el globo debe manejar webglcontextlost con fallback"
    assert "visibilitychange" in globe_js, "FAIL: el globo debe pausar en pestañas inactivas"
    assert "IntersectionObserver" in globe_js, "FAIL: el globo debe pausar renderizado fuera de pantalla"
    assert "prefers-reduced-motion" in globe_js, "FAIL: el globo debe respetar prefers-reduced-motion"
    print(f" [PASS] css/app.css ({css_size_kb:.1f} KB), js/globe.js (WebGL2 + fallback) y js/main.js verificados.")


if __name__ == "__main__":
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    os.chdir(root)
    try:
        test_html_and_metadata("index.html", expected_lang="es")
        test_html_and_metadata("en/index.html", expected_lang="en")
        test_css_and_js("css/input.css", "css/app.css", "js/main.js", "js/globe.js")
        print("\n✅ TODAS LAS PRUEBAS ESTRUCTURALES, DE ACCESIBILIDAD Y RENDIMIENTO PASARON.")
    except AssertionError as exc:
        print(f"\n❌ {exc}")
        sys.exit(1)
