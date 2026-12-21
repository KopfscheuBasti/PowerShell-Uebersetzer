/*
 * PowerShell-Übersetzer – data/cloud.js
 * Wissen für Cloud-Befehle: Microsoft Graph, Entra ID, Intune, Azure, SharePoint/PnP,
 * Exchange Online und Teams.
 *
 * Viele Cloud-Befehle sind nach einem festen Schema benannt, z. B.
 *   Get-MgDeviceManagementManagedDevice  =  Get + Mg + DeviceManagement + ManagedDevice
 * Darum gibt es hier ein Wörterbuch für die Namensteile. Damit kann das Tool auch
 * Befehle erklären, die nicht einzeln im Wörterbuch stehen.
 *
 * Mitmachen: Neue Wörter unten bei WORDS ergänzen (Format: Wort=Deutsch|Englisch).
 * Copyright 2026 KopfscheuBasti – Apache License 2.0
 */
(function (root) {
  'use strict';
  const CL = {};

  /* ---------- Präfixe: woran erkennt man, woher ein Befehl kommt ---------- */
  CL.prefixes = [
    { p: 'MgBeta', area: 'graph', beta: true },
    { p: 'Mg', area: 'graph' },
    { p: 'EntraBeta', area: 'entra', beta: true },
    { p: 'Entra', area: 'entra' },
    { p: 'AzureADMS', area: 'azuread' },
    { p: 'AzureAD', area: 'azuread' },
    { p: 'Msol', area: 'msol' },
    { p: 'AzAD', area: 'azad' },
    { p: 'Az', area: 'azure' },
    { p: 'PnP', area: 'pnp' },
    { p: 'SPO', area: 'spo' },
    { p: 'EXO', area: 'exo' },
    { p: 'Cs', area: 'teamscs' },
    { p: 'IntuneWin32App', area: 'intunewin' },
    { p: 'Intune', area: 'intune' }
  ];

  CL.areas = {
    graph: { de: 'Microsoft Graph (Microsoft 365, Entra ID, Intune …)', en: 'Microsoft Graph (Microsoft 365, Entra ID, Intune …)', mod: 'Microsoft.Graph', connect: 'Connect-MgGraph' },
    entra: { de: 'Microsoft Entra ID (früher Azure AD: Benutzer, Gruppen, Geräte, Apps in der Cloud)', en: 'Microsoft Entra ID (formerly Azure AD: users, groups, devices, apps in the cloud)', mod: 'Microsoft.Entra', connect: 'Connect-Entra' },
    azuread: { de: 'altes AzureAD-Modul (wird von Microsoft abgeschaltet – Nachfolger: Microsoft.Entra / Microsoft.Graph)', en: 'old AzureAD module (being retired by Microsoft – successor: Microsoft.Entra / Microsoft.Graph)', mod: 'AzureAD', connect: 'Connect-AzureAD', legacy: true },
    msol: { de: 'altes MSOnline-Modul (abgekündigt – Nachfolger: Microsoft.Graph)', en: 'old MSOnline module (retired – successor: Microsoft.Graph)', mod: 'MSOnline', connect: 'Connect-MsolService', legacy: true },
    azad: { de: 'Azure – Entra-ID-Objekte über das Az-Modul', en: 'Azure – Entra ID objects via the Az module', mod: 'Az.Resources', connect: 'Connect-AzAccount' },
    azure: { de: 'Microsoft Azure (Cloud-Rechenzentrum)', en: 'Microsoft Azure (cloud data centre)', mod: 'Az', connect: 'Connect-AzAccount' },
    pnp: { de: 'SharePoint Online / Microsoft 365 über PnP PowerShell', en: 'SharePoint Online / Microsoft 365 via PnP PowerShell', mod: 'PnP.PowerShell', connect: 'Connect-PnPOnline' },
    spo: { de: 'SharePoint Online (Verwaltung)', en: 'SharePoint Online (administration)', mod: 'Microsoft.Online.SharePoint.PowerShell', connect: 'Connect-SPOService' },
    exo: { de: 'Exchange Online (E-Mail-Postfächer)', en: 'Exchange Online (mailboxes)', mod: 'ExchangeOnlineManagement', connect: 'Connect-ExchangeOnline' },
    exchange: { de: 'Exchange (E-Mail-Server / Exchange Online)', en: 'Exchange (mail server / Exchange Online)', mod: 'ExchangeOnlineManagement', connect: 'Connect-ExchangeOnline' },
    teamscs: { de: 'Microsoft Teams (Telefonie & Richtlinien)', en: 'Microsoft Teams (calling & policies)', mod: 'MicrosoftTeams', connect: 'Connect-MicrosoftTeams' },
    teams: { de: 'Microsoft Teams', en: 'Microsoft Teams', mod: 'MicrosoftTeams', connect: 'Connect-MicrosoftTeams' },
    intune: { de: 'Intune (Geräteverwaltung)', en: 'Intune (device management)', mod: 'Microsoft.Graph.Intune', connect: 'Connect-MSGraph', legacy: true },
    intunewin: { de: 'Intune – Win32-Apps verteilen (Community-Modul IntuneWin32App)', en: 'Intune – deploy Win32 apps (community module IntuneWin32App)', mod: 'IntuneWin32App', connect: 'Connect-MSIntuneGraph' }
  };

  /* Feinere Bereiche nach Graph-Untermodul */
  CL.graphModules = {
    'DeviceManagement': ['Intune – Geräteverwaltung', 'Intune – device management'],
    'Devices.CorporateManagement': ['Intune – App-Verwaltung', 'Intune – app management'],
    'Devices.CloudPrint': ['Universal Print (Cloud-Druck)', 'Universal Print (cloud printing)'],
    'Devices.ServiceAnnouncement': ['Microsoft 365 – Dienststatus & Nachrichten', 'Microsoft 365 – service health & messages'],
    'Users': ['Entra ID – Benutzer', 'Entra ID – users'], 'Users.Actions': ['Entra ID – Benutzer (Aktionen)', 'Entra ID – users (actions)'], 'Users.Functions': ['Entra ID – Benutzer (Abfragen)', 'Entra ID – users (queries)'],
    'Groups': ['Entra ID – Gruppen', 'Entra ID – groups'],
    'Applications': ['Entra ID – App-Registrierungen', 'Entra ID – app registrations'],
    'Identity.DirectoryManagement': ['Entra ID – Verzeichnis (Rollen, Domänen, Geräte, Lizenzen)', 'Entra ID – directory (roles, domains, devices, licences)'],
    'Identity.SignIns': ['Entra ID – Anmeldungen & Sicherheitsrichtlinien', 'Entra ID – sign-ins & security policies'],
    'Identity.Governance': ['Entra ID – Zugriffsverwaltung (Governance)', 'Entra ID – identity governance'],
    'Identity.Partner': ['Partner-Verwaltung', 'partner management'],
    'DirectoryObjects': ['Entra ID – Verzeichnisobjekte', 'Entra ID – directory objects'],
    'Sites': ['SharePoint – Websites', 'SharePoint – sites'], 'Files': ['OneDrive / SharePoint – Dateien', 'OneDrive / SharePoint – files'],
    'Teams': ['Microsoft Teams', 'Microsoft Teams'], 'Mail': ['Outlook – E-Mails', 'Outlook – mail'], 'Calendar': ['Outlook – Kalender', 'Outlook – calendar'],
    'PersonalContacts': ['Outlook – Kontakte', 'Outlook – contacts'], 'People': ['Personen', 'people'], 'Planner': ['Microsoft Planner (Aufgaben)', 'Microsoft Planner (tasks)'],
    'Notes': ['OneNote', 'OneNote'], 'Reports': ['Berichte & Protokolle', 'reports & logs'], 'Security': ['Microsoft Defender / Sicherheit', 'Microsoft Defender / security'],
    'Compliance': ['Compliance / eDiscovery', 'compliance / eDiscovery'], 'Education': ['Microsoft 365 Education (Schule)', 'Microsoft 365 Education'],
    'Bookings': ['Microsoft Bookings (Termine)', 'Microsoft Bookings'], 'CloudCommunications': ['Teams – Anrufe & Besprechungen', 'Teams – calls & meetings'],
    'Search': ['Microsoft Search', 'Microsoft Search'], 'Authentication': ['Anmeldung bei Microsoft Graph', 'sign-in to Microsoft Graph'],
    'ChangeNotifications': ['Benachrichtigungen bei Änderungen', 'change notifications'], 'SchemaExtensions': ['Schema-Erweiterungen', 'schema extensions'],
    'CrossDeviceExperiences': ['geräteübergreifende Aktivitäten', 'cross-device activities'], 'ConfigurationManagement': ['Konfigurationsverwaltung', 'configuration management'],
    'WindowsUpdates': ['Windows Update for Business', 'Windows Update for Business'], 'Identity.Partner': ['Partner', 'partner'],
    'BackupRestore': ['Microsoft 365 Backup', 'Microsoft 365 Backup'], 'Migrations': ['Migrationen', 'migrations'], 'Financials': ['Business Central (Finanzen)', 'Business Central (financials)'],
    'ManagedTenants': ['Lighthouse (mehrere Kunden-Tenants)', 'Lighthouse (multiple customer tenants)'], 'NetworkAccess': ['Global Secure Access (Netzwerkzugriff)', 'Global Secure Access'],
    'Sites.Pages': ['SharePoint – Seiten', 'SharePoint – pages']
  };

  /* Azure-Dienste nach Az-Modul */
  CL.azureModules = {
    Accounts: ['Anmeldung & Abonnements', 'sign-in & subscriptions'], Resources: ['Ressourcen, Ressourcengruppen, Rechte', 'resources, resource groups, permissions'],
    Compute: ['virtuelle Maschinen (VMs)', 'virtual machines (VMs)'], Network: ['Netzwerk (VNets, Firewalls, Load Balancer …)', 'networking (VNets, firewalls, load balancers …)'],
    Storage: ['Speicherkonten (Dateien, Blobs)', 'storage accounts (files, blobs)'], KeyVault: ['Key Vault (Tresor für Passwörter, Schlüssel, Zertifikate)', 'Key Vault (vault for secrets, keys, certificates)'],
    Websites: ['Web-Apps (App Service)', 'web apps (App Service)'], Functions: ['Azure Functions (kleine Cloud-Programme)', 'Azure Functions'], Sql: ['Azure-SQL-Datenbanken', 'Azure SQL databases'],
    Monitor: ['Überwachung & Warnungen', 'monitoring & alerts'], OperationalInsights: ['Log Analytics (Protokolle)', 'Log Analytics (logs)'], ApplicationInsights: ['Application Insights (App-Überwachung)', 'Application Insights'],
    Automation: ['Azure Automation (Runbooks)', 'Azure Automation (runbooks)'], RecoveryServices: ['Azure Backup & Site Recovery', 'Azure Backup & Site Recovery'], Aks: ['Kubernetes (AKS)', 'Kubernetes (AKS)'],
    ContainerInstance: ['Container-Instanzen', 'container instances'], ContainerRegistry: ['Container-Registry', 'container registry'], Dns: ['DNS-Zonen', 'DNS zones'], PrivateDns: ['private DNS-Zonen', 'private DNS zones'],
    FrontDoor: ['Front Door (weltweiter Webzugang)', 'Front Door'], Cdn: ['CDN (Content Delivery)', 'CDN'], CosmosDB: ['Cosmos DB (Datenbank)', 'Cosmos DB'], EventHub: ['Event Hubs', 'Event Hubs'], ServiceBus: ['Service Bus (Nachrichten)', 'Service Bus'],
    DataFactory: ['Data Factory (Datenübertragung)', 'Data Factory'], Synapse: ['Synapse Analytics', 'Synapse Analytics'], Batch: ['Azure Batch', 'Azure Batch'], DesktopVirtualization: ['Azure Virtual Desktop', 'Azure Virtual Desktop'],
    Security: ['Defender for Cloud', 'Defender for Cloud'], PolicyInsights: ['Azure Policy (Regeln & Einhaltung)', 'Azure Policy (compliance)'], Billing: ['Abrechnung', 'billing'], Consumption: ['Verbrauch & Kosten', 'usage & costs'],
    CostManagement: ['Kostenverwaltung', 'cost management'], Migrate: ['Azure Migrate', 'Azure Migrate'], LogicApp: ['Logic Apps (Abläufe)', 'Logic Apps'], ManagedServiceIdentity: ['verwaltete Identitäten', 'managed identities'],
    Maintenance: ['Wartungsfenster', 'maintenance windows'], StackHCI: ['Azure Local / Stack HCI', 'Azure Local / Stack HCI'], ConnectedMachine: ['Azure Arc (Server außerhalb von Azure)', 'Azure Arc servers'],
    Advisor: ['Azure Advisor (Empfehlungen)', 'Azure Advisor'], ResourceGraph: ['Resource Graph (Abfragen über alle Ressourcen)', 'Resource Graph'], Purview: ['Microsoft Purview', 'Microsoft Purview'], Kusto: ['Data Explorer (Kusto)', 'Data Explorer (Kusto)'],
    RedisCache: ['Redis-Cache', 'Redis cache'], SignalR: ['SignalR', 'SignalR'], ApiManagement: ['API Management', 'API Management'], Relay: ['Relay', 'Relay'], NetAppFiles: ['NetApp Files', 'NetApp Files'],
    StorageSync: ['Azure File Sync', 'Azure File Sync'], DataProtection: ['Backup-Tresore (Data Protection)', 'backup vaults (Data Protection)'], Sentinel: ['Microsoft Sentinel (SIEM)', 'Microsoft Sentinel (SIEM)'], SecurityInsights: ['Microsoft Sentinel (SIEM)', 'Microsoft Sentinel (SIEM)'],
    Bastion: ['Azure Bastion', 'Azure Bastion']
  };

  /* ---------- Namensteile ---------- *
   * Format pro Zeile: Teil=Deutsch|Englisch  (Englisch optional)
   * ~Teil = Eigenschaftswort, das zum nächsten Teil gehört (z. B. ~Deleted = gelöscht)
   * +Teil = Anhängsel, das zum vorherigen Teil gehört (z. B. +Count = Anzahl)
   */
  const WORDS = `
DeviceManagement=Intune-Geräteverwaltung|Intune device management
ManagedDevice=verwaltete Geräte|managed devices
ManagedDevices=verwaltete Geräte|managed devices
DeviceAppManagement=Intune-App-Verwaltung|Intune app management
MobileApp=Apps (Intune)|apps (Intune)
MobileApps=Apps (Intune)|apps (Intune)
ManagedApp=geschützte Apps|managed apps
ManagedAppPolicy=App-Schutzrichtlinien|app protection policies
ManagedAppRegistration=App-Registrierungen (App-Schutz)|managed app registrations
ManagedAppStatus=App-Schutz-Status|managed app status
DeviceCompliancePolicy=Compliance-Richtlinien (Gerät)|device compliance policies
DeviceCompliancePolicies=Compliance-Richtlinien (Gerät)|device compliance policies
DeviceConfiguration=Konfigurationsprofile|configuration profiles
DeviceConfigurations=Konfigurationsprofile|configuration profiles
ConfigurationPolicy=Einstellungskatalog-Richtlinien|settings catalog policies
ConfigurationPolicies=Einstellungskatalog-Richtlinien|settings catalog policies
ConfigurationSetting=Einstellungen|settings
DeviceEnrollmentConfiguration=Registrierungseinstellungen|enrollment configurations
DeviceManagementScript=Plattform-Skripte|platform scripts
DeviceShellScript=macOS-Skripte|macOS shell scripts
DeviceHealthScript=Korrektur-Skripte (Remediations)|remediation scripts
DeviceCustomAttributeShellScript=benutzerdefinierte Attribute (macOS)|custom attributes (macOS)
WindowsAutopilotDeviceIdentity=Autopilot-Geräte|Autopilot devices
WindowsAutopilotDeploymentProfile=Autopilot-Profile|Autopilot profiles
WindowsAutopilot=Windows Autopilot|Windows Autopilot
Autopilot=Autopilot|Autopilot
WindowsQualityUpdateProfile=Qualitätsupdate-Profile|quality update profiles
WindowsFeatureUpdateProfile=Funktionsupdate-Profile|feature update profiles
WindowsDriverUpdateProfile=Treiberupdate-Profile|driver update profiles
WindowsInformationProtection=Windows Information Protection|Windows Information Protection
DetectedApp=erkannte Apps|detected apps
DetectedApps=erkannte Apps|detected apps
RoleDefinition=Rollendefinitionen|role definitions
RoleAssignment=Rollenzuweisungen|role assignments
RoleScopeTag=Bereichsmarkierungen (Scope Tags)|scope tags
AssignmentFilter=Zuweisungsfilter|assignment filters
DeviceCategory=Gerätekategorien|device categories
TermsAndCondition=Nutzungsbedingungen|terms and conditions
NotificationMessageTemplate=Benachrichtigungsvorlagen|notification templates
ImportedWindowsAutopilotDeviceIdentity=importierte Autopilot-Geräte|imported Autopilot devices
VppToken=Apple-VPP-Token|Apple VPP tokens
DepOnboardingSetting=Apple-Registrierung (ADE/DEP)|Apple enrollment (ADE/DEP)
ApplePushNotificationCertificate=Apple-Push-Zertifikat|Apple push certificate
AndroidManagedStoreAccountEnterpriseSetting=Managed Google Play|Managed Google Play
ConditionalAccessPolicy=Richtlinien für bedingten Zugriff|conditional access policies
ConditionalAccess=bedingter Zugriff|conditional access
NamedLocation=benannte Standorte|named locations
AuthenticationMethod=Anmeldemethoden (MFA)|authentication methods (MFA)
AuthenticationMethods=Anmeldemethoden (MFA)|authentication methods (MFA)
AuthenticationMethodPolicy=Richtlinie für Anmeldemethoden|authentication methods policy
AuthenticationStrength=Authentifizierungsstärken|authentication strengths
MicrosoftAuthenticatorMethod=Microsoft-Authenticator-Anmeldung|Microsoft Authenticator method
PhoneMethod=Telefon-Anmeldemethode|phone method
FidoMethod=FIDO2-Sicherheitsschlüssel|FIDO2 security keys
Fido2Method=FIDO2-Sicherheitsschlüssel|FIDO2 security keys
TemporaryAccessPassMethod=befristeter Zugangspass (TAP)|temporary access pass (TAP)
WindowsHelloForBusinessMethod=Windows Hello for Business|Windows Hello for Business
SoftwareOathMethod=Software-Token (OATH)|software OATH tokens
PasswordMethod=Passwort-Methode|password method
EmailMethod=E-Mail-Anmeldemethode|email method
SignIn=Anmeldungen|sign-ins
SignIns=Anmeldungen|sign-ins
AuditLog=Überwachungsprotokolle|audit logs
AuditLogDirectoryAudit=Verzeichnis-Überwachungsprotokolle|directory audit logs
DirectoryAudit=Verzeichnis-Überwachungsprotokolle|directory audit logs
RiskyUser=riskante Benutzer|risky users
RiskyUsers=riskante Benutzer|risky users
RiskDetection=Risikoerkennungen|risk detections
RiskySignIn=riskante Anmeldungen|risky sign-ins
ServicePrincipal=Dienstprinzipale (App-Identitäten im Tenant)|service principals (app identities)
ServicePrincipals=Dienstprinzipale (App-Identitäten im Tenant)|service principals (app identities)
AppRoleAssignment=App-Rollen-Zuweisungen|app role assignments
AppRoleAssignedTo=App-Rollen-Zuweisungen|app role assignments
AppRole=App-Rollen|app roles
OAuth2PermissionGrant=delegierte Berechtigungen (Einwilligungen)|delegated permission grants (consents)
Oauth2PermissionGrant=delegierte Berechtigungen (Einwilligungen)|delegated permission grants (consents)
PermissionGrant=Berechtigungszuteilungen|permission grants
Application=App-Registrierungen|app registrations
Applications=App-Registrierungen|app registrations
ApplicationTemplate=App-Vorlagen (Katalog)|application templates
KeyCredential=Zertifikate der App|key credentials (certificates)
PasswordCredential=geheime Clientschlüssel der App|client secrets
FederatedIdentityCredential=Verbundanmeldeinformationen|federated identity credentials
ClaimsMappingPolicy=Claim-Zuordnungsrichtlinien|claims mapping policies
TokenLifetimePolicy=Token-Gültigkeitsrichtlinien|token lifetime policies
DirectoryRole=Verzeichnisrollen (Admin-Rollen)|directory roles (admin roles)
DirectoryRoleTemplate=Vorlagen für Admin-Rollen|directory role templates
RoleManagement=Rollenverwaltung|role management
RoleEligibilitySchedule=berechtigte Rollen (PIM)|eligible roles (PIM)
RoleAssignmentSchedule=aktive Rollen (PIM)|active role assignments (PIM)
RoleEligibilityScheduleRequest=Anträge für berechtigte Rollen (PIM)|eligibility requests (PIM)
RoleAssignmentScheduleRequest=Rollenaktivierungen (PIM)|role activation requests (PIM)
PrivilegedAccess=privilegierter Zugriff (PIM)|privileged access (PIM)
AdministrativeUnit=Verwaltungseinheiten|administrative units
AccessPackage=Zugriffspakete|access packages
AccessPackageAssignment=Zugriffspaket-Zuweisungen|access package assignments
AccessReview=Zugriffsüberprüfungen|access reviews
EntitlementManagement=Berechtigungsverwaltung|entitlement management
LifecycleWorkflow=Lebenszyklus-Workflows|lifecycle workflows
TermsOfUse=Nutzungsbedingungen|terms of use
CrossTenantAccessPolicy=mandantenübergreifender Zugriff|cross-tenant access policy
B2C=Azure AD B2C|Azure AD B2C
B2X=externe Identitäten|external identities
IdentityProvider=Identitätsanbieter|identity providers
Invitation=Gast-Einladungen|guest invitations
Organization=Organisation (Tenant)|organisation (tenant)
OrganizationBranding=Firmenbranding (Anmeldeseite)|company branding
SubscribedSku=gekaufte Lizenzen|subscribed licences
LicenseDetail=Lizenzdetails|licence details
License=Lizenzen|licences
Domain=Domänen|domains
DomainNameReference=Verweise auf die Domäne|domain name references
DomainServiceConfigurationRecord=DNS-Einträge der Domäne|domain DNS records
DomainVerificationDnsRecord=DNS-Einträge zur Domänenbestätigung|domain verification DNS records
Contract=Partnerverträge|contracts
Contact=Kontakte|contacts
OrgContact=Organisationskontakte|org contacts
DirectoryObject=Verzeichnisobjekte|directory objects
DirectorySetting=Verzeichniseinstellungen|directory settings
DirectorySettingTemplate=Vorlagen für Verzeichniseinstellungen|directory setting templates
DeletedItem=gelöschte Objekte (Papierkorb)|deleted items (recycle bin)
DeletedItems=gelöschte Objekte (Papierkorb)|deleted items (recycle bin)
MemberOf=Mitgliedschaften (Gruppen/Rollen, in denen es Mitglied ist)|memberships (groups/roles it belongs to)
TransitiveMemberOf=alle Mitgliedschaften (auch indirekt)|all memberships (including nested)
TransitiveMember=alle Mitglieder (auch indirekt)|all members (including nested)
Member=Mitglieder|members
Members=Mitglieder|members
Owner=Besitzer|owners
Owners=Besitzer|owners
OwnedObject=Objekte, die es besitzt|owned objects
OwnedDevice=Geräte, die es besitzt|owned devices
RegisteredDevice=registrierte Geräte|registered devices
RegisteredOwner=registrierte Besitzer|registered owners
RegisteredUser=registrierte Benutzer|registered users
CreatedObject=erstellte Objekte|created objects
DirectReport=direkte Mitarbeiter|direct reports
Manager=Vorgesetzter|manager
User=Benutzer|users
Users=Benutzer|users
Group=Gruppen|groups
Groups=Gruppen|groups
GroupMember=Gruppenmitglieder|group members
GroupOwner=Gruppenbesitzer|group owners
GroupLifecyclePolicy=Ablaufrichtlinie für Gruppen|group lifecycle policy
GroupSetting=Gruppeneinstellungen|group settings
Device=Geräte|devices
Devices=Geräte|devices
DeviceRegisteredOwner=registrierte Besitzer des Geräts|device registered owners
DeviceRegisteredUser=registrierte Benutzer des Geräts|device registered users
BitlockerRecoveryKey=BitLocker-Wiederherstellungsschlüssel|BitLocker recovery keys
InformationProtection=Informationsschutz|information protection
Photo=Profilbild|photo
Presence=Anwesenheitsstatus (Teams)|presence (Teams)
Mailbox=Postfach|mailbox
MailboxSetting=Postfacheinstellungen|mailbox settings
MailboxSettings=Postfacheinstellungen|mailbox settings
MailFolder=Mail-Ordner|mail folders
MailFolders=Mail-Ordner|mail folders
Message=Nachrichten|messages
Messages=Nachrichten|messages
MessageRule=Posteingangsregeln|inbox rules
Attachment=Anhänge|attachments
Event=Termine|events
Events=Termine|events
Calendar=Kalender|calendars
CalendarView=Kalenderansicht (Termine im Zeitraum)|calendar view
CalendarPermission=Kalenderberechtigungen|calendar permissions
ContactFolder=Kontaktordner|contact folders
Todo=Microsoft To Do|Microsoft To Do
TodoTaskList=To-Do-Listen|To Do lists
TodoTask=To-Do-Aufgaben|To Do tasks
Planner=Planner|Planner
PlannerPlan=Planner-Pläne|Planner plans
PlannerTask=Planner-Aufgaben|Planner tasks
PlannerBucket=Planner-Buckets|Planner buckets
Onenote=OneNote|OneNote
Notebook=Notizbücher|notebooks
Drive=Laufwerke (OneDrive/Bibliothek)|drives (OneDrive/library)
Drives=Laufwerke (OneDrive/Bibliothek)|drives (OneDrive/library)
DriveItem=Dateien und Ordner|files and folders
DriveRoot=Hauptordner des Laufwerks|drive root
Root=Hauptordner|root
Children=Inhalt (Unterelemente)|children
Child=Unterelemente|children
Site=SharePoint-Websites|SharePoint sites
Sites=SharePoint-Websites|SharePoint sites
List=Listen|lists
Lists=Listen|lists
ListItem=Listeneinträge|list items
Item=Einträge|items
Items=Einträge|items
Column=Spalten|columns
ContentType=Inhaltstypen|content types
Page=Seiten|pages
Permission=Berechtigungen|permissions
Permissions=Berechtigungen|permissions
Share=Freigaben|shares
Shared=geteilt|shared
SharedWithMe=mit mir geteilt|shared with me
Version=Versionen|versions
Versions=Versionen|versions
Thumbnail=Vorschaubilder|thumbnails
Content=Inhalt|content
Team=Teams|teams
Teams=Teams|teams
Channel=Kanäle|channels
Channels=Kanäle|channels
PrimaryChannel=Standardkanal|primary channel
AllChannel=alle Kanäle|all channels
Chat=Chats|chats
Chats=Chats|chats
Reply=Antworten|replies
Replies=Antworten|replies
Tab=Registerkarten|tabs
InstalledApp=installierte Apps|installed apps
Schedule=Schichtplan|schedule
Shift=Schichten|shifts
OnlineMeeting=Online-Besprechungen|online meetings
AttendanceReport=Anwesenheitsberichte|attendance reports
Transcript=Transkripte|transcripts
Recording=Aufzeichnungen|recordings
CallRecord=Anrufprotokolle|call records
Teamwork=Teams-Einstellungen|Teams settings
Report=Berichte|reports
Reports=Berichte|reports
Usage=Nutzung|usage
Activity=Aktivitäten|activities
Security=Sicherheit|security
Alert=Warnungen|alerts
Alerts=Warnungen|alerts
Incident=Vorfälle|incidents
Incidents=Vorfälle|incidents
HuntingQuery=Suchabfragen (Advanced Hunting)|hunting queries
SecureScore=Secure Score (Sicherheitsbewertung)|Secure Score
SecureScoreControlProfile=Secure-Score-Maßnahmen|Secure Score controls
ThreatIntelligence=Bedrohungsinformationen|threat intelligence
AttackSimulation=Angriffssimulationen|attack simulations
Ediscovery=eDiscovery|eDiscovery
Case=Fälle|cases
Cases=Fälle|cases
Custodian=Verwahrer|custodians
Label=Bezeichnungen|labels
SensitivityLabel=Vertraulichkeitsbezeichnungen|sensitivity labels
RetentionLabel=Aufbewahrungsbezeichnungen|retention labels
Subscription=Abonnements|subscriptions
Subscriptions=Abonnements|subscriptions
ServiceAnnouncement=Dienstmeldungen|service announcements
HealthOverview=Dienststatus|service health
Issue=Probleme|issues
Print=Drucken|printing
Printer=Drucker|printers
PrintJob=Druckaufträge|print jobs
Education=Education|education
Class=Klassen|classes
School=Schulen|schools
Assignment=Zuweisungen|assignments
Assignments=Zuweisungen|assignments
Submission=Abgaben|submissions
Booking=Bookings|bookings
BookingBusiness=Bookings-Kalender|booking businesses
Appointment=Termine|appointments
Extension=Erweiterungen|extensions
Extensions=Erweiterungen|extensions
SchemaExtension=Schema-Erweiterungen|schema extensions
OpenTypeExtension=offene Erweiterungen|open extensions
Setting=Einstellungen|settings
Settings=Einstellungen|settings
Policy=Richtlinien|policies
Policies=Richtlinien|policies
Profile=Profile|profiles
Configuration=Konfiguration|configuration
Template=Vorlagen|templates
Templates=Vorlagen|templates
State=Status|state
States=Status|states
Status=Status|status
Statuses=Status|statuses
Summary=Zusammenfassung|summary
Summaries=Zusammenfassungen|summaries
Overview=Übersicht|overview
Detail=Details|details
Details=Details|details
Info=Informationen|info
Information=Informationen|information
Property=Eigenschaften|properties
Properties=Eigenschaften|properties
Attribute=Attribute|attributes
CustomSecurityAttribute=benutzerdefinierte Sicherheitsattribute|custom security attributes
Definition=Definitionen|definitions
Definitions=Definitionen|definitions
Category=Kategorien|categories
Categories=Kategorien|categories
Tag=Markierungen (Tags)|tags
Tags=Markierungen (Tags)|tags
Certificate=Zertifikate|certificates
Certificates=Zertifikate|certificates
Secret=Geheimnisse (Secrets)|secrets
Secrets=Geheimnisse (Secrets)|secrets
Key=Schlüssel|keys
Keys=Schlüssel|keys
Credential=Anmeldeinformationen|credentials
Credentials=Anmeldeinformationen|credentials
Password=Passwort|password
Token=Token|tokens
Session=Sitzungen|sessions
Sessions=Sitzungen|sessions
Request=Anträge|requests
Requests=Anträge|requests
Approval=Genehmigungen|approvals
Decision=Entscheidungen|decisions
Workflow=Workflows|workflows
Task=Aufgaben|tasks
Tasks=Aufgaben|tasks
Run=Ausführungen|runs
Runs=Ausführungen|runs
Job=Aufträge|jobs
Jobs=Aufträge|jobs
Operation=Vorgänge|operations
Operations=Vorgänge|operations
Action=Aktionen|actions
Result=Ergebnisse|results
Results=Ergebnisse|results
History=Verlauf|history
Log=Protokolle|logs
Logs=Protokolle|logs
Audit=Überwachung|audit
Insight=Einblicke|insights
Insights=Einblicke|insights
Recommendation=Empfehlungen|recommendations
Recommendations=Empfehlungen|recommendations
Health=Zustand|health
Connector=Connectoren|connectors
Connection=Verbindungen|connections
Connections=Verbindungen|connections
ExternalConnection=externe Verbindungen (Graph Connectors)|external connections (Graph connectors)
Notification=Benachrichtigungen|notifications
Comment=Kommentare|comments
Post=Beiträge|posts
Thread=Unterhaltungen|threads
Conversation=Unterhaltungen|conversations
Conversations=Unterhaltungen|conversations
Catalog=Kataloge|catalogs
Resource=Ressourcen|resources
Resources=Ressourcen|resources
Scope=Bereiche|scopes
Target=Ziele|targets
Source=Quellen|sources
Rule=Regeln|rules
Rules=Regeln|rules
Filter=Filter|filters
Location=Standorte|locations
Locations=Standorte|locations
Tenant=Mandant (Tenant)|tenant
Tenants=Mandanten (Tenants)|tenants
Partner=Partner|partners
Customer=Kunden|customers
Me=ich selbst (angemeldeter Benutzer)|me (signed-in user)
Delta=(nur Änderungen seit dem letzten Abruf)|(only changes since last call)
+Count=(Anzahl)|(count)
+Content=(Inhalt)|(content)
+Value=(Wert)|(value)
+ByRef=(Verknüpfung)|(reference)
+Ref=(Verknüpfung)|(reference)
+Delta=(nur Änderungen)|(changes only)
+Report=(Bericht)|(report)
+Overview=(Übersicht)|(overview)
+Summary=(Zusammenfassung)|(summary)
+Now=(sofort)|(now)
~Deleted=gelöscht|deleted
~Managed=verwaltet|managed
~Assigned=zugewiesen|assigned
~Registered=registriert|registered
~Owned=im Besitz|owned
~Created=erstellt|created
~Pending=ausstehend|pending
~Recent=zuletzt verwendet|recent
~Default=Standard|default
~Custom=benutzerdefiniert|custom
~Primary=primär|primary
~Active=aktiv|active
~Available=verfügbar|available
~Installed=installiert|installed
~Detected=erkannt|detected
~Imported=importiert|imported
~Scheduled=geplant|scheduled
~Shared=geteilt|shared
~Private=privat|private
~Public=öffentlich|public
~Virtual=virtuell|virtual
~Mobile=mobil|mobile
~Windows=Windows|Windows
~External=extern|external
~Federated=Verbund|federated
~Temporary=befristet|temporary
~Privileged=privilegiert|privileged
~Risky=riskant|risky
~Inbound=eingehend|inbound
~Outbound=ausgehend|outbound
VM=virtuelle Maschinen|virtual machines
VMs=virtuelle Maschinen|virtual machines
Vm=virtuelle Maschinen|virtual machines
VMSize=VM-Größen|VM sizes
VMExtension=VM-Erweiterungen|VM extensions
VMImage=VM-Images|VM images
VMRunCommand=Befehle in der VM ausführen|VM run commands
Vmss=VM-Skalierungsgruppen|VM scale sets
VmssVM=VMs einer Skalierungsgruppe|scale set VMs
ResourceGroup=Ressourcengruppen|resource groups
ResourceGroups=Ressourcengruppen|resource groups
ResourceLock=Ressourcensperren|resource locks
StorageAccount=Speicherkonten|storage accounts
StorageAccountKey=Speicherkonto-Schlüssel|storage account keys
StorageContainer=Blob-Container|blob containers
StorageBlob=Blobs (Dateien im Speicher)|blobs (stored files)
StorageBlobContent=Blob-Inhalt (Datei hoch-/runterladen)|blob content (upload/download)
StorageShare=Dateifreigaben (Azure Files)|file shares (Azure Files)
StorageFile=Dateien (Azure Files)|files (Azure Files)
StorageFileContent=Dateiinhalt (Azure Files)|file content (Azure Files)
StorageContext=Speicher-Verbindung|storage context
StorageTable=Tabellen (Speicher)|storage tables
StorageQueue=Warteschlangen (Speicher)|storage queues
Disk=Datenträger|disks
Snapshot=Snapshots|snapshots
Image=Images|images
Gallery=Galerien|galleries
AvailabilitySet=Verfügbarkeitsgruppen|availability sets
VirtualNetwork=virtuelle Netzwerke (VNets)|virtual networks (VNets)
VirtualNetworkSubnetConfig=Subnetze|subnets
VirtualNetworkPeering=VNet-Peerings|VNet peerings
VirtualNetworkGateway=VPN-Gateways|VPN gateways
VirtualNetworkGatewayConnection=VPN-Verbindungen|VPN connections
LocalNetworkGateway=lokale Netzwerk-Gateways|local network gateways
NetworkSecurityGroup=Netzwerksicherheitsgruppen (NSG)|network security groups (NSG)
NetworkSecurityRuleConfig=NSG-Regeln|NSG rules
NetworkInterface=Netzwerkkarten|network interfaces
PublicIpAddress=öffentliche IP-Adressen|public IP addresses
LoadBalancer=Load Balancer|load balancers
ApplicationGateway=Application Gateways|application gateways
Firewall=Firewalls|firewalls
FirewallPolicy=Firewall-Richtlinien|firewall policies
RouteTable=Routingtabellen|route tables
PrivateEndpoint=private Endpunkte|private endpoints
PrivateEndpointConnection=Verbindungen zu privaten Endpunkten|private endpoint connections
PrivateLinkService=Private-Link-Dienste|private link services
NatGateway=NAT-Gateways|NAT gateways
Bastion=Bastion|Bastion
DnsZone=DNS-Zonen|DNS zones
DnsRecordSet=DNS-Einträge|DNS records
PrivateDnsZone=private DNS-Zonen|private DNS zones
KeyVault=Key Vaults (Tresore)|key vaults
KeyVaultSecret=Geheimnisse im Key Vault|key vault secrets
KeyVaultKey=Schlüssel im Key Vault|key vault keys
KeyVaultCertificate=Zertifikate im Key Vault|key vault certificates
KeyVaultAccessPolicy=Zugriffsrichtlinien des Key Vaults|key vault access policies
WebApp=Web-Apps|web apps
WebAppSlot=Bereitstellungsslots|deployment slots
AppServicePlan=App-Service-Pläne|App Service plans
FunctionApp=Function Apps|function apps
SqlServer=SQL-Server (Azure)|SQL servers (Azure)
SqlDatabase=SQL-Datenbanken|SQL databases
SqlServerFirewallRule=SQL-Firewallregeln|SQL firewall rules
SqlElasticPool=SQL-Pools (elastisch)|SQL elastic pools
CosmosDBAccount=Cosmos-DB-Konten|Cosmos DB accounts
AksCluster=Kubernetes-Cluster (AKS)|Kubernetes clusters (AKS)
ContainerRegistry=Container-Registries|container registries
ContainerGroup=Container-Gruppen|container groups
AutomationAccount=Automation-Konten|Automation accounts
AutomationRunbook=Runbooks|runbooks
AutomationSchedule=Zeitpläne (Automation)|schedules (Automation)
AutomationVariable=Variablen (Automation)|variables (Automation)
AutomationCredential=Anmeldeinformationen (Automation)|credentials (Automation)
AutomationJob=Runbook-Aufträge|runbook jobs
RecoveryServicesVault=Recovery-Services-Tresore (Backup)|Recovery Services vaults (backup)
RecoveryServicesBackupItem=gesicherte Elemente|backup items
RecoveryServicesBackupJob=Backup-Aufträge|backup jobs
RecoveryServicesBackupProtectionPolicy=Backup-Richtlinien|backup policies
RecoveryServicesBackupRecoveryPoint=Wiederherstellungspunkte|recovery points
OperationalInsightsWorkspace=Log-Analytics-Arbeitsbereiche|Log Analytics workspaces
OperationalInsightsQuery=Log-Analytics-Abfragen (KQL)|Log Analytics queries (KQL)
Workspace=Arbeitsbereiche|workspaces
Workspaces=Arbeitsbereiche|workspaces
ActionGroup=Aktionsgruppen (wer bei Alarm benachrichtigt wird)|action groups
MetricAlertRuleV2=Metrik-Warnregeln|metric alert rules
ActivityLog=Aktivitätsprotokoll|activity log
DiagnosticSetting=Diagnoseeinstellungen|diagnostic settings
Metric=Metriken (Messwerte)|metrics
PolicyDefinition=Azure-Policy-Definitionen|policy definitions
PolicyAssignment=Azure-Policy-Zuweisungen|policy assignments
PolicyState=Policy-Einhaltung|policy compliance states
PolicyRemediation=Policy-Korrekturen|policy remediations
ManagementGroup=Verwaltungsgruppen|management groups
Context=Anmeldekontext (aktuelles Abo/Tenant)|context (current subscription/tenant)
AccessToken=Zugriffstoken|access tokens
ADUser=Entra-ID-Benutzer|Entra ID users
ADGroup=Entra-ID-Gruppen|Entra ID groups
ADGroupMember=Entra-ID-Gruppenmitglieder|Entra ID group members
ADServicePrincipal=Dienstprinzipale|service principals
ADApplication=App-Registrierungen|app registrations
ADSpCredential=Anmeldeinformationen des Dienstprinzipals|service principal credentials
ADAppCredential=Anmeldeinformationen der App|app credentials
UserAssignedIdentity=benutzerzugewiesene verwaltete Identitäten|user-assigned managed identities
WvdHostPool=AVD-Hostpools|AVD host pools
WvdSessionHost=AVD-Sitzungshosts|AVD session hosts
WvdApplicationGroup=AVD-Anwendungsgruppen|AVD application groups
WvdWorkspace=AVD-Arbeitsbereiche|AVD workspaces
WvdUserSession=AVD-Benutzersitzungen|AVD user sessions
Sku=Produktvarianten (SKUs)|SKUs
Quota=Kontingente|quotas
Billing=Abrechnung|billing
Invoice=Rechnungen|invoices
Budget=Budgets|budgets
Consumption=Verbrauch|consumption
TenantSite=Websites im Tenant|tenant sites
SiteCollection=Websitesammlungen|site collections
SiteCollectionAdmin=Websitesammlungs-Administratoren|site collection admins
SiteGroup=SharePoint-Gruppen|SharePoint groups
SiteUser=Website-Benutzer|site users
Web=SharePoint-Unterwebsites|SharePoint webs
SubWeb=Unterwebsites|subwebs
Folder=Ordner|folders
File=Dateien|files
Files=Dateien|files
FileVersion=Dateiversionen|file versions
FileSharingLink=Freigabelinks|sharing links
Navigation=Navigation|navigation
NavigationNode=Navigationslinks|navigation nodes
Field=Spalten (Felder)|fields
View=Ansichten|views
Feature=Features|features
Theme=Designs|themes
HubSite=Hub-Websites|hub sites
HomeSite=Startseite des Intranets (Home Site)|home site
RecycleBinItem=Papierkorb-Einträge|recycle bin items
RecycleBin=Papierkorb|recycle bin
StorageEntity=Speicher-Eigenschaften|storage entities
SearchConfiguration=Sucheinstellungen|search configuration
Microsoft365Group=Microsoft-365-Gruppen|Microsoft 365 groups
Microsoft365GroupMember=Mitglieder einer Microsoft-365-Gruppe|Microsoft 365 group members
Microsoft365GroupOwner=Besitzer einer Microsoft-365-Gruppe|Microsoft 365 group owners
AzureADUser=Entra-ID-Benutzer|Entra ID users
AzureADGroup=Entra-ID-Gruppen|Entra ID groups
AzureADGroupMember=Entra-ID-Gruppenmitglieder|Entra ID group members
AzureADApp=App-Registrierungen|app registrations
TeamsTeam=Teams|teams
TeamsChannel=Teams-Kanäle|Teams channels
TeamsUser=Teams-Mitglieder|Teams members
TeamsTab=Teams-Registerkarten|Teams tabs
ContainerType=Containertypen (SharePoint Embedded)|container types (SharePoint Embedded)
Flow=Power-Automate-Flows|Power Automate flows
PowerApp=Power Apps|Power Apps
PowerPlatformEnvironment=Power-Platform-Umgebungen|Power Platform environments
Search=Suche|search
UnifiedAuditLog=einheitliches Überwachungsprotokoll|unified audit log
MessageTrace=Nachrichtenverfolgung|message trace
MessageTraceV2=Nachrichtenverfolgung|message trace
MailboxPermission=Postfachberechtigungen (Vollzugriff)|mailbox permissions (full access)
MailboxFolderPermission=Ordnerberechtigungen im Postfach|mailbox folder permissions
MailboxStatistics=Postfachstatistik (Größe, Anzahl)|mailbox statistics (size, count)
MailboxFolderStatistics=Ordnerstatistik im Postfach|mailbox folder statistics
MailboxAutoReplyConfiguration=Abwesenheitsnotiz|automatic replies (out of office)
MailboxRegionalConfiguration=Sprache und Zeitzone des Postfachs|mailbox language and time zone
MailboxCalendarConfiguration=Kalendereinstellungen des Postfachs|mailbox calendar settings
RecipientPermission=Senden-als-Berechtigungen|send-as permissions
DistributionGroup=Verteilerlisten|distribution groups
DistributionGroupMember=Mitglieder der Verteilerliste|distribution group members
DynamicDistributionGroup=dynamische Verteilerlisten|dynamic distribution groups
UnifiedGroup=Microsoft-365-Gruppen|Microsoft 365 groups
UnifiedGroupLinks=Mitglieder/Besitzer der Microsoft-365-Gruppe|Microsoft 365 group links
Recipient=Empfänger|recipients
MailUser=E-Mail-Benutzer|mail users
MailContact=E-Mail-Kontakte|mail contacts
TransportRule=Nachrichtenflussregeln (Transportregeln)|mail flow (transport) rules
InboxRule=Posteingangsregeln|inbox rules
AcceptedDomain=akzeptierte Domänen|accepted domains
RemoteDomain=Remotedomänen|remote domains
InboundConnector=eingehende Connectoren|inbound connectors
OutboundConnector=ausgehende Connectoren|outbound connectors
HostedContentFilterPolicy=Spamfilter-Richtlinien|spam filter policies
HostedOutboundSpamFilterPolicy=Richtlinien für ausgehenden Spam|outbound spam policies
MalwareFilterPolicy=Malware-Filter-Richtlinien|malware filter policies
AntiPhishPolicy=Anti-Phishing-Richtlinien|anti-phishing policies
SafeLinksPolicy=Safe-Links-Richtlinien|Safe Links policies
SafeAttachmentPolicy=Safe-Attachments-Richtlinien|Safe Attachments policies
QuarantineMessage=Nachrichten in Quarantäne|quarantined messages
RetentionPolicy=Aufbewahrungsrichtlinien|retention policies
MobileDevice=Mobilgeräte (ActiveSync)|mobile devices (ActiveSync)
CASMailbox=Zugriffsprotokolle des Postfachs (OWA, IMAP …)|mailbox client access (OWA, IMAP …)
OrganizationConfig=Organisationseinstellungen|organisation settings
AdminAuditLogConfig=Einstellungen der Admin-Überwachung|admin audit log settings
CsOnlineUser=Teams-Benutzer (Telefonie)|Teams users (calling)
OnlineUser=Teams-Benutzer|Teams users
PhoneNumberAssignment=Telefonnummer-Zuweisungen|phone number assignments
TeamsCallingPolicy=Anrufrichtlinien|calling policies
TeamsMeetingPolicy=Besprechungsrichtlinien|meeting policies
TeamsMessagingPolicy=Chat-Richtlinien|messaging policies
TeamsAppPermissionPolicy=App-Berechtigungsrichtlinien|app permission policies
TeamsAppSetupPolicy=App-Einrichtungsrichtlinien|app setup policies
CallQueue=Anrufwarteschlangen|call queues
AutoAttendant=Telefonzentralen (Auto Attendant)|auto attendants
TeamUser=Team-Mitglieder|team members
TeamChannel=Team-Kanäle|team channels
TeamChannelUser=Kanal-Mitglieder|channel members
Win32App=Win32-Apps|Win32 apps
Win32AppAssignment=Zuweisungen der Win32-App|Win32 app assignments
Win32AppPackage=Win32-App-Paket (.intunewin)|Win32 app package (.intunewin)
// --- allgemeine Einzelwörter (damit auch lange Graph-/Azure-Namen lesbar werden) ---
-By=|
-To=|
-For=|
-With=|
-In=|
-From=|
-Of=|
-And=|
-As=|
-On=|
Identity=Identität|identity
IdentityGovernance=Identitätsverwaltung (Governance)|identity governance
Governance=Governance (Zugriffsverwaltung)|governance
Extended=erweitert|extended
ExtendedProperty=erweiterte Eigenschaften|extended properties
SingleValueExtendedProperty=erweiterte Eigenschaften (Einzelwert)|single-value extended properties
MultiValueExtendedProperty=erweiterte Eigenschaften (Mehrfachwert)|multi-value extended properties
Object=Objekte|objects
Directory=Verzeichnis|directory
Instance=Instanzen (Einzeltermine)|instances
Section=Abschnitte|sections
SectionGroup=Abschnittsgruppen|section groups
App=Apps|apps
Apps=Apps|apps
AppMgt=Intune-App-Verwaltung|Intune app management
DeviceAppMgt=Intune-App-Verwaltung|Intune app management
Mgt=Verwaltung|management
TermStore=Begriffsspeicher (Taxonomie)|term store (taxonomy)
Term=Begriffe|terms
Set=Gruppe/Satz|set
Compliance=Compliance (Regeltreue)|compliance
Network=Netzwerk|network
Authentication=Anmeldung/Authentifizierung|authentication
Multi=mehrfach|multi
Link=Links|links
Links=Links|links
Single=einzeln|single
Synchronization=Synchronisierung|synchronization
ML=Machine Learning|machine learning
DocumentSet=Dokumentensätze|document sets
Document=Dokumente|documents
Role=Rollen|roles
Roles=Rollen|roles
Relationship=Beziehungen|relationships
Relation=Beziehungen|relations
Upload=Hochladen|upload
UploadSession=Upload-Sitzung|upload session
Endpoint=Endpunkte|endpoints
Management=Verwaltung|management
Communication=Kommunikation (Anrufe/Besprechungen)|communications (calls/meetings)
Call=Anrufe|calls
Participant=Teilnehmer|participants
Comanaged=co-verwaltet (Intune + ConfigMgr)|co-managed (Intune + ConfigMgr)
ComanagedDevice=co-verwaltete Geräte|co-managed devices
Outlook=Outlook|Outlook
Hosted=gehostet|hosted
Data=Daten|data
Financial=Finanzen|financials
Company=Firma|company
Picture=Bilder|pictures
Monitor=Überwachung|monitor
Grid=Grid|grid
Stage=Phasen|stages
Processing=Verarbeitung|processing
Service=Dienste|services
Services=Dienste|services
Collection=Sammlungen|collections
IoT=IoT (vernetzte Geräte)|IoT (connected devices)
Iot=IoT (vernetzte Geräte)|IoT (connected devices)
Hub=Hubs|hubs
Migration=Migrationen|migrations
Connected=verbunden|connected
EBook=E-Books|e-books
Graph=Graph|Graph
Config=Konfiguration|configuration
Operational=Betriebs-|operational
Rollout=Rollout (Verteilung)|rollout
Deployment=Bereitstellungen|deployments
OnPremise=lokal (On-Premises)|on-premises
OnPremises=lokal (On-Premises)|on-premises
Publishing=Veröffentlichung|publishing
Experience=Erlebnis|experience
Analytic=Analysen|analytics
Analytics=Analysen|analytics
UserExperienceAnalytic=Endpunktanalyse (Benutzererfahrung)|endpoint analytics
UserExperienceAnalytics=Endpunktanalyse (Benutzererfahrung)|endpoint analytics
ContainerApp=Container-Apps|container apps
CloudPc=Cloud-PCs (Windows 365)|Cloud PCs (Windows 365)
VirtualEndpoint=Windows 365 (Cloud-PCs)|Windows 365 (Cloud PCs)
Unified=vereinheitlicht|unified
HD=HDInsight|HDInsight
Allowed=erlaubt|allowed
Type=Typen|types
Types=Typen|types
Agent=Agenten|agents
WindowHelloForBusinessMethod=Windows Hello for Business|Windows Hello for Business
WindowsHelloForBusinessMethod=Windows Hello for Business|Windows Hello for Business
All=alle|all
DevCenter=Dev Center|Dev Center
Protection=Schutz|protection
AppProtection=App-Schutz|app protection
ApiManagement=API Management|API Management
Interval=Zeitraum|interval
Id=ID|ID
Localization=Übersetzungen|localizations
Window=Fenster|window
ServiceFabric=Service Fabric|Service Fabric
Reaction=Reaktionen|reactions
Registration=Registrierungen|registrations
Troubleshooting=Fehlersuche|troubleshooting
Automation=Automatisierung|automation
Delete=Löschen|delete
Url=Adressen (URL)|URLs
Admin=Admin|admin
Intent=Sicherheitsbaselines (Intents)|intents
Published=veröffentlicht|published
Permanent=endgültig|permanent
Agreement=Vereinbarungen|agreements
Cluster=Cluster|clusters
Access=Zugriff|access
Schema=Schema|schema
Reauthorize=neu autorisieren|reauthorize
Bucket=Buckets|buckets
Email=E-Mail|e-mail
Language=Sprachen|languages
Payment=Zahlungen|payments
Authority=Zertifizierungsstellen|authorities
LegalHold=gesetzliche Aufbewahrung|legal holds
People=Personen|people
Command=Befehle|commands
Malware=Schadsoftware|malware
Eligibility=Berechtigung (berechtigt)|eligibility
Currency=Währungen|currencies
Change=Änderungen|changes
DataLake=Data Lake|Data Lake
Static=statisch|static
Rubric=Bewertungsschemata|rubrics
Storage=Speicher|storage
Classification=Klassifizierung|classification
Baseline=Baselines (Vorlagen)|baselines
Open=offen|open
TimeOff=Abwesenheiten|time off
Environment=Umgebungen|environments
Copy=Kopie|copy
Performance=Leistung|performance
Routing=Weiterleitung|routing
Provider=Anbieter|providers
Marketplace=Marketplace|Marketplace
Exception=Ausnahmen|exceptions
Occurrence=Vorkommen|occurrences
Purchase=Einkäufe|purchases
Sale=Verkäufe|sales
Invoice=Rechnungen|invoices
Order=Bestellungen|orders
Vendor=Lieferanten|vendors
Parent=übergeordnet|parent
Picture2=Bilder|pictures
Consent=Einwilligungen|consents
Client=Clients|clients
Server=Server|servers
Database=Datenbanken|databases
Account=Konten|accounts
Accounts=Konten|accounts
Pool=Pools|pools
Plan=Pläne|plans
Package=Pakete|packages
Pc=PCs|PCs
Mobile=mobil|mobile
Android=Android|Android
Ios=iOS|iOS
IOS=iOS|iOS
MacOS=macOS|macOS
Mac=Mac|Mac
Windows=Windows|Windows
Win32=Win32|Win32
Window10=Windows 10|Windows 10
Lob=Branchen-Apps (LOB)|line-of-business apps
Store=Store|store
Vpp=Apple-VPP|Apple VPP
Zebra=Zebra|Zebra
Chrome=Chrome|Chrome
ChromeOS=ChromeOS|ChromeOS
Firmware=Firmware|firmware
Hardware=Hardware|hardware
Software=Software|software
Update=Updates|updates
Updates=Updates|updates
Quality=Qualität|quality
Driver=Treiber|drivers
Health=Zustand|health
Script=Skripte|scripts
Scripts=Skripte|scripts
Remediation=Korrekturen|remediations
Telemetry=Telemetrie|telemetry
Inventory=Inventar|inventory
Enrollment=Registrierung (Enrollment)|enrollment
Notification=Benachrichtigungen|notifications
Template2=Vorlagen|templates
Intent2=Intents|intents
Group2=Gruppen|groups
Conditional=bedingt|conditional
Named=benannt|named
Risk=Risiko|risk
Risky=riskant|risky
Prevention=Vorbeugung|prevention
Threat=Bedrohungen|threats
Defender=Defender|Defender
Sentinel=Sentinel|Sentinel
Vulnerability=Schwachstellen|vulnerabilities
Attack=Angriffe|attacks
Simulation=Simulationen|simulations
Training=Schulungen|trainings
Sensitivity=Vertraulichkeit|sensitivity
Retention=Aufbewahrung|retention
Record=Datensätze|records
Records=Datensätze|records
Export=Export|export
Import=Import|import
Backup=Sicherungen|backups
Restore=Wiederherstellungen|restores
Recovery=Wiederherstellung|recovery
Replication=Replikation|replication
Failover=Failover (Umschaltung)|failover
Snapshot2=Snapshots|snapshots
Volume=Volumes|volumes
Share2=Freigaben|shares
Blob=Blobs (Dateien)|blobs (files)
Container=Container|containers
Queue=Warteschlangen|queues
Table=Tabellen|tables
Gateway=Gateways|gateways
Vpn=VPN|VPN
Express=Express|Express
ExpressRoute=ExpressRoute (Standleitung)|ExpressRoute (private line)
Circuit=Leitungen|circuits
Peering=Peerings|peerings
Route=Routen|routes
Subnet=Subnetze|subnets
Ip=IP|IP
IP=IP|IP
Address=Adressen|addresses
Dns=DNS|DNS
Zone=Zonen|zones
Front=Front|front
Door=Door|door
FrontDoor=Front Door|Front Door
Cdn=CDN|CDN
Waf=Web Application Firewall|web application firewall
Load=Last|load
Balancer=Verteiler (Load Balancer)|balancer
Probe=Prüfungen|probes
Backend=Backend|backend
Frontend=Frontend|frontend
Listener=Listener|listeners
Rule2=Regeln|rules
Sql=SQL|SQL
Cosmos=Cosmos|Cosmos
CosmosDB=Cosmos DB|Cosmos DB
Mongo=MongoDB|MongoDB
MongoDB=MongoDB|MongoDB
Redis=Redis|Redis
Postgre=PostgreSQL|PostgreSQL
PostgreSql=PostgreSQL|PostgreSQL
MySql=MySQL|MySQL
Synapse=Synapse|Synapse
Kusto=Kusto (Data Explorer)|Kusto (Data Explorer)
Spark=Spark|Spark
Notebook2=Notizbücher|notebooks
Pipeline=Pipelines|pipelines
Trigger=Auslöser|triggers
Dataset=Datensätze|datasets
Function=Funktionen|functions
Functions=Funktionen|functions
Logic=Logik|logic
Kubernetes=Kubernetes|Kubernetes
Aks=AKS (Kubernetes)|AKS (Kubernetes)
Node=Knoten|nodes
Arc=Arc|Arc
Machine=Maschinen|machines
Machines=Maschinen|machines
Extension2=Erweiterungen|extensions
Maintenance=Wartung|maintenance
Configuration2=Konfiguration|configuration
Assignment2=Zuweisungen|assignments
Deny=Verweigerungen|denies
Blueprint=Blueprints|blueprints
Lock=Sperren|locks
Cost=Kosten|costs
Budget2=Budgets|budgets
Price=Preise|prices
Reservation=Reservierungen|reservations
Savings=Einsparungen|savings
Advisor=Advisor (Empfehlungen)|advisor
Insights2=Einblicke|insights
Diagnostic=Diagnose|diagnostics
Metrics=Metriken|metrics
Alert3=Warnungen|alerts
Workbook=Arbeitsmappen|workbooks
Dashboard=Dashboards|dashboards
Cognitive=KI-Dienste (Cognitive Services)|AI services (Cognitive Services)
OpenAi=Azure OpenAI|Azure OpenAI
Search2=Suche|search
Bot=Bots|bots
Relay=Relay|relay
SignalR=SignalR|SignalR
EventGrid=Event Grid|Event Grid
EventHub=Event Hubs|Event Hubs
ServiceBus=Service Bus|Service Bus
Topic=Themen|topics
Subscription2=Abonnements|subscriptions
Namespace=Namespaces|namespaces
Desktop=Desktop|desktop
Host=Hosts|hosts
Session2=Sitzungen|sessions
Image2=Images|images
Gallery2=Galerien|galleries
Lab=Labs|labs
Bastion2=Bastion|Bastion
Batch=Batch|batch
Quota2=Kontingente|quotas
Usage3=Nutzung|usage
Owner2=Besitzer|owners
Planner2=Planner|Planner
Teamwork2=Teams|Teams
Shift2=Schichten|shifts
Meeting=Besprechungen|meetings
Webinar=Webinare|webinars
Townhall=Townhalls (Großveranstaltungen)|town halls
Registrant=Anmeldungen|registrants
Presence2=Anwesenheit|presence
Mention=Erwähnungen|mentions
Pinned=angeheftet|pinned
Hosted2=gehostet|hosted
Content2=Inhalt|content
Thumbnail2=Vorschaubilder|thumbnails
Follow=folgen|follow
Following=gefolgt|following
Activity2=Aktivitäten|activities
Analytics2=Analysen|analytics
Workbook2=Arbeitsmappen (Excel)|workbooks (Excel)
Worksheet=Arbeitsblätter (Excel)|worksheets (Excel)
Range=Bereiche (Excel)|ranges (Excel)
Chart=Diagramme|charts
Cell=Zellen|cells
Row=Zeilen|rows
Bundle=Bündel|bundles
Special=besondere Ordner|special folders
Recent=zuletzt verwendet|recent
Preview=Vorschau|preview
Checkout=Auschecken|checkout
Checkin=Einchecken|checkin
Retention2=Aufbewahrung|retention
Search3=Suche|search
Acronym=Abkürzungen|acronyms
Bookmark=Lesezeichen|bookmarks
Qna=Fragen & Antworten|Q&A
Answer=Antworten|answers
Question=Fragen|questions
Sponsor=Sponsoren|sponsors
Guest=Gäste|guests
Invite=Einladungen|invitations
Partner2=Partner|partners
Billing2=Abrechnung|billing
Reconciliation=Abgleich|reconciliation
Admin2=Admin|admin
Pending=ausstehend|pending
Approved=genehmigt|approved
Approval2=Genehmigungen|approvals
Stage2=Phasen|stages
Step=Schritte|steps
Instance2=Instanzen|instances
Schedule2=Zeitpläne|schedules
Scheduled=geplant|scheduled
Window2=Fenster|windows
Lifecycle=Lebenszyklus|lifecycle
Expiration=Ablauf|expiration
Expiry=Ablauf|expiry
Default=Standard|default
Custom=benutzerdefiniert|custom
Callout=Callouts|callouts
Extension3=Erweiterungen|extensions
`;

  /* Aktionen in Invoke-…-Befehlen (und als erster Namensteil) */
  const ACTIONS = `
Retire=Gerät außer Betrieb nehmen (Firmendaten entfernen)|retire device (remove company data)|2
Wipe=Gerät auf Werkseinstellungen zurücksetzen (alles löschen)|wipe device (factory reset)|2
CleanWindowsDevice=Windows-Gerät bereinigen (Apps/Daten entfernen)|clean Windows device|2
Clean=bereinigen (Daten entfernen)|clean (remove data)|2
Reprovision=neu bereitstellen|reprovision|1
Deprovision=Bereitstellung entfernen|deprovision|2
SyncDevice=Gerät synchronisieren (Richtlinien holen)|sync device|1
Sync=synchronisieren|sync|1
RebootNow=sofort neu starten|reboot now|1
Reboot=neu starten|reboot|1
ShutDown=herunterfahren|shut down|1
Shutdown=herunterfahren|shut down|1
LocateDevice=Gerät orten|locate device|0
Locate=orten|locate|0
RemoteLock=Gerät sperren|remote lock|1
Lock=sperren|lock|1
ResetPasscode=Gerätecode zurücksetzen|reset passcode|1
RotateBitLockerKeys=BitLocker-Schlüssel erneuern|rotate BitLocker keys|1
RotateLocalAdminPassword=lokales Admin-Passwort (LAPS) erneuern|rotate local admin password (LAPS)|1
Rotate=erneuern|rotate|1
WindowsDefenderScan=Defender-Virenscan starten|start Defender scan|0
WindowsDefenderUpdateSignature=Defender-Virendefinitionen aktualisieren|update Defender signatures|0
BypassActivationLock=Aktivierungssperre umgehen|bypass activation lock|1
DisableLostMode=Modus „Verloren“ beenden|disable lost mode|1
EnableLostMode=Modus „Verloren“ aktivieren|enable lost mode|1
PlayLostModeSound=Ton am verlorenen Gerät abspielen|play lost mode sound|0
LogoutSharedAppleDeviceActiveUser=Benutzer vom geteilten iPad abmelden|log out shared iPad user|1
Logout=abmelden|log out|1
Accept=annehmen|accept|1
Decline=ablehnen|decline|1
TentativelyAccept=mit Vorbehalt annehmen|tentatively accept|1
Forward=weiterleiten|forward|1
Reply=antworten|reply|1
ReplyAll=allen antworten|reply all|1
Upload=hochladen|upload|1
Download=herunterladen|download|0
Dismiss=verwerfen/schließen|dismiss|1
Snooze=zurückstellen (Erinnerung)|snooze|0
Mark=markieren|mark|1
Archive=archivieren|archive|1
Unarchive=aus dem Archiv holen|unarchive|1
Preview=Vorschau erstellen|preview|0
Invite=einladen|invite|1
Checkin=einchecken|check in|1
Checkout=auschecken|check out|1
Follow=folgen|follow|0
Unfollow=nicht mehr folgen|unfollow|0
Extract=extrahieren|extract|0
Deactivate=deaktivieren|deactivate|1
Reactivate=wieder aktivieren|reactivate|1
Reenable=wieder aktivieren|re-enable|1
Retry=erneut versuchen|retry|1
Scan=scannen|scan|0
Schedule=planen|schedule|1
Parse=auswerten|parse|0
Redirect=umleiten|redirect|1
Reassign=neu zuweisen|reassign|1
Return=zurückgeben|return|1
Subscribe=abonnieren|subscribe|1
Unsubscribe=Abo beenden|unsubscribe|1
Create=erstellen|create|1
Mute=stummschalten|mute|1
Play=abspielen|play|0
Execute=ausführen|execute|1
Share=teilen/freigeben|share|1
Unassign=Zuweisung entfernen|unassign|1
Abort=abbrechen|abort|1
Enroll=registrieren|enroll|1
Query=abfragen|query|0
Troubleshoot=Fehler untersuchen|troubleshoot|0
Estimate=schätzen|estimate|0
Reopen=wieder öffnen|reopen|1
Provision=bereitstellen|provision|1
Begin=beginnen|begin|1
Override=überschreiben|override|1
Summarize=zusammenfassen|summarize|0
Renew=verlängern|renew|1
Postpone=verschieben|postpone|1
SoftDelete=vorläufig löschen (Papierkorb)|soft delete|2
Filter=filtern|filter|0
Excuse=entschuldigen|excuse|1
Unsubmit=Abgabe zurückziehen|unsubmit|1
Submit=abgeben|submit|1
Clock=stempeln|clock|1
Batch=mehrere auf einmal|batch|1
Bulk=mehrere auf einmal|bulk|1
`;

  function parseTable(txt, withRisk) {
    const out = {};
    txt.split('\n').forEach(line => {
      line = line.trim();
      if (!line || line.startsWith('//')) return;
      const eq = line.indexOf('=');
      if (eq < 1) return;
      let key = line.slice(0, eq);
      const parts = line.slice(eq + 1).split('|');
      let kind = 'n';
      if (key[0] === '-') { kind = 'skip'; key = key.slice(1); }
      else if (key[0] === '~') { kind = 'mod'; key = key.slice(1); }
      else if (key[0] === '+') { kind = 'suf'; key = key.slice(1); }
      const e = { de: parts[0], en: parts[1] || parts[0], kind };
      if (withRisk) e.r = +(parts[2] || 0);
      if (!/^(Fido2|OAuth2|Oauth2|Win32|MetricAlertRuleV2|MessageTraceV2|Window10|B2C|B2X)/.test(key)) key = key.replace(/\d+$/, '');
      if (kind === 'suf') out['+' + key] = e;
      else if (kind === 'mod') out['~' + key] = e;
      else if (!out[key]) out[key] = e;
    });
    return out;
  }
  CL.words = parseTable(WORDS);
  CL.actions = parseTable(ACTIONS, true);

  /* Graph-Berechtigungen (Scopes) wie 'GroupMember.Read.All' */
  CL.scopeResources = {
    User: ['Benutzer', 'users'], Group: ['Gruppen', 'groups'], GroupMember: ['Gruppenmitglieder', 'group members'], Directory: ['das ganze Verzeichnis (Entra ID)', 'the whole directory (Entra ID)'],
    Device: ['Geräte', 'devices'], Application: ['App-Registrierungen', 'app registrations'], AppRoleAssignment: ['App-Rollen-Zuweisungen', 'app role assignments'],
    RoleManagement: ['Admin-Rollen', 'admin roles'], Policy: ['Richtlinien', 'policies'], AuditLog: ['Überwachungsprotokolle', 'audit logs'], Reports: ['Berichte', 'reports'],
    Mail: ['E-Mails', 'mail'], MailboxSettings: ['Postfacheinstellungen', 'mailbox settings'], Calendars: ['Kalender', 'calendars'], Contacts: ['Kontakte', 'contacts'],
    Files: ['Dateien (OneDrive/SharePoint)', 'files (OneDrive/SharePoint)'], Sites: ['SharePoint-Websites', 'SharePoint sites'], Notes: ['OneNote', 'OneNote'], Tasks: ['Aufgaben', 'tasks'],
    Team: ['Teams', 'teams'], TeamMember: ['Team-Mitglieder', 'team members'], Channel: ['Kanäle', 'channels'], ChannelMessage: ['Kanalnachrichten', 'channel messages'], Chat: ['Chats', 'chats'], TeamSettings: ['Team-Einstellungen', 'team settings'],
    DeviceManagementManagedDevices: ['Intune-Geräte', 'Intune devices'], DeviceManagementConfiguration: ['Intune-Konfiguration (Profile, Richtlinien)', 'Intune configuration (profiles, policies)'],
    DeviceManagementApps: ['Intune-Apps', 'Intune apps'], DeviceManagementServiceConfig: ['Intune-Diensteinstellungen (z. B. Registrierung)', 'Intune service configuration'], DeviceManagementRBAC: ['Intune-Rollen', 'Intune roles'],
    BitlockerKey: ['BitLocker-Schlüssel', 'BitLocker keys'], UserAuthenticationMethod: ['Anmeldemethoden (MFA) der Benutzer', 'users’ authentication methods (MFA)'], IdentityRiskyUser: ['riskante Benutzer', 'risky users'],
    Organization: ['Organisationsdaten', 'organisation data'], Domain: ['Domänen', 'domains'], Presence: ['Anwesenheitsstatus', 'presence'], OnlineMeetings: ['Online-Besprechungen', 'online meetings'],
    SecurityEvents: ['Sicherheitsereignisse', 'security events'], SecurityIncident: ['Sicherheitsvorfälle', 'security incidents'], ServiceHealth: ['Dienststatus', 'service health'], ServiceMessage: ['Dienstmeldungen', 'service messages'],
    PrivilegedAccess: ['privilegierter Zugriff (PIM)', 'privileged access (PIM)'], EntitlementManagement: ['Berechtigungsverwaltung', 'entitlement management'], AccessReview: ['Zugriffsüberprüfungen', 'access reviews'],
    LicenseAssignment: ['Lizenzzuweisungen', 'licence assignments'], Agreement: ['Nutzungsbedingungen', 'terms of use'], People: ['Personen', 'people'], Bookings: ['Bookings', 'Bookings']
  };
  CL.scopeRights = {
    Read: ['lesen', 'read'], ReadBasic: ['Grunddaten lesen', 'read basic info'], ReadWrite: ['lesen UND ändern', 'read AND change'], Write: ['ändern', 'write'],
    Send: ['senden', 'send'], Manage: ['verwalten', 'manage'], 'PrivilegedOperations': ['privilegierte Aktionen ausführen', 'run privileged operations'], AccessAsUser: ['im Namen des Benutzers zugreifen', 'access as the user']
  };
  CL.scopeTargets = {
    All: ['– alle im Tenant', '– everything in the tenant'], Shared: ['– auch freigegebene', '– including shared'], OwnedBy: ['– nur eigene', '– only own'], Selected: ['– nur ausgewählte', '– only selected'],
    Hidden: ['– auch ausgeblendete', '– including hidden'], AppFolder: ['– nur im App-Ordner', '– only in the app folder'], Directory: ['– im Verzeichnis', '– in the directory'], ReadWrite: ['', '']
  };

  /* Parameter, die bei Cloud-Befehlen oft vorkommen */
  CL.params = {
    All: { sw: true, de: 'alle Ergebnisse holen (nicht nur die erste Seite)', en: 'get all results (not just the first page)' },
    Top: { de: 'höchstens so viele Ergebnisse', en: 'at most this many results' },
    Search: { de: 'Suchbegriff', en: 'search term' },
    SearchString: { de: 'Suchbegriff (Anfang des Namens)', en: 'search term (start of the name)' },
    ConsistencyLevel: { de: 'erweiterte Abfragen erlauben (meist „eventual“)', en: 'allow advanced queries (usually "eventual")' },
    CountVariable: { de: 'Anzahl der Treffer in dieser Variable speichern', en: 'store the number of results in this variable' },
    BodyParameter: { de: 'alle Angaben auf einmal als Sammlung (z. B. @{ … })', en: 'all values at once as a collection (e.g. @{ … })' },
    Scopes: { de: 'welche Berechtigungen bei der Anmeldung angefragt werden', en: 'which permissions are requested at sign-in' },
    TenantId: { de: 'welcher Mandant (Tenant) – also welche Firma in der Cloud', en: 'which tenant – i.e. which organisation in the cloud' },
    ClientId: { de: 'ID der App-Registrierung, mit der man sich anmeldet', en: 'ID of the app registration used to sign in' },
    ApplicationId: { de: 'ID der App-Registrierung', en: 'ID of the app registration' },
    AppId: { de: 'ID der App-Registrierung', en: 'ID of the app registration' },
    CertificateThumbprint: { de: 'Fingerabdruck des Zertifikats für die Anmeldung', en: 'thumbprint of the certificate used to sign in' },
    ClientSecretCredential: { de: 'geheimer App-Schlüssel für die Anmeldung', en: 'app secret used to sign in' },
    Identity: { de: 'welches Objekt (z. B. Name, E-Mail oder ID)', en: 'which object (e.g. name, e-mail or ID)' },
    UseDeviceAuthentication: { sw: true, de: 'Anmeldung mit Code auf einem anderen Gerät', en: 'sign in with a code on another device' },
    UseDeviceCode: { sw: true, de: 'Anmeldung mit Code auf einem anderen Gerät', en: 'sign in with a code on another device' },
    Interactive: { sw: true, de: 'Anmeldung im Browserfenster', en: 'sign in through a browser window' },
    ManagedIdentity: { sw: true, de: 'mit der verwalteten Identität anmelden (ohne Passwort)', en: 'sign in with the managed identity (no password)' },
    NoWelcome: { sw: true, de: 'ohne Begrüßungstext', en: 'without welcome text' },
    Environment: { de: 'welche Cloud (z. B. Global, USGov, China)', en: 'which cloud (e.g. Global, USGov, China)' },
    SubscriptionId: { de: 'welches Azure-Abonnement', en: 'which Azure subscription' },
    Subscription: { de: 'welches Azure-Abonnement', en: 'which Azure subscription' },
    ResourceGroupName: { de: 'Ressourcengruppe (Ordner für Azure-Ressourcen)', en: 'resource group (folder for Azure resources)' },
    Location: { de: 'Azure-Region (z. B. westeurope, germanywestcentral)', en: 'Azure region (e.g. westeurope)' },
    VMName: { de: 'Name der virtuellen Maschine', en: 'name of the virtual machine' },
    VaultName: { de: 'Name des Key Vaults (Tresors)', en: 'name of the key vault' },
    SecretValue: { de: 'der geheime Wert (als geschützter Text)', en: 'the secret value (as protected text)' },
    Url: { de: 'Adresse der SharePoint-Website', en: 'address of the SharePoint site' },
    Site: { de: 'SharePoint-Website', en: 'SharePoint site' },
    ResultSize: { de: 'wie viele Ergebnisse (Unlimited = alle)', en: 'how many results (Unlimited = all)' },
    AccessRights: { de: 'welche Rechte (z. B. FullAccess = Vollzugriff)', en: 'which rights (e.g. FullAccess)' },
    AutoMapping: { de: 'Postfach automatisch in Outlook einblenden ($true/$false)', en: 'show the mailbox automatically in Outlook ($true/$false)' },
    Trustee: { de: 'wer die Berechtigung bekommt', en: 'who gets the permission' },
    PrimarySmtpAddress: { de: 'Haupt-E-Mail-Adresse', en: 'primary e-mail address' },
    UserPrincipalName: { de: 'Anmeldename (sieht aus wie eine E-Mail-Adresse)', en: 'sign-in name (looks like an e-mail address)' },
    ShowBanner: { de: 'Startmeldung anzeigen ($false = aus)', en: 'show start banner ($false = off)' },
    GroupId: { de: 'ID der Gruppe', en: 'ID of the group' },
    UserId: { de: 'welcher Benutzer (ID oder Anmeldename)', en: 'which user (ID or sign-in name)' },
    DeviceId: { de: 'ID des Geräts', en: 'ID of the device' },
    ObjectId: { de: 'ID des Objekts', en: 'ID of the object' },
    DirectoryObjectId: { de: 'ID des Verzeichnisobjekts (z. B. Benutzer)', en: 'ID of the directory object (e.g. user)' },
    ManagedDeviceId: { de: 'ID des verwalteten Geräts (Intune)', en: 'ID of the managed device (Intune)' },
    ServicePrincipalId: { de: 'ID des Dienstprinzipals', en: 'ID of the service principal' },
    AddLicenses: { de: 'Lizenzen, die hinzugefügt werden', en: 'licences to add' },
    RemoveLicenses: { de: 'Lizenzen, die entfernt werden', en: 'licences to remove' },
    PasswordProfile: { de: 'Passwort-Einstellungen (Startpasswort, beim nächsten Login ändern …)', en: 'password settings (initial password, change at next sign-in …)' },
    AccountEnabled: { de: 'Konto aktiv ($true) oder gesperrt ($false)', en: 'account enabled ($true) or blocked ($false)' },
    MailEnabled: { de: 'Gruppe hat eine E-Mail-Adresse', en: 'group has an e-mail address' },
    SecurityEnabled: { de: 'Sicherheitsgruppe (für Berechtigungen)', en: 'security group (for permissions)' },
    MailNickname: { de: 'E-Mail-Kurzname (Teil vor dem @)', en: 'mail nickname (part before the @)' },
    GroupTypes: { de: 'Art der Gruppe (Unified = Microsoft-365-Gruppe, DynamicMembership = dynamisch)', en: 'group type (Unified = Microsoft 365 group, DynamicMembership = dynamic)' },
    MembershipRule: { de: 'Regel für dynamische Mitgliedschaft', en: 'rule for dynamic membership' },
    ExpandProperty: { de: 'verknüpfte Infos gleich mitladen', en: 'load linked info as well' },
    Sort: { de: 'Sortierung', en: 'sort order' },
    Uri: { de: 'Adresse der Graph-Abfrage', en: 'address of the Graph request' },
    OutputType: { de: 'Art des Ergebnisses (z. B. PSObject)', en: 'kind of result (e.g. PSObject)' },
    Owner: { de: 'Besitzer', en: 'owner' },
    Template: { de: 'Vorlage', en: 'template' },
    StorageQuota: { de: 'Speicherplatz in MB', en: 'storage quota in MB' },
    SharingCapability: { de: 'Freigabe nach außen (Disabled = keine, ExternalUserSharingOnly …)', en: 'external sharing (Disabled = none, ExternalUserSharingOnly …)' },
    LockState: { de: 'Sperrstatus der Website (NoAccess = gesperrt, ReadOnly = nur lesen)', en: 'site lock state (NoAccess, ReadOnly)' },
    LicenseAssignmentStates: { de: 'Status der Lizenzzuweisungen', en: 'licence assignment states' }
  };

  root.PSU = root.PSU || {};
  root.PSU.cloud = CL;
  if (typeof module !== 'undefined' && module.exports) module.exports = CL;
})(typeof window !== 'undefined' ? window : globalThis);
