# Journal Mapper

**Generador visual de relaciones entre Diarios para Foundry VTT v13**

## 📖 Descripción

Journal Mapper es un módulo que escanea tus notas de diario y detecta automáticamente las conexiones entre ellas. Cuando la nota "Rey" tiene un enlace a la nota "Reina", el módulo crea un gráfico visual de nodos (mapa mental) mostrando la conexión de forma interactiva.

Perfecto para campañas de investigación o estilo "West Marches" con mucho lore y relaciones complejas entre PNJs, lugares y eventos.

## ✨ Características

- **Escaneo Automático**: Detecta todos los enlaces entre diarios automáticamente
- **Integración Completa con Monk's Enhanced Journal**:
  - Detecta y visualiza las relaciones creadas con MEJ
  - Iconos y colores específicos por tipo (Shop, Person, Place, etc.)
  - Abre journals con el visor correcto de MEJ
- **Visualización Interactiva**: Gráfico de nodos navegable y dinámico usando vis.js
- **Enlaces Manuales**: Crea y elimina conexiones con Shift+Click
- **Física de Red**: Los nodos se organizan automáticamente para mejor visualización
- **Tipos de Conexiones Visuales**:
  - Líneas grises: Enlaces en texto (@UUID)
  - Líneas púrpuras: Relaciones de Monk's Enhanced Journal
  - Líneas naranjas punteadas: Enlaces creados manualmente
- **Nodos con Iconos**: Cada tipo de journal MEJ tiene su propio icono y color distintivo
- **Interacción Intuitiva**:
  - Click en un nodo para abrir el diario (detecta automáticamente el visor correcto)
  - Doble click para enfocar
  - Arrastrar para reorganizar
  - Zoom con rueda del ratón
- **Multilenguaje**: Soporte para Español e Inglés
- **Integración Completa**: Botón de acceso rápido en el directorio de diarios y en los controles de escena

## 🚀 Instalación

1. En Foundry VTT, ve a **Configuration and Setup**
2. Haz clic en **Add-on Modules**
3. Haz clic en **Install Module**
4. Pega la URL del manifiesto en el campo correspondiente
5. Haz clic en **Install**

O descarga manualmente y extrae en tu carpeta `Data/modules/journal-mapper`

## 📋 Uso

### Abrir el Mapeador

Hay tres formas de abrir Journal Mapper:

1. **Desde el Directorio de Diarios**: Clic derecho en cualquier diario → "Abrir Mapeador de Diarios"
2. **Desde los Controles de Escena**: Clic en el icono de diagrama en la barra de herramientas de notas
3. **Desde una Macro**: Ejecuta el siguiente código:
   ```javascript
   new JournalMapper().render(true);
   ```

### Controles

- **Escanear**: Analiza todos los diarios y detecta las conexiones
- **Actualizar**: Refresca la visualización del gráfico
- **Centrar**: Centra y ajusta el gráfico a la pantalla

### Interacción con el Gráfico

- **Click**: Abre el diario seleccionado
- **Doble Click**: Enfoca y hace zoom en el diario
- **Shift + Click (nodo)**: Selecciona nodo para crear enlace manual
- **Shift + Click (segundo nodo)**: Crea enlace entre los dos nodos
- **Shift + Click (línea naranja)**: Elimina enlace manual
- **Arrastrar**: Mueve los nodos para reorganizar el gráfico
- **Rueda del Ratón**: Zoom in/out
- **Navegación**: Usa los controles de navegación en la esquina inferior derecha

## 🔗 Detección de Enlaces

El módulo detecta los siguientes formatos de enlaces:

- **Enlaces en texto**: `@UUID[JournalEntry.abc123]` y `@JournalEntry[abc123]`
- **Relaciones de Monk's Enhanced Journal**: Detecta automáticamente las relaciones creadas con MEJ
- **Enlaces manuales**: Creados con Shift+Click entre dos nodos

## ⚙️ Configuración

En la configuración del módulo encontrarás:

- **Auto-actualizar**: Actualiza automáticamente el gráfico cuando se modifican los diarios

## 🎨 Personalización

Los colores y estilos pueden personalizarse editando el archivo `styles/journal-mapper.css`

## 🐛 Problemas Conocidos

- El módulo requiere conexión a internet para cargar vis.js desde CDN
- Los diarios sin conexiones aparecerán aislados en el gráfico

## 📝 Changelog

### v1.0.0
- Lanzamiento inicial
- Escaneo automático de diarios
- Visualización con vis.js
- Soporte multilenguaje (ES/EN)
- Detección de enlaces @UUID y @JournalEntry

## 🤝 Contribuir

¿Encontraste un bug? ¿Tienes una sugerencia? Abre un issue en GitHub o envía un pull request.

## 📜 Licencia

Este módulo es de código abierto y está disponible bajo la licencia MIT.

## 👤 Autor

NightmareHxC

## 🙏 Agradecimientos

- Foundry VTT por la excelente plataforma
- vis.js por la librería de visualización de redes
- La comunidad de Foundry VTT por su apoyo

## 💡 Ideas Futuras

- Filtrado de diarios por tipo o categoría
- Exportación del gráfico como imagen
- Diferentes estilos de visualización
- Análisis de centralidad y nodos importantes
- Agrupación automática por categorías
- Búsqueda y resaltado de nodos específicos
