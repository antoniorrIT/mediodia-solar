# Mediodía · web de paneles solares

Landing para una empresa ficticia de instalación de paneles solares en viviendas unifamiliares. Al bajar, la cámara recorre una casa en 3D a lo largo de un día: amanece, se montan los paneles, se ve un módulo por dentro, la energía se reparte y cae la noche.

> Proyecto conceptual de [antonio.dev](https://antoniodev-mauve.vercel.app/). La marca, los datos y las opiniones son ficticios.

## Qué incluye

- Recorrido 3D guiado por el scroll, con menú de paradas y encuadre propio en móvil
- Ventajas, simulador de ahorro, proceso, opiniones de ejemplo, preguntas y contacto
- Portada fija si el navegador no puede mostrar 3D, y versión con movimiento reducido

## Tecnología

HTML, CSS y JavaScript, sin frameworks ni compilación. Three.js para el 3D y GSAP con ScrollTrigger para las animaciones. La casa se modeló e iluminó con Blender.

## Cómo verla

Descarga el repositorio y abre `index.html` en el navegador.

## Dónde cambiar cada cosa

| Qué | Dónde |
|---|---|
| Fotos y destino del formulario | `fotos.js` |
| Textos | `index.html` |
| Colores y tipografía | Variables al principio de `estilos.css` |
| Paradas y vuelo de la cámara | `PARADAS` y `PASO` en `mundo.js` |
| Ritmo del recorrido | `TRAMO` y `VUELO` en `web.js` |
| Fórmula del simulador | `calcula` en `web.js` |

El formulario está en modo prueba: valida los campos, pero no envía nada.

## Recursos de terceros

Three.js (MIT), GSAP (licencia estándar gratuita), tipografía Geist (OFL) e iconos Phosphor (MIT).
