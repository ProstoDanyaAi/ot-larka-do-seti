# Скриншоты игры

Снято с локального `pnpm dev` (http://127.0.0.1:3000), сохранение «День 20 · этап **Торговая сеть**».

## Сценарий прохождения (UX)

| № | Файл | Что показано |
|---|------|----------------|
| 1 | [01-intro.png](./screenshots/01-intro.png) | Заставка и краткое описание механик |
| 2 | [02-menu.png](./screenshots/02-menu.png) | Главное меню: продолжить, новая игра, сохранение |
| 3 | [03-play-street-desktop.png](./screenshots/03-play-street-desktop.png) | Улица, HUD, статы симулятора, вход в ларёк (десктоп) |
| 4 | [04-shop-interior-desktop.png](./screenshots/04-shop-interior-desktop.png) | Зал 16×9: полки, склад, зоны, NPC (десктоп) |
| 5 | [05-panel-stock.png](./screenshots/05-panel-stock.png) | Панель **Склад и закупки** |
| 6 | [06-panel-growth.png](./screenshots/06-panel-growth.png) | Панель **Рост**: интерьер, апгрейд, филиал |

## Мобильная версия (390×844)

| № | Файл | Что показано |
|---|------|----------------|
| 8 | [08-mobile-play-street.png](./screenshots/08-mobile-play-street.png) | Улица, компактный HUD, ☰ |
| 9 | [09-mobile-shop-interior.png](./screenshots/09-mobile-shop-interior.png) | Зал без лишних подписей, иконки зон |
| 10 | [10-mobile-hamburger-menu.png](./screenshots/10-mobile-hamburger-menu.png) | Drawer: сводка, зал, разделы, сохранение |

Переснять мобильные кадры:

```bash
pnpm dev   # в другом терминале
node scripts/capture-mobile-screenshots.mjs
```

## Этапы бизнеса в игре

В движке предусмотрены этапы: **ларёк → магазин → торговая сеть** (`lib/game-types.ts`, вкладка «Рост»). На скриншотах сохранение уже на этапе **торговая сеть** (2 точки, филиал).