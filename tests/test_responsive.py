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
        if tag not in {"meta", "link", "img", "input", "br", "hr", "source", "path", "line", "circle", "rect", "polygon", "polyline"}:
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


def test_html_and_metadata(index_path: str) -> None:
    print("=" * 68)
    print("1. ESTRUCTURA HTML5, METADATOS SEO Y ACCESIBILIDAD")
    print("=" * 68)

    with open(index_path, "r", encoding="utf-8") as f:
        html = f.read()

    dom = DOMCollector()
    dom.feed(html)
    els = dom.elements
    id_list = [e["attrs"]["id"] for e in els if "id" in e["attrs"]]
    dups = sorted({i for i in id_list if id_list.count(i) > 1})
    assert not dups, f"FAIL: IDs duplicados en DOM: {dups}"
    by_id = {e["attrs"]["id"]: e for e in els if "id" in e["attrs"]}

    # 1.1 Viewport & lang
    html_nodes = [e for e in els if e["tag"] == "html"]
    assert html_nodes and html_nodes[0]["attrs"].get("lang") == "es", "FAIL: <html lang='es'> faltante"
    viewports = [e for e in els if e["tag"] == "meta" and e["attrs"].get("name") == "viewport"]
    assert viewports, "FAIL: meta viewport no encontrado"
    vp_content = viewports[0]["attrs"].get("content", "")
    for token in ("width=device-width", "initial-scale=1.0", "viewport-fit=cover"):
        assert token in vp_content, f"FAIL: '{token}' faltante en meta viewport"
    assert "user-scalable=no" not in vp_content, "FAIL: user-scalable=no deshabilita zoom"
    print(" [PASS] Viewport y lang='es' correctos.")

    # 1.2 No legacy CDNs
    assert "cdn.tailwindcss.com" not in html, "FAIL: cdn.tailwindcss.com sigue presente"
    assert "font-awesome" not in html, "FAIL: FontAwesome CDN sigue presente"
    assert "devicon" not in html, "FAIL: Devicon CDN sigue presente"
    assert any(
        e["tag"] == "link" and e["attrs"].get("rel") == "stylesheet" and e["attrs"].get("href") == "css/app.css"
        for e in els
    ), "FAIL: falta <link rel='stylesheet' href='css/app.css'>"
    print(" [PASS] Sin Play CDN ni icon-fonts externos; usa css/app.css compilado.")

    # 1.3 SEO, Open Graph, Twitter Cards & JSON-LD
    assert any(e["tag"] == "link" and e["attrs"].get("rel") == "canonical" for e in els), "FAIL: falta canonical"
    for prop in ("og:title", "og:description", "og:image", "og:url", "og:type"):
        assert any(e["tag"] == "meta" and e["attrs"].get("property") == prop for e in els), f"FAIL: falta {prop}"
    assert any(e["tag"] == "meta" and e["attrs"].get("name") == "twitter:card" for e in els), "FAIL: falta twitter:card"
    ld_scripts = [e for e in els if e["tag"] == "script" and e["attrs"].get("type") == "application/ld+json"]
    assert ld_scripts, "FAIL: falta JSON-LD"
    parsed_ld = json.loads(ld_scripts[0]["text"])
    assert parsed_ld.get("@type") == "Person", "FAIL: JSON-LD debe declarar @type Person"
    print(" [PASS] Metadatos canonical, Open Graph, Twitter Card y JSON-LD válidos.")

    # 1.4 Landmarks, Header Navigation & Anchor Targets
    for landmark in ("header", "main", "footer"):
        assert any(e["tag"] == landmark for e in els), f"FAIL: falta <{landmark}>"
    assert any(e["tag"] == "a" and has_class(e, "skip-link") for e in els), "FAIL: falta skip-link"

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
    assert inicio and has_class(inicio, "hero-full-viewport"), "FAIL: #inicio debe declarar .hero-full-viewport"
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

    # 1.7 Project filters accuracy
    filter_btns = [e for e in els if e["tag"] == "button" and has_class(e, "project-filter-btn")]
    project_cards = [e for e in els if e["tag"] == "article" and has_class(e, "project-card")]
    assert len(project_cards) == 6, f"FAIL: se esperaban 6 proyectos, encontrados {len(project_cards)}"
    for btn in filter_btns:
        cat = btn["attrs"].get("data-filter")
        spans = [c for c in btn["children"] if c["tag"] == "span"]
        expected_num = int(full_text(spans[0]).strip())
        actual_num = (
            len(project_cards)
            if cat == "all"
            else sum(1 for c in project_cards if cat in c["attrs"].get("data-categories", "").split())
        )
        assert actual_num == expected_num, f"FAIL: filtro '{cat}' muestra {expected_num}, coinciden {actual_num}"
    print(" [PASS] Contadores de filtros de proyectos coinciden 100% con el DOM.")

    # 1.8 Full-Viewport Slide-Timeline & 5-Layer Isometric Stack (Griffin)
    stack_steps = [e for e in els if "data-stack-step" in e["attrs"] and has_ancestor(e, "section", "capacidades")]
    stack_plates = [e for e in els if "data-stack-plate" in e["attrs"] and has_ancestor(e, "section", "capacidades")]
    stack_jumps = [e for e in els if has_class(e, "stack-jump-btn")]
    mobile_jumps = [e for e in els if "data-mobile-jump" in e["attrs"] and has_ancestor(e, "section", "capacidades")]
    sentinels = [e for e in els if "data-cap-sentinel" in e["attrs"] and has_ancestor(e, "section", "capacidades")]
    rail_fill = by_id.get("cap-rail-fill")
    cap_live = by_id.get("capabilities-live-status")
    assert len(stack_steps) == 5, f"FAIL: se esperaban 5 capítulos en #capacidades, hallados {len(stack_steps)}"
    assert len(stack_plates) == 5, f"FAIL: se esperaban 5 placas isométricas en #stack-stage, halladas {len(stack_plates)}"
    assert len(stack_jumps) == 5, f"FAIL: se esperaban 5 nodos de riel en #capacidades, hallados {len(stack_jumps)}"
    assert len(mobile_jumps) == 5, f"FAIL: se esperaban 5 botones táctiles móviles en #capacidades, hallados {len(mobile_jumps)}"
    assert len(sentinels) == 6, f"FAIL: se esperaban 6 centinelas (Portada + 5 capas), hallados {len(sentinels)}"
    assert rail_fill is not None, "FAIL: falta #cap-rail-fill para progreso del riel vertical"
    assert cap_live and cap_live["attrs"].get("aria-live") == "polite", "FAIL: falta #capabilities-live-status con aria-live='polite'"
    print(" [PASS] Diapositiva timeline 100dvh (Portada + 5 capas, 5 placas isométricas 3D, riel y centinelas) verificada.")

    # 1.9 Portrait relocated to Profile & Experience + Images verification
    images = [e for e in els if e["tag"] == "img"]
    assert len(images) >= 20, f"FAIL: pocas imágenes detectadas ({len(images)})"
    portrait_imgs = [e for e in images if e["attrs"].get("src") == "img/jason.webp"]
    assert portrait_imgs and has_ancestor(portrait_imgs[0], "section", "experiencia"), (
        "FAIL: el retrato img/jason.webp debe vivir dentro de section#experiencia"
    )
    for img in images:
        src = img["attrs"].get("src", "")
        assert src and os.path.exists(src), f"FAIL: recurso de imagen inexistente: {src}"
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
    assert css_size_kb < 60, f"FAIL: css/app.css demasiado pesado ({css_size_kb:.1f} KB)"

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
        ".hero-proof-divider",
        ".site-header",
        ".btn-hero-primary",
        ".btn-hero-secondary",
        ".capabilities-stage",
        ".iso-plate",
        ".iso-callouts",
        "view-timeline",
        "animation-range",
        ".reveal-word",
        ".globe-canvas",
        ".manifesto-backdrop",
        "background-attachment: fixed",
    ):
        assert required in input_css, f"FAIL: falta regla moderna '{required}' en css/input.css"

    assert "transition: all" not in input_css, "FAIL: prohibido usar transition: all"
    assert "alert(" not in js, "FAIL: prohibido usar window.alert() en js/main.js"
    assert "cyber-cursor" not in js, "FAIL: residuo de cursor falso en js/main.js"
    assert "closedBy" in js, "FAIL: falta fallback JS de <dialog closedby>"
    assert "IntersectionObserver" in js, "FAIL: falta IntersectionObserver en js/main.js"
    assert "initCapabilitiesTimeline" in js, "FAIL: falta initCapabilitiesTimeline en js/main.js"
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
        test_html_and_metadata("index.html")
        test_css_and_js("css/input.css", "css/app.css", "js/main.js", "js/globe.js")
        print("\n✅ TODAS LAS PRUEBAS ESTRUCTURALES, DE ACCESIBILIDAD Y RENDIMIENTO PASARON.")
    except AssertionError as exc:
        print(f"\n❌ {exc}")
        sys.exit(1)
