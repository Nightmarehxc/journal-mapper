# Changelog

Todos los cambios notables de Journal Mapper se documentarán en este archivo.

## [1.2.0] - 2026-02-03

### Añadido
- **Apertura inteligente de journals MEJ**: Click en journals de Monk's Enhanced Journal abre el visor específico correcto
  - Detecta automáticamente el tipo de journal MEJ (Shop, Person, Place, etc.)
  - Invalida cache de sheets para asegurar el visor correcto
  - Usa `fixType()` y `openJournalEntry()` de MEJ para máxima compatibilidad
- **Iconos y colores por tipo MEJ**: Cada tipo de journal MEJ tiene su propio icono y color distintivo
  - 🏪 Tienda (Shop): Rojo
  - 👤 Persona (Person): Azul
  - 🏛️ Lugar (Place): Púrpura
  - 🚩 Organización: Naranja
  - 🗺️ Misión (Quest): Amarillo
  - ⚔️ Encuentro (Encounter): Rojo oscuro
  - 💰 Tesoro (Loot): Dorado
  - 📍 Punto de Interés (POI): Verde azulado
  - 📅 Evento (Event): Gris oscuro
  - 📖 Entrada (Journal Entry): Gris
- **Tooltips informativos**: Muestran el tipo de journal MEJ al pasar el mouse sobre los nodos
- **Logging de diagnóstico**: Mensajes de consola para depurar la apertura de journals

### Mejorado
- Los nodos muestran visualmente el tipo de journal MEJ con emojis y colores
- Click en un nodo detecta automáticamente si es MEJ y abre el visor apropiado
- Compatibilidad mejorada con el sistema de sheets de Monk's Enhanced Journal
- Detección automática de si MEJ está activo en el mundo

### Corregido
- Solucionado problema donde journals MEJ abrían con el visor estándar de Foundry
- Corregido cache de sheets que impedía usar el visor correcto de MEJ

## [1.1.0] - 2026-02-02

### Añadido
- **Compatibilidad con Monk's Enhanced Journal**: Detección automática de relaciones MEJ
- **Enlaces manuales**: Crea enlaces entre nodos con Shift+Click
- **Eliminación de enlaces**: Elimina enlaces manuales con Shift+Click en la línea naranja
- **Diferenciación visual de tipos de enlaces**:
  - Líneas grises: Enlaces en texto (@UUID)
  - Líneas púrpuras gruesas: Relaciones de Monk's Enhanced Journal
  - Líneas naranjas punteadas: Enlaces creados manualmente
- Tooltips descriptivos para relaciones MEJ (muestra el tipo de relación)
- Actualización de leyenda con tipos de enlaces

### Mejorado
- Sistema de escaneo detecta múltiples fuentes de relaciones
- Mejor organización del código con comentarios descriptivos

## [1.0.0] - 2026-02-02

### Añadido
- Escaneo automático de todos los diarios en el mundo
- Detección de enlaces entre diarios (@UUID y @JournalEntry)
- Visualización interactiva con gráfico de nodos usando vis.js
- Click en nodos para abrir diarios
- Doble click para enfocar en un nodo específico
- Física de red para organización automática de nodos
- Controles de navegación (escanear, actualizar, centrar)
- Integración con el directorio de diarios (menú contextual)
- Integración con controles de escena (botón de acceso rápido)
- Soporte multilenguaje (Español e Inglés)
- Estadísticas en tiempo real (número de diarios y conexiones)
- Leyenda de uso interactiva
- Configuración para auto-actualización
- Estilos CSS personalizados con tema oscuro
- Tooltips informativos al pasar sobre los nodos
- Zoom con rueda del ratón
- Arrastre de nodos para reorganización manual

### Características Técnicas
- Compatibilidad con Foundry VTT v13
- Carga de vis.js desde CDN
- Sistema de hooks de Foundry para integración
- Clase Application personalizada para la interfaz
- Template Handlebars para renderizado
- Archivos de localización JSON

### Documentación
- README completo con instrucciones de uso
- Ejemplos de código para macros
- Lista de ideas futuras
- Sección de contribución
