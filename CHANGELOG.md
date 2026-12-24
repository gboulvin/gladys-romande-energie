# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-11

### Added

- First version of the Romande Energie integration, created from the Gladys JavaScript template: high and low tariffs, total and daily consumption read from the customer area (Switzerland, cloud), and a connection test action.
- Scene trigger `tariff_changed`, scene action `refresh_data` and the `energy_status` dashboard widget.
- Documentation in English, French, German and Spanish, and a cover image.

### Changed

- Integration SDK checked against the latest version (0.16.1, unchanged).

### Removed

- The template's demonstration devices, weather driver, scene trigger/action and widget.

[Unreleased]: https://github.com/gboulvin/gladys-romande-energie/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-romande-energie/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-romande-energie/releases/tag/v1.1.0
