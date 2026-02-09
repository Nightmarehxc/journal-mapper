/**
 * Journal Mapper - Generador visual de relaciones entre Diarios
 * Actualizado para soporte de vista filtrada (Single Journal View)
 */

window.JournalMapper = class JournalMapper extends Application {
  constructor(options = {}, targetId = null) {
    super(options);
    this.nodes = [];
    this.edges = [];
    this.network = null;
    this.selectedNodeForLink = null;
    this.manualEdges = new Set();
    this.targetId = targetId; // ID del diario si se abre para uno específico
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

  async scanJournals() {
    const journals = game.journal;
    const nodesMap = new Map();
    const allEdges = [];
    const linkRegex = /@UUID\[JournalEntry\.([^\]]+)\]/g;
    const oldLinkRegex = /@JournalEntry\[([^\]]+)\]/g;

    // 1. Generar todos los nodos posibles
    for (const journal of journals) {
      const mejInfo = this.detectMEJType(journal);
      nodesMap.set(journal.id, {
        id: journal.id,
        label: mejInfo.label,
        title: mejInfo.tooltip,
        shape: 'box',
        font: { size: 14, color: '#ffffff' },
        color: {
          background: mejInfo.color,
          border: mejInfo.borderColor,
          highlight: { background: mejInfo.highlightColor, border: mejInfo.borderColor }
        }
      });
    }

    // 2. Escanear todas las conexiones del mundo
    for (const journal of journals) {
      for (const page of journal.pages) {
        const content = page.text?.content || '';
        
        // Enlaces de texto (@UUID y @JournalEntry)
        const matches = [...content.matchAll(linkRegex), ...content.matchAll(oldLinkRegex)];
        for (const match of matches) {
          const targetId = match[1];
          if (nodesMap.has(targetId) && targetId !== journal.id) {
            allEdges.push({ from: journal.id, to: targetId, type: 'text' });
          }
        }

        // Relaciones de Monk's Enhanced Journal
        const mejRel = page.getFlag('monks-enhanced-journal', 'relationships');
        if (mejRel) {
          const rels = mejRel instanceof Array ? mejRel : Object.values(mejRel);
          for (const r of rels) {
            const uuidMatch = r.uuid?.match(/JournalEntry\.([^.]+)/);
            const tId = uuidMatch ? uuidMatch[1] : r.id;
            if (nodesMap.has(tId) && tId !== journal.id) {
              allEdges.push({ 
                from: journal.id, 
                to: tId, 
                type: 'mej', 
                relName: r.relationship 
              });
            }
          }
        }
      }
    }

    // 3. Filtrar si se abrió para un diario específico
    let finalEdges = allEdges;
    if (this.targetId) {
      finalEdges = allEdges.filter(e => e.from === this.targetId || e.to === this.targetId);
      const connectedIds = new Set([this.targetId, ...finalEdges.map(e => e.from), ...finalEdges.map(e => e.to)]);
      this.nodes = Array.from(nodesMap.values()).filter(n => connectedIds.has(n.id));
    } else {
      this.nodes = Array.from(nodesMap.values());
    }

    // 4. Formatear aristas para vis.js
    this.edges = finalEdges.map(e => ({
      from: e.from,
      to: e.to,
      arrows: 'to',
      smooth: { type: 'continuous' },
      color: e.type === 'mej' ? { color: '#9b59b6' } : { color: '#848484' },
      width: e.type === 'mej' ? 3 : 2,
      title: e.type === 'mej' ? `Relación MEJ: ${e.relName || ''}` : 'Enlace de texto'
    }));

    ui.notifications.info(game.i18n.format("JOURNALMAPPER.ScanComplete", {
      nodes: this.nodes.length,
      edges: this.edges.length
    }));
  }

  // ... (Mantener métodos: getData, activateListeners, updateCounters, renderGraph, openJournal sin cambios)
  
  detectMEJType(journal) {
    const mejActive = game.modules.get('monks-enhanced-journal')?.active;
    if (!mejActive || !journal.pages?.size) {
      return { label: journal.name, tooltip: journal.name, color: '#4a90e2', borderColor: '#2e5f8e', highlightColor: '#6ba3e8' };
    }

    const firstPage = journal.pages.contents[0];
    const mejType = firstPage.getFlag('monks-enhanced-journal', 'type');
    
    const typeMap = {
      'shop': { color: '#e74c3c', borderColor: '#c0392b', highlightColor: '#ff6b6b', emoji: '🏪', label: 'Tienda' },
      'person': { color: '#3498db', borderColor: '#2980b9', highlightColor: '#5dade2', emoji: '👤', label: 'Persona' },
      'place': { color: '#9b59b6', borderColor: '#8e44ad', highlightColor: '#bb8fce', emoji: '🏛️', label: 'Lugar' },
      'organization': { color: '#e67e22', borderColor: '#d35400', highlightColor: '#f39c12', emoji: '🚩', label: 'Organización' },
      'quest': { color: '#f39c12', borderColor: '#e67e22', highlightColor: '#f1c40f', emoji: '🗺️', label: 'Misión' },
      'encounter': { color: '#c0392b', borderColor: '#a93226', highlightColor: '#e74c3c', emoji: '⚔️', label: 'Encuentro' },
      'loot': { color: '#f1c40f', borderColor: '#f39c12', highlightColor: '#f4d03f', emoji: '💰', label: 'Tesoro' },
      'poi': { color: '#1abc9c', borderColor: '#16a085', highlightColor: '#48c9b0', emoji: '📍', label: 'Punto de Interés' },
      'event': { color: '#34495e', borderColor: '#2c3e50', highlightColor: '#5d6d7e', emoji: '📅', label: 'Evento' },
      'journalentry': { color: '#95a5a6', borderColor: '#7f8c8d', highlightColor: '#bdc3c7', emoji: '📖', label: 'Entrada' }
    };

    const typeInfo = typeMap[mejType] || { color: '#95a5a6', borderColor: '#7f8c8d', highlightColor: '#bdc3c7', emoji: '📄', label: mejType };
    return { label: `${typeInfo.emoji} ${journal.name}`, tooltip: `${journal.name}\n(MEJ: ${typeInfo.label})`, color: typeInfo.color, borderColor: typeInfo.borderColor, highlightColor: typeInfo.highlightColor };
  }
};

// --- Hooks de inicialización ---
Hooks.once('init', () => {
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
  const script = document.createElement('script');
  script.src = 'https://unpkg.com/vis-network@9.1.9/dist/vis-network.min.js';
  document.head.appendChild(script);
});

// NUEVO: Opción en el menú contextual del Diario
Hooks.on("getJournalDirectoryEntryContext", (html, options) => {
  options.push({
    name: "JOURNALMAPPER.OpenMapper",
    icon: '<i class="fas fa-project-diagram"></i>',
    callback: li => {
      const journalId = li.data("documentId");
      new JournalMapper({}, journalId).render(true);
    }
  });
});

Hooks.on("getSceneControlButtons", (controls) => {
  const notesControl = controls.find(c => c.name === "notes");
  if (notesControl) {
    notesControl.tools.push({
      name: "journal-mapper",
      title: "JOURNALMAPPER.OpenMapper",
      icon: "fas fa-project-diagram",
      button: true,
      onClick: () => new JournalMapper().render(true)
    });
  }
});