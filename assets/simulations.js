/* ==========================================================================
   Simulations Interactives Access 2016 - Cours 4ème Éco & Gestion
   Auteur : Elabed Elmouldi
   Contenu :
   1. Simulation Relations & Intégrité référentielle
   2. Simulation Requêtes en Mode Création (Sélection, Paramètre, MAJ, Suppr, Ajout)
   3. Simulation Importation & Exportation (Excel & CSV)
   ========================================================================== */

(function () {
  'use strict';

  // --- DONNÉES DE BASE DE SIMULATION ---
  var DB = {
    CLIENT: [
      { IdClient: 1, Nom: "Ben Ali", Prénom: "Ahmed", Ville: "Sfax", Téléphone: "74100001" },
      { IdClient: 2, Nom: "Trabelsi", Prénom: "Amira", Ville: "Tunis", Téléphone: "71200002" },
      { IdClient: 3, Nom: "Gharbi", Prénom: "Karim", Ville: "Sfax", Téléphone: "74300003" },
      { IdClient: 4, Nom: "Mansour", Prénom: "Leila", Ville: "Sousse", Téléphone: "73400004" },
      { IdClient: 5, Nom: "Jaziri", Prénom: "Omar", Ville: "Tunis", Téléphone: "71500005" }
    ],
    PRODUIT: [
      { NumProduit: "P01", Désignation: "Clavier USB", PrixUnitaire: 25.0, Stock: 15 },
      { NumProduit: "P02", Désignation: "Souris sans fil", PrixUnitaire: 18.0, Stock: 30 },
      { NumProduit: "P03", Désignation: "Écran LED 24\"", PrixUnitaire: 320.0, Stock: 8 },
      { NumProduit: "P04", Désignation: "Disque SSD 500Go", PrixUnitaire: 110.0, Stock: 12 },
      { NumProduit: "P05", Désignation: "Casque audio", PrixUnitaire: 45.0, Stock: 25 }
    ],
    COMMANDE: [
      { NumCommande: 101, DateCmd: "2026-01-15", IdClient: 1, MontantTotal: 120.0 },
      { NumCommande: 102, DateCmd: "2026-01-18", IdClient: 2, MontantTotal: 45.0 },
      { NumCommande: 103, DateCmd: "2026-01-20", IdClient: 1, MontantTotal: 320.0 },
      { NumCommande: 104, DateCmd: "2026-01-22", IdClient: 3, MontantTotal: 35.0 },
      { NumCommande: 105, DateCmd: "2026-01-25", IdClient: 4, MontantTotal: 180.0 }
    ],
    DETAIL_COMMANDE: [
      { NumCommande: 101, NumProduit: "P01", Quantité: 2, PrixVente: 25.0 },
      { NumCommande: 102, NumProduit: "P02", Quantité: 1, PrixVente: 18.0 },
      { NumCommande: 103, NumProduit: "P03", Quantité: 1, PrixVente: 320.0 },
      { NumCommande: 104, NumProduit: "P02", Quantité: 2, PrixVente: 17.5 },
      { NumCommande: 105, NumProduit: "P04", Quantité: 1, PrixVente: 110.0 }
    ],
    ARCHIVE_CLIENTS: []
  };

  // Cloner la DB pour permettre réinitialisation
  var currentDB = JSON.parse(JSON.stringify(DB));

  function resetDB() {
    currentDB = JSON.parse(JSON.stringify(DB));
  }

  // Utilitaire modal Access 2016
  function showAccessModal(title, contentHtml, buttons, onClose) {
    var existing = document.getElementById('active-access-modal');
    if (existing) existing.remove();

    var overlay = document.createElement('div');
    overlay.id = 'active-access-modal';
    overlay.className = 'access-modal-overlay';

    var dialog = document.createElement('div');
    dialog.className = 'access-dialog';

    var header = document.createElement('div');
    header.className = 'dialog-header';
    header.innerHTML = '<span>' + title + '</span><button type="button" class="dialog-close">&times;</button>';

    var body = document.createElement('div');
    body.className = 'dialog-body';
    body.innerHTML = contentHtml;

    var footer = document.createElement('div');
    footer.className = 'dialog-footer';

    buttons.forEach(function (b) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dialog-btn ' + (b.primary ? 'primary' : '');
      btn.textContent = b.text;
      btn.onclick = function () {
        if (b.action) {
          var res = b.action(body);
          if (res !== false) {
            overlay.remove();
            if (onClose) onClose();
          }
        } else {
          overlay.remove();
          if (onClose) onClose();
        }
      };
      footer.appendChild(btn);
    });

    header.querySelector('.dialog-close').onclick = function () {
      overlay.remove();
      if (onClose) onClose();
    };

    dialog.appendChild(header);
    dialog.appendChild(body);
    dialog.appendChild(footer);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
  }


  /* ==========================================================================
     1. MODULE RELATIONS
     ========================================================================== */
  var relationsState = {
    selectedField: null,
    relations: [
      { fromTable: "CLIENT", fromField: "IdClient", toTable: "COMMANDE", toField: "IdClient", integrity: true, cascadeUpdate: true, cascadeDelete: false },
      { fromTable: "COMMANDE", fromField: "NumCommande", toTable: "DETAIL_COMMANDE", toField: "NumCommande", integrity: true, cascadeUpdate: true, cascadeDelete: false },
      { fromTable: "PRODUIT", fromField: "NumProduit", toTable: "DETAIL_COMMANDE", toField: "NumProduit", integrity: true, cascadeUpdate: true, cascadeDelete: false }
    ]
  };

  function initRelationsModule() {
    var canvas = document.getElementById('relations-canvas');
    if (!canvas) return;

    renderRelationsTables();
    renderRelationsLines();

    var resetBtn = document.getElementById('rel-reset-btn');
    if (resetBtn) {
      resetBtn.onclick = function () {
        relationsState.relations = [
          { fromTable: "CLIENT", fromField: "IdClient", toTable: "COMMANDE", toField: "IdClient", integrity: true, cascadeUpdate: true, cascadeDelete: false },
          { fromTable: "COMMANDE", fromField: "NumCommande", toTable: "DETAIL_COMMANDE", toField: "NumCommande", integrity: true, cascadeUpdate: true, cascadeDelete: false },
          { fromTable: "PRODUIT", fromField: "NumProduit", toTable: "DETAIL_COMMANDE", toField: "NumProduit", integrity: true, cascadeUpdate: true, cascadeDelete: false }
        ];
        relationsState.selectedField = null;
        renderRelationsTables();
        renderRelationsLines();
        updateRelationsLog("État initial des relations restauré (3 relations 1 à ∞).");
      };
    }

    var clearBtn = document.getElementById('rel-clear-btn');
    if (clearBtn) {
      clearBtn.onclick = function () {
        relationsState.relations = [];
        relationsState.selectedField = null;
        renderRelationsTables();
        renderRelationsLines();
        updateRelationsLog("Toutes les relations ont été effacées. Cliquez sur une clé primaire puis sur sa clé étrangère pour en créer une nouvelle.");
      };
    }

    var testOrphanBtn = document.getElementById('rel-test-orphan');
    if (testOrphanBtn) {
      testOrphanBtn.onclick = function () {
        var rel = relationsState.relations.find(function(r) { return r.toTable === "COMMANDE" && r.toField === "IdClient"; });
        if (rel && rel.integrity) {
          showAccessModal(
            "Microsoft Access",
            "<div style='display:flex;gap:12px;align-items:flex-start;'><span style='font-size:2rem;color:#b3261e;'>⛔</span>" +
            "<div><b>Impossible d'ajouter ou de modifier l'enregistrement.</b><br><br>" +
            "Une règle d'intégrité référentielle exige un enregistrement correspondant dans la table '<b>CLIENT</b>' pour la valeur <b>IdClient = 99</b>.</div></div>",
            [{ text: "OK", primary: true }]
          );
          updateRelationsLog("❌ Test insertion orphelin bloqué : l'intégrité référentielle empêche de créer une commande pour un client inexistant (IdClient 99) !");
        } else {
          showAccessModal(
            "Avertissement",
            "<div style='display:flex;gap:12px;align-items:flex-start;'><span style='font-size:2rem;color:#d99800;'>⚠️</span>" +
            "<div><b>Intégrité référentielle désactivée !</b><br><br>" +
            "La commande avec <b>IdClient = 99</b> a été acceptée, mais elle est <b>orpheline</b>. Le client 99 n'existe pas dans la table CLIENT. C'est une anomalie grave dans la base de données.</div></div>",
            [{ text: "OK", primary: true }]
          );
          updateRelationsLog("⚠️ Enregistrement orphelin inséré car l'intégrité référentielle n'est pas appliquée !");
        }
      };
    }

    var testDeleteCascadeBtn = document.getElementById('rel-test-delete');
    if (testDeleteCascadeBtn) {
      testDeleteCascadeBtn.onclick = function () {
        var rel = relationsState.relations.find(function(r) { return r.fromTable === "CLIENT" && r.toTable === "COMMANDE"; });
        if (!rel || !rel.integrity) {
          updateRelationsLog("ℹ️ Pas d'intégrité active entre CLIENT et COMMANDE.");
          return;
        }
        if (rel.cascadeDelete) {
          showAccessModal(
            "Microsoft Access — Effacer en cascade",
            "<div style='display:flex;gap:12px;align-items:flex-start;'><span style='font-size:2rem;color:#1e7a34;'>✔️</span>" +
            "<div><b>Effacement en cascade exécuté :</b><br><br>" +
            "La suppression du client <b>IdClient = 1</b> (Ben Ali) a automatiquement supprimé ses <b>2 commandes</b> (101 et 103) dans la table COMMANDE.</div></div>",
            [{ text: "OK", primary: true }]
          );
          updateRelationsLog("🗑️ Suppression en cascade effectuée : client 1 et ses commandes 101 et 103 supprimés.");
        } else {
          showAccessModal(
            "Microsoft Access",
            "<div style='display:flex;gap:12px;align-items:flex-start;'><span style='font-size:2rem;color:#b3261e;'>⛔</span>" +
            "<div><b>Impossible de supprimer ou de modifier cet enregistrement.</b><br><br>" +
            "La table '<b>COMMANDE</b>' contient des enregistrements connexes (Commandes 101 et 103 associées à ce client). Activez 'Effacer en cascade' si vous désirez supprimer le client et toutes ses commandes associées.</div></div>",
            [{ text: "OK", primary: true }]
          );
          updateRelationsLog("⛔ Suppression refusée : intégrité référentielle active sans effacement en cascade.");
        }
      };
    }
  }

  function updateRelationsLog(msg) {
    var logEl = document.getElementById('rel-log-text');
    if (logEl) {
      logEl.innerHTML = msg;
    }
  }

  function renderRelationsTables() {
    var container = document.getElementById('relations-tables-container');
    if (!container) return;

    var tables = [
      {
        name: "CLIENT",
        fields: [
          { name: "IdClient", pk: true, type: "Numérique" },
          { name: "Nom", pk: false, type: "Texte court" },
          { name: "Prénom", pk: false, type: "Texte court" },
          { name: "Ville", pk: false, type: "Texte court" },
          { name: "Téléphone", pk: false, type: "Texte court" }
        ]
      },
      {
        name: "COMMANDE",
        fields: [
          { name: "NumCommande", pk: true, type: "Numérique" },
          { name: "DateCmd", pk: false, type: "Date/Heure" },
          { name: "IdClient", pk: false, type: "Numérique (FK)" },
          { name: "MontantTotal", pk: false, type: "Monétaire" }
        ]
      },
      {
        name: "DETAIL_COMMANDE",
        fields: [
          { name: "NumCommande", pk: true, type: "Numérique (FK)" },
          { name: "NumProduit", pk: true, type: "Numérique (FK)" },
          { name: "Quantité", pk: false, type: "Numérique" },
          { name: "PrixVente", pk: false, type: "Monétaire" }
        ]
      },
      {
        name: "PRODUIT",
        fields: [
          { name: "NumProduit", pk: true, type: "Numérique" },
          { name: "Désignation", pk: false, type: "Texte court" },
          { name: "PrixUnitaire", pk: false, type: "Monétaire" },
          { name: "Stock", pk: false, type: "Numérique" }
        ]
      }
    ];

    var html = '';
    tables.forEach(function (tbl) {
      html += '<div class="access-table-box" id="tbl-box-' + tbl.name + '">';
      html += '<div class="access-table-header"><span>📋 ' + tbl.name + '</span><span>&times;</span></div>';
      html += '<ul class="access-fields-list">';
      tbl.fields.forEach(function (f) {
        var isSelSource = relationsState.selectedField && relationsState.selectedField.table === tbl.name && relationsState.selectedField.field === f.name;
        var cls = 'access-field-item' + (f.pk ? ' pk' : '') + (isSelSource ? ' selected-source' : '');
        html += '<li class="' + cls + '" data-table="' + tbl.name + '" data-field="' + f.name + '" data-pk="' + (f.pk ? '1' : '0') + '">';
        html += '<span class="access-key-ico">' + (f.pk ? '🔑' : '&nbsp;&nbsp;') + '</span>';
        html += '<span>' + f.name + '</span>';
        html += '</li>';
      });
      html += '</ul></div>';
    });

    container.innerHTML = html;

    // Gestion du clic pour créer relation
    container.querySelectorAll('.access-field-item').forEach(function (item) {
      item.onclick = function () {
        var tbl = this.getAttribute('data-table');
        var fld = this.getAttribute('data-field');
        var isPk = this.getAttribute('data-pk') === '1';

        if (!relationsState.selectedField) {
          // Premier clic : sélection du champ source (généralement clé primaire)
          relationsState.selectedField = { table: tbl, field: fld, isPk: isPk };
          renderRelationsTables();
          renderRelationsLines();
          updateRelationsLog("Étape 1 : <b>" + tbl + "." + fld + "</b> sélectionné. Cliquez maintenant sur le champ correspondant dans la table liée.");
        } else {
          // Deuxième clic : liaison
          var src = relationsState.selectedField;
          relationsState.selectedField = null;

          if (src.table === tbl) {
            updateRelationsLog("Action annulée : vous avez cliqué sur la même table.");
            renderRelationsTables();
            return;
          }

          // Ouvrir la boîte de dialogue Access "Modifier les relations"
          openModifyRelationsDialog(src.table, src.field, tbl, fld);
        }
      };
    });
  }

  function openModifyRelationsDialog(tbl1, fld1, tbl2, fld2) {
    // Normaliser : la table avec PK est généralement côté 'un'
    var fromT = tbl1, fromF = fld1, toT = tbl2, toF = fld2;
    if (fld2.indexOf('Id') !== -1 || fld2.indexOf('Num') !== -1) {
      if (tbl2 === "CLIENT" || tbl2 === "PRODUIT" || (tbl2 === "COMMANDE" && tbl1 === "DETAIL_COMMANDE")) {
        fromT = tbl2; fromF = fld2; toT = tbl1; toF = fld1;
      }
    }

    var dialogHtml =
      '<p style="margin-top:0;font-size:0.88rem;color:#555;">Définissez les options de la relation entre les deux tables :</p>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;background:#f9f9f9;padding:10px;border:1px solid #ddd;border-radius:4px;">' +
      '<div><b>Table / Requête :</b><div style="font-weight:700;color:#a4373a;margin:4px 0;">' + fromT + '</div><div>Champ : <code>' + fromF + '</code> (Clé primaire)</div></div>' +
      '<div><b>Table liée :</b><div style="font-weight:700;color:#a4373a;margin:4px 0;">' + toT + '</div><div>Champ : <code>' + toF + '</code> (Clé étrangère)</div></div>' +
      '</div>' +
      '<div style="border-top:1px solid #eee;padding-top:10px;display:flex;flex-direction:column;gap:8px;">' +
      '<label style="display:flex;align-items:center;gap:8px;font-weight:700;cursor:pointer;"><input type="checkbox" id="dlg-integrity" checked> Appliquer l\'intégrité référentielle</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-left:22px;cursor:pointer;"><input type="checkbox" id="dlg-cascade-upd" checked> Mettre à jour en cascade les champs correspondants</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-left:22px;cursor:pointer;"><input type="checkbox" id="dlg-cascade-del"> Effacer en cascade les enregistrements correspondants</label>' +
      '</div>' +
      '<div style="margin-top:12px;background:#eef4fc;padding:8px 12px;border-radius:4px;font-size:0.84rem;color:#0b2559;">' +
      '<b>Type de relation :</b> <span id="dlg-rel-type">Un-à-plusieurs (1 à ∞)</span>' +
      '</div>';

    showAccessModal(
      "Modifier les relations — Access 2016",
      dialogHtml,
      [
        {
          text: "Créer",
          primary: true,
          action: function (body) {
            var integrity = body.querySelector('#dlg-integrity').checked;
            var cascadeUpd = body.querySelector('#dlg-cascade-upd').checked;
            var cascadeDel = body.querySelector('#dlg-cascade-del').checked;

            // Enlever relation existante entre ces deux champs si elle existe
            relationsState.relations = relationsState.relations.filter(function (r) {
              return !( (r.fromTable === fromT && r.toTable === toT) || (r.fromTable === toT && r.toTable === fromT) );
            });

            relationsState.relations.push({
              fromTable: fromT,
              fromField: fromF,
              toTable: toT,
              toField: toF,
              integrity: integrity,
              cascadeUpdate: cascadeUpd,
              cascadeDelete: cascadeDel
            });

            renderRelationsTables();
            renderRelationsLines();
            updateRelationsLog("✅ Relation créée avec succès entre <b>" + fromT + "." + fromF + "</b> et <b>" + toT + "." + toF + "</b> (" + (integrity ? "Intégrité 1 à ∞ activée" : "Sans intégrité") + ").");
            return true;
          }
        },
        { text: "Annuler", primary: false }
      ]
    );
  }

  function renderRelationsLines() {
    var svg = document.getElementById('relations-svg');
    var canvas = document.getElementById('relations-canvas');
    if (!svg || !canvas) return;

    svg.innerHTML = '';
    var cRect = canvas.getBoundingClientRect();

    relationsState.relations.forEach(function (r) {
      var box1 = document.getElementById('tbl-box-' + r.fromTable);
      var box2 = document.getElementById('tbl-box-' + r.toTable);
      if (!box1 || !box2) return;

      var r1 = box1.getBoundingClientRect();
      var r2 = box2.getBoundingClientRect();

      var x1, y1, x2, y2;
      // Connecter bord droit ou gauche selon la position relative
      if (r1.left < r2.left) {
        x1 = (r1.right - cRect.left);
        y1 = (r1.top - cRect.top) + 40;
        x2 = (r2.left - cRect.left);
        y2 = (r2.top - cRect.top) + 40;
      } else {
        x1 = (r1.left - cRect.left);
        y1 = (r1.top - cRect.top) + 40;
        x2 = (r2.right - cRect.left);
        y2 = (r2.top - cRect.top) + 40;
      }

      var dx = Math.abs(x2 - x1) * 0.5;
      var pathD = 'M ' + x1 + ' ' + y1 + ' C ' + (x1 + (x2 > x1 ? dx : -dx)) + ' ' + y1 + ', ' + (x2 + (x2 > x1 ? -dx : dx)) + ' ' + y2 + ', ' + x2 + ' ' + y2;

      // Ligne principale
      var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', pathD);
      path.setAttribute('stroke', '#a4373a');
      path.setAttribute('stroke-width', '2.5');
      path.setAttribute('fill', 'none');
      svg.appendChild(path);

      if (r.integrity) {
        // Symbole '1' côté table source
        var t1 = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t1.setAttribute('x', x1 + (x2 > x1 ? 12 : -18));
        t1.setAttribute('y', y1 - 6);
        t1.setAttribute('fill', '#0b2559');
        t1.setAttribute('font-size', '14');
        t1.setAttribute('font-weight', 'bold');
        t1.textContent = '1';
        svg.appendChild(t1);

        // Symbole '∞' côté table cible
        var t2 = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t2.setAttribute('x', x2 + (x2 > x1 ? -22 : 12));
        t2.setAttribute('y', y2 - 6);
        t2.setAttribute('fill', '#0b2559');
        t2.setAttribute('font-size', '17');
        t2.setAttribute('font-weight', 'bold');
        t2.textContent = '∞';
        svg.appendChild(t2);
      }
    });
  }


  /* ==========================================================================
     2. MODULE REQUÊTES EN MODE CRÉATION
     ========================================================================== */
  var queryState = {
    type: "SELECT", // SELECT, PARAM, UPDATE, DELETE, INSERT
    view: "DESIGN", // DESIGN, DATASHEET, SQL
    targetInsertTable: "ARCHIVE_CLIENTS",
    columns: []
  };

  var QUERY_PRESETS = {
    SELECT: {
      type: "SELECT",
      name: "Sélection simple : Clients de Sfax",
      desc: "Affiche le Nom, Prénom, Ville et Téléphone des clients résidant à Sfax.",
      columns: [
        { field: "IdClient", table: "CLIENT", sort: "Aucun", show: true, criteria: "", or1: "" },
        { field: "Nom", table: "CLIENT", sort: "Croissant", show: true, criteria: "", or1: "" },
        { field: "Prénom", table: "CLIENT", sort: "Aucun", show: true, criteria: "", or1: "" },
        { field: "Ville", table: "CLIENT", sort: "Aucun", show: true, criteria: '"Sfax"', or1: "" },
        { field: "Téléphone", table: "CLIENT", sort: "Aucun", show: true, criteria: "", or1: "" }
      ]
    },
    PARAM: {
      type: "PARAM",
      name: "Requête paramétrée : Filtrer par ville",
      desc: "Demande à l'utilisateur de saisir le nom de la ville lors de l'exécution grâce au critère entre crochets [Entrez la ville :].",
      paramPrompt: "Entrez le nom de la ville :",
      paramDefault: "Sfax",
      columns: [
        { field: "IdClient", table: "CLIENT", sort: "Aucun", show: true, criteria: "", or1: "" },
        { field: "Nom", table: "CLIENT", sort: "Croissant", show: true, criteria: "", or1: "" },
        { field: "Prénom", table: "CLIENT", sort: "Aucun", show: true, criteria: "", or1: "" },
        { field: "Ville", table: "CLIENT", sort: "Aucun", show: true, criteria: "[Entrez la ville :]", or1: "" },
        { field: "Téléphone", table: "CLIENT", sort: "Aucun", show: true, criteria: "", or1: "" }
      ]
    },
    UPDATE: {
      type: "UPDATE",
      name: "Requête de mise à jour : Augmenter prix de 10%",
      desc: "Met à jour la table PRODUIT en augmentant de 10% le prix unitaire des articles dont le stock est inférieur à 20.",
      columns: [
        { field: "Désignation", table: "PRODUIT", updateTo: "", criteria: "", or1: "" },
        { field: "PrixUnitaire", table: "PRODUIT", updateTo: "[PrixUnitaire]*1.1", criteria: "", or1: "" },
        { field: "Stock", table: "PRODUIT", updateTo: "", criteria: "< 20", or1: "" }
      ]
    },
    DELETE: {
      type: "DELETE",
      name: "Requête de suppression : Commandes < 50 DT",
      desc: "Supprime définitivement de la table COMMANDE les enregistrements dont le montant total est inférieur à 50 DT.",
      columns: [
        { field: "*", table: "COMMANDE", deleteRole: "De", criteria: "", or1: "" },
        { field: "MontantTotal", table: "COMMANDE", deleteRole: "Où", criteria: "< 50", or1: "" }
      ]
    },
    INSERT: {
      type: "INSERT",
      name: "Requête d'ajout : Archiver les clients de Tunis",
      desc: "Sélectionne les clients de Tunis dans CLIENT et les ajoute (colle) dans la table ARCHIVE_CLIENTS.",
      targetTable: "ARCHIVE_CLIENTS",
      columns: [
        { field: "IdClient", table: "CLIENT", appendTo: "IdClient", criteria: "", or1: "" },
        { field: "Nom", table: "CLIENT", appendTo: "Nom", criteria: "", or1: "" },
        { field: "Ville", table: "CLIENT", appendTo: "Ville", criteria: '"Tunis"', or1: "" }
      ]
    }
  };

  function initQueryModule() {
    loadQueryPreset("SELECT");

    // Boutons types de requête dans le ruban
    var qtypeBtns = document.querySelectorAll('.q-type-selector');
    qtypeBtns.forEach(function (btn) {
      btn.onclick = function () {
        var t = this.getAttribute('data-type');
        loadQueryPreset(t);
      };
    });

    // Boutons de changement de vue (Création, Données, SQL)
    var viewBtns = document.querySelectorAll('.q-view-selector');
    viewBtns.forEach(function (btn) {
      btn.onclick = function () {
        var v = this.getAttribute('data-view');
        switchQueryView(v);
      };
    });

    // Bouton Exécuter (!)
    var runBtn = document.getElementById('q-run-btn');
    if (runBtn) {
      runBtn.onclick = function () {
        executeQuery();
      };
    }

    // Réinitialiser la base de données
    var resetDbBtn = document.getElementById('q-reset-db-btn');
    if (resetDbBtn) {
      resetDbBtn.onclick = function () {
        resetDB();
        executeQuery();
        updateQueryExplanation("Base de données réinitialisée à son état initial.");
      };
    }
  }

  function loadQueryPreset(type) {
    var preset = QUERY_PRESETS[type];
    if (!preset) return;

    queryState.type = type;
    queryState.columns = JSON.parse(JSON.stringify(preset.columns));
    if (preset.targetTable) {
      queryState.targetInsertTable = preset.targetTable;
    }

    // Mise à jour de l'état actif dans le ruban
    document.querySelectorAll('.q-type-selector').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-type') === type);
    });

    updateQueryExplanation(preset.desc);
    renderQueryWorkspace();
    renderQuerySQL();
  }

  function switchQueryView(view) {
    queryState.view = view;
    document.querySelectorAll('.q-view-selector').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-view') === view);
    });

    var designArea = document.getElementById('q-design-area');
    var dataArea = document.getElementById('q-datasheet-area');
    var sqlArea = document.getElementById('q-sql-area');

    if (designArea) designArea.style.display = (view === 'DESIGN' ? 'block' : 'none');
    if (dataArea) dataArea.style.display = (view === 'DATASHEET' ? 'block' : 'none');
    if (sqlArea) sqlArea.style.display = (view === 'SQL' ? 'block' : 'none');

    if (view === 'DATASHEET') {
      renderDatasheet();
    } else if (view === 'SQL') {
      renderQuerySQL();
    }
  }

  function updateQueryExplanation(txt) {
    var el = document.getElementById('q-help-text');
    if (el) el.innerHTML = txt;
  }

  function renderQueryWorkspace() {
    renderQueryTablesVisual();
    renderQBEGrid();
    renderQuerySQL();
  }

  function renderQueryTablesVisual() {
    var cont = document.getElementById('q-tables-container');
    if (!cont) return;

    // Déterminer les tables utilisées
    var usedTables = {};
    queryState.columns.forEach(function (c) {
      if (c.table) usedTables[c.table] = true;
    });
    if (queryState.type === 'INSERT') {
      usedTables[queryState.targetInsertTable] = true;
    }

    var html = '';
    Object.keys(usedTables).forEach(function (tName) {
      var sampleRow = (currentDB[tName] && currentDB[tName][0]) ? currentDB[tName][0] : {};
      var fNames = Object.keys(sampleRow);
      if (fNames.length === 0 && tName === 'ARCHIVE_CLIENTS') {
        fNames = ["IdClient", "Nom", "Ville"];
      }

      html += '<div class="access-table-box">';
      html += '<div class="access-table-header"><span>📋 ' + tName + '</span></div>';
      html += '<ul class="access-fields-list">';
      html += '<li class="access-field-item pk" style="color:#555;">* (Tous les champs)</li>';
      fNames.forEach(function (fn) {
        html += '<li class="access-field-item' + (fn.indexOf('Id') !== -1 || fn.indexOf('Num') !== -1 ? ' pk' : '') + '">';
        html += '<span>' + (fn.indexOf('Id') !== -1 || fn.indexOf('Num') !== -1 ? '🔑' : '•') + '</span>';
        html += '<span>' + fn + '</span>';
        html += '</li>';
      });
      html += '</ul></div>';
    });

    cont.innerHTML = html;
  }

  function renderQBEGrid() {
    var cont = document.getElementById('qbe-grid-container');
    if (!cont) return;

    var isUpdate = (queryState.type === 'UPDATE');
    var isDelete = (queryState.type === 'DELETE');
    var isInsert = (queryState.type === 'INSERT');
    var isSelectOrParam = (queryState.type === 'SELECT' || queryState.type === 'PARAM');

    var html = '<table class="qbe-table">';

    // Ligne 1 : Champ
    html += '<tr><td class="qbe-header-col">Champ :</td>';
    queryState.columns.forEach(function (col, idx) {
      html += '<td class="qbe-col-cell"><input type="text" value="' + col.field + '" data-idx="' + idx + '" class="qbe-input-field"></td>';
    });
    html += '</tr>';

    // Ligne 2 : Table
    html += '<tr><td class="qbe-header-col">Table :</td>';
    queryState.columns.forEach(function (col, idx) {
      html += '<td class="qbe-col-cell"><input type="text" value="' + col.table + '" data-idx="' + idx + '" class="qbe-input-table"></td>';
    });
    html += '</tr>';

    // Ligne Spécifique Mise à jour
    if (isUpdate) {
      html += '<tr class="qbe-action-row"><td class="qbe-header-col">Mise à jour :</td>';
      queryState.columns.forEach(function (col, idx) {
        html += '<td class="qbe-col-cell"><input type="text" value="' + (col.updateTo || '') + '" data-idx="' + idx + '" class="qbe-input-update" placeholder="ex: [Prix]*1.1"></td>';
      });
      html += '</tr>';
    }

    // Ligne Spécifique Suppression
    if (isDelete) {
      html += '<tr class="qbe-action-row"><td class="qbe-header-col">Supprimer :</td>';
      queryState.columns.forEach(function (col, idx) {
        var val = col.deleteRole || (col.field === '*' ? 'De' : 'Où');
        html += '<td class="qbe-col-cell">';
        html += '<select data-idx="' + idx + '" class="qbe-select-delete">';
        html += '<option value="De"' + (val === 'De' ? ' selected' : '') + '>De</option>';
        html += '<option value="Où"' + (val === 'Où' ? ' selected' : '') + '>Où</option>';
        html += '</select></td>';
      });
      html += '</tr>';
    }

    // Ligne Spécifique Ajout
    if (isInsert) {
      html += '<tr class="qbe-action-row"><td class="qbe-header-col">Ajouter à :</td>';
      queryState.columns.forEach(function (col, idx) {
        html += '<td class="qbe-col-cell"><input type="text" value="' + (col.appendTo || '') + '" data-idx="' + idx + '" class="qbe-input-append" placeholder="Champ cible"></td>';
      });
      html += '</tr>';
    }

    // Ligne Tri (si sélection / paramètre)
    if (isSelectOrParam) {
      html += '<tr><td class="qbe-header-col">Tri :</td>';
      queryState.columns.forEach(function (col, idx) {
        var s = col.sort || 'Aucun';
        html += '<td class="qbe-col-cell"><select data-idx="' + idx + '" class="qbe-select-sort">';
        html += '<option value="Aucun"' + (s === 'Aucun' ? ' selected' : '') + '>(non trié)</option>';
        html += '<option value="Croissant"' + (s === 'Croissant' ? ' selected' : '') + '>Croissant</option>';
        html += '<option value="Décroissant"' + (s === 'Décroissant' ? ' selected' : '') + '>Décroissant</option>';
        html += '</select></td>';
      });
      html += '</tr>';

      // Ligne Afficher (cases à cocher)
      html += '<tr><td class="qbe-header-col">Afficher :</td>';
      queryState.columns.forEach(function (col, idx) {
        html += '<td class="qbe-col-cell" style="text-align:center;"><input type="checkbox" ' + (col.show ? 'checked' : '') + ' data-idx="' + idx + '" class="qbe-show-check"></td>';
      });
      html += '</tr>';
    }

    // Ligne Critères
    html += '<tr><td class="qbe-header-col">Critères :</td>';
    queryState.columns.forEach(function (col, idx) {
      html += '<td class="qbe-col-cell"><input type="text" value="' + (col.criteria || '') + '" data-idx="' + idx + '" class="qbe-input-crit" placeholder="Condition"></td>';
    });
    html += '</tr>';

    // Ligne ou
    html += '<tr><td class="qbe-header-col">ou :</td>';
    queryState.columns.forEach(function (col, idx) {
      html += '<td class="qbe-col-cell"><input type="text" value="' + (col.or1 || '') + '" data-idx="' + idx + '" class="qbe-input-or"></td>';
    });
    html += '</tr>';

    html += '</table>';
    cont.innerHTML = html;

    // Écouteurs d'édition dynamique
    cont.querySelectorAll('.qbe-input-field').forEach(function (el) {
      el.oninput = function () { queryState.columns[this.dataset.idx].field = this.value; renderQuerySQL(); };
    });
    cont.querySelectorAll('.qbe-input-crit').forEach(function (el) {
      el.oninput = function () { queryState.columns[this.dataset.idx].criteria = this.value; renderQuerySQL(); };
    });
    cont.querySelectorAll('.qbe-input-update').forEach(function (el) {
      el.oninput = function () { queryState.columns[this.dataset.idx].updateTo = this.value; renderQuerySQL(); };
    });
    cont.querySelectorAll('.qbe-input-append').forEach(function (el) {
      el.oninput = function () { queryState.columns[this.dataset.idx].appendTo = this.value; renderQuerySQL(); };
    });
    cont.querySelectorAll('.qbe-select-sort').forEach(function (el) {
      el.onchange = function () { queryState.columns[this.dataset.idx].sort = this.value; renderQuerySQL(); };
    });
    cont.querySelectorAll('.qbe-show-check').forEach(function (el) {
      el.onchange = function () { queryState.columns[this.dataset.idx].show = this.checked; renderQuerySQL(); };
    });
  }

  function renderQuerySQL() {
    var sqlContainer = document.getElementById('q-sql-code');
    if (!sqlContainer) return;

    var sql = "";
    var cols = queryState.columns;

    if (queryState.type === 'SELECT' || queryState.type === 'PARAM') {
      var shownFields = cols.filter(function(c) { return c.show !== false; }).map(function(c) { return c.table + "." + c.field; });
      if (shownFields.length === 0) shownFields = ["*"];

      var tables = Array.from(new Set(cols.map(function(c) { return c.table; }))).join(", ");
      sql += '<span class="sim-sql-keyword">SELECT</span> ' + shownFields.join(", ") + '<br>';
      sql += '<span class="sim-sql-keyword">FROM</span> ' + tables;

      var whereClauses = [];
      cols.forEach(function (c) {
        if (c.criteria && c.criteria.trim() !== "") {
          whereClauses.push("(" + c.table + "." + c.field + " = " + escapeSqlCrit(c.criteria) + ")");
        }
      });
      if (whereClauses.length > 0) {
        sql += '<br><span class="sim-sql-keyword">WHERE</span> ' + whereClauses.join(' <span class="sim-sql-keyword">AND</span> ');
      }

      var orderBy = [];
      cols.forEach(function (c) {
        if (c.sort === 'Croissant') orderBy.push(c.table + "." + c.field + " ASC");
        if (c.sort === 'Décroissant') orderBy.push(c.table + "." + c.field + " DESC");
      });
      if (orderBy.length > 0) {
        sql += '<br><span class="sim-sql-keyword">ORDER BY</span> ' + orderBy.join(", ");
      }
      sql += ';';
    }
    else if (queryState.type === 'UPDATE') {
      var tbl = (cols[0] && cols[0].table) ? cols[0].table : 'PRODUIT';
      var setClauses = [];
      var whereClauses = [];

      cols.forEach(function (c) {
        if (c.updateTo && c.updateTo.trim() !== '') {
          setClauses.push(c.table + "." + c.field + " = " + c.updateTo);
        }
        if (c.criteria && c.criteria.trim() !== '') {
          whereClauses.push(c.table + "." + c.field + " " + c.criteria);
        }
      });

      sql += '<span class="sim-sql-keyword">UPDATE</span> ' + tbl + '<br>';
      sql += '<span class="sim-sql-keyword">SET</span> ' + (setClauses.join(", ") || "[PrixUnitaire] = [PrixUnitaire]*1.1");
      if (whereClauses.length > 0) {
        sql += '<br><span class="sim-sql-keyword">WHERE</span> ' + whereClauses.join(' <span class="sim-sql-keyword">AND</span> ');
      }
      sql += ';';
    }
    else if (queryState.type === 'DELETE') {
      var tbl = (cols[0] && cols[0].table) ? cols[0].table : 'COMMANDE';
      var whereClauses = [];
      cols.forEach(function (c) {
        if (c.criteria && c.criteria.trim() !== '') {
          whereClauses.push(c.table + "." + c.field + " " + c.criteria);
        }
      });
      sql += '<span class="sim-sql-keyword">DELETE FROM</span> ' + tbl;
      if (whereClauses.length > 0) {
        sql += '<br><span class="sim-sql-keyword">WHERE</span> ' + whereClauses.join(' <span class="sim-sql-keyword">AND</span> ');
      }
      sql += ';';
    }
    else if (queryState.type === 'INSERT') {
      var srcTbl = (cols[0] && cols[0].table) ? cols[0].table : 'CLIENT';
      var dstFields = cols.map(function(c) { return c.appendTo || c.field; }).join(", ");
      var srcFields = cols.map(function(c) { return c.table + "." + c.field; }).join(", ");

      sql += '<span class="sim-sql-keyword">INSERT INTO</span> ' + queryState.targetInsertTable + ' (' + dstFields + ')<br>';
      sql += '<span class="sim-sql-keyword">SELECT</span> ' + srcFields + '<br>';
      sql += '<span class="sim-sql-keyword">FROM</span> ' + srcTbl;

      var whereClauses = [];
      cols.forEach(function (c) {
        if (c.criteria && c.criteria.trim() !== '') {
          whereClauses.push(c.table + "." + c.field + " = " + c.criteria);
        }
      });
      if (whereClauses.length > 0) {
        sql += '<br><span class="sim-sql-keyword">WHERE</span> ' + whereClauses.join(' <span class="sim-sql-keyword">AND</span> ');
      }
      sql += ';';
    }

    sqlContainer.innerHTML = sql;
  }

  function escapeSqlCrit(crit) {
    if (crit.startsWith('"') || crit.startsWith("'") || crit.startsWith('[')) return crit;
    return "'" + crit + "'";
  }

  function executeQuery() {
    if (queryState.type === 'PARAM') {
      // Afficher boîte Access "Entrer la valeur du paramètre"
      var pPrompt = "Entrez la ville :";
      var paramCol = queryState.columns.find(function(c) { return c.criteria && c.criteria.startsWith('[') && c.criteria.endsWith(']'); });
      if (paramCol) {
        pPrompt = paramCol.criteria.replace(/^\[/, '').replace(/\]$/, '');
      }

      var modalHtml =
        '<div style="margin-bottom:12px;font-size:0.9rem;">' + pPrompt + '</div>' +
        '<input type="text" id="dlg-param-input" value="Sfax" style="width:100%;box-sizing:border-box;font-size:1rem;padding:6px;">';

      showAccessModal(
        "Entrer la valeur du paramètre",
        modalHtml,
        [
          {
            text: "OK",
            primary: true,
            action: function (body) {
              var val = body.querySelector('#dlg-param-input').value;
              queryState.currentParamValue = val;
              switchQueryView("DATASHEET");
              updateQueryExplanation("Requête paramétrée exécutée pour le paramètre <b>\"" + val + "\"</b>.");
              return true;
            }
          },
          { text: "Annuler", primary: false }
        ]
      );
    }
    else if (queryState.type === 'UPDATE') {
      // Boîte d'alerte Access
      var modalHtml =
        '<div style="display:flex;gap:12px;align-items:flex-start;">' +
        '<span style="font-size:2rem;color:#d99800;">⚠️</span>' +
        '<div><b>Vous allez mettre à jour 3 ligne(s).</b><br><br>' +
        'Une fois que vous aurez cliqué sur Oui, vous ne pourrez plus utiliser la commande Annuler pour effacer les modifications.<br>' +
        'Êtes-vous sûr de vouloir mettre à jour ces enregistrements ?</div></div>';

      showAccessModal(
        "Microsoft Access — Requête de mise à jour",
        modalHtml,
        [
          {
            text: "Oui",
            primary: true,
            action: function () {
              // Appliquer la mise à jour sur PRODUIT (stock < 20 -> prix * 1.1)
              currentDB.PRODUIT.forEach(function (p) {
                if (p.Stock < 20) {
                  p.PrixUnitaire = Math.round(p.PrixUnitaire * 1.1 * 100) / 100;
                }
              });
              switchQueryView("DATASHEET");
              updateQueryExplanation("✅ 3 enregistrements de la table PRODUIT ont été mis à jour (+10% pour stock &lt; 20).");
              return true;
            }
          },
          { text: "Non", primary: false }
        ]
      );
    }
    else if (queryState.type === 'DELETE') {
      var modalHtml =
        '<div style="display:flex;gap:12px;align-items:flex-start;">' +
        '<span style="font-size:2rem;color:#b3261e;">⚠️</span>' +
        '<div><b>Vous allez supprimer 2 ligne(s) de la table spécifiée.</b><br><br>' +
        'Si vous cliquez sur Oui, vous ne pourrez plus annuler cette opération de suppression.<br>' +
        'Voulez-vous vraiment supprimer ces enregistrements ?</div></div>';

      showAccessModal(
        "Microsoft Access — Requête de suppression",
        modalHtml,
        [
          {
            text: "Oui",
            primary: true,
            action: function () {
              var avant = currentDB.COMMANDE.length;
              currentDB.COMMANDE = currentDB.COMMANDE.filter(function (c) {
                return c.MontantTotal >= 50;
              });
              var suppr = avant - currentDB.COMMANDE.length;
              switchQueryView("DATASHEET");
              updateQueryExplanation("🗑️ " + suppr + " commande(s) inférieure(s) à 50 DT supprimée(s).");
              return true;
            }
          },
          { text: "Non", primary: false }
        ]
      );
    }
    else if (queryState.type === 'INSERT') {
      var modalHtml =
        '<div style="display:flex;gap:12px;align-items:flex-start;">' +
        '<span style="font-size:2rem;color:#1e7a34;">📋</span>' +
        '<div><b>Vous allez coller 2 ligne(s) dans une nouvelle table.</b><br><br>' +
        'Les clients de Tunis vont être ajoutés à la table \'<b>ARCHIVE_CLIENTS</b>\'. Continuer ?</div></div>';

      showAccessModal(
        "Microsoft Access — Requête Ajout",
        modalHtml,
        [
          {
            text: "Oui",
            primary: true,
            action: function () {
              var toAdd = currentDB.CLIENT.filter(function(c) { return c.Ville.toLowerCase() === "tunis"; });
              toAdd.forEach(function (c) {
                currentDB.ARCHIVE_CLIENTS.push({ IdClient: c.IdClient, Nom: c.Nom, Ville: c.Ville });
              });
              switchQueryView("DATASHEET");
              updateQueryExplanation("📥 " + toAdd.length + " clients de Tunis ajoutés dans la table ARCHIVE_CLIENTS.");
              return true;
            }
          },
          { text: "Non", primary: false }
        ]
      );
    }
    else {
      // Requête Sélection Simple
      switchQueryView("DATASHEET");
      updateQueryExplanation("Requête de sélection exécutée. Résultats affichés en Mode Feuille de données.");
    }
  }

  function renderDatasheet() {
    var cont = document.getElementById('datasheet-table-container');
    var statusEl = document.getElementById('datasheet-status-text');
    if (!cont) return;

    var rows = [];
    var headers = [];

    if (queryState.type === 'SELECT') {
      var critVal = null;
      var critCol = queryState.columns.find(function(c) { return c.criteria && c.criteria.trim() !== ''; });
      if (critCol) {
        critVal = critCol.criteria.replace(/['"]/g, '').toLowerCase();
      }

      rows = currentDB.CLIENT.filter(function (c) {
        if (!critVal) return true;
        return c.Ville.toLowerCase() === critVal;
      });

      headers = ["IdClient", "Nom", "Prénom", "Ville", "Téléphone"];
    }
    else if (queryState.type === 'PARAM') {
      var val = (queryState.currentParamValue || "Sfax").toLowerCase();
      rows = currentDB.CLIENT.filter(function (c) {
        return c.Ville.toLowerCase() === val;
      });
      headers = ["Nom", "Prénom", "Ville", "Téléphone"];
    }
    else if (queryState.type === 'UPDATE') {
      rows = currentDB.PRODUIT;
      headers = ["NumProduit", "Désignation", "PrixUnitaire", "Stock"];
    }
    else if (queryState.type === 'DELETE') {
      rows = currentDB.COMMANDE;
      headers = ["NumCommande", "DateCmd", "IdClient", "MontantTotal"];
    }
    else if (queryState.type === 'INSERT') {
      rows = currentDB.ARCHIVE_CLIENTS;
      headers = ["IdClient", "Nom", "Ville"];
    }

    if (rows.length === 0) {
      cont.innerHTML = '<div style="padding:28px;text-align:center;color:#888;">Aucun enregistrement ne correspond aux critères.</div>';
      if (statusEl) statusEl.textContent = 'Enregistrement : 0 sur 0';
      return;
    }

    var html = '<table class="datasheet-table"><thead><tr>';
    html += '<th style="width:24px;">▶</th>';
    headers.forEach(function (h) {
      html += '<th>' + h + '</th>';
    });
    html += '</tr></thead><tbody>';

    rows.forEach(function (r, idx) {
      html += '<tr>';
      html += '<td style="color:#a4373a;font-size:0.75rem;text-align:center;">' + (idx === 0 ? '▶' : '') + '</td>';
      headers.forEach(function (h) {
        var v = r[h] !== undefined ? r[h] : '';
        if (h === 'PrixUnitaire' || h === 'MontantTotal' || h === 'PrixVente') {
          v = (typeof v === 'number') ? v.toFixed(3) + ' DT' : v;
        }
        html += '<td>' + v + '</td>';
      });
      html += '</tr>';
    });
    html += '</tbody></table>';

    cont.innerHTML = html;
    if (statusEl) {
      statusEl.textContent = 'Enregistrement : 1 sur ' + rows.length;
    }
  }


  /* ==========================================================================
     3. MODULE IMPORTATION ET EXPORTATION (EXCEL ET CSV)
     ========================================================================== */
  var ioState = {
    subTab: "IMPORT_EXCEL", // IMPORT_EXCEL, IMPORT_CSV, EXPORT
    excelStep: 1,
    csvStep: 1,
    excelHeaderRow: true,
    excelSheet: "CLIENTS",
    csvSeparator: ";",
    csvHeaderRow: true,
    exportTarget: "CLIENT",
    exportFormat: "XLSX"
  };

  function initImportExportModule() {
    // Boutons de sous-onglets
    document.querySelectorAll('.io-subtab-btn').forEach(function (btn) {
      btn.onclick = function () {
        var st = this.getAttribute('data-subtab');
        ioState.subTab = st;
        document.querySelectorAll('.io-subtab-btn').forEach(function(b) { b.classList.toggle('active', b === btn); });

        document.getElementById('wizard-import-excel').style.display = (st === 'IMPORT_EXCEL' ? 'flex' : 'none');
        document.getElementById('wizard-import-csv').style.display = (st === 'IMPORT_CSV' ? 'flex' : 'none');
        document.getElementById('wizard-export').style.display = (st === 'EXPORT' ? 'flex' : 'none');
      };
    });

    initExcelWizard();
    initCsvWizard();
    initExportWizard();
  }

  // --- Wizard Import Excel ---
  function initExcelWizard() {
    var nextBtn = document.getElementById('excel-next-btn');
    var prevBtn = document.getElementById('excel-prev-btn');
    var finishBtn = document.getElementById('excel-finish-btn');
    var headerCb = document.getElementById('excel-header-cb');

    if (headerCb) {
      headerCb.onchange = function () {
        ioState.excelHeaderRow = this.checked;
        renderExcelPreview();
      };
    }

    if (nextBtn) {
      nextBtn.onclick = function () {
        if (ioState.excelStep < 3) {
          ioState.excelStep++;
          updateExcelWizardStep();
        }
      };
    }
    if (prevBtn) {
      prevBtn.onclick = function () {
        if (ioState.excelStep > 1) {
          ioState.excelStep--;
          updateExcelWizardStep();
        }
      };
    }
    if (finishBtn) {
      finishBtn.onclick = function () {
        showAccessModal(
          "Microsoft Access — Importation réussie",
          "<div style='display:flex;gap:12px;align-items:flex-start;'><span style='font-size:2rem;color:#1e7a34;'>✔️</span>" +
          "<div><b>L'assistant a terminé l'importation du fichier.</b><br><br>" +
          "La table '<b>CLIENTS_IMPORTES</b>' a été créée avec 5 enregistrements importés depuis le classeur Excel.<br><br>" +
          "<label style='display:flex;align-items:center;gap:6px;'><input type='checkbox' checked> Enregistrer les étapes d'importation</label></div></div>",
          [{ text: "Fermer", primary: true }]
        );
      };
    }

    renderExcelPreview();
  }

  function updateExcelWizardStep() {
    for (var s = 1; s <= 3; s++) {
      var stepPanel = document.getElementById('excel-step-' + s);
      if (stepPanel) stepPanel.style.display = (s === ioState.excelStep ? 'block' : 'none');

      var ind = document.getElementById('excel-ind-' + s);
      if (ind) {
        ind.classList.toggle('active', s === ioState.excelStep);
        ind.classList.toggle('done', s < ioState.excelStep);
      }
    }

    var prevBtn = document.getElementById('excel-prev-btn');
    var nextBtn = document.getElementById('excel-next-btn');
    var finishBtn = document.getElementById('excel-finish-btn');

    if (prevBtn) prevBtn.disabled = (ioState.excelStep === 1);
    if (nextBtn) nextBtn.style.display = (ioState.excelStep === 3 ? 'none' : 'inline-block');
    if (finishBtn) finishBtn.style.display = (ioState.excelStep === 3 ? 'inline-block' : 'none');
  }

  function renderExcelPreview() {
    var cont = document.getElementById('excel-preview-table');
    if (!cont) return;

    var rows = [
      ["IdClient", "Nom", "Prénom", "Ville", "Téléphone"],
      ["1", "Ben Ali", "Ahmed", "Sfax", "74100001"],
      ["2", "Trabelsi", "Amira", "Tunis", "71200002"],
      ["3", "Gharbi", "Karim", "Sfax", "74300003"],
      ["4", "Mansour", "Leila", "Sousse", "73400004"]
    ];

    var html = '<table class="datasheet-table">';
    if (ioState.excelHeaderRow) {
      html += '<thead><tr>';
      rows[0].forEach(function(c) { html += '<th>' + c + '</th>'; });
      html += '</tr></thead><tbody>';
      for (var i = 1; i < rows.length; i++) {
        html += '<tr>';
        rows[i].forEach(function(c) { html += '<td>' + c + '</td>'; });
        html += '</tr>';
      }
    } else {
      html += '<thead><tr><th>Champ1</th><th>Champ2</th><th>Champ3</th><th>Champ4</th><th>Champ5</th></tr></thead><tbody>';
      rows.forEach(function(r) {
        html += '<tr>';
        r.forEach(function(c) { html += '<td>' + c + '</td>'; });
        html += '</tr>';
      });
    }
    html += '</tbody></table>';
    cont.innerHTML = html;
  }

  // --- Wizard Import CSV ---
  function initCsvWizard() {
    var finishBtn = document.getElementById('csv-finish-btn');
    var sepRadios = document.querySelectorAll('input[name="csv-sep"]');
    var cbHeader = document.getElementById('csv-header-cb');

    sepRadios.forEach(function (r) {
      r.onchange = function () {
        ioState.csvSeparator = this.value;
        renderCsvPreview();
      };
    });

    if (cbHeader) {
      cbHeader.onchange = function () {
        ioState.csvHeaderRow = this.checked;
        renderCsvPreview();
      };
    }

    if (finishBtn) {
      finishBtn.onclick = function () {
        showAccessModal(
          "Microsoft Access — Importation texte",
          "<div style='display:flex;gap:12px;align-items:flex-start;'><span style='font-size:2rem;color:#1e7a34;'>✔️</span>" +
          "<div><b>L'assistant a terminé l'importation du fichier texte.</b><br><br>" +
          "Séparateur utilisé : <b>" + (ioState.csvSeparator === ';' ? 'Point-virgule (;)' : 'Virgule (,)') + "</b>.<br>" +
          "Table créée : '<b>CLIENTS_CSV</b>' avec encodage <b>UTF-8</b> (accents préservés).</div></div>",
          [{ text: "OK", primary: true }]
        );
      };
    }

    renderCsvPreview();
  }

  function renderCsvPreview() {
    var cont = document.getElementById('csv-preview-table');
    if (!cont) return;

    var isSemicolon = (ioState.csvSeparator === ';');
    var html = '<table class="datasheet-table">';

    if (isSemicolon) {
      html += '<thead><tr><th>IdClient</th><th>Nom</th><th>Prénom</th><th>Ville</th></tr></thead>';
      html += '<tbody>';
      html += '<tr><td>1</td><td>Ben Ali</td><td>Ahmed</td><td>Sfax</td></tr>';
      html += '<tr><td>2</td><td>Trabelsi</td><td>Amira</td><td>Tunis</td></tr>';
      html += '<tr><td>3</td><td>Gharbi</td><td>Karim</td><td>Sfax</td></tr>';
      html += '</tbody>';
    } else {
      // Mauvais séparateur simulé : toute la ligne dans la 1ère colonne !
      html += '<thead><tr><th style="background:#fff3cd;color:#856404;">⚠️ Champ1 (Toutes données mélangées)</th></tr></thead>';
      html += '<tbody>';
      html += '<tr><td>1;Ben Ali;Ahmed;Sfax</td></tr>';
      html += '<tr><td>2;Trabelsi;Amira;Tunis</td></tr>';
      html += '<tr><td>3;Gharbi;Karim;Sfax</td></tr>';
      html += '</tbody>';
    }
    html += '</table>';
    cont.innerHTML = html;
  }

  // --- Wizard Export ---
  function initExportWizard() {
    var exportBtn = document.getElementById('export-run-btn');
    if (!exportBtn) return;

    exportBtn.onclick = function () {
      var objSel = document.getElementById('export-object-select').value;
      var fmtSel = document.querySelector('input[name="export-fmt"]:checked').value;

      var dataToExport = currentDB[objSel] || currentDB.CLIENT;
      var filename = objSel + (fmtSel === 'XLSX' ? '.xlsx' : '.csv');

      if (fmtSel === 'CSV') {
        // Générer le CSV
        var headers = Object.keys(dataToExport[0]);
        var csvContent = headers.join(";") + "\n";
        dataToExport.forEach(function (row) {
          csvContent += headers.map(function(h) { return row[h]; }).join(";") + "\n";
        });

        // Téléchargement réel
        var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
      }

      showAccessModal(
        "Microsoft Access — Exportation réussie",
        "<div style='display:flex;gap:12px;align-items:flex-start;'><span style='font-size:2rem;color:#1e7a34;'>✔️</span>" +
        "<div><b>Exportation terminée :</b><br><br>" +
        "L'objet <b>" + objSel + "</b> a été exporté sous le nom <b>" + filename + "</b>.<br>" +
        (fmtSel === 'CSV' ? "Le fichier CSV a été téléchargé dans votre dossier Téléchargements." : "Format Excel .xlsx généré avec mise en forme.") + "</div></div>",
        [{ text: "OK", primary: true }]
      );
    };
  }


  /* ==========================================================================
     GESTION GLOBALE DES ONGLETS DE SIMULATION
     ========================================================================== */
  function initSimTabs() {
    var btns = document.querySelectorAll('.sim-tab-btn');
    btns.forEach(function (btn) {
      btn.onclick = function () {
        var targetId = this.getAttribute('data-target');
        btns.forEach(function (b) { b.classList.remove('active'); });
        this.classList.add('active');

        document.querySelectorAll('.sim-section').forEach(function (sec) {
          sec.style.display = (sec.id === targetId ? 'block' : 'none');
        });

        if (targetId === 'sec-relations') {
          setTimeout(renderRelationsLines, 50);
        }
      };
    });

    // Activer l'onglet demandé dans l'URL si hash ou query param
    var urlParams = new URLSearchParams(window.location.search);
    var tabParam = urlParams.get('tab') || window.location.hash.replace('#', '');
    if (tabParam) {
      var matchingBtn = document.querySelector('.sim-tab-btn[data-slug="' + tabParam + '"]');
      if (matchingBtn) {
        matchingBtn.click();
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initSimTabs();
    initRelationsModule();
    initQueryModule();
    initImportExportModule();
    window.addEventListener('resize', renderRelationsLines);
  });
})();
