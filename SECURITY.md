# Política de seguridad

## Versiones con soporte

| Versión | Soportada |
| ------- | --------- |
| 1.0.x   | ✅        |

## Reportar una vulnerabilidad

Abre un issue privado (Security advisory) en GitHub o contacta a @KouzouAkizuki.
No publiques el problema hasta que exista un parche.

## Dependencias

- El proyecto **no tiene dependencias de runtime**: p5.js 1.5.0 está vendorizado en
  `frogger/libraries/p5.min.js` (cargo de terceros).
- Las dependencias de desarrollo (ESLint, Prettier, Playwright) se actualizan con
  `npm audit` en CI.
