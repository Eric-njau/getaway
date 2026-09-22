import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'English' | 'Kiswahili' | 'Español' | 'Français' | 'Deutsch';

export interface LanguageInfo {
  name: Language;
  code: string;
  flag: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageInfo[] = [
  { name: 'English', code: 'en', flag: '🇺🇸', nativeName: 'English' },
  { name: 'Kiswahili', code: 'sw', flag: '🇰🇪', nativeName: 'Kiswahili' },
  { name: 'Español', code: 'es', flag: '🇪🇸', nativeName: 'Español' },
  { name: 'Français', code: 'fr', flag: '🇫🇷', nativeName: 'Français' },
  { name: 'Deutsch', code: 'de', flag: '🇩🇪', nativeName: 'Deutsch' },
];

export const translations: Record<Language, Record<string, string>> = {
  English: {
    // Header & Common
    'header.languages': 'Languages',
    'header.search': 'Global Search',
    'header.new_matter': 'Create New Matter Docket',
    'header.notifications': 'Law Firm Notifications',
    'header.unread': 'Unread',
    'header.admin': 'Admin',
    'header.role': 'Role',
    'header.client_portal': 'Branded Client Login Portal',
    'header.sign_out': 'Sign Out',
    'header.switch_firm': 'Switch Active Law Firm',
    'header.fullscreen_enter': 'Enter Fullscreen',
    'header.fullscreen_exit': 'Exit Fullscreen',

    // Sidebar navigation
    'nav.search_placeholder': 'Search navigation...',
    'nav.dashboard': 'Dashboard',
    'nav.case_management': 'Case Management',
    'nav.cases': 'Cases',
    'nav.tasks': 'Tasks',
    'nav.calendar': 'Calendar',
    'nav.matters': 'Matters',
    'nav.conflicts': 'Conflict Check',
    'nav.smartdocs': 'SmartDocs',
    'nav.file_manager': 'File Manager',
    'nav.templates': 'Templates',
    'nav.crm': 'CRM',
    'nav.clients': 'Client',
    'nav.leads': 'Leads',
    'nav.mailbox': 'Mailbox',
    'nav.finance': 'Finance',
    'nav.sales': 'Sales',
    'nav.quotation': 'Quotation',
    'nav.estimates': 'Estimates',
    'nav.invoice': 'Invoice',
    'nav.recurring': 'Recurring Invoice',
    'nav.credit_notes': 'Credit Note',
    'nav.payments_received': 'Payments Received',
    'nav.tax_rates': 'Tax Rates',
    'nav.transactions': 'Transactions',
    'nav.expense': 'Expense',
    'nav.deposit': 'Deposit',
    'nav.transfer': 'Transfer',
    'nav.report': 'Transactions report',
    'nav.pnl_general': 'Profit & Loss General',
    'nav.pnl_summary': 'Profit & Loss Summary',
    'nav.balance_sheet': 'Balance Sheet',
    'nav.bank_cash': 'Bank & Cash',
    'nav.ledger': 'Ledger',
    'nav.reports': 'Reports',
    'nav.financial_overview': 'Financial Overview',
    'nav.trust_audit': 'Trust Audit Logs',
    'nav.ledes_export': 'LEDES UTBMS Export',
    'nav.settings': 'Settings',
    'nav.backup_db': 'Back Up Database',
    'nav.user_guide': 'User Guide',
    'nav.collapse_sidebar': 'Collapse sidebar',
    'nav.expand_sidebar': 'Expand sidebar',
    'nav.no_menu_match': 'No menu matches found',

    // Dashboard
    'dashboard.title': 'Dashboard',
    'dashboard.clock_in': 'Clock In',
    'dashboard.clock_out': 'Clock Out',
    'dashboard.active': 'Active',
    'dashboard.not_clocked': 'Not Clocked In',
    'dashboard.time': 'Time',
    'dashboard.quotations': 'Quotations',
    'dashboard.invoices': 'Invoices',
    'dashboard.expenses': 'Expenses',
    'dashboard.transactions': 'Transactions',
    'dashboard.recent_activities': 'Recent Activities',
    'dashboard.announcements': 'Announcements',
    'dashboard.add_announcement': 'New Notice',
    'dashboard.finance_overview': 'Finance Overview',
    'dashboard.income_vs_expense': 'Income vs Expense',
    'dashboard.income': 'Income',
    'dashboard.expense': 'Expense',
    'dashboard.payments_report': 'Payments Report',
    'dashboard.active_dockets': 'Active Dockets',
    'dashboard.trust_balance': 'Trust Escrow Balance',
    'dashboard.view_all': 'View All',
    'dashboard.pending': 'Pending',
    'dashboard.paid': 'Paid',
    'dashboard.overdue': 'Overdue',
    'dashboard.court_schedule': 'Court Vacation Schedule Announced',
    'dashboard.trust_reconcile': 'IOLTA Trust Account Reconciliation Notice',
    'dashboard.buy_now': 'Buy Now',
    'dashboard.start_trial': 'Start Free 14-Day Trial',
    'dashboard.request_demo': 'Request Virtual Demo',
    'dashboard.currency': 'Currency',
    'dashboard.invoice_today': 'Invoice Today',
    'dashboard.payment_today': 'Payment Today',
    'dashboard.invoice_this_month': 'Invoice This Month',
    'dashboard.payment_this_month': 'Payment This Month',
    'dashboard.more_info': 'More info',

    // Common Actions
    'action.save': 'Save',
    'action.cancel': 'Cancel',
    'action.close': 'Close',
    'action.filter': 'Filter',
    'action.search': 'Search',
    'action.export': 'Export',
    'action.print': 'Print',
    'action.download': 'Download',
    'action.delete': 'Delete',
    'action.create': 'Create',
  },

  Kiswahili: {
    // Header & Common
    'header.languages': 'Lugha',
    'header.search': 'Utafutaji wa Jumla',
    'header.new_matter': 'Fungua Shauri Jipya la Kisheria',
    'header.notifications': 'Taarifa za Kampuni ya Sheria',
    'header.unread': 'Hazijasomwa',
    'header.admin': 'Msimamizi',
    'header.role': 'Wadhifa',
    'header.client_portal': 'Tovuti Maalum ya Mteja',
    'header.sign_out': 'Ondoka',
    'header.switch_firm': 'Badilisha Kampuni ya Sheria',
    'header.fullscreen_enter': 'Skrini Kamili',
    'header.fullscreen_exit': 'Toka Skrini Kamili',

    // Sidebar navigation
    'nav.search_placeholder': 'Tafuta menyu...',
    'nav.dashboard': 'Dashibodi',
    'nav.case_management': 'Usimamizi wa Kesi',
    'nav.cases': 'Kesi',
    'nav.tasks': 'Kazi',
    'nav.calendar': 'Kalenda',
    'nav.matters': 'Mashauri ya Kisheria',
    'nav.conflicts': 'Ukaguzi wa Mgongano wa Maslahi',
    'nav.smartdocs': 'Nyaraka Maizi',
    'nav.file_manager': 'Meneja wa Faili',
    'nav.templates': 'Violezo',
    'nav.crm': 'Usimamizi wa Wateja (CRM)',
    'nav.clients': 'Wateja',
    'nav.leads': 'Wateja Watarajiwa',
    'nav.mailbox': 'Kikasha Barua',
    'nav.finance': 'Fedha',
    'nav.sales': 'Mauzo',
    'nav.quotation': 'Nukuu ya Bei',
    'nav.estimates': 'Makadirio',
    'nav.invoice': 'Ankara',
    'nav.recurring': 'Ankara Zinazojirudia',
    'nav.credit_notes': 'Hati za Mkopo',
    'nav.payments_received': 'Malipo Yaliyopokewa',
    'nav.tax_rates': 'Viwango vya Kodi',
    'nav.transactions': 'Miamala',
    'nav.expense': 'Gharama',
    'nav.deposit': 'Amana',
    'nav.transfer': 'Uhamisho',
    'nav.report': 'Ripoti ya Miamala',
    'nav.pnl_general': 'Faida na Hasara Jumla',
    'nav.pnl_summary': 'Muhtasari wa Faida na Hasara',
    'nav.balance_sheet': 'Mizania ya Hesabu',
    'nav.bank_cash': 'Benki na Pesa Taslimu',
    'nav.ledger': 'Daftari Kuu la Hesabu',
    'nav.reports': 'Ripoti',
    'nav.financial_overview': 'Muhtasari wa Kifedha',
    'nav.trust_audit': 'Ukaguzi wa Akaunti za Trust',
    'nav.ledes_export': 'Hamisha LEDES UTBMS',
    'nav.settings': 'Mipangilio',
    'nav.backup_db': 'Hifadhi Nakala ya Hifadhidata',
    'nav.user_guide': 'Mwongozo wa Mtumiaji',
    'nav.collapse_sidebar': 'Kunja menyu ya pembeni',
    'nav.expand_sidebar': 'Panua menyu ya pembeni',
    'nav.no_menu_match': 'Hakuna matokeo ya menyu yaliyopatikana',

    // Dashboard
    'dashboard.title': 'Dashibodi',
    'dashboard.clock_in': 'Ingia Kazini',
    'dashboard.clock_out': 'Toka Kazini',
    'dashboard.active': 'Inafanya Kazi',
    'dashboard.not_clocked': 'Hujaingia Kazini',
    'dashboard.time': 'Saa',
    'dashboard.quotations': 'Nukuu za Bei',
    'dashboard.invoices': 'Ankara',
    'dashboard.expenses': 'Gharama',
    'dashboard.transactions': 'Miamala',
    'dashboard.recent_activities': 'Shughuli za Hivi Karibuni',
    'dashboard.announcements': 'Matangazo Rasmi',
    'dashboard.add_announcement': 'Tangazo Jipya',
    'dashboard.finance_overview': 'Muhtasari wa Fedha',
    'dashboard.income_vs_expense': 'Mapato dhidi ya Gharama',
    'dashboard.income': 'Mapato',
    'dashboard.expense': 'Gharama',
    'dashboard.payments_report': 'Ripoti ya Malipo',
    'dashboard.active_dockets': 'Mashauri Yanayoendelea',
    'dashboard.trust_balance': 'Salio la Amana ya Trust (IOLTA)',
    'dashboard.view_all': 'Tazama Yote',
    'dashboard.pending': 'Inasubiri',
    'dashboard.paid': 'Imelipwa',
    'dashboard.overdue': 'Imechelewa',
    'dashboard.court_schedule': 'Ratiba ya Likizo ya Mahakama Kuu Imetangazwa',
    'dashboard.trust_reconcile': 'Notisi ya Usuluhishi wa Akaunti ya Trust (IOLTA)',

    // Common Actions
    'action.save': 'Hifadhi',
    'action.cancel': 'Ghairi',
    'action.close': 'Funga',
    'action.filter': 'Chuja',
    'action.search': 'Tafuta',
    'action.export': 'Hamisha',
    'action.print': 'Chapisha',
    'action.download': 'Pakua',
    'action.delete': 'Futa',
    'action.create': 'Tengeneza',
  },

  Español: {
    // Header & Common
    'header.languages': 'Idiomas',
    'header.search': 'Búsqueda Global',
    'header.new_matter': 'Crear Nuevo Expediente Legal',
    'header.notifications': 'Notificaciones del Bufete',
    'header.unread': 'No leídas',
    'header.admin': 'Administrador',
    'header.role': 'Rol',
    'header.client_portal': 'Portal de Acceso de Clientes',
    'header.sign_out': 'Cerrar Sesión',
    'header.switch_firm': 'Cambiar Bufete Activo',
    'header.fullscreen_enter': 'Pantalla Completa',
    'header.fullscreen_exit': 'Salir de Pantalla Completa',

    // Sidebar navigation
    'nav.search_placeholder': 'Buscar en el menú...',
    'nav.dashboard': 'Panel de Control',
    'nav.case_management': 'Gestión de Casos',
    'nav.cases': 'Casos',
    'nav.tasks': 'Tareas',
    'nav.calendar': 'Calendario',
    'nav.matters': 'Expedientes',
    'nav.conflicts': 'Control de Conflictos',
    'nav.smartdocs': 'SmartDocs',
    'nav.file_manager': 'Gestor de Archivos',
    'nav.templates': 'Plantillas',
    'nav.crm': 'CRM Jurídico',
    'nav.clients': 'Clientes',
    'nav.leads': 'Prospectos',
    'nav.mailbox': 'Buzón',
    'nav.finance': 'Finanzas',
    'nav.sales': 'Ventas',
    'nav.quotation': 'Cotizaciones',
    'nav.estimates': 'Presupuestos',
    'nav.invoice': 'Facturas',
    'nav.recurring': 'Facturación Recurrente',
    'nav.credit_notes': 'Notas de Crédito',
    'nav.payments_received': 'Cobros Recibidos',
    'nav.tax_rates': 'Tasas de Impuestos',
    'nav.transactions': 'Transacciones',
    'nav.expense': 'Gastos',
    'nav.deposit': 'Depósitos',
    'nav.transfer': 'Transferencias',
    'nav.report': 'Informe de Transacciones',
    'nav.pnl_general': 'Pérdidas y Ganancias General',
    'nav.pnl_summary': 'Resumen de Pérdidas y Ganancias',
    'nav.balance_sheet': 'Balance General',
    'nav.bank_cash': 'Bancos y Caja',
    'nav.ledger': 'Libro Mayor',
    'nav.reports': 'Informes',
    'nav.financial_overview': 'Resumen Financiero',
    'nav.trust_audit': 'Auditoría Fiduciaria IOLTA',
    'nav.ledes_export': 'Exportación LEDES UTBMS',
    'nav.settings': 'Configuración',
    'nav.backup_db': 'Copia de Seguridad',
    'nav.user_guide': 'Guía del Usuario',
    'nav.collapse_sidebar': 'Contraer menú',
    'nav.expand_sidebar': 'Expandir menú',
    'nav.no_menu_match': 'No se encontraron opciones',

    // Dashboard
    'dashboard.title': 'Panel de Control',
    'dashboard.clock_in': 'Fichar Entrada',
    'dashboard.clock_out': 'Fichar Salida',
    'dashboard.active': 'Activo',
    'dashboard.not_clocked': 'Sin fichar',
    'dashboard.time': 'Hora',
    'dashboard.quotations': 'Cotizaciones',
    'dashboard.invoices': 'Facturas',
    'dashboard.expenses': 'Gastos',
    'dashboard.transactions': 'Transacciones',
    'dashboard.recent_activities': 'Actividades Recientes',
    'dashboard.announcements': 'Anuncios y Avisos',
    'dashboard.add_announcement': 'Nuevo Aviso',
    'dashboard.finance_overview': 'Resumen Financiero',
    'dashboard.income_vs_expense': 'Ingresos vs Gastos',
    'dashboard.income': 'Ingresos',
    'dashboard.expense': 'Gastos',
    'dashboard.payments_report': 'Informe de Cobros',
    'dashboard.active_dockets': 'Expedientes Activos',
    'dashboard.trust_balance': 'Fondos Fiduciarios IOLTA',
    'dashboard.view_all': 'Ver Todo',
    'dashboard.pending': 'Pendiente',
    'dashboard.paid': 'Pagado',
    'dashboard.overdue': 'Vencido',
    'dashboard.court_schedule': 'Calendario Judicial de Vacaciones Anunciado',
    'dashboard.trust_reconcile': 'Aviso de Conciliación de Cuentas Fiduciarias IOLTA',

    // Common Actions
    'action.save': 'Guardar',
    'action.cancel': 'Cancelar',
    'action.close': 'Cerrar',
    'action.filter': 'Filtrar',
    'action.search': 'Buscar',
    'action.export': 'Exportar',
    'action.print': 'Imprimir',
    'action.download': 'Descargar',
    'action.delete': 'Eliminar',
    'action.create': 'Crear',
  },

  Français: {
    // Header & Common
    'header.languages': 'Langues',
    'header.search': 'Recherche Globale',
    'header.new_matter': 'Créer un Nouveau Dossier',
    'header.notifications': 'Notifications du Cabinet',
    'header.unread': 'Non lues',
    'header.admin': 'Administrateur',
    'header.role': 'Rôle',
    'header.client_portal': 'Portail Client Sécurisé',
    'header.sign_out': 'Déconnexion',
    'header.switch_firm': 'Changer de Cabinet Juridique',
    'header.fullscreen_enter': 'Plein Écran',
    'header.fullscreen_exit': 'Quitter le Plein Écran',

    // Sidebar navigation
    'nav.search_placeholder': 'Rechercher dans le menu...',
    'nav.dashboard': 'Tableau de bord',
    'nav.case_management': 'Gestion des Dossiers',
    'nav.cases': 'Dossiers',
    'nav.tasks': 'Tâches',
    'nav.calendar': 'Calendrier',
    'nav.matters': 'Affaires Juridiques',
    'nav.conflicts': 'Vérification de Conflits',
    'nav.smartdocs': 'SmartDocs',
    'nav.file_manager': 'Gestionnaire de Fichiers',
    'nav.templates': 'Modèles',
    'nav.crm': 'CRM Juridique',
    'nav.clients': 'Clients',
    'nav.leads': 'Prospects',
    'nav.mailbox': 'Messagerie',
    'nav.finance': 'Finances',
    'nav.sales': 'Ventes & Facturation',
    'nav.quotation': 'Devis',
    'nav.estimates': 'Estimations',
    'nav.invoice': 'Factures',
    'nav.recurring': 'Factures Récurrentes',
    'nav.credit_notes': 'Avoirs',
    'nav.payments_received': 'Paiements Reçus',
    'nav.tax_rates': 'Taux de TVA',
    'nav.transactions': 'Transactions',
    'nav.expense': 'Dépenses',
    'nav.deposit': 'Dépôts',
    'nav.transfer': 'Virements',
    'nav.report': 'Rapport des Transactions',
    'nav.pnl_general': 'Compte de Résultat Général',
    'nav.pnl_summary': 'Résumé du Compte de Résultat',
    'nav.balance_sheet': 'Bilan Comptable',
    'nav.bank_cash': 'Banque & Liquidités',
    'nav.ledger': 'Grand Livre',
    'nav.reports': 'Rapports',
    'nav.financial_overview': 'Aperçu Financier',
    'nav.trust_audit': 'Audit des Fonds Fiduciaires',
    'nav.ledes_export': 'Exportation LEDES UTBMS',
    'nav.settings': 'Paramètres',
    'nav.backup_db': 'Sauvegarde de la Base',
    'nav.user_guide': 'Guide d\'Utilisation',
    'nav.collapse_sidebar': 'Réduire la barre latérale',
    'nav.expand_sidebar': 'Agrandir la barre latérale',
    'nav.no_menu_match': 'Aucun élément trouvé',

    // Dashboard
    'dashboard.title': 'Tableau de bord',
    'dashboard.clock_in': 'Pointer l\'arrivée',
    'dashboard.clock_out': 'Pointer le départ',
    'dashboard.active': 'Actif',
    'dashboard.not_clocked': 'Non pointé',
    'dashboard.time': 'Heure',
    'dashboard.quotations': 'Devis',
    'dashboard.invoices': 'Factures',
    'dashboard.expenses': 'Dépenses',
    'dashboard.transactions': 'Transactions',
    'dashboard.recent_activities': 'Activités Récentes',
    'dashboard.announcements': 'Annonces & Avis',
    'dashboard.add_announcement': 'Nouvelle Annonce',
    'dashboard.finance_overview': 'Aperçu Financier',
    'dashboard.income_vs_expense': 'Revenus vs Dépenses',
    'dashboard.income': 'Revenus',
    'dashboard.expense': 'Dépenses',
    'dashboard.payments_report': 'Rapport des Règlements',
    'dashboard.active_dockets': 'Dossiers Actifs',
    'dashboard.trust_balance': 'Solde Ficiaire IOLTA',
    'dashboard.view_all': 'Voir Tout',
    'dashboard.pending': 'En attente',
    'dashboard.paid': 'Payé',
    'dashboard.overdue': 'En retard',
    'dashboard.court_schedule': 'Calendrier des Vacances Judiciaires Publié',
    'dashboard.trust_reconcile': 'Avis de Rapprochement des Comptes Fiduciaires',

    // Common Actions
    'action.save': 'Enregistrer',
    'action.cancel': 'Annuler',
    'action.close': 'Fermer',
    'action.filter': 'Filtrer',
    'action.search': 'Rechercher',
    'action.export': 'Exporter',
    'action.print': 'Imprimer',
    'action.download': 'Télécharger',
    'action.delete': 'Supprimer',
    'action.create': 'Créer',
  },

  Deutsch: {
    // Header & Common
    'header.languages': 'Sprachen',
    'header.search': 'Globale Suche',
    'header.new_matter': 'Neues Aktenzeichen anlegen',
    'header.notifications': 'Kanzleibenachrichtigungen',
    'header.unread': 'Ungelesen',
    'header.admin': 'Administrator',
    'header.role': 'Rolle',
    'header.client_portal': 'Mandantenportal-Login',
    'header.sign_out': 'Abmelden',
    'header.switch_firm': 'Aktive Kanzlei wechseln',
    'header.fullscreen_enter': 'Vollbildmodus',
    'header.fullscreen_exit': 'Vollbild beenden',

    // Sidebar navigation
    'nav.search_placeholder': 'Navigation durchsuchen...',
    'nav.dashboard': 'Dashboard',
    'nav.case_management': 'Akten- & Fallverwaltung',
    'nav.cases': 'Fälle',
    'nav.tasks': 'Aufgaben',
    'nav.calendar': 'Kalender',
    'nav.matters': 'Rechtssachen',
    'nav.conflicts': 'Kollisionsprüfung',
    'nav.smartdocs': 'SmartDocs',
    'nav.file_manager': 'Dateimanager',
    'nav.templates': 'Vorlagen',
    'nav.crm': 'Mandanten-CRM',
    'nav.clients': 'Mandanten',
    'nav.leads': 'Interessenten',
    'nav.mailbox': 'Postfach',
    'nav.finance': 'Finanzen',
    'nav.sales': 'Vertrieb & Rechnungen',
    'nav.quotation': 'Angebote',
    'nav.estimates': 'Kostenvoranschläge',
    'nav.invoice': 'Rechnungen',
    'nav.recurring': 'Dauerrechnungen',
    'nav.credit_notes': 'Gutschriften',
    'nav.payments_received': 'Zahlungseingänge',
    'nav.tax_rates': 'Steuersätze',
    'nav.transactions': 'Transaktionen',
    'nav.expense': 'Ausgaben',
    'nav.deposit': 'Einzahlungen',
    'nav.transfer': 'Überweisungen',
    'nav.report': 'Transaktionsbericht',
    'nav.pnl_general': 'GuV Allgemein',
    'nav.pnl_summary': 'GuV Zusammenfassung',
    'nav.balance_sheet': 'Bilanz',
    'nav.bank_cash': 'Bank & Kasse',
    'nav.ledger': 'Hauptbuch',
    'nav.reports': 'Berichte',
    'nav.financial_overview': 'Finanzübersicht',
    'nav.trust_audit': 'Anderkonto-Auditprotokoll',
    'nav.ledes_export': 'LEDES UTBMS Export',
    'nav.settings': 'Einstellungen',
    'nav.backup_db': 'Datenbank-Backup',
    'nav.user_guide': 'Benutzerhandbuch',
    'nav.collapse_sidebar': 'Seitenleiste einklappen',
    'nav.expand_sidebar': 'Seitenleiste ausklappen',
    'nav.no_menu_match': 'Keine Einträge gefunden',

    // Dashboard
    'dashboard.title': 'Dashboard',
    'dashboard.clock_in': 'Einstempeln',
    'dashboard.clock_out': 'Ausstempeln',
    'dashboard.active': 'Aktiv',
    'dashboard.not_clocked': 'Nicht eingestempelt',
    'dashboard.time': 'Uhrzeit',
    'dashboard.quotations': 'Angebote',
    'dashboard.invoices': 'Rechnungen',
    'dashboard.expenses': 'Ausgaben',
    'dashboard.transactions': 'Transaktionen',
    'dashboard.recent_activities': 'Letzte Aktivitäten',
    'dashboard.announcements': 'Bekanntmachungen',
    'dashboard.add_announcement': 'Neue Mitteilung',
    'dashboard.finance_overview': 'Finanzübersicht',
    'dashboard.income_vs_expense': 'Einnahmen vs. Ausgaben',
    'dashboard.income': 'Einnahmen',
    'dashboard.expense': 'Ausgaben',
    'dashboard.payments_report': 'Zahlungsbericht',
    'dashboard.active_dockets': 'Aktive Akten',
    'dashboard.trust_balance': 'Anderkonto-Treuhandbestand',
    'dashboard.view_all': 'Alle anzeigen',
    'dashboard.pending': 'Ausstehend',
    'dashboard.paid': 'Bezahlt',
    'dashboard.overdue': 'Überfällig',
    'dashboard.court_schedule': 'Gerichtsferienplan bekanntgegeben',
    'dashboard.trust_reconcile': 'Aufforderung zum monatlichen Anderkonto-Abgleich',

    // Common Actions
    'action.save': 'Speichern',
    'action.cancel': 'Abbrechen',
    'action.close': 'Schließen',
    'action.filter': 'Filtern',
    'action.search': 'Suchen',
    'action.export': 'Exportieren',
    'action.print': 'Drucken',
    'action.download': 'Herunterladen',
    'action.delete': 'Löschen',
    'action.create': 'Erstellen',
  },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, fallback?: string) => string;
  supportedLanguages: LanguageInfo[];
  currentLanguageInfo: LanguageInfo;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const STORAGE_KEY = 'lexvanguard_preferred_language';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Language | null;
      if (saved && SUPPORTED_LANGUAGES.some((l) => l.name === saved)) {
        return saved;
      }
    } catch {
      // localStorage may be unavailable in restricted environments
    }
    return 'English';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  };

  const t = (key: string, fallback?: string): string => {
    const langDict = translations[language];
    if (langDict && langDict[key]) {
      return langDict[key];
    }
    // Fallback to English dictionary if not found in target
    if (translations.English && translations.English[key]) {
      return translations.English[key];
    }
    return fallback || key;
  };

  const currentLanguageInfo =
    SUPPORTED_LANGUAGES.find((l) => l.name === language) || SUPPORTED_LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        supportedLanguages: SUPPORTED_LANGUAGES,
        currentLanguageInfo,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
