/**
 * Journal Mapper - Generador visual de relaciones entre Diarios
 * Para Foundry VTT v13
 */

window.JournalMapper = class JournalMapper extends Application {
  constructor(options = {}) {
    super(options);
    this.nodes = [];
    this.edges = [];
    this.network = null;
    this.selectedNodeForLink = null; // Nodo seleccionado para crear enlace
    this.manualEdges = new Set(); // IDs de enlaces creados manualmente
  }

  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      id: "journal-mapper",
      title: game.i18n.localize("JOURNALMAPPER.Title"),
      template: "modules/journal-mapper/templates/journal-mapper.html",
      width: 1000,
      height: 800,
      resizable: true,
      classes: ["journal-mapper"]
    });
  }

  /**
   * Escanea todos los diarios y detecta enlaces entre ellos
   */
  async scanJournals() {
    const journals = game.journal;
    const nodes = new Map();
    const edges = [];
    const linkRegex = /@UUID\[JournalEntry\.([^\]]+)\]/g;

    // Crear nodos para cada diario
    for (const journal of journals) {
      // Detectar tipo de MEJ si existe
      const mejInfo = this.detectMEJType(journal);
      
      const nodeData = {
        id: journal.id,
        label: mejInfo.label,  // Incluye el emoji si existe
        title: mejInfo.tooltip,
        shape: 'box',
        font: {
          size: 14,
          color: '#ffffff',
          face: 'Arial'
        },
        color: {
          background: mejInfo.color,
          border: mejInfo.borderColor,
          highlight: {
            background: mejInfo.highlightColor,
            border: mejInfo.borderColor
          }
        }
      };

      nodes.set(journal.id, nodeData);
    }

    // Buscar enlaces en cada página de cada diario
    for (const journal of journals) {
      const pages = journal.pages;
      
      for (const page of pages) {
        const content = page.text?.content || '';
        
        // Buscar enlaces @UUID a otros diarios
        let match;
        while ((match = linkRegex.exec(content)) !== null) {
          const targetId = match[1];
          
          // Verificar que el diario objetivo existe
          if (nodes.has(targetId) && targetId !== journal.id) {
            edges.push({
              from: journal.id,
              to: targetId,
              arrows: 'to',
              smooth: { type: 'continuous' }
            });
          }
        }

        // También buscar enlaces con el formato @JournalEntry[id]{label}
        const oldLinkRegex = /@JournalEntry\[([^\]]+)\]/g;
        while ((match = oldLinkRegex.exec(content)) !== null) {
          const targetId = match[1];
          
          if (nodes.has(targetId) && targetId !== journal.id) {
            // Evitar duplicados
            const exists = edges.some(e => 
              e.from === journal.id && e.to === targetId
            );
            if (!exists) {
              edges.push({
                from: journal.id,
                to: targetId,
                arrows: 'to',
                smooth: { type: 'continuous' }
              });
            }
          }
        }

        // Detectar relaciones de Monk's Enhanced Journal
        const mejRelationships = page.getFlag('monks-enhanced-journal', 'relationships');
        if (mejRelationships) {
          // Convertir array a objeto si es necesario
          const relationshipsObj = mejRelationships instanceof Array 
            ? Object.fromEntries(mejRelationships.map(r => [r.id, r]))
            : mejRelationships;

          for (const [relId, relationship] of Object.entries(relationshipsObj || {})) {
            let targetId = relId;
            
            // Si hay UUID, intentar extraer el ID
            if (relationship.uuid) {
              const uuidMatch = relationship.uuid.match(/JournalEntry\.([^.]+)/);
              if (uuidMatch) {
                targetId = uuidMatch[1];
              }
            }

            // Verificar que el diario objetivo existe y no es el mismo
            if (nodes.has(targetId) && targetId !== journal.id) {
              // Evitar duplicados
              const exists = edges.some(e => 
                e.from === journal.id && e.to === targetId
              );
              if (!exists) {
                edges.push({
                  from: journal.id,
                  to: targetId,
                  arrows: 'to',
                  smooth: { type: 'continuous' },
                  color: {
                    color: '#9b59b6',  // Color púrpura para relaciones MEJ
                    highlight: '#8e44ad'
                  },
                  width: 2,
                  title: `MEJ Relationship${relationship.relationship ? ': ' + relationship.relationship : ''}`
                });
              }
            }
          }
        }
      }
    }

    this.nodes = Array.from(nodes.values());
    this.edges = edges;

    ui.notifications.info(game.i18n.format("JOURNALMAPPER.ScanComplete", {
      nodes: this.nodes.length,
      edges: this.edges.length
    }));
  }

  async getData(options = {}) {
    return {
      nodes: this.nodes.length,
      edges: this.edges.length
    };
  }

  activateListeners(html) {
    super.activateListeners(html);

    // Botón de escanear
    html.find('#scan-journals').click(async () => {
      await this.scanJournals();
      this.renderGraph();
      // Actualizar los contadores en la interfaz
      this.updateCounters();
    });

    // Botón de refrescar
    html.find('#refresh-graph').click(() => {
      this.renderGraph();
    });

    // Botón de centrar
    html.find('#center-graph').click(() => {
      if (this.network) {
        this.network.fit();
      }
    });

    // Renderizar el gráfico automáticamente al abrir
    this.scanJournals().then(() => {
      this.renderGraph();
      this.updateCounters();
    });
  }

  /**
   * Actualiza los contadores de nodos y conexiones en la interfaz
   */
  updateCounters() {
    const element = this.element;
    if (element && element.length) {
      element.find('.mapper-info span:first-child strong').text(this.nodes.length);
      element.find('.mapper-info span:last-child strong').text(this.edges.length);
    }
  }

  /**
   * Renderiza el gráfico de red usando vis.js
   */
  renderGraph() {
    const container = document.getElementById('journal-network');
    
    if (!container) {
      console.error("Journal Mapper: No se encontró el contenedor del gráfico");
      return;
    }

    // Datos para vis.js
    const data = {
      nodes: new vis.DataSet(this.nodes),
      edges: new vis.DataSet(this.edges)
    };

    // Opciones de visualización
    const options = {
      nodes: {
        font: {
          size: 14,
          color: '#ffffff'
        },
        borderWidth: 2,
        shadow: true
      },
      edges: {
        width: 2,
        color: { color: '#848484', highlight: '#4a90e2' },
        smooth: {
          type: 'continuous',
          roundness: 0.5
        }
      },
      physics: {
        enabled: true,
        barnesHut: {
          gravitationalConstant: -2000,
          centralGravity: 0.3,
          springLength: 150,
          springConstant: 0.04,
          damping: 0.09
        },
        stabilization: {
          iterations: 200
        }
      },
      interaction: {
        hover: true,
        tooltipDelay: 200,
        navigationButtons: true,
        keyboard: true
      }
    };

    // Crear o actualizar la red
    if (this.network) {
      this.network.setData(data);
    } else {
      this.network = new vis.Network(container, data, options);

      // Evento de clic en nodos - Con Shift crea enlaces
      this.network.on('click', (params) => {
        if (params.nodes.length > 0) {
          const clickedNodeId = params.nodes[0];
          
          // Si se mantiene Shift, crear/seleccionar para enlace
          if (params.event.srcEvent.shiftKey) {
            this.handleShiftClick(clickedNodeId);
          } else {
            // Click normal - abrir diario
            this.openJournal(clickedNodeId);
          }
        } else if (params.edges.length > 0 && params.event.srcEvent.shiftKey) {
          // Shift + click en un enlace - eliminarlo si es manual
          this.handleEdgeShiftClick(params.edges[0]);
        }
      });

      // Evento de doble clic para centrar
      this.network.on('doubleClick', (params) => {
        if (params.nodes.length > 0) {
          this.network.focus(params.nodes[0], {
            scale: 1.5,
            animation: true
          });
        }
      });
    }
  }

  /**
   * Abre un journal detectando si es de Monk's Enhanced Journal
   */
  async openJournal(journalId) {
    const journal = game.journal.get(journalId);
    if (!journal) return;

    // Verificar si Monk's Enhanced Journal está activo
    const mejActive = game.modules.get('monks-enhanced-journal')?.active;
    
    if (mejActive && journal.pages && journal.pages.size > 0) {
      const firstPage = journal.pages.contents[0];
      const mejType = firstPage.getFlag('monks-enhanced-journal', 'type');
      
      if (mejType) {
        console.log(`Journal Mapper: Detectado journal MEJ tipo "${mejType}": ${journal.name}`);
        
        // CRÍTICO: Invalidar el cache del sheet antes de llamar fixType
        firstPage._sheet = null;
        journal._sheet = null;
        
        // MEJ requiere que se llame fixType en la page antes de renderizar
        if (window.MonksEnhancedJournal?.fixType) {
          console.log('Journal Mapper: Llamando fixType para configurar sheet MEJ');
          window.MonksEnhancedJournal.fixType(firstPage);
        }
        
        // Intentar abrir con el método de MEJ primero
        if (window.MonksEnhancedJournal?.openJournalEntry) {
          console.log('Journal Mapper: Intentando openJournalEntry()');
          const opened = await window.MonksEnhancedJournal.openJournalEntry(journal);
          if (opened) {
            console.log('Journal Mapper: Abierto exitosamente con MEJ');
            return;
          }
        }
        
        // Si openJournalEntry no funcionó, renderizar el sheet (ahora debería tener el tipo correcto)
        console.log('Journal Mapper: Renderizando sheet con tipo MEJ');
        firstPage.sheet.render(true);
        return;
      }
    }
    
    // Si no es MEJ o MEJ no está activo, abrir normalmente
    console.log(`Journal Mapper: Abriendo journal estándar: ${journal.name}`);
    journal.sheet.render(true);
  }

  /**
   * Maneja Shift + Click en un nodo para crear enlaces manuales
   */
  handleShiftClick(nodeId) {
    if (this.selectedNodeForLink === null) {
      // Primer nodo seleccionado
      this.selectedNodeForLink = nodeId;
      
      // Resaltar el nodo seleccionado
      this.network.selectNodes([nodeId]);
      
      ui.notifications.info(`Nodo "${this.getNodeLabel(nodeId)}" seleccionado. Shift + Click en otro nodo para conectar.`);
    } else if (this.selectedNodeForLink === nodeId) {
      // Click en el mismo nodo - cancelar
      this.selectedNodeForLink = null;
      this.network.unselectAll();
      ui.notifications.info("Selección cancelada.");
    } else {
      // Segundo nodo - crear enlace
      this.createManualEdge(this.selectedNodeForLink, nodeId);
      this.selectedNodeForLink = null;
      this.network.unselectAll();
    }
  }

  /**
   * Crea un enlace manual entre dos nodos
   */
  createManualEdge(fromId, toId) {
    const edgeId = `${fromId}-${toId}`;
    
    // Verificar si ya existe este enlace
    const exists = this.edges.some(e => 
      (e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId)
    );
    
    if (exists) {
      ui.notifications.warn("Ya existe una conexión entre estos nodos.");
      return;
    }
    
    // Crear el nuevo enlace
    const newEdge = {
      id: edgeId,
      from: fromId,
      to: toId,
      arrows: 'to',
      smooth: { type: 'continuous' },
      color: { color: '#e2a644', highlight: '#f0b854' }, // Color diferente para enlaces manuales
      width: 3,
      dashes: true // Línea punteada para distinguir
    };
    
    this.edges.push(newEdge);
    this.manualEdges.add(edgeId);
    
    // Actualizar el gráfico
    if (this.network) {
      const dataSet = {
        nodes: new vis.DataSet(this.nodes),
        edges: new vis.DataSet(this.edges)
      };
      this.network.setData(dataSet);
    }
    
    this.updateCounters();
    
    ui.notifications.info(`Conexión manual creada entre "${this.getNodeLabel(fromId)}" y "${this.getNodeLabel(toId)}".`);
  }

  /**
   * Maneja Shift + Click en un enlace para eliminarlo
   */
  handleEdgeShiftClick(edgeId) {
    // Solo permitir eliminar enlaces manuales
    if (!this.manualEdges.has(edgeId)) {
      ui.notifications.warn("Solo puedes eliminar conexiones creadas manualmente (líneas punteadas naranjas).");
      return;
    }
    
    // Eliminar el enlace
    this.edges = this.edges.filter(e => e.id !== edgeId);
    this.manualEdges.delete(edgeId);
    
    // Actualizar el gráfico
    if (this.network) {
      const dataSet = {
        nodes: new vis.DataSet(this.nodes),
        edges: new vis.DataSet(this.edges)
      };
      this.network.setData(dataSet);
    }
    
    this.updateCounters();
    
    ui.notifications.info("Conexión manual eliminada.");
  }

  /**
   * Obtiene el label de un nodo por su ID
   */
  getNodeLabel(nodeId) {
    const node = this.nodes.find(n => n.id === nodeId);
    return node ? node.label : nodeId;
  }

  /**
   * Detecta el tipo de Monk's Enhanced Journal y devuelve información de estilo
   */
  detectMEJType(journal) {
    const mejActive = game.modules.get('monks-enhanced-journal')?.active;
    
    if (!mejActive || !journal.pages || journal.pages.size === 0) {
      return {
        label: journal.name,
        tooltip: journal.name,
        color: '#4a90e2',
        borderColor: '#2e5f8e',
        highlightColor: '#6ba3e8'
      };
    }

    const firstPage = journal.pages.contents[0];
    const mejType = firstPage.getFlag('monks-enhanced-journal', 'type');

    if (!mejType) {
      return {
        label: journal.name,
        tooltip: journal.name,
        color: '#4a90e2',
        borderColor: '#2e5f8e',
        highlightColor: '#6ba3e8'
      };
    }

    // Mapeo de tipos de MEJ a colores e iconos
    const typeMap = {
      'shop': {
        color: '#e74c3c',
        borderColor: '#c0392b',
        highlightColor: '#ff6b6b',
        emoji: '🏪',
        label: 'Tienda'
      },
      'person': {
        color: '#3498db',
        borderColor: '#2980b9',
        highlightColor: '#5dade2',
        emoji: '👤',
        label: 'Persona'
      },
      'place': {
        color: '#9b59b6',
        borderColor: '#8e44ad',
        highlightColor: '#bb8fce',
        emoji: '🏛️',
        label: 'Lugar'
      },
      'organization': {
        color: '#e67e22',
        borderColor: '#d35400',
        highlightColor: '#f39c12',
        emoji: '🚩',
        label: 'Organización'
      },
      'quest': {
        color: '#f39c12',
        borderColor: '#e67e22',
        highlightColor: '#f1c40f',
        emoji: '🗺️',
        label: 'Misión'
      },
      'encounter': {
        color: '#c0392b',
        borderColor: '#a93226',
        highlightColor: '#e74c3c',
        emoji: '⚔️',
        label: 'Encuentro'
      },
      'loot': {
        color: '#f1c40f',
        borderColor: '#f39c12',
        highlightColor: '#f4d03f',
        emoji: '💰',
        label: 'Tesoro'
      },
      'poi': {
        color: '#1abc9c',
        borderColor: '#16a085',
        highlightColor: '#48c9b0',
        emoji: '📍',
        label: 'Punto de Interés'
      },
      'event': {
        color: '#34495e',
        borderColor: '#2c3e50',
        highlightColor: '#5d6d7e',
        emoji: '📅',
        label: 'Evento'
      },
      'journalentry': {
        color: '#95a5a6',
        borderColor: '#7f8c8d',
        highlightColor: '#bdc3c7',
        emoji: '📖',
        label: 'Entrada'
      }
    };

    const typeInfo = typeMap[mejType] || {
      color: '#95a5a6',
      borderColor: '#7f8c8d',
      highlightColor: '#bdc3c7',
      emoji: '📄',
      label: mejType
    };

    return {
      label: `${typeInfo.emoji} ${journal.name}`,
      tooltip: `${journal.name}\n(MEJ: ${typeInfo.label})`,
      color: typeInfo.color,
      borderColor: typeInfo.borderColor,
      highlightColor: typeInfo.highlightColor
    };
  }

  async close(options = {}) {
    if (this.network) {
      this.network.destroy();
      this.network = null;
    }
    return super.close(options);
  }
}

// Inicialización del módulo
Hooks.once('init', () => {
  console.log("Journal Mapper | Inicializando módulo");
  
  // Registrar configuración del módulo
  game.settings.register("journal-mapper", "autoRefresh", {
    name: "JOURNALMAPPER.SettingAutoRefresh",
    hint: "JOURNALMAPPER.SettingAutoRefreshHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false
  });
});

Hooks.once('ready', () => {
  console.log("Journal Mapper | Módulo listo");

  // Cargar vis-network
  const script = document.createElement('script');
  script.src = 'https://unpkg.com/vis-network@9.1.9/dist/vis-network.min.js';
  script.onload = () => {
    console.log("Journal Mapper | vis-network cargado");
  };
  document.head.appendChild(script);

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://unpkg.com/vis-network@9.1.9/dist/dist/vis-network.min.css';
  document.head.appendChild(link);
});

// Interceptar el renderizado del directorio de diarios
Hooks.on("renderJournalDirectory", (app, html, data) => {
  console.log("Journal Mapper | JournalDirectory renderizado");
  
  // Convertir a jQuery si es necesario
  const $html = html instanceof jQuery ? html : $(html);
  
  // Añadir un botón en el header del directorio
  const header = $html.find(".directory-header");
  if (header.length) {
    const button = $(`<button class="journal-mapper-button" title="Abrir Mapeador de Diarios">
      <i class="fas fa-project-diagram"></i> Mapeador
    </button>`);
    button.on("click", () => {
      new JournalMapper().render(true);
    });
    header.append(button);
    console.log("Journal Mapper | Botón añadido al directorio");
  }
});

// Añadir opción al menú contextual de diarios - Este es el hook correcto
Hooks.on("getJournalDirectoryEntryContext", (html, options) => {
  console.log("Journal Mapper | getJournalDirectoryEntryContext ejecutado");
  options.push({
    name: "Abrir Mapeador de Diarios",
    icon: '<i class="fas fa-project-diagram"></i>',
    callback: () => {
      console.log("Journal Mapper | Abriendo mapeador desde menú contextual");
      new JournalMapper().render(true);
    }
  });
});

// Añadir botón a la barra de controles de escena (v13)
Hooks.on("getSceneControlButtons", (controls) => {
  if (!Array.isArray(controls)) return;
  
  const notesControl = controls.find(c => c.name === "notes");
  if (notesControl) {
    notesControl.tools.push({
      name: "journal-mapper",
      title: "JOURNALMAPPER.OpenMapper",
      icon: "fas fa-project-diagram",
      button: true,
      onClick: () => {
        new JournalMapper().render(true);
      }
    });
  }
});
