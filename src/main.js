import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));

const I18N = {
  en: {
    brand: "VM FORGE",
    switchLanguage: "Switch language",
    nav: {
      workspace: "Workspace",
      vms: "Virtual Machines",
      create: "New Machine",
      gpu: "GPU Passthrough",
      setup: "Setup Assistant",
      host: "Host & Setup",
      logs: "Logs",
    },
    status: {
      kvmOk: "KVM available",
      kvmBad: "KVM unavailable",
      iommuOk: "IOMMU active",
      iommuBad: "IOMMU not detected",
      qemuMissing: "QEMU not detected",
    },
    common: {
      refresh: "Refresh",
      newMachine: "+ New Machine",
      cancel: "Cancel",
      back: "Back",
      continue: "Continue",
      createMachine: "Create Machine",
      start: "Start",
      install: "Install",
      stop: "Stop",
      delete: "Delete",
      selected: "Selected",
      select: "Select",
      vendor: "Vendor",
      driver: "Driver",
      group: "IOMMU group",
      none: "None",
      copy: "Copy script",
      copied: "Copied to clipboard.",
      error: "Error",
      unknown: "Unknown",
      running: "Running",
      stopped: "Stopped",
      configured: "configured",
      groups: "IOMMU groups",
      gpus: "GPUs Detected",
      machines: "Machines",
      hostCpu: "Host CPU",
      hostMem: "Host Memory",
      win: "Windows",
      lin: "Linux",
      pciDevices: "PCI devices",
      virtual: "Virtual",
      gb: "GB",
      mb: "MB",
      vcpu: "vCPU",
      minimize: "Minimize",
      maximize: "Maximize",
      close: "Close",
      class: "Class",
    },
    vms: {
      eyebrow: "Control center",
      title: 'Virtual <span class="accent">Machines</span>',
      sub: "Create, launch, and manage QEMU/KVM virtual machines. GPU passthrough is configured per machine.",
      runningSuffix: "running",
      memTotal: "MB total",
      setupNeeded: "Setup needed before VMs can run reliably:",
      allMachines: "All Machines",
      emptyTitle: "No virtual machines yet",
      emptyText: "Create your first machine. Pick an OS, assign resources, and optionally pass through a physical GPU.",
      emptyAction: "+ Create a machine",
      name: "Name",
      status: "Status",
      resources: "Resources",
      gpu: "GPU",
      actions: "Actions",
      installTitle: "Boot from ISO for installation",
      deleteTitle: "Delete VM",
    },
    wizard: {
      eyebrow: "Provisioning",
      title: 'New <span class="accent">Machine</span>',
      sub: "Pick an operating system, size the VM, and optionally attach a physical GPU.",
      modalTitle: "New Virtual Machine",
      stepOs: "Operating System",
      stepResources: "Resources",
      stepGpu: "GPU Passthrough",
      stepReview: "Review",
      machineName: "Machine name",
      namePlaceholder: "e.g. Windows 11 Gaming",
      windows: "Windows",
      linux: "Linux",
      isoSource: "ISO source:",
      noDirectIso: "No direct download URL configured. Provide a custom ISO below.",
      tpmRequired: "Requires TPM + UEFI (enabled automatically).",
      downloadIso: "Download ISO",
      downloaded: "Downloaded",
      downloading: "Downloading",
      downloadError: "Download error:",
      isoReady: "ISO ready:",
      customIso: "Or use a custom ISO path (optional)",
      customIsoHint: "If set, this overrides the downloaded ISO. Useful for your own Windows ISO or a specific Linux build.",
      customIsoPlaceholder: "/path/to/your.iso",
      cpuCores: "CPU cores",
      memory: "Memory (RAM)",
      diskSize: "Disk size (GB)",
      network: "Network",
      netUser: "User (NAT) — easiest, works out of the box",
      netBridge: "Bridge — VM on your LAN (needs host bridge)",
      netNone: "None",
      hostThreads: "Host has {n} threads. Do not assign all cores to the VM.",
      hostMemory: "Host has {mem}. Windows 11 wants 8 GB or more.",
      qcow2: "QCOW2 grows on demand. This is the maximum size.",
      netHint: "User/NAT is recommended unless the VM must be directly reachable on your network.",
      defaultsNote: "<strong>Defaults are tuned per OS.</strong> Windows 11 gets TPM + UEFI + Secure Boot flags automatically. Linux uses virtio devices for better performance.",
      gpuEyebrow: "Hardware",
      iommuOn: "<strong>IOMMU is enabled.</strong> Select the GPU and its audio function below for near-native performance.",
      iommuOff: "<strong>IOMMU not detected.</strong> GPU passthrough needs IOMMU enabled in BIOS and kernel (Intel: <code>intel_iommu=on iommu=pt</code>, AMD: <code>amd_iommu=on iommu=pt</code>). You can still create the VM now and attach a GPU later.",
      enableGpu: "Enable GPU passthrough for this VM",
      enableGpuHint: "Hands a real PCI GPU to the VM. The host cannot use that GPU while the VM runs.",
      selectGpu: "Select GPU (PCI function)",
      noGpu: "No GPUs detected via /sys/bus/pci. Are you on Linux with PCI devices visible?",
      audio: "Audio function (recommended)",
      audioHint: "Most GPUs expose an HDMI/DP audio function. Pass it with the GPU for a clean IOMMU setup.",
      noAudio: "No matching audio functions found.",
      hideKvm: "Hide KVM hypervisor signature",
      hideKvmHint: 'Helps avoid "Error 43" / driver refusals on some NVIDIA Windows drivers. Safe to keep on.',
      beforeStart: "<strong>Before starting a passthrough VM:</strong> the GPU must be bound to <code>vfio-pci</code> (not nvidia/amdgpu). After creating the VM, open the GPU Passthrough page to generate the exact bind commands. IOMMU groups must not mix the GPU with unrelated devices.",
      noPassthrough: "<strong>No passthrough.</strong> The VM uses a virtual display (virtio/GTK) — ideal for testing and Linux desktops without 3D demands. You can enable passthrough later by editing the VM config.",
      summary: "Summary",
      summaryName: "Name",
      summaryOs: "Operating system",
      summaryCpus: "CPUs",
      summaryMemory: "Memory",
      summaryDisk: "Disk",
      summaryNetwork: "Network",
      summaryFirmware: "Firmware",
      summaryGpu: "GPU passthrough",
      summaryIso: "ISO",
      firmwareAuto: "UEFI + TPM (as needed)",
      firmwareUefi: "UEFI",
      gpuNone: "None (virtual display)",
      isoLater: "Will be attached when available",
      nextTitle: "What happens next:",
      nextText: "VM Forge creates a QCOW2 disk and saves the VM config. Download an ISO, then click <b>Install</b> on the VM row to boot from it. After installation, use <b>Start</b> to boot from disk.",
      creating: "Creating...",
      myVm: "My VM",
    },
    gpu: {
      eyebrow: "Hardware",
      title: "GPU <span class=\"accent\">Passthrough</span>",
      sub: "Inspect IOMMU groups and generate the exact VFIO bind commands for your GPU. This is the core setup for a real GPU in the VM.",
      iommuOff: "<strong>IOMMU is not enabled.</strong> Passthrough will not work until it is enabled in BIOS/UEFI and the kernel command line.",
      iommuOn: "<strong>IOMMU is enabled.</strong> {n} IOMMU group(s) contain GPU devices.",
      detected: "Detected GPUs / Display Functions",
      gpuDevices: "GPU device(s)",
      noGpu: "No display-class PCI devices detected. This page is most useful on a Linux host with GPUs present.",
      groups: "IOMMU Groups (GPU-relevant)",
      noGroups: "No IOMMU groups found. On a non-Linux host or without IOMMU, this list is empty.",
      ready: "Looks passthrough-ready",
      review: "Needs review",
      readyHint: "Group contains GPU/audio/bridge devices only (heuristic).",
      mixedHint: "Group may contain mixed devices. Passing through mixed groups is unsafe/unsupported without ACS override.",
      driverLabel: "driver",
      generate: "Generate VFIO Setup",
      generateHint: "Pick the GPU and its audio function to generate vfio-pci bind commands and a modprobe snippet. VM Forge does <strong>not</strong> run these automatically — they need root. Review and run them yourself.",
      addresses: "GPU/audio PCI addresses (comma separated)",
      addressesHint: "Tip: include both the GPU and its HDMI audio function (usually the same bus, functions .0 and .1).",
      generateCommands: "Generate commands",
      generateFull: "Generate full setup script",
      enterAddress: "Enter at least one PCI address.",
      bindCommands: "Bind commands (run manually as root)",
      modprobe: "Modprobe / boot config snippet",
      note: "<strong>Note:</strong> after applying, reboot and verify with <code>lspci -nnk -s &lt;addr&gt;</code>. The driver should be <code>vfio-pci</code>.",
      fullScript: "Full setup script (review, then run with bash)",
    },
    host: {
      eyebrow: "Diagnostics",
      title: "Host & <span class=\"accent\">Setup</span>",
      sub: "System checks and one-click setup script generation for KVM/QEMU/VFIO on Linux.",
      linuxRequiredTitle: "Linux host required.",
      linuxRequiredText: "This Windows build can create VM configs, download ISOs and generate VFIO scripts. Starting VMs requires a Linux host with KVM/QEMU.",
      linuxOnly: "Start requires Linux host",
      available: "Available",
      missing: "Missing",
      enabled: "Enabled",
      off: "Off / N/A",
      installed: "Installed",
      notFound: "Not found",
      optional: "optional",
      details: "Host details",
      openData: "Open data folder",
      os: "OS",
      kernel: "Kernel",
      cpu: "CPU",
      cores: "Cores / threads",
      memory: "Memory",
      qemuVersion: "QEMU version",
      prereqs: "Prerequisite checks",
      allGood: "All good",
      issues: "issue(s)",
      prereqGood: "All basic prerequisites look good. You can create and run VMs.",
      issuesFound: "Issues found:",
      autoSetup: "Auto-setup script (Linux)",
      autoSetupHint: "Generates a shell script that installs QEMU/OVMF/swtpm and writes VFIO config for the selected GPU. It does <b>not</b> run automatically. Save it, review it, then run it with bash.",
      generateScript: "Generate setup script",
      copyClipboard: "Copy to clipboard",
    },
    assistant: {
      eyebrow: "Guided configuration",
      title: 'Setup <span class="accent">Assistant</span>',
      sub: "Choose your language, tailor the Linux host setup, and generate a reviewable script in four clean steps.",
      heroTitle: "Build the host your VMs deserve.",
      heroText: "VM Forge prepares the KVM/QEMU stack, optional VFIO passthrough, and network bridges without ever running root commands behind your back.",
      step1: "Language",
      step2: "Customize",
      step3: "Review",
      step4: "Finish",
      ready: "Ready to generate",
      languageTitle: "Start with your language",
      languageText: "The whole interface and the generated setup notes follow this choice. You can switch later in the title bar.",
      english: "English",
      englishText: "International English interface and script comments.",
      german: "Deutsch",
      germanText: "Deutsche Oberfläche und deutsche Skript-Hinweise.",
      activeLanguage: "Selected language",
      applyLanguage: "Apply language",
      hostProfile: "Detected host profile",
      step2Title: "Customize the setup",
      step2Text: "Only enable what your machine actually needs. Every choice is reflected in the generated script.",
      components: "Components",
      componentQemu: "QEMU / KVM core",
      componentQemuHint: "Virtualization daemon, disk tools and machine emulator.",
      componentOvmf: "OVMF / UEFI firmware",
      componentOvmfHint: "Required for modern UEFI guests and Windows 11.",
      componentSwtpm: "SWTPM",
      componentSwtpmHint: "Virtual TPM for Windows 11 installation.",
      componentLibvirt: "Libvirt + Virt Manager",
      componentLibvirtHint: "Optional GUI and service management layer.",
      componentVfio: "VFIO / IOMMU passthrough",
      componentVfioHint: "Kernel options and modprobe config for real GPU assignment.",
      componentBridge: "Network bridge",
      componentBridgeHint: "Adds bridge utilities and a safe bridge template.",
      bridgeName: "Bridge name",
      gpuAddresses: "GPU / audio PCI addresses",
      gpuAddressesHint: "Comma separated, e.g. 0000:01:00.0, 0000:01:00.1. Leave empty to write a TODO placeholder.",
      step3Title: "Review your build",
      step3Text: "VM Forge writes a plain bash script. Read it, adjust it, then run it yourself on the Linux host.",
      reviewLanguage: "Language",
      reviewComponents: "Selected components",
      reviewBridge: "Bridge",
      reviewGpu: "PCI devices",
      noneSelected: "None",
      generateScript: "Generate setup script",
      regenerateScript: "Regenerate script",
      scriptWaiting: "# Choose your options and generate a setup script.",
      step4Title: "Ready for the Linux host",
      step4Text: "Copy the script to your Linux machine, review it once more, and execute it with bash. Reboot if GRUB, VFIO or bridge settings changed.",
      copyScript: "Copy script",
      openGpuPage: "Open GPU page",
      backToWorkspace: "Back to workspace",
      rootNotice: "VM Forge never executes sudo commands. You stay in control.",
      next: "Continue",
      back: "Back",
      finish: "Finish",
    },
    logs: {
      eyebrow: "Observability",
      title: 'Activity <span class="accent">Logs</span>',
      sub: "A live record of VM actions, downloads, script generation and errors, stored locally with the VM data.",
      refresh: "Refresh logs",
      clear: "Clear logs",
      all: "All",
      info: "Info",
      success: "Success",
      warn: "Warn",
      error: "Error",
      empty: "No log entries yet. Actions you take in VM Forge appear here.",
      time: "Time",
      level: "Level",
      source: "Source",
      message: "Message",
      entries: "entries",
      cleared: "Log cleared.",
    },
    alerts: {
      noIso: 'No ISO attached to this VM. Download the OS from the "New Machine" flow or attach a custom ISO first.\n\nTip: create a new VM with the same OS, or download the ISO and then recreate/attach.',
      deleteConfirm: 'Delete "{name}"? This removes the VM config and its disk image.',
      actionFailed: "Action failed: {error}",
      dataDir: "Data dir: {error}",
    },
    errors: {
      pickOs: "Select an operating system.",
      createFailed: "Failed to create VM: {error}",
      vfioError: "Error: {error}",
    },
  },
  de: {
    brand: "VM FORGE",
    switchLanguage: "Sprache wechseln",
    nav: {
      workspace: "Arbeitsbereich",
      vms: "Virtuelle Maschinen",
      create: "Neue Maschine",
      gpu: "GPU-Passthrough",
      setup: "Setup-Assistent",
      host: "Host & Setup",
      logs: "Protokolle",
    },
    status: {
      kvmOk: "KVM verfügbar",
      kvmBad: "KVM nicht verfügbar",
      iommuOk: "IOMMU aktiv",
      iommuBad: "IOMMU nicht erkannt",
      qemuMissing: "QEMU nicht erkannt",
    },
    common: {
      refresh: "Aktualisieren",
      newMachine: "+ Neue Maschine",
      cancel: "Abbrechen",
      back: "Zurück",
      continue: "Weiter",
      createMachine: "Maschine erstellen",
      start: "Starten",
      install: "Installieren",
      stop: "Stoppen",
      delete: "Löschen",
      selected: "Ausgewählt",
      select: "Auswählen",
      vendor: "Hersteller",
      driver: "Treiber",
      group: "IOMMU-Gruppe",
      none: "Keins",
      copy: "Skript kopieren",
      copied: "In die Zwischenablage kopiert.",
      error: "Fehler",
      unknown: "Unbekannt",
      running: "Läuft",
      stopped: "Gestoppt",
      configured: "konfiguriert",
      groups: "IOMMU-Gruppen",
      gpus: "GPUs erkannt",
      machines: "Maschinen",
      hostCpu: "Host-CPU",
      hostMem: "Host-Speicher",
      win: "Windows",
      lin: "Linux",
      pciDevices: "PCI-Geräte",
      virtual: "Virtuell",
      gb: "GB",
      mb: "MB",
      vcpu: "vCPU",
      minimize: "Minimieren",
      maximize: "Maximieren",
      close: "Schließen",
      class: "Klasse",
    },
    vms: {
      eyebrow: "Steuerzentrale",
      title: 'Virtuelle <span class="accent">Maschinen</span>',
      sub: "QEMU/KVM-VMs erstellen, starten und verwalten. GPU-Passthrough wird pro Maschine konfiguriert.",
      runningSuffix: "laufen",
      memTotal: "MB gesamt",
      setupNeeded: "Setup nötig, bevor VMs zuverlässig laufen:",
      allMachines: "Alle Maschinen",
      emptyTitle: "Noch keine virtuellen Maschinen",
      emptyText: "Erstelle deine erste Maschine. Wähle ein OS, Ressourcen und optional eine echte GPU.",
      emptyAction: "+ Maschine erstellen",
      name: "Name",
      status: "Status",
      resources: "Ressourcen",
      gpu: "GPU",
      actions: "Aktionen",
      installTitle: "Von ISO booten, um das OS zu installieren",
      deleteTitle: "VM löschen",
    },
    wizard: {
      eyebrow: "Bereitstellung",
      title: 'Neue <span class="accent">Maschine</span>',
      sub: "Betriebssystem wählen, VM dimensionieren und optional eine physische GPU durchreichen.",
      modalTitle: "Neue virtuelle Maschine",
      stepOs: "Betriebssystem",
      stepResources: "Ressourcen",
      stepGpu: "GPU-Passthrough",
      stepReview: "Prüfen",
      machineName: "Maschinenname",
      namePlaceholder: "z. B. Windows 11 Gaming",
      windows: "Windows",
      linux: "Linux",
      isoSource: "ISO-Quelle:",
      noDirectIso: "Keine direkte Download-URL konfiguriert. Bitte unten eine eigene ISO angeben.",
      tpmRequired: "Benötigt TPM + UEFI (automatisch aktiviert).",
      downloadIso: "ISO herunterladen",
      downloaded: "Heruntergeladen",
      downloading: "Wird heruntergeladen",
      downloadError: "Downloadfehler:",
      isoReady: "ISO bereit:",
      customIso: "Oder eigenen ISO-Pfad angeben (optional)",
      customIsoHint: "Wenn gesetzt, überschreibt dies die heruntergeladene ISO. Nützlich für eigene Windows-ISOs oder spezielle Linux-Builds.",
      customIsoPlaceholder: "/pfad/zu/deine.iso",
      cpuCores: "CPU-Kerne",
      memory: "Arbeitsspeicher (RAM)",
      diskSize: "Datenträgergröße (GB)",
      network: "Netzwerk",
      netUser: "User (NAT) — am einfachsten, funktioniert sofort",
      netBridge: "Bridge — VM direkt im LAN (Host-Bridge nötig)",
      netNone: "Keins",
      hostThreads: "Der Host hat {n} Threads. Nicht alle Kerne der VM zuweisen.",
      hostMemory: "Der Host hat {mem}. Windows 11 möchte 8 GB oder mehr.",
      qcow2: "QCOW2 wächst bei Bedarf. Dies ist die maximale Größe.",
      netHint: "User/NAT wird empfohlen, außer die VM muss direkt im Netzwerk erreichbar sein.",
      defaultsNote: "<strong>Defaults sind pro OS optimiert.</strong> Windows 11 erhält automatisch TPM + UEFI + Secure-Boot-Flags. Linux nutzt virtio-Geräte für bessere Performance.",
      gpuEyebrow: "Hardware",
      iommuOn: "<strong>IOMMU ist aktiviert.</strong> Wähle unten die GPU und ihre Audiofunktion für nahezu native Performance.",
      iommuOff: "<strong>IOMMU nicht erkannt.</strong> GPU-Passthrough benötigt IOMMU in BIOS und Kernel (Intel: <code>intel_iommu=on iommu=pt</code>, AMD: <code>amd_iommu=on iommu=pt</code>). Du kannst die VM trotzdem erstellen und später eine GPU hinzufügen.",
      enableGpu: "GPU-Passthrough für diese VM aktivieren",
      enableGpuHint: "Gibt eine echte PCI-GPU an die VM. Der Host kann diese GPU während des VM-Betriebs nicht nutzen.",
      selectGpu: "GPU auswählen (PCI-Funktion)",
      noGpu: "Keine GPUs über /sys/bus/pci erkannt. Läuft der Host unter Linux mit sichtbaren PCI-Geräten?",
      audio: "Audiofunktion (empfohlen)",
      audioHint: "Die meisten GPUs bieten eine HDMI/DP-Audiofunktion. Für ein sauberes IOMMU-Setup mit der GPU durchreichen.",
      noAudio: "Keine passenden Audiofunktionen gefunden.",
      hideKvm: "KVM-Hypervisor-Signatur verbergen",
      hideKvmHint: 'Hilft, "Error 43" / Treiberablehnungen bei einigen NVIDIA-Windows-Treibern zu vermeiden. Kann bedenkenlos aktiviert bleiben.',
      beforeStart: "<strong>Vor dem Start einer Passthrough-VM:</strong> die GPU muss an <code>vfio-pci</code> gebunden sein (nicht nvidia/amdgpu). Nach dem Erstellen der VM findest du im Bereich GPU-Passthrough die passenden Bind-Befehle. IOMMU-Gruppen dürfen die GPU nicht mit fremden Geräten mischen.",
      noPassthrough: "<strong>Kein Passthrough.</strong> Die VM nutzt eine virtuelle Anzeige (virtio/GTK) — ideal zum Testen und für Linux-Desktops ohne 3D-Anforderungen. Passthrough kann später in der VM-Konfiguration aktiviert werden.",
      summary: "Zusammenfassung",
      summaryName: "Name",
      summaryOs: "Betriebssystem",
      summaryCpus: "CPUs",
      summaryMemory: "Speicher",
      summaryDisk: "Datenträger",
      summaryNetwork: "Netzwerk",
      summaryFirmware: "Firmware",
      summaryGpu: "GPU-Passthrough",
      summaryIso: "ISO",
      firmwareAuto: "UEFI + TPM (nach Bedarf)",
      firmwareUefi: "UEFI",
      gpuNone: "Keins (virtuelle Anzeige)",
      isoLater: "Wird verfügbar angehängt",
      nextTitle: "Wie geht es weiter:",
      nextText: "VM Forge erstellt eine QCOW2-Disk und speichert die VM-Konfiguration. Lade eine ISO herunter und klicke in der VM-Zeile auf <b>Installieren</b>, um davon zu booten. Nach der Installation nutze <b>Starten</b> für den Boot von der Disk.",
      creating: "Wird erstellt...",
      myVm: "Meine VM",
    },
    gpu: {
      eyebrow: "Hardware",
      title: "GPU-<span class=\"accent\">Passthrough</span>",
      sub: "IOMMU-Gruppen prüfen und die exakten VFIO-Bind-Kommandos für deine GPU erzeugen. Das ist der Kern für eine echte GPU in der VM.",
      iommuOff: "<strong>IOMMU ist nicht aktiviert.</strong> Passthrough funktioniert erst nach Aktivierung in BIOS/UEFI und in der Kernel-Kommandozeile.",
      iommuOn: "<strong>IOMMU ist aktiviert.</strong> {n} IOMMU-Gruppe(n) enthalten GPU-Geräte.",
      detected: "Erkannte GPUs / Anzeige-Funktionen",
      gpuDevices: "GPU-Gerät(e)",
      noGpu: "Keine PCI-Geräte der Anzeigeklasse erkannt. Diese Seite ist auf einem Linux-Host mit GPUs am nützlichsten.",
      groups: "IOMMU-Gruppen (GPU-relevant)",
      noGroups: "Keine IOMMU-Gruppen gefunden. Auf einem Nicht-Linux-Host oder ohne IOMMU bleibt diese Liste leer.",
      ready: "Sieht passthrough-bereit aus",
      review: "Prüfung nötig",
      readyHint: "Gruppe enthält nur GPU-/Audio-/Bridge-Geräte (Heuristik).",
      mixedHint: "Gruppe könnte gemischte Geräte enthalten. Passthrough gemischter Gruppen ist ohne ACS-Override unsicher bzw. nicht unterstützt.",
      driverLabel: "Treiber",
      generate: "VFIO-Setup erzeugen",
      generateHint: "Wähle die GPU und ihre Audiofunktion, um vfio-pci-Bind-Kommandos und einen modprobe-Snippet zu erzeugen. VM Forge führt diese <strong>nicht</strong> automatisch aus — sie benötigen Root. Prüfe und führe sie selbst aus.",
      addresses: "GPU-/Audio-PCI-Adressen (kommagetrennt)",
      addressesHint: "Tipp: GPU und HDMI-Audiofunktion angeben (meist derselbe Bus, Funktionen .0 und .1).",
      generateCommands: "Kommandos erzeugen",
      generateFull: "Vollständiges Setup-Skript erzeugen",
      enterAddress: "Mindestens eine PCI-Adresse eingeben.",
      bindCommands: "Bind-Kommandos (manuell als Root ausführen)",
      modprobe: "Modprobe- / Boot-Konfigurations-Snippet",
      note: "<strong>Hinweis:</strong> nach dem Anwenden neu starten und mit <code>lspci -nnk -s &lt;addr&gt;</code> prüfen. Der Treiber sollte <code>vfio-pci</code> sein.",
      fullScript: "Vollständiges Setup-Skript (prüfen, dann mit bash ausführen)",
    },
    host: {
      eyebrow: "Diagnose",
      title: "Host & <span class=\"accent\">Setup</span>",
      sub: "Systemchecks und Setup-Skript-Generierung für KVM/QEMU/VFIO unter Linux.",
      linuxRequiredTitle: "Linux-Host erforderlich.",
      linuxRequiredText: "Dieser Windows-Build kann VM-Konfigurationen erstellen, ISOs herunterladen und VFIO-Skripte erzeugen. Zum Starten von VMs ist ein Linux-Host mit KVM/QEMU nötig.",
      linuxOnly: "Start erfordert Linux-Host",
      available: "Verfügbar",
      missing: "Fehlt",
      enabled: "Aktiviert",
      off: "Aus / k. A.",
      installed: "Installiert",
      notFound: "Nicht gefunden",
      optional: "optional",
      details: "Host-Details",
      openData: "Datenordner öffnen",
      os: "OS",
      kernel: "Kernel",
      cpu: "CPU",
      cores: "Kerne / Threads",
      memory: "Speicher",
      qemuVersion: "QEMU-Version",
      prereqs: "Voraussetzungs-Checks",
      allGood: "Alles ok",
      issues: "Problem(e)",
      prereqGood: "Alle grundlegenden Voraussetzungen sind erfüllt. VMs können erstellt und gestartet werden.",
      issuesFound: "Probleme gefunden:",
      autoSetup: "Auto-Setup-Skript (Linux)",
      autoSetupHint: "Erzeugt ein Shell-Skript, das QEMU/OVMF/swtpm installiert und die VFIO-Konfiguration für die ausgewählte GPU schreibt. Es wird <b>nicht</b> automatisch ausgeführt. Speichern, prüfen, dann mit bash ausführen.",
      generateScript: "Setup-Skript erzeugen",
      copyClipboard: "In Zwischenablage kopieren",
    },
    assistant: {
      eyebrow: "Geführte Konfiguration",
      title: 'Setup-<span class="accent">Assistent</span>',
      sub: "Sprache wählen, Linux-Setup anpassen und in vier klaren Schritten ein prüfbares Skript erzeugen.",
      heroTitle: "Bau den Host, den deine VMs verdienen.",
      heroText: "VM Forge bereitet KVM/QEMU, optionales VFIO-Passthrough und Netzwerk-Bridges vor – ohne versteckte Root-Befehle.",
      step1: "Sprache",
      step2: "Anpassen",
      step3: "Prüfen",
      step4: "Fertig",
      ready: "Bereit zum Erzeugen",
      languageTitle: "Beginne mit deiner Sprache",
      languageText: "Die gesamte Oberfläche und die Skript-Hinweise folgen dieser Wahl. Du kannst sie später in der Titelleiste ändern.",
      english: "English",
      englishText: "Internationale englische Oberfläche und Skript-Hinweise.",
      german: "Deutsch",
      germanText: "Deutsche Oberfläche und deutsche Skript-Hinweise.",
      activeLanguage: "Gewählte Sprache",
      applyLanguage: "Sprache anwenden",
      hostProfile: "Erkanntes Host-Profil",
      step2Title: "Setup anpassen",
      step2Text: "Aktiviere nur, was dein System wirklich braucht. Jede Auswahl erscheint im erzeugten Skript.",
      components: "Komponenten",
      componentQemu: "QEMU / KVM-Kern",
      componentQemuHint: "Virtualisierungs-Daemon, Datenträger-Tools und Maschinen-Emulator.",
      componentOvmf: "OVMF / UEFI-Firmware",
      componentOvmfHint: "Für moderne UEFI-Gäste und Windows 11 nötig.",
      componentSwtpm: "SWTPM",
      componentSwtpmHint: "Virtuelles TPM für die Windows-11-Installation.",
      componentLibvirt: "Libvirt + Virt Manager",
      componentLibvirtHint: "Optionale GUI- und Dienstverwaltungsebene.",
      componentVfio: "VFIO / IOMMU-Passthrough",
      componentVfioHint: "Kernel-Optionen und modprobe-Konfiguration für echte GPU-Zuweisung.",
      componentBridge: "Netzwerk-Bridge",
      componentBridgeHint: "Fügt Bridge-Tools und eine sichere Bridge-Vorlage hinzu.",
      bridgeName: "Bridge-Name",
      gpuAddresses: "GPU-/Audio-PCI-Adressen",
      gpuAddressesHint: "Kommagetrennt, z. B. 0000:01:00.0, 0000:01:00.1. Leer lassen für einen TODO-Platzhalter.",
      step3Title: "Build prüfen",
      step3Text: "VM Forge schreibt ein einfaches Bash-Skript. Lies es, passe es an und führe es selbst auf dem Linux-Host aus.",
      reviewLanguage: "Sprache",
      reviewComponents: "Gewählte Komponenten",
      reviewBridge: "Bridge",
      reviewGpu: "PCI-Geräte",
      noneSelected: "Keine",
      generateScript: "Setup-Skript erzeugen",
      regenerateScript: "Skript neu erzeugen",
      scriptWaiting: "# Wähle deine Optionen und erzeug ein Setup-Skript.",
      step4Title: "Bereit für den Linux-Host",
      step4Text: "Kopiere das Skript auf deinen Linux-Rechner, prüfe es einmal und führe es mit bash aus. Starte neu, wenn GRUB, VFIO oder Bridge geändert wurden.",
      copyScript: "Skript kopieren",
      openGpuPage: "GPU-Seite öffnen",
      backToWorkspace: "Zurück zum Arbeitsbereich",
      rootNotice: "VM Forge führt keine sudo-Befehle aus. Du behältst die Kontrolle.",
      next: "Weiter",
      back: "Zurück",
      finish: "Fertig",
    },
    logs: {
      eyebrow: "Beobachtbarkeit",
      title: 'Aktivitäts-<span class="accent">Protokolle</span>',
      sub: "Ein fortlaufendes Protokoll von VM-Aktionen, Downloads, Skripterzeugung und Fehlern – lokal bei den VM-Daten.",
      refresh: "Protokolle aktualisieren",
      clear: "Protokolle löschen",
      all: "Alle",
      info: "Info",
      success: "Erfolg",
      warn: "Warnung",
      error: "Fehler",
      empty: "Noch keine Einträge. Aktionen in VM Forge erscheinen hier.",
      time: "Zeit",
      level: "Stufe",
      source: "Quelle",
      message: "Nachricht",
      entries: "Einträge",
      cleared: "Protokoll gelöscht.",
    },
    alerts: {
      noIso: 'Keine ISO an diese VM angehängt. Lade das OS im Ablauf „Neue Maschine“ herunter oder hänge eine eigene ISO an.\n\nTipp: neue VM mit dem gleichen OS erstellen oder die ISO herunterladen und dann neu erstellen/anhängen.',
      deleteConfirm: '"{name}" löschen? Dabei werden VM-Konfiguration und Datenträger-Image entfernt.',
      actionFailed: "Aktion fehlgeschlagen: {error}",
      dataDir: "Datenordner: {error}",
    },
    errors: {
      pickOs: "Bitte ein Betriebssystem auswählen.",
      createFailed: "VM konnte nicht erstellt werden: {error}",
      vfioError: "Fehler: {error}",
    },
  },
};

function t(path, vars = {}) {
  const lang = state.lang === "de" ? "de" : "en";
  const lookup = (dict) => path.split(".").reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), dict);
  let value = lookup(I18N[lang]);
  if (value === undefined) value = lookup(I18N.en);
  if (typeof value !== "string") return path;
  return value.replace(/\{(\w+)\}/g, (_, key) => (vars[key] !== undefined ? vars[key] : `{${key}}`));
}

const initialLang = (localStorage.getItem("vmforge_lang") || ((navigator.language || "").toLowerCase().startsWith("de") ? "de" : "en")).startsWith("de") ? "de" : "en";

const state = {
  page: "vms",
  lang: initialLang,
  host: null,
  prereqs: [],
  vms: [],
  osCatalog: [],
  gpus: [],
  iommuGroups: [],
  downloads: {},
  running: new Set(),
  wizard: null,
  modalOpen: false,
  setup: {
    step: 1,
    lang: initialLang,
    installQemu: true,
    installOvmf: true,
    installSwtpm: true,
    installVfio: false,
    installLibvirt: true,
    configureBridge: false,
    bridgeName: "br0",
    gpuAddresses: "",
    script: "",
  },
  logs: [],
  logLevel: "all",
};

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function icon(name) {
  const icons = {
    vm: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
    plus: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 5v14M5 12h14"/></svg>',
    gpu: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="6" width="18" height="10" rx="2"/><path d="M7 10h2v2H7zM12 9v4M15 9v4"/></svg>',
    host: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="1" fill="currentColor"/><circle cx="8" cy="12" r="1" fill="currentColor"/><circle cx="8" cy="18" r="1" fill="currentColor"/></svg>',
    setup: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="4"/></svg>',
    logs: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg>',
  };
  return icons[name] || "";
}

function logoSvg() {
  return `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="vf-forge-gradient" x1="10" y1="7" x2="54" y2="57" gradientUnits="userSpaceOnUse">
        <stop stop-color="#D8B4FE"/>
        <stop offset="0.45" stop-color="#A855F7"/>
        <stop offset="1" stop-color="#6D28D9"/>
      </linearGradient>
      <filter id="vf-forge-glow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="2.5" result="blur"/>
        <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <polygon class="logo-hex" points="32,4 56,18 56,46 32,60 8,46 8,18"
      stroke="url(#vf-forge-gradient)" stroke-width="2.4" stroke-linejoin="round"/>
    <circle class="logo-orbit" cx="32" cy="32" r="24" stroke="#C084FC" stroke-opacity="0.42"
      stroke-width="1.2" stroke-dasharray="4 8"/>
    <path class="logo-v" d="M18.5 21.5 32 45 45.5 21.5" stroke="url(#vf-forge-gradient)"
      stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" filter="url(#vf-forge-glow)"/>
    <path class="logo-spark" d="M13 32h7M44 32h7" stroke="#E9D5FF" stroke-width="1.6" stroke-linecap="round"/>
    <circle class="logo-core" cx="32" cy="32" r="3.4" fill="#F5F3FF" filter="url(#vf-forge-glow)"/>
    <circle class="logo-node logo-node-a" cx="32" cy="8" r="2" fill="#C084FC"/>
    <circle class="logo-node logo-node-b" cx="56" cy="46" r="2" fill="#A855F7"/>
    <circle class="logo-node logo-node-c" cx="8" cy="46" r="2" fill="#A855F7"/>
  </svg>`;
}

async function refreshAll() {
  try {
    const [host, prereqs, vms, osCatalog, gpus, groups, running, logs] = await Promise.all([
      invoke("get_host_info"),
      invoke("get_prerequisites"),
      invoke("list_vms"),
      invoke("list_os_catalog"),
      invoke("list_gpus"),
      invoke("list_iommu_groups"),
      invoke("list_running"),
      invoke("get_logs", { limit: 300 }),
    ]);
    state.host = host;
    state.prereqs = prereqs;
    state.vms = vms;
    state.osCatalog = osCatalog;
    state.gpus = gpus;
    state.iommuGroups = groups;
    state.running = new Set(running);
    state.logs = logs || [];
  } catch (e) {
    console.error("refresh failed", e);
  }
  render();
}

async function refreshVms() {
  try {
    state.vms = await invoke("list_vms");
    state.running = new Set(await invoke("list_running"));
  } catch (e) {
    console.error(e);
  }
  render();
}

function navItem(id, label, iconName) {
  return `<button class="nav-item ${state.page === id ? "active" : ""}" data-nav="${id}">
    ${icon(iconName)}<span>${esc(label)}</span><i class="nav-indicator"></i>
  </button>`;
}

function pageHeader(eyebrow, titleHtml, sub, actions = "") {
  return `<div class="page-header">
    <div class="page-heading">
      <div class="eyebrow"><span></span>${esc(eyebrow)}</div>
      <h1 class="page-title">${titleHtml}</h1>
      <p class="page-sub">${esc(sub)}</p>
    </div>
    ${actions ? `<div class="row header-actions">${actions}</div>` : ""}
  </div>`;
}

function statCard(label, value, sub, tone = "") {
  return `<div class="stat ${tone}">
    <div class="stat-label">${esc(label)}</div>
    <div class="stat-value">${esc(value)}</div>
    <div class="stat-sub">${esc(sub)}</div>
  </div>`;
}

function panel(title, body, tools = "", extraClass = "") {
  return `<div class="panel ${extraClass}">
    <div class="panel-header"><h3 class="panel-title">${esc(title)}</h3>${tools}</div>
    <div class="panel-body">${body}</div>
  </div>`;
}

function render() {
  const app = $("#app");
  const host = state.host;
  const kvmOk = !!host?.kvm_available;
  const iommuOk = !!host?.iommu_enabled;
  app.innerHTML = `
    <div class="titlebar" data-tauri-drag-region>
      <div class="brand" data-tauri-drag-region>
        <div class="brand-mark">${logoSvg()}</div>
        <span>${esc(t("brand"))}</span>
      </div>
      <div class="titlebar-actions">
        <button class="tb-btn lang" id="btn-lang" title="${esc(t("switchLanguage"))}">${state.lang === "de" ? "EN" : "DE"}</button>
        <span class="titlebar-sep"></span>
        <button class="tb-btn" id="btn-min" title="${esc(t("common.minimize"))}">&#x2212;</button>
        <button class="tb-btn" id="btn-max" title="${esc(t("common.maximize"))}">&#x25A1;</button>
        <button class="tb-btn close" id="btn-close" title="${esc(t("common.close"))}">&#x2715;</button>
      </div>
    </div>
    <div class="shell">
      <aside class="sidebar">
        <div class="nav-label">${esc(t("nav.workspace"))}</div>
        <nav class="nav-list">
          ${navItem("vms", t("nav.vms"), "vm")}
          ${navItem("create", t("nav.create"), "plus")}
          ${navItem("gpu", t("nav.gpu"), "gpu")}
          ${navItem("setup", t("nav.setup"), "setup")}
          ${navItem("host", t("nav.host"), "host")}
          ${navItem("logs", t("nav.logs"), "logs")}
        </nav>
        <div class="sidebar-foot">
          <div class="foot-line"><span class="dot ${kvmOk ? "ok" : "bad"}"></span>${esc(kvmOk ? t("status.kvmOk") : t("status.kvmBad"))}</div>
          <div class="foot-line"><span class="dot ${iommuOk ? "ok" : "warn"}"></span>${esc(iommuOk ? t("status.iommuOk") : t("status.iommuBad"))}</div>
          <div class="foot-qemu">${esc(host?.qemu_version || t("status.qemuMissing"))}</div>
        </div>
      </aside>
      <main class="main">
        <div class="ambient ambient-a"></div>
        <div class="ambient ambient-b"></div>
        <div class="ambient ambient-c"></div>
        <div class="content">${platformNotice()}${renderPage()}</div>
      </main>
    </div>
    ${state.modalOpen && state.page !== "create" ? renderWizard() : ""}
  `;
  bindEvents();
}

function platformNotice() {
  if (state.host?.is_linux !== false) return "";
  return `<div class="notice warn mb-16"><strong>${esc(t("host.linuxRequiredTitle"))}</strong> ${t("host.linuxRequiredText")}</div>`;
}

function renderPage() {
  switch (state.page) {
    case "vms": return renderVmsPage();
    case "create": return renderCreatePage();
    case "gpu": return renderGpuPage();
    case "setup": return renderSetupPage();
    case "host": return renderHostPage();
    case "logs": return renderLogsPage();
    default: return renderVmsPage();
  }
}

function renderVmsPage() {
  const vms = state.vms;
  const running = vms.filter((v) => state.running.has(v.id)).length;
  const host = state.host;
  const memTotal = host ? Math.round(host.memory_mb / 1024) : 0;
  const actions = `<button class="btn ghost" id="btn-refresh">${esc(t("common.refresh"))}</button>
    <button class="btn primary" id="btn-new-vm">${esc(t("common.newMachine"))}</button>`;

  return `${pageHeader(t("vms.eyebrow"), t("vms.title"), t("vms.sub"), actions)}
    <div class="stats-row">
      ${statCard(t("common.machines"), String(vms.length), `${running} ${t("vms.runningSuffix")}`, "tone-amber")}
      ${statCard(t("common.hostCpu"), host?.cpu_cores ? String(host.cpu_cores) : "—", (host?.cpu || t("common.unknown")).slice(0, 30), "tone-cyan")}
      ${statCard(t("common.hostMem"), memTotal ? `${memTotal} ${t("common.gb")}` : "—", host?.memory_mb ? `${host.memory_mb} ${t("vms.memTotal")}` : "", "tone-violet")}
      ${statCard(t("common.gpus"), String(state.gpus.filter((g) => g.is_gpu).length), `${state.iommuGroups.length} ${t("common.groups")}`, "tone-green")}
    </div>

    ${state.prereqs.length > 0 ? `<div class="notice warn mb-16">
      <strong>${esc(t("vms.setupNeeded"))}</strong>
      <ul>${state.prereqs.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
    </div>` : ""}

    <div class="panel">
      <div class="panel-header">
        <h3 class="panel-title">${esc(t("vms.allMachines"))}</h3>
        <span class="count-chip">${vms.length} ${esc(t("common.configured"))}</span>
      </div>
      ${vms.length === 0 ? `<div class="empty">
        <div class="empty-art"><span></span><span></span><span></span></div>
        <h3>${esc(t("vms.emptyTitle"))}</h3>
        <p>${esc(t("vms.emptyText"))}</p>
        <button class="btn primary mt-16" id="btn-new-vm-empty">${esc(t("vms.emptyAction"))}</button>
      </div>` : `<div class="vm-list">
        <div class="vm-row header">
          <div>${esc(t("vms.name"))}</div><div>${esc(t("vms.status"))}</div>
          <div>${esc(t("vms.resources"))}</div><div>${esc(t("vms.gpu"))}</div>
          <div class="align-right">${esc(t("vms.actions"))}</div>
        </div>
        ${vms.map((vm, i) => renderVmRow(vm, i)).join("")}
      </div>`}
    </div>`;
}

function renderVmRow(vm, index = 0) {
  const running = state.running.has(vm.id);
  const isWin = vm.os?.family === "windows";
  const badge = isWin ? "WIN" : "LIN";
  const gpu = vm.gpu_passthrough?.gpu_ids?.length
    ? `${vm.gpu_passthrough.gpu_ids.length} ${t("common.pciDevices")}`
    : t("common.virtual");
  const canRun = state.host?.is_linux !== false;
  const startButtons = running
    ? `<button class="btn sm danger" data-action="stop" data-id="${esc(vm.id)}">${esc(t("common.stop"))}</button>`
    : canRun
      ? `<button class="btn sm primary" data-action="start" data-id="${esc(vm.id)}">${esc(t("common.start"))}</button>
         <button class="btn sm" data-action="install" data-id="${esc(vm.id)}" title="${esc(t("vms.installTitle"))}">${esc(t("common.install"))}</button>`
      : `<button class="btn sm" disabled title="${esc(t("host.linuxOnly"))}">${esc(t("common.start"))}</button>
         <button class="btn sm" disabled title="${esc(t("host.linuxOnly"))}">${esc(t("common.install"))}</button>`;
  return `<div class="vm-row" data-vm-id="${esc(vm.id)}" style="--i:${index}">
    <div>
      <div class="vm-name"><div class="os-badge ${isWin ? "win" : "linux"}">${badge}</div><span>${esc(vm.name)}</span></div>
      <div class="vm-os">${esc(vm.os?.name || "")} ${esc(vm.os?.version || "")}</div>
    </div>
    <div><span class="pill ${running ? "running" : "stopped"}"><span class="p-dot"></span>${esc(running ? t("common.running") : t("common.stopped"))}</span></div>
    <div class="meta">${vm.cpus} ${t("common.vcpu")} · ${Math.round(vm.memory_mb / 1024 * 10) / 10} ${t("common.gb")} · ${vm.disk_gb} ${t("common.gb")}</div>
    <div class="meta">${esc(gpu)}</div>
    <div class="actions">${startButtons}
      <button class="btn sm ghost" data-action="delete" data-id="${esc(vm.id)}" title="${esc(t("vms.deleteTitle"))}">${esc(t("common.delete"))}</button>
    </div>
  </div>`;
}

function renderCreatePage() {
  const w = state.wizard || defaultWizard();
  return `${pageHeader(t("wizard.eyebrow"), t("wizard.title"), t("wizard.sub"))}
    <div class="panel">
      <div class="panel-body">${renderWizardInner(w)}
        <div class="divider"></div>
        <div class="row wizard-actions">
          ${w.step > 1 ? `<button class="btn" id="wiz-back">${esc(t("common.back"))}</button>` : ""}
          <div class="spacer"></div>
          ${w.step < 4 ? `<button class="btn primary" id="wiz-next">${esc(t("common.continue"))}</button>` : `<button class="btn primary" id="wiz-create">${esc(t("common.createMachine"))}</button>`}
        </div>
      </div>
    </div>`;
}

function defaultWizard() {
  const defaultOs = state.osCatalog.find((o) => o.id === "win11") || state.osCatalog[0] || null;
  return {
    step: 1,
    name: "",
    osId: defaultOs?.id || "",
    cpus: Math.max(2, Math.min(8, (state.host?.cpu_cores || 4) - 2)),
    memoryMb: defaultOs?.default_ram_mb || 8192,
    diskGb: defaultOs?.default_disk_gb || 60,
    gpuIds: [],
    audioIds: [],
    useGpu: false,
    hideVm: true,
    network: "user",
    customIso: "",
    downloading: null,
    error: null,
  };
}

function openWizard() {
  state.wizard = defaultWizard();
  state.modalOpen = state.page !== "create";
  render();
}

function closeWizard() {
  state.modalOpen = false;
  render();
}

function renderWizard() {
  const w = state.wizard;
  return `<div class="modal-overlay" id="modal-overlay">
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div><div class="eyebrow"><span></span>${esc(t("wizard.eyebrow"))}</div><h2>${esc(t("wizard.modalTitle"))}</h2></div>
        <button class="tb-btn" id="wizard-close" title="${esc(t("common.cancel"))}">&#x2715;</button>
      </div>
      <div class="modal-body">${renderWizardInner(w)}</div>
      <div class="modal-footer">
        ${w.step > 1 ? `<button class="btn" id="wiz-back">${esc(t("common.back"))}</button>` : `<button class="btn ghost" id="wizard-cancel">${esc(t("common.cancel"))}</button>`}
        <div class="spacer"></div>
        ${w.step < 4 ? `<button class="btn primary" id="wiz-next">${esc(t("common.continue"))}</button>` : `<button class="btn primary" id="wiz-create">${esc(t("common.createMachine"))}</button>`}
      </div>
    </div>
  </div>`;
}

function renderWizardInner(w) {
  const steps = [t("wizard.stepOs"), t("wizard.stepResources"), t("wizard.stepGpu"), t("wizard.stepReview")];
  return `<div class="steps">
      ${steps.map((s, i) => `<div class="step ${w.step === i + 1 ? "active" : ""} ${w.step > i + 1 ? "done" : ""}"><b>${i + 1}</b><span>${esc(s)}</span></div>`).join("")}
    </div>
    ${w.error ? `<div class="notice danger mb-16">${esc(w.error)}</div>` : ""}
    ${w.step === 1 ? renderWizOs(w) : ""}
    ${w.step === 2 ? renderWizResources(w) : ""}
    ${w.step === 3 ? renderWizGpu(w) : ""}
    ${w.step === 4 ? renderWizReview(w) : ""}`;
}

function renderWizOs(w) {
  const catalog = state.osCatalog;
  const windows = catalog.filter((o) => o.family === "windows");
  const linux = catalog.filter((o) => o.family === "linux");
  const selected = catalog.find((o) => o.id === w.osId);
  const dl = selected ? state.downloads[selected.id] : null;
  return `<div class="field mb-16">
      <label>${esc(t("wizard.machineName"))}</label>
      <input type="text" id="wiz-name" placeholder="${esc(t("wizard.namePlaceholder"))}" value="${esc(w.name)}" />
    </div>
    <div class="section-title">${esc(t("wizard.windows"))}</div>
    <div class="os-grid mb-16">${windows.map((o) => osCard(o, w)).join("")}</div>
    <div class="section-title">${esc(t("wizard.linux"))}</div>
    <div class="os-grid mb-16">${linux.map((o) => osCard(o, w)).join("")}</div>
    ${selected ? `<div class="notice info mt-16">
      <div class="notice-split">
        <div>
          <strong>${esc(selected.name)} ${esc(selected.version)}</strong>
          <div class="mt-8 muted">${selected.iso_url
            ? `${esc(t("wizard.isoSource"))} <code>${esc(selected.iso_url)}</code>`
            : esc(t("wizard.noDirectIso"))}</div>
          ${selected.needs_tpm ? `<div class="mt-8">${esc(t("wizard.tpmRequired"))}</div>` : ""}
        </div>
        ${selected.iso_url ? `<button class="btn sm" id="wiz-download-iso" data-os="${esc(selected.id)}" ${dl?.status === "downloading" ? "disabled" : ""}>${esc(dl?.status === "done" ? t("wizard.downloaded") : t("wizard.downloadIso"))}</button>` : ""}
      </div>
      ${dl?.status === "downloading" ? `<div class="mt-8"><div class="muted">${esc(t("wizard.downloading"))} ${fmtBytes(dl.downloaded)}${dl.total ? ` / ${fmtBytes(dl.total)}` : ""}</div><div class="progress-bar"><div class="fill" style="width:${dl.total ? Math.round(dl.downloaded / dl.total * 100) : 5}%"></div></div></div>` : ""}
      ${dl?.status === "error" ? `<div class="mt-8 notice danger-inline">${esc(t("wizard.downloadError"))} ${esc(dl.error || t("common.error"))}</div>` : ""}
      ${dl?.status === "done" ? `<div class="mt-8 ok-text">${esc(t("wizard.isoReady"))} <code>${esc(dl.path || "")}</code></div>` : ""}
    </div>
    <div class="field mt-16">
      <label>${esc(t("wizard.customIso"))}</label>
      <input type="text" id="wiz-custom-iso" placeholder="${esc(t("wizard.customIsoPlaceholder"))}" value="${esc(w.customIso)}" />
      <div class="hint">${esc(t("wizard.customIsoHint"))}</div>
    </div>` : ""}`;
}

function osCard(o, w) {
  const sel = w.osId === o.id;
  const ready = state.downloads[o.id]?.status === "done";
  const isWin = o.family === "windows";
  return `<div class="os-card ${sel ? "selected" : ""}" data-pick-os="${esc(o.id)}">
    <div class="os-top">
      <div class="os-badge ${isWin ? "win" : "linux"}">${isWin ? "WIN" : "LIN"}</div>
      <div><div class="os-name">${esc(o.name)}</div><div class="os-ver">${esc(o.version)}</div></div>
    </div>
    <div class="os-meta">
      <span class="os-tag ${isWin ? "win" : "linux"}">${esc(isWin ? t("common.win") : t("common.lin"))}</span>
      ${o.needs_tpm ? `<span class="os-tag">TPM</span>` : ""}
      ${ready ? `<span class="os-tag ready">${esc(t("wizard.downloaded"))}</span>` : ""}
    </div>
  </div>`;
}

function renderWizResources(w) {
  const host = state.host;
  const maxCpus = host?.cpu_cores || 16;
  const maxMem = Math.max(4096, (host?.memory_mb || 16384) - 2048);
  return `<div class="form-grid">
    <div class="field">
      <label>${esc(t("wizard.cpuCores"))}</label>
      <div class="range-row"><input type="range" id="wiz-cpus" min="1" max="${maxCpus}" value="${w.cpus}" /><div class="range-val" id="wiz-cpus-val">${w.cpus} ${t("common.vcpu")}</div></div>
      <div class="hint">${esc(t("wizard.hostThreads", { n: maxCpus }))}</div>
    </div>
    <div class="field">
      <label>${esc(t("wizard.memory"))}</label>
      <div class="range-row"><input type="range" id="wiz-mem" min="2048" max="${maxMem}" step="512" value="${w.memoryMb}" /><div class="range-val" id="wiz-mem-val">${fmtMb(w.memoryMb)}</div></div>
      <div class="hint">${esc(t("wizard.hostMemory", { mem: fmtMb(host?.memory_mb || 0) }))}</div>
    </div>
    <div class="field">
      <label>${esc(t("wizard.diskSize"))}</label>
      <div class="range-row"><input type="range" id="wiz-disk" min="20" max="500" step="10" value="${w.diskGb}" /><div class="range-val" id="wiz-disk-val">${w.diskGb} ${t("common.gb")}</div></div>
      <div class="hint">${esc(t("wizard.qcow2"))}</div>
    </div>
    <div class="field">
      <label>${esc(t("wizard.network"))}</label>
      <select id="wiz-net">
        <option value="user" ${w.network === "user" ? "selected" : ""}>${esc(t("wizard.netUser"))}</option>
        <option value="bridge" ${w.network === "bridge" ? "selected" : ""}>${esc(t("wizard.netBridge"))}</option>
        <option value="none" ${w.network === "none" ? "selected" : ""}>${esc(t("wizard.netNone"))}</option>
      </select>
      <div class="hint">${esc(t("wizard.netHint"))}</div>
    </div>
  </div>
  <div class="notice mt-16">${t("wizard.defaultsNote")}</div>`;
}

function renderWizGpu(w) {
  const gpuDevices = state.gpus.filter((g) => g.is_gpu);
  const audioDevices = state.gpus.filter((g) => g.is_audio);
  const host = state.host;
  return `<div class="notice ${host?.iommu_enabled ? "info" : "warn"} mb-16">${t(host?.iommu_enabled ? "wizard.iommuOn" : "wizard.iommuOff")}</div>
    <div class="toggle-row">
      <div><div class="t-label">${esc(t("wizard.enableGpu"))}</div><div class="t-hint">${esc(t("wizard.enableGpuHint"))}</div></div>
      <label class="switch"><input type="checkbox" id="wiz-use-gpu" ${w.useGpu ? "checked" : ""} /><span class="slider"></span></label>
    </div>
    ${w.useGpu ? `<div class="mt-16">
      <div class="section-title">${esc(t("wizard.selectGpu"))}</div>
      ${gpuDevices.length === 0 ? `<div class="notice warn">${esc(t("wizard.noGpu"))}</div>` : ""}
      ${gpuDevices.map((g) => {
        const sel = w.gpuIds.includes(g.address);
        return `<div class="gpu-card selectable ${sel ? "selected" : ""}" data-pick-gpu="${esc(g.address)}">
          <div class="gpu-head">
            <div><div class="gpu-name">${esc(g.device_name || `${g.vendor_name} GPU`)}</div><div class="gpu-addr">${esc(g.address)} · ${esc(g.vendor_id)}:${esc(g.device_id)}</div></div>
            <span class="pill ${sel ? "running" : "stopped"}">${esc(sel ? t("common.selected") : t("common.select"))}</span>
          </div>
          <div class="gpu-meta">
            <span><b>${esc(t("common.vendor"))}:</b> ${esc(g.vendor_name)}</span>
            <span><b>${esc(t("common.group"))}:</b> ${esc(g.iommu_group)}</span>
            <span><b>${esc(t("common.driver"))}:</b> ${esc(g.driver || t("common.none"))}</span>
          </div>
        </div>`;
      }).join("")}
      <div class="section-title mt-16">${esc(t("wizard.audio"))}</div>
      <div class="muted mb-16 hint">${esc(t("wizard.audioHint"))}</div>
      ${audioDevices.filter((a) => w.gpuIds.length === 0 || w.gpuIds.some((g) => g.split(":")[0] + ":" + g.split(":")[1].split(".")[0] === a.address.split(":")[0] + ":" + a.address.split(":")[1].split(".")[0])).map((a) => {
        const sel = w.audioIds.includes(a.address);
        return `<div class="gpu-card selectable ${sel ? "selected" : ""}" data-pick-audio="${esc(a.address)}">
          <div class="gpu-head">
            <div><div class="gpu-name">${esc(a.device_name || t("wizard.audio"))}</div><div class="gpu-addr">${esc(a.address)} · ${esc(a.vendor_id)}:${esc(a.device_id)}</div></div>
            <span class="pill ${sel ? "running" : "stopped"}">${esc(sel ? t("common.selected") : t("common.select"))}</span>
          </div>
          <div class="gpu-meta"><span><b>${esc(t("common.group"))}:</b> ${esc(a.iommu_group)}</span><span><b>${esc(t("common.driver"))}:</b> ${esc(a.driver || t("common.none"))}</span></div>
        </div>`;
      }).join("") || `<div class="muted hint">${esc(t("wizard.noAudio"))}</div>`}
      <div class="divider"></div>
      <div class="toggle-row">
        <div><div class="t-label">${esc(t("wizard.hideKvm"))}</div><div class="t-hint">${esc(t("wizard.hideKvmHint"))}</div></div>
        <label class="switch"><input type="checkbox" id="wiz-hide-vm" ${w.hideVm ? "checked" : ""} /><span class="slider"></span></label>
      </div>
      <div class="notice warn mt-16">${t("wizard.beforeStart")}</div>
    </div>` : `<div class="notice mt-16">${t("wizard.noPassthrough")}</div>`}`;
}

function renderWizReview(w) {
  const os = state.osCatalog.find((o) => o.id === w.osId);
  const name = w.name.trim() || (os ? `${os.name} VM` : t("wizard.myVm"));
  const gpus = w.useGpu ? w.gpuIds : [];
  const audios = w.useGpu ? w.audioIds : [];
  return `<div class="section-title">${esc(t("wizard.summary"))}</div>
    <div class="review-grid">
      ${reviewRow(t("wizard.summaryName"), esc(name))}
      ${reviewRow(t("wizard.summaryOs"), os ? `${esc(os.name)} ${esc(os.version)}` : "—")}
      ${reviewRow(t("wizard.summaryCpus"), `${w.cpus} ${t("common.vcpu")}`)}
      ${reviewRow(t("wizard.summaryMemory"), fmtMb(w.memoryMb))}
      ${reviewRow(t("wizard.summaryDisk"), `${w.diskGb} ${t("common.gb")} (qcow2)`)}
      ${reviewRow(t("wizard.summaryNetwork"), esc(w.network))}
      ${reviewRow(t("wizard.summaryFirmware"), os?.needs_tpm || os?.family === "windows" ? t("wizard.firmwareAuto") : t("wizard.firmwareUefi"))}
      ${reviewRow(t("wizard.summaryGpu"), gpus.length ? esc(gpus.join(", ")) + (audios.length ? ` + ${esc(audios.join(", "))}` : "") : t("wizard.gpuNone"))}
      ${reviewRow(t("wizard.summaryIso"), esc(w.customIso || state.downloads[w.osId]?.path || t("wizard.isoLater")))}
    </div>
    <div class="notice info mt-16"><strong>${esc(t("wizard.nextTitle"))}</strong> ${t("wizard.nextText")}</div>`;
}

function reviewRow(k, v) {
  return `<div class="review-row"><div>${esc(k)}</div><div>${v}</div></div>`;
}

function renderGpuPage() {
  const groups = state.iommuGroups;
  const gpus = state.gpus.filter((g) => g.is_gpu);
  const actions = `<button class="btn ghost" id="btn-refresh">${esc(t("common.refresh"))}</button>`;
  return `${pageHeader(t("gpu.eyebrow"), t("gpu.title"), t("gpu.sub"), actions)}
    <div class="notice ${state.host?.iommu_enabled ? "ok" : "warn"} mb-16">${t(state.host?.iommu_enabled ? "gpu.iommuOn" : "gpu.iommuOff", { n: groups.length })}</div>

    ${panel(t("gpu.detected"), gpus.length === 0 ? `<div class="muted">${esc(t("gpu.noGpu"))}</div>` : gpus.map((g) => `
      <div class="gpu-card">
        <div class="gpu-head">
          <div><div class="gpu-name">${esc(g.device_name || `${g.vendor_name} GPU`)}</div><div class="gpu-addr">${esc(g.address)} · ${esc(g.vendor_id)}:${esc(g.device_id)}</div></div>
          <span class="pill ${g.driver === "vfio-pci" ? "running" : "stopped"}">${esc(g.driver || t("common.none"))}</span>
        </div>
        <div class="gpu-meta">
          <span><b>${esc(t("common.vendor"))}:</b> ${esc(g.vendor_name)}</span>
          <span><b>${esc(t("common.class"))}:</b> ${esc(g.class)}</span>
          <span><b>${esc(t("common.group"))}:</b> ${esc(g.iommu_group)}</span>
        </div>
      </div>`).join(""), `${gpus.length} ${esc(t("gpu.gpuDevices"))}`, "mb-16")}

    ${panel(t("gpu.groups"), groups.length === 0 ? `<div class="muted">${esc(t("gpu.noGroups"))}</div>` : groups.map((group) => `
      <div class="group-block">
        <div class="row"><strong>${esc(t("common.group"))} ${esc(group.id)}</strong><span class="pill ${group.suitable_for_passthrough ? "running" : "stopped"}">${esc(group.suitable_for_passthrough ? t("gpu.ready") : t("gpu.review"))}</span></div>
        <div class="hint mb-8">${esc(group.suitable_for_passthrough ? t("gpu.readyHint") : t("gpu.mixedHint"))}</div>
        ${group.devices.map((d) => `<div class="device-line"><span class="mono">${esc(d.address)}</span><span>${esc(d.device_name || d.vendor_name)}</span><span class="muted">${esc(d.class)}</span><span class="muted">${esc(t("gpu.driverLabel"))}: ${esc(d.driver || t("common.none"))}</span></div>`).join("")}
      </div>`).join(""), "", "mb-16")}

    ${panel(t("gpu.generate"), `<p class="muted intro">${t("gpu.generateHint")}</p>
      <div class="field">
        <label>${esc(t("gpu.addresses"))}</label>
        <input type="text" id="vfio-addrs" placeholder="0000:01:00.0, 0000:01:00.1" value="${esc(gpus.map((g) => g.address).slice(0, 2).join(", "))}" />
        <div class="hint">${esc(t("gpu.addressesHint"))}</div>
      </div>
      <div class="row mt-16">
        <button class="btn" id="btn-gen-vfio">${esc(t("gpu.generateCommands"))}</button>
        <button class="btn primary" id="btn-gen-setup-script">${esc(t("gpu.generateFull"))}</button>
      </div>
      <div id="vfio-output" class="mt-16"></div>`)}`;
}

function renderHostPage() {
  const h = state.host;
  const prereqs = state.prereqs;
  const actions = `<button class="btn ghost" id="btn-refresh">${esc(t("common.refresh"))}</button><button class="btn" id="btn-open-data">${esc(t("host.openData"))}</button>`;
  return `${pageHeader(t("host.eyebrow"), t("host.title"), t("host.sub"), actions)}
    <div class="stats-row">
      ${statCard("KVM", h?.kvm_available ? t("host.available") : t("host.missing"), "/dev/kvm", h?.kvm_available ? "tone-green" : "tone-danger")}
      ${statCard("IOMMU", h?.iommu_enabled ? t("host.enabled") : t("host.off"), "/sys/kernel/iommu_groups", h?.iommu_enabled ? "tone-green" : "tone-amber")}
      ${statCard("QEMU", h?.qemu_version ? t("host.installed") : t("host.notFound"), (h?.qemu_version || "").slice(0, 36), h?.qemu_version ? "tone-cyan" : "")}
      ${statCard("Libvirt", h?.libvirt_available ? t("host.installed") : t("host.notFound"), t("host.optional"), h?.libvirt_available ? "tone-violet" : "")}
    </div>

    ${panel(t("host.details"), `<div class="review-grid">
      ${reviewRow(t("host.os"), esc(h?.os || t("common.unknown")))}
      ${reviewRow(t("host.kernel"), esc(h?.kernel || t("common.unknown")))}
      ${reviewRow(t("host.cpu"), esc(h?.cpu || t("common.unknown")))}
      ${reviewRow(t("host.cores"), esc(String(h?.cpu_cores || "—")))}
      ${reviewRow(t("host.memory"), h?.memory_mb ? fmtMb(h.memory_mb) : "—")}
      ${reviewRow(t("host.qemuVersion"), esc(h?.qemu_version || t("host.notFound")))}
    </div>`, "", "mb-16")}

    ${panel(t("host.prereqs"), prereqs.length === 0
      ? `<div class="notice ok">${esc(t("host.prereqGood"))}</div>`
      : `<div class="notice warn"><strong>${esc(t("host.issuesFound"))}</strong><ul>${prereqs.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>`,
      `<span class="pill ${prereqs.length === 0 ? "running" : "stopped"}">${prereqs.length === 0 ? esc(t("host.allGood")) : `${prereqs.length} ${esc(t("host.issues"))}`}</span>`, "mb-16")}

    ${panel(t("host.autoSetup"), `<p class="muted intro">${t("host.autoSetupHint")}</p>
      <div class="row"><button class="btn primary" id="btn-gen-host-setup">${esc(t("host.generateScript"))}</button><button class="btn" id="btn-copy-script" style="display:none;">${esc(t("host.copyClipboard"))}</button></div>
      <div id="setup-script-out" class="mt-16"></div>`)}`;
}

function assistantSteps(step) {
  const labels = [t("assistant.step1"), t("assistant.step2"), t("assistant.step3"), t("assistant.step4")];
  return `<div class="steps assistant-steps">
    ${labels.map((label, i) => `<div class="step ${step === i + 1 ? "active" : ""} ${step > i + 1 ? "done" : ""}">
      <b>${step > i + 1 ? "✓" : i + 1}</b><span>${esc(label)}</span>
    </div>`).join("")}
  </div>`;
}

function setupToggle(key, label, hint, checked) {
  return `<label class="setup-toggle ${checked ? "on" : ""}">
    <input type="checkbox" data-setup-toggle="${key}" ${checked ? "checked" : ""} />
    <span class="toggle-visual"><span></span></span>
    <span class="toggle-copy"><b>${esc(label)}</b><small>${esc(hint)}</small></span>
  </label>`;
}

function renderSetupPage() {
  const s = state.setup;
  const actions = `<button class="btn ghost" id="btn-refresh">${esc(t("common.refresh"))}</button>`;
  const footer = `<div class="assistant-footer">
    ${s.step > 1 ? `<button class="btn" id="setup-back">${esc(t("assistant.back"))}</button>` : `<span></span>`}
    <div class="spacer"></div>
    ${s.step < 4
      ? `<button class="btn primary" id="setup-next">${esc(t("assistant.next"))} <span aria-hidden="true">→</span></button>`
      : `<button class="btn" id="setup-copy">${esc(t("assistant.copyScript"))}</button>
         <button class="btn primary" id="setup-finish">${esc(t("assistant.finish"))}</button>`}
  </div>`;

  return `${pageHeader(t("assistant.eyebrow"), t("assistant.title"), t("assistant.sub"), actions)}
    <div class="assistant-hero">
      <div class="hero-orb"><span></span><span></span><span></span><b>${logoSvg()}</b></div>
      <div class="hero-copy">
        <div class="eyebrow"><span></span>${esc(t("assistant.eyebrow"))}</div>
        <h2>${esc(t("assistant.heroTitle"))}</h2>
        <p>${esc(t("assistant.heroText"))}</p>
      </div>
      <div class="hero-badge"><span class="pulse-dot"></span>${esc(t("assistant.ready"))}</div>
    </div>
    ${assistantSteps(s.step)}
    <div class="panel assistant-panel">
      <div class="panel-body assistant-body">${renderSetupStep(s)}</div>
      ${footer}
    </div>`;
}

function renderSetupStep(s) {
  if (s.step === 1) {
    const host = state.host;
    return `<div class="setup-split">
      <div>
        <div class="section-title">${esc(t("assistant.languageTitle"))}</div>
        <p class="muted mb-16">${esc(t("assistant.languageText"))}</p>
        <div class="language-grid">
          <button class="language-card ${s.lang === "en" ? "selected" : ""}" data-setup-lang="en">
            <span class="language-code">EN</span><b>${esc(t("assistant.english"))}</b><small>${esc(t("assistant.englishText"))}</small>
          </button>
          <button class="language-card ${s.lang === "de" ? "selected" : ""}" data-setup-lang="de">
            <span class="language-code">DE</span><b>${esc(t("assistant.german"))}</b><small>${esc(t("assistant.germanText"))}</small>
          </button>
        </div>
        <div class="notice info mt-16">${esc(t("assistant.rootNotice"))}</div>
      </div>
      <div class="inset-panel">
        <div class="section-title">${esc(t("assistant.hostProfile"))}</div>
        <div class="review-grid">
          ${reviewRow(t("host.os"), esc(host?.os || t("common.unknown")))}
          ${reviewRow("KVM", esc(host?.kvm_available ? t("host.available") : t("host.missing")))}
          ${reviewRow("IOMMU", esc(host?.iommu_enabled ? t("host.enabled") : t("host.off")))}
          ${reviewRow("QEMU", esc(host?.qemu_version || t("host.notFound")))}
          ${reviewRow(t("assistant.activeLanguage"), esc(s.lang.toUpperCase()))}
        </div>
        <button class="btn primary mt-16" id="setup-apply-lang">${esc(t("assistant.applyLanguage"))}</button>
      </div>
    </div>`;
  }

  if (s.step === 2) {
    return `<div class="section-title">${esc(t("assistant.step2Title"))}</div>
      <p class="muted mb-16">${esc(t("assistant.step2Text"))}</p>
      <div class="setup-grid">
        ${setupToggle("installQemu", t("assistant.componentQemu"), t("assistant.componentQemuHint"), s.installQemu)}
        ${setupToggle("installOvmf", t("assistant.componentOvmf"), t("assistant.componentOvmfHint"), s.installOvmf)}
        ${setupToggle("installSwtpm", t("assistant.componentSwtpm"), t("assistant.componentSwtpmHint"), s.installSwtpm)}
        ${setupToggle("installVfio", t("assistant.componentVfio"), t("assistant.componentVfioHint"), s.installVfio)}
        ${setupToggle("installLibvirt", t("assistant.componentLibvirt"), t("assistant.componentLibvirtHint"), s.installLibvirt)}
        ${setupToggle("configureBridge", t("assistant.componentBridge"), t("assistant.componentBridgeHint"), s.configureBridge)}
      </div>
      <div class="form-grid mt-16">
        <div class="field">
          <label>${esc(t("assistant.bridgeName"))}</label>
          <input type="text" id="setup-bridge" value="${esc(s.bridgeName)}" placeholder="br0" />
        </div>
        <div class="field">
          <label>${esc(t("assistant.gpuAddresses"))}</label>
          <input type="text" id="setup-gpus" value="${esc(s.gpuAddresses)}" placeholder="0000:01:00.0, 0000:01:00.1" />
          <div class="hint">${esc(t("assistant.gpuAddressesHint"))}</div>
        </div>
      </div>`;
  }

  if (s.step === 3) {
    const parts = [];
    if (s.installQemu) parts.push(t("assistant.componentQemu"));
    if (s.installOvmf) parts.push(t("assistant.componentOvmf"));
    if (s.installSwtpm) parts.push(t("assistant.componentSwtpm"));
    if (s.installVfio) parts.push(t("assistant.componentVfio"));
    if (s.installLibvirt) parts.push(t("assistant.componentLibvirt"));
    if (s.configureBridge) parts.push(t("assistant.componentBridge"));
    const addresses = s.gpuAddresses.split(",").map((a) => a.trim()).filter(Boolean);
    return `<div class="section-title">${esc(t("assistant.step3Title"))}</div>
      <p class="muted mb-16">${esc(t("assistant.step3Text"))}</p>
      <div class="review-grid mb-16">
        ${reviewRow(t("assistant.reviewLanguage"), esc(s.lang.toUpperCase()))}
        ${reviewRow(t("assistant.reviewComponents"), esc(parts.join(" · ") || t("assistant.noneSelected")))}
        ${reviewRow(t("assistant.reviewBridge"), esc(s.configureBridge ? s.bridgeName : t("assistant.noneSelected")))}
        ${reviewRow(t("assistant.reviewGpu"), esc(addresses.length ? addresses.join(", ") : t("assistant.noneSelected")))}
      </div>
      <div class="row mb-16">
        <button class="btn primary" id="setup-generate">${esc(s.script ? t("assistant.regenerateScript") : t("assistant.generateScript"))}</button>
        <span class="muted hint">${esc(t("assistant.rootNotice"))}</span>
      </div>
      <div class="code-block code-glow">${esc(s.script || t("assistant.scriptWaiting"))}</div>`;
  }

  return `<div class="finish-card">
      <div class="finish-icon">${logoSvg()}</div>
      <h3>${esc(t("assistant.step4Title"))}</h3>
      <p>${esc(t("assistant.step4Text"))}</p>
      <div class="row mt-16">
        <button class="btn ghost" id="setup-gpu-page">${esc(t("assistant.openGpuPage"))}</button>
        <button class="btn ghost" id="setup-home">${esc(t("assistant.backToWorkspace"))}</button>
      </div>
    </div>
    <div class="code-block code-glow mt-16">${esc(s.script || t("assistant.scriptWaiting"))}</div>`;
}

function renderLogsPage() {
  const actions = `<button class="btn ghost" id="btn-refresh">${esc(t("logs.refresh"))}</button>
    <button class="btn sm danger" id="logs-clear">${esc(t("logs.clear"))}</button>`;
  const levels = ["all", "info", "success", "warn", "error"];
  const logs = state.logLevel === "all" ? state.logs : state.logs.filter((l) => l.level === state.logLevel);

  return `${pageHeader(t("logs.eyebrow"), t("logs.title"), t("logs.sub"), actions)}
    <div class="panel logs-panel">
      <div class="panel-header">
        <h3 class="panel-title">${esc(t("logs.entries"))}: ${logs.length}</h3>
        <div class="log-filters">
          ${levels.map((level) => `<button class="filter-chip ${state.logLevel === level ? "active" : ""}" data-log-filter="${level}">${esc(t(`logs.${level}`))}</button>`).join("")}
        </div>
      </div>
      ${logs.length === 0
        ? `<div class="empty"><div class="empty-art"><span></span><span></span><span></span></div><h3>${esc(t("logs.empty"))}</h3></div>`
        : `<div class="log-list">
            ${logs.map((entry, i) => `<div class="log-row level-${esc(entry.level || "info")}" style="--i:${i}">
              <span class="log-time">${esc(fmtLogTime(entry.time))}</span>
              <span class="log-level">${esc(t(`logs.${entry.level || "info"}`))}</span>
              <span class="log-source">${esc(entry.source)}</span>
              <span class="log-message">${esc(entry.message)}</span>
            </div>`).join("")}
          </div>`}
    </div>`;
}

function fmtLogTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value || "");
  return date.toLocaleString(state.lang === "de" ? "de-DE" : "en-US", { hour12: false });
}

function logEvent(level, source, message) {
  invoke("log_event", { level, source, message }).catch(() => {});
  const fn = level === "error" ? console.error : level === "warn" ? console.warn : console.info;
  fn(`[VM Forge:${source}] ${message}`);
}

async function refreshLogs() {
  try {
    state.logs = (await invoke("get_logs", { limit: 300 })) || [];
  } catch (e) {
    console.warn("log refresh failed", e);
  }
  if (state.page === "logs") render();
}

function fmtMb(mb) {
  if (!mb) return "—";
  if (mb >= 1024) return `${Math.round(mb / 1024 * 10) / 10} ${t("common.gb")}`;
  return `${mb} ${t("common.mb")}`;
}

function fmtBytes(b) {
  if (b == null) return `0 ${t("common.mb")}`.replace("MB", "B");
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  let v = b;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return (i === 0 ? v : v.toFixed(1)) + " " + units[i];
}

function bindEvents() {
  $("#btn-min")?.addEventListener("click", () => getCurrentWindow().minimize());
  $("#btn-max")?.addEventListener("click", async () => {
    const w = getCurrentWindow();
    (await w.isMaximized()) ? w.unmaximize() : w.maximize();
  });
  $("#btn-close")?.addEventListener("click", () => getCurrentWindow().close());
  $("#btn-lang")?.addEventListener("click", () => {
    state.lang = state.lang === "de" ? "en" : "de";
    state.setup.lang = state.lang;
    localStorage.setItem("vmforge_lang", state.lang);
    render();
    logEvent("info", "ui", `Interface language switched to ${state.lang.toUpperCase()}`);
  });

  $$(".nav-item[data-nav]").forEach((btn) => btn.addEventListener("click", () => {
    state.page = btn.dataset.nav;
    state.modalOpen = false;
    if (state.page === "create" && !state.wizard) state.wizard = defaultWizard();
    render();
    logEvent("info", "ui", `Opened ${t(`nav.${btn.dataset.nav}`)}`);
  }));

  $("#btn-new-vm")?.addEventListener("click", openWizard);
  $("#btn-new-vm-empty")?.addEventListener("click", openWizard);
  $("#btn-refresh")?.addEventListener("click", refreshAll);
  $("#btn-open-data")?.addEventListener("click", async () => {
    try {
      const p = await invoke("open_data_dir");
      await invoke("open_path", { path: p });
    } catch (e) {
      alert(t("alerts.dataDir", { error: e }));
    }
  });

  $$('[data-action="start"]').forEach((b) => b.addEventListener("click", () => vmAction("start", b.dataset.id)));
  $$('[data-action="install"]').forEach((b) => b.addEventListener("click", () => vmAction("install", b.dataset.id)));
  $$('[data-action="stop"]').forEach((b) => b.addEventListener("click", () => vmAction("stop", b.dataset.id)));
  $$('[data-action="delete"]').forEach((b) => b.addEventListener("click", () => vmAction("delete", b.dataset.id)));

  $("#wizard-close")?.addEventListener("click", closeWizard);
  $("#wizard-cancel")?.addEventListener("click", closeWizard);
  $("#modal-overlay")?.addEventListener("click", (e) => { if (e.target.id === "modal-overlay") closeWizard(); });

  $("#wiz-next")?.addEventListener("click", wizNext);
  $("#wiz-back")?.addEventListener("click", () => {
    if (state.wizard) { state.wizard.step = Math.max(1, state.wizard.step - 1); render(); }
  });
  $("#wiz-create")?.addEventListener("click", wizCreate);

  $("#wiz-name")?.addEventListener("input", (e) => { state.wizard.name = e.target.value; });
  $("#wiz-custom-iso")?.addEventListener("input", (e) => { state.wizard.customIso = e.target.value; });
  $("#wiz-net")?.addEventListener("change", (e) => { state.wizard.network = e.target.value; });
  $("#wiz-cpus")?.addEventListener("input", (e) => {
    state.wizard.cpus = parseInt(e.target.value, 10);
    $("#wiz-cpus-val").textContent = `${state.wizard.cpus} ${t("common.vcpu")}`;
  });
  $("#wiz-mem")?.addEventListener("input", (e) => {
    state.wizard.memoryMb = parseInt(e.target.value, 10);
    $("#wiz-mem-val").textContent = fmtMb(state.wizard.memoryMb);
  });
  $("#wiz-disk")?.addEventListener("input", (e) => {
    state.wizard.diskGb = parseInt(e.target.value, 10);
    $("#wiz-disk-val").textContent = `${state.wizard.diskGb} ${t("common.gb")}`;
  });

  $$("[data-pick-os]").forEach((el) => el.addEventListener("click", () => {
    const id = el.dataset.pickOs;
    const os = state.osCatalog.find((o) => o.id === id);
    state.wizard.osId = id;
    if (os) {
      if (!state.wizard.name || state.osCatalog.some((o) => state.wizard.name === `${o.name} VM`)) state.wizard.name = `${os.name} VM`;
      state.wizard.memoryMb = os.default_ram_mb;
      state.wizard.diskGb = os.default_disk_gb;
    }
    render();
  }));

  $("#wiz-download-iso")?.addEventListener("click", (e) => startDownload(e.currentTarget.dataset.os));

  $("#wiz-use-gpu")?.addEventListener("change", (e) => { state.wizard.useGpu = e.target.checked; render(); });
  $("#wiz-hide-vm")?.addEventListener("change", (e) => { state.wizard.hideVm = e.target.checked; });
  $$("[data-pick-gpu]").forEach((el) => el.addEventListener("click", () => {
    const addr = el.dataset.pickGpu;
    const list = state.wizard.gpuIds;
    const idx = list.indexOf(addr);
    if (idx >= 0) list.splice(idx, 1); else list.push(addr);
    const prefix = addr.split(":").slice(0, 2).join(":");
    const audios = state.gpus.filter((g) => g.is_audio && g.address.startsWith(prefix));
    for (const a of audios) {
      if (idx < 0 && !state.wizard.audioIds.includes(a.address)) state.wizard.audioIds.push(a.address);
      if (idx >= 0) state.wizard.audioIds = state.wizard.audioIds.filter((x) => x !== a.address);
    }
    render();
  }));
  $$("[data-pick-audio]").forEach((el) => el.addEventListener("click", () => {
    const addr = el.dataset.pickAudio;
    const list = state.wizard.audioIds;
    const idx = list.indexOf(addr);
    if (idx >= 0) list.splice(idx, 1); else list.push(addr);
    render();
  }));

  $("#btn-gen-vfio")?.addEventListener("click", genVfioCommands);
  $("#btn-gen-setup-script")?.addEventListener("click", genSetupScript);
  $("#btn-gen-host-setup")?.addEventListener("click", genHostSetupScript);
  $("#btn-copy-script")?.addEventListener("click", copySetupScript);

  $$("[data-setup-lang]").forEach((el) => el.addEventListener("click", () => {
    state.setup.lang = el.dataset.setupLang;
    state.setup.script = "";
    render();
    logEvent("info", "assistant", `Setup language set to ${state.setup.lang.toUpperCase()}`);
  }));
  $("#setup-apply-lang")?.addEventListener("click", () => {
    state.lang = state.setup.lang;
    localStorage.setItem("vmforge_lang", state.lang);
    render();
    logEvent("success", "assistant", `Applied interface language ${state.lang.toUpperCase()}`);
  });
  $$("[data-setup-toggle]").forEach((el) => el.addEventListener("change", () => {
    const key = el.dataset.setupToggle;
    if (!(key in state.setup)) return;
    state.setup[key] = el.checked;
    state.setup.script = "";
    render();
    logEvent("info", "assistant", `${key} ${el.checked ? "enabled" : "disabled"}`);
  }));
  $("#setup-bridge")?.addEventListener("input", (e) => { state.setup.bridgeName = e.target.value; });
  $("#setup-gpus")?.addEventListener("input", (e) => { state.setup.gpuAddresses = e.target.value; });
  $("#setup-next")?.addEventListener("click", () => {
    if (state.setup.step < 4) {
      state.setup.step += 1;
      render();
      logEvent("info", "assistant", `Setup step ${state.setup.step}`);
    }
  });
  $("#setup-back")?.addEventListener("click", () => {
    if (state.setup.step > 1) {
      state.setup.step -= 1;
      render();
    }
  });
  $("#setup-generate")?.addEventListener("click", generateAssistantScript);
  $("#setup-copy")?.addEventListener("click", () => {
    if (!state.setup.script) { generateAssistantScript().then(() => copyText(state.setup.script)); return; }
    copyText(state.setup.script);
  });
  $("#setup-finish")?.addEventListener("click", () => {
    logEvent("success", "assistant", "Setup assistant finished");
    state.page = "vms";
    render();
  });
  $("#setup-gpu-page")?.addEventListener("click", () => {
    state.page = "gpu";
    render();
  });
  $("#setup-home")?.addEventListener("click", () => {
    state.page = "vms";
    render();
  });

  $("#logs-clear")?.addEventListener("click", async () => {
    try {
      await invoke("clear_logs");
      state.logs = [];
      render();
      await refreshLogs();
    } catch (e) {
      logEvent("error", "ui", `Could not clear logs: ${e}`);
    }
  });
  $$("[data-log-filter]").forEach((el) => el.addEventListener("click", () => {
    state.logLevel = el.dataset.logFilter;
    render();
  }));
}

async function generateAssistantScript() {
  const s = state.setup;
  const options = {
    language: s.lang,
    installQemu: s.installQemu,
    installOvmf: s.installOvmf,
    installSwtpm: s.installSwtpm,
    installVfio: s.installVfio,
    installLibvirt: s.installLibvirt,
    configureBridge: s.configureBridge,
    bridgeName: s.bridgeName,
    gpuAddresses: s.gpuAddresses.split(",").map((a) => a.trim()).filter(Boolean),
  };
  try {
    const button = $("#setup-generate");
    if (button) { button.disabled = true; button.textContent = "..."; }
    s.script = await invoke("generate_setup_script", { options });
    render();
    logEvent("success", "assistant", "Setup script generated");
  } catch (e) {
    s.script = `# ${t("errors.vfioError", { error: e })}`;
    render();
    logEvent("error", "assistant", `Setup script generation failed: ${e}`);
  }
}

function wizNext() {
  const w = state.wizard;
  if (!w) return;
  w.error = null;
  if (w.step === 1) {
    if (!w.osId) { w.error = t("errors.pickOs"); render(); return; }
    if (!w.name.trim()) {
      const os = state.osCatalog.find((o) => o.id === w.osId);
      w.name = os ? `${os.name} VM` : t("wizard.myVm");
    }
  }
  w.step = Math.min(4, w.step + 1);
  render();
  logEvent("info", "wizard", `Creation step ${w.step}`);
}

async function wizCreate() {
  const w = state.wizard;
  if (!w) return;
  w.error = null;
  const os = state.osCatalog.find((o) => o.id === w.osId);
  const req = {
    name: w.name.trim() || (os ? `${os.name} VM` : t("wizard.myVm")),
    os_id: w.osId,
    cpus: w.cpus,
    memory_mb: w.memoryMb,
    disk_gb: w.diskGb,
    gpu_passthrough: w.useGpu && w.gpuIds.length > 0 ? {
      gpu_ids: w.gpuIds,
      audio_ids: w.audioIds,
      iommu_group: null,
      use_vfio: true,
      hide_vm: w.hideVm,
      rom_file: null,
    } : null,
    network: { mode: w.network, bridge: w.network === "bridge" ? "br0" : null },
    custom_iso: w.customIso.trim() || null,
  };
  try {
    const btn = $("#wiz-create");
    if (btn) { btn.disabled = true; btn.textContent = t("wizard.creating"); }
    await invoke("create_vm", { req });
    logEvent("success", "wizard", `Created VM ${req.name}`);
    state.wizard = null;
    state.modalOpen = false;
    state.page = "vms";
    await refreshVms();
  } catch (e) {
    w.error = t("errors.createFailed", { error: e });
    logEvent("error", "wizard", `Create failed: ${e}`);
    render();
  }
}

async function vmAction(action, id) {
  if ((action === "start" || action === "install") && state.host?.is_linux === false) {
    logEvent("warn", "vm", "Start blocked: Linux host required");
    alert(t("host.linuxOnly"));
    return;
  }
  try {
    if (action === "start") {
      await invoke("start_vm", { id, install: false });
    } else if (action === "install") {
      const vm = state.vms.find((v) => v.id === id);
      if (!vm?.iso_path) { alert(t("alerts.noIso")); return; }
      await invoke("start_vm", { id, install: true });
    } else if (action === "stop") {
      await invoke("stop_vm", { id });
    } else if (action === "delete") {
      const vm = state.vms.find((v) => v.id === id);
      if (!confirm(t("alerts.deleteConfirm", { name: vm?.name || id }))) return;
      await invoke("delete_vm", { id });
    }
    await refreshVms();
  } catch (e) {
    alert(t("alerts.actionFailed", { error: e }));
    await refreshVms();
  }
}

async function startDownload(osId) {
  state.downloads[osId] = { id: osId, status: "downloading", downloaded: 0, total: null };
  render();
  invoke("download_os", { osId }).then((path) => {
    state.downloads[osId] = { ...(state.downloads[osId] || {}), status: "done", path };
    logEvent("success", "download", `ISO ready for ${osId}`);
    render();
  }).catch((e) => {
    state.downloads[osId] = { ...(state.downloads[osId] || {}), status: "error", error: String(e) };
    logEvent("error", "download", `ISO download failed for ${osId}: ${e}`);
    render();
  });
}

async function genVfioCommands() {
  const input = $("#vfio-addrs");
  const out = $("#vfio-output");
  if (!input || !out) return;
  const addrs = input.value.split(",").map((s) => s.trim()).filter(Boolean);
  if (addrs.length === 0) { out.innerHTML = `<div class="notice warn">${esc(t("gpu.enterAddress"))}</div>`; return; }
  try {
    const [cmds, snippet] = await invoke("get_vfio_commands", { gpuAddresses: addrs });
    logEvent("info", "gpu", `Generated VFIO commands for ${addrs.join(", ")}`);
    out.innerHTML = `<div class="section-title">${esc(t("gpu.bindCommands"))}</div>
      <div class="code-block">${esc(cmds.join("\n"))}</div>
      <div class="section-title mt-16">${esc(t("gpu.modprobe"))}</div>
      <div class="code-block">${esc(snippet)}</div>
      <div class="notice info mt-8">${t("gpu.note")}</div>`;
  } catch (e) {
    logEvent("error", "gpu", `Script generation failed: ${e}`);
    out.innerHTML = `<div class="notice danger">${esc(t("errors.vfioError", { error: e }))}</div>`;
  }
}

async function genSetupScript() {
  const input = $("#vfio-addrs");
  const out = $("#vfio-output");
  if (!out) return;
  const addrs = (input?.value || "").split(",").map((s) => s.trim()).filter(Boolean);
  try {
    const script = await invoke("get_setup_script", { gpuAddresses: addrs });
    out.innerHTML = `<div class="section-title">${esc(t("gpu.fullScript"))}</div>
      <div class="row mb-16"><button class="btn sm" id="btn-copy-inline-script">${esc(t("common.copy"))}</button></div>
      <div class="code-block">${esc(script)}</div>`;
    $("#btn-copy-inline-script")?.addEventListener("click", () => copyText(script));
  } catch (e) {
    logEvent("error", "gpu", `Script generation failed: ${e}`);
    out.innerHTML = `<div class="notice danger">${esc(t("errors.vfioError", { error: e }))}</div>`;
  }
}

let _lastSetupScript = "";
async function genHostSetupScript() {
  const out = $("#setup-script-out");
  if (!out) return;
  try {
    const addrs = state.gpus.filter((g) => g.is_gpu || g.is_audio).slice(0, 2).map((g) => g.address);
    const script = await invoke("get_setup_script", { gpuAddresses: addrs });
    _lastSetupScript = script;
    out.innerHTML = `<div class="code-block">${esc(script)}</div>`;
    const copyBtn = $("#btn-copy-script");
    if (copyBtn) copyBtn.style.display = "inline-flex";
  } catch (e) {
    logEvent("error", "gpu", `Script generation failed: ${e}`);
    out.innerHTML = `<div class="notice danger">${esc(t("errors.vfioError", { error: e }))}</div>`;
  }
}

async function copySetupScript() {
  if (_lastSetupScript) await copyText(_lastSetupScript);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  logEvent("info", "ui", "Copied text to clipboard");
  alert(t("common.copied"));
}

async function init() {
  await refreshAll();
  if (!state.wizard) state.wizard = defaultWizard();
  if (!state.setup.gpuAddresses && state.gpus.length) {
    state.setup.gpuAddresses = state.gpus
      .filter((g) => g.is_gpu || g.is_audio)
      .slice(0, 2)
      .map((g) => g.address)
      .join(", ");
  }
  try {
    await listen("download-progress", (event) => {
      const p = event.payload || {};
      if (!p.id) return;
      state.downloads[p.id] = { ...(state.downloads[p.id] || {}), ...p };
      if (state.wizard && (state.page === "create" || $("#modal-overlay"))) render();
    });
  } catch (e) {
    console.warn("event listen failed", e);
  }
  logEvent("success", "ui", "Interface ready");
  setInterval(async () => {
    try {
      const running = new Set(await invoke("list_running"));
      const changed = running.size !== state.running.size || [...running].some((id) => !state.running.has(id));
      if (changed) { state.running = running; if (state.page === "vms") render(); }
    } catch { /* ignore */ }
  }, 2500);
}

init();
