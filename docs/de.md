# Romande Energie

Tarife und Verbrauch Ihres Romande-Energie-Kundenportals in Gladys (Schweiz, Cloud).

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Romande Energie** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration**, geben Sie E-Mail und Passwort Ihres Romande-Energie-Kundenportals und das Aktualisierungsintervall ein (mindestens 15 Minuten, standardmäßig eine Stunde). **Verbindung testen** prüft sie. Die Zugangsdaten werden nur an Romande Energie gesendet.

## Geräte

Das Gerät **Romande Energie** erscheint im Reiter Erkennung. Es enthält Hoch- und Niedertarif (CHF/kWh), Gesamtverbrauch und Tagesverbrauch (kWh), aktualisiert im gewählten Intervall.

## Szenen und Dashboards

- **Auslöser «Tarif geändert»**: wird ausgelöst, wenn der Hoch- oder Niedertarif vom letzten Wert abweicht (Variablen: neue und vorherige Tarife).
- **Aktion «Romande-Energie-Daten aktualisieren»**: liest das Kundenportal sofort und liefert Tarife und Verbrauch.
- **Widget «Romande Energie»**: Tarife, Tagesverbrauch, Portalstatus und Aktualisieren-Schaltfläche.

## Grenzen

Romande Energie bietet keine öffentliche API: Die Integration liest den Webdienst des Kundenportals, der sich ohne Vorankündigung ändern kann. Nur Kunden in der Schweiz sind betroffen.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-romande-energie/issues).
